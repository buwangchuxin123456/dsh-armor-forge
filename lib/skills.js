import fs from "node:fs";
import path from "node:path";

const MANIFEST = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "vendor", "skills", "manifest.json");
const SKILL_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/;

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function manifestPath() {
  // import.meta.url is a file URL; path.join above is only a portable fallback.
  return path.resolve(new URL("../vendor/skills/manifest.json", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
}

function vendorRoot() {
  return path.resolve(new URL("../vendor/skills/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
}

export function skillsRoot(home) {
  return path.join(home, "skills");
}

export function skillsStatePath(home) {
  return path.join(home, "armor-forge", "skills-state.json");
}

function readState(home) {
  const raw = readJson(skillsStatePath(home), { installed: {} });
  return raw && typeof raw === "object" && raw.installed && typeof raw.installed === "object"
    ? raw
    : { installed: {} };
}

function writeState(home, state) {
  const file = skillsStatePath(home);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  fs.renameSync(temp, file);
}

function frontmatter(file) {
  try {
    const text = fs.readFileSync(file, "utf8");
    const fm = text.match(/^---\s*\n([\s\S]*?)\n---/);
    let name = path.basename(path.dirname(file));
    let description = "";
    if (fm) {
      const n = fm[1].match(/^name:\s*(.+)$/m);
      const d = fm[1].match(/^description:\s*(.+)$/m);
      if (n) name = n[1].trim().replace(/^['"]|['"]$/g, "");
      if (d) description = d[1].trim().replace(/^['"]|['"]$/g, "");
    }
    return { name, description };
  } catch {
    return { name: path.basename(path.dirname(file)), description: "" };
  }
}

function loadManifest() {
  const data = readJson(manifestPath(), null);
  if (!data || !Array.isArray(data.skills)) throw new Error("技能清单缺失或损坏：vendor/skills/manifest.json");
  return data.skills;
}

function safeDirectoryName(name) {
  return String(name).replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "skill";
}

function existingSkillNames(home) {
  const names = new Map();
  const root = skillsRoot(home);
  if (!fs.existsSync(root)) return names;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillFile = path.join(root, entry.name, "SKILL.md");
    if (fs.existsSync(skillFile)) names.set(frontmatter(skillFile).name, entry.name);
  }
  return names;
}

function directoryStats(dir) {
  let files = 0;
  let bytes = 0;
  const visit = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile()) {
        files += 1;
        bytes += fs.statSync(full).size;
      }
    }
  };
  visit(dir);
  return { files, bytes };
}

function entryForManifest(item) {
  return {
    id: item.id,
    name: item.name,
    title: item.title || item.name,
    description: item.description || "",
    category: item.category || "other",
    license: item.license || "MIT",
    source: item.source || "",
    directory: item.directory,
    sourceDir: path.resolve(vendorRoot(), item.directory),
  };
}

export function listLibrary(home) {
  const state = readState(home);
  const entries = loadManifest().map(entryForManifest);
  return {
    root: skillsRoot(home),
    skills: entries.map((item) => ({
      id: item.id,
      name: item.name,
      title: item.title,
      description: item.description,
      category: item.category,
      license: item.license,
      source: item.source,
      installed: Boolean(state.installed[item.id]),
      destination: state.installed[item.id]?.dest || null,
    })),
    installed: Object.values(state.installed),
  };
}

export function scanLocalSkills(home, sourceDir) {
  if (typeof sourceDir !== "string" || !sourceDir.trim()) throw new Error("请提供本机技能目录路径。");
  const root = path.resolve(sourceDir.trim());
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) throw new Error(`目录不存在：${root}`);
  const state = readState(home);
  const existing = existingSkillNames(home);
  const skills = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
    const dir = path.join(root, entry.name);
    const skillFile = path.join(dir, "SKILL.md");
    if (!fs.existsSync(skillFile)) continue;
    const info = frontmatter(skillFile);
    const name = info.name || entry.name;
    const id = `local:${name}`;
    const managed = state.installed[id];
    const conflict = existing.has(name) && !managed;
    skills.push({
      id,
      name,
      title: name,
      description: info.description.slice(0, 260),
      category: "local",
      license: "user-provided (verify before redistribution)",
      source: `local:${path.basename(root)}`,
      directory: entry.name,
      installed: Boolean(managed),
      conflict,
      conflictWith: conflict ? existing.get(name) : null,
    });
  }
  skills.sort((a, b) => a.name.localeCompare(b.name));
  return { root, sourceDir: root, skills, installed: Object.values(state.installed) };
}

function assertSkillName(name) {
  if (!SKILL_NAME_RE.test(name)) throw new Error(`技能名称不安全：${name}`);
}

export function installSkills(home, ids, { sourceDir = "" } = {}) {
  const requested = Array.isArray(ids) ? [...new Set(ids.filter((id) => typeof id === "string" && id))] : [];
  if (!requested.length) throw new Error("请选择至少一个技能。");
  const state = readState(home);
  const manifest = new Map(loadManifest().map((item) => [item.id, entryForManifest(item)]));
  let local = new Map();
  if (requested.some((id) => id.startsWith("local:"))) {
    const scanned = scanLocalSkills(home, sourceDir);
    local = new Map(scanned.skills.map((item) => [item.id, item]));
  }
  const existing = existingSkillNames(home);
  const installed = [];
  for (const id of requested) {
    const item = manifest.get(id) || local.get(id);
    if (!item) throw new Error(`未知技能：${id}`);
    assertSkillName(item.name);
    const source = id.startsWith("local:")
      ? path.join(local.get(id).sourceDir || sourceDir, local.get(id).directory)
      : item.sourceDir;
    if (!source || !fs.existsSync(path.join(source, "SKILL.md"))) {
      throw new Error(`技能源缺失：${id}`);
    }
    const stats = directoryStats(source);
    if (stats.files > 5000 || stats.bytes > 100 * 1024 * 1024) {
      throw new Error(`技能目录过大，已拒绝导入：${id}`);
    }
    const dest = path.join(skillsRoot(home), safeDirectoryName(item.name));
    const managed = state.installed[id];
    const owner = existing.get(item.name);
    if (fs.existsSync(dest) && (!managed || managed.dest !== dest)) {
      throw new Error(`目标技能已存在且不是由 Armor Forge 管理：${item.name}`);
    }
    if (owner && owner !== path.basename(dest) && !managed) {
      throw new Error(`同名技能已存在：${item.name}`);
    }
    if (managed && fs.existsSync(managed.dest) && managed.dest !== dest) {
      fs.rmSync(managed.dest, { recursive: true, force: true });
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (fs.existsSync(dest)) fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(source, dest, { recursive: true, force: false, errorOnExist: false, dereference: false });
    if (!fs.existsSync(path.join(dest, "LICENSE")) && fs.existsSync(path.join(path.dirname(source), "LICENSE"))) {
      fs.copyFileSync(path.join(path.dirname(source), "LICENSE"), path.join(dest, "LICENSE"));
    }
    state.installed[id] = {
      id,
      name: item.name,
      title: item.title || item.name,
      source: item.source || (id.startsWith("local:") ? "local" : ""),
      license: item.license || "MIT",
      dest,
      installedAt: new Date().toISOString(),
    };
    installed.push(state.installed[id]);
  }
  writeState(home, state);
  return { ok: true, installed, state: listLibrary(home) };
}

export function uninstallSkills(home, ids) {
  const requested = Array.isArray(ids) ? [...new Set(ids.filter((id) => typeof id === "string" && id))] : [];
  if (!requested.length) throw new Error("请选择至少一个技能。");
  const state = readState(home);
  const removed = [];
  for (const id of requested) {
    const record = state.installed[id];
    if (!record) continue;
    const dest = path.resolve(record.dest || "");
    const root = path.resolve(skillsRoot(home));
    if (!dest.startsWith(`${root}${path.sep}`)) throw new Error(`拒绝删除技能目录之外的路径：${record.dest}`);
    if (fs.existsSync(dest)) fs.rmSync(dest, { recursive: true, force: true });
    delete state.installed[id];
    removed.push(id);
  }
  writeState(home, state);
  return { ok: true, removed, state: listLibrary(home) };
}

export function skillStatus(home) {
  const library = listLibrary(home);
  return {
    ok: true,
    root: library.root,
    manifest: manifestPath(),
    installedCount: library.installed.length,
    libraryCount: library.skills.length,
    installed: library.installed,
    skills: library.skills,
  };
}

export { SKILL_NAME_RE };
