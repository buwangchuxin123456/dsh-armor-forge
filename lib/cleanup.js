import fs from "node:fs";
import path from "node:path";

const BLOCK_RE = /<!--\s*AI-PROMPT-START\s*-->[\s\S]*?<!--\s*AI-PROMPT-END\s*-->/g;
const FILES = ["AGENTS.md", "prompt-inject.md"];
const JSON_FILE = "dsh-prompt-inject.json";

function readText(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (error) {
    if (error && error.code === "ENOENT") return null;
    throw error;
  }
}

function analyzeText(file, text) {
  if (text === null) {
    return { path: file, exists: false, blocks: 0, charsRemoved: 0, changed: false };
  }
  let blocks = 0;
  let charsRemoved = 0;
  const cleaned = text.replace(BLOCK_RE, (block) => {
    blocks += 1;
    charsRemoved += block.length;
    return "";
  });
  return {
    path: file,
    exists: true,
    blocks,
    charsRemoved,
    changed: blocks > 0,
    cleaned,
  };
}

function analyzeJson(file) {
  const text = readText(file);
  if (text === null) {
    return { path: file, exists: false, changed: false, templatesRemoved: 0 };
  }
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { path: file, exists: true, changed: false, error: "文件不是 JSON 对象" };
    }
    const templates = Array.isArray(data.templates) ? data.templates : [];
    const kept = templates.filter((item) => !(item && typeof item === "object" && item.id === "pojia-default"));
    const removed = templates.length - kept.length;
    let changed = removed > 0;
    const next = { ...data, templates: kept };
    if (data.defaultTemplate === "pojia-default") {
      if (kept.length) next.defaultTemplate = kept[0].id;
      else delete next.defaultTemplate;
      changed = true;
    }
    return { path: file, exists: true, changed, templatesRemoved: removed, data: next };
  } catch (error) {
    return { path: file, exists: true, changed: false, error: `JSON 无法解析：${error.message}` };
  }
}

function writeReplacing(file, text) {
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, text, "utf8");
  try {
    fs.renameSync(temp, file);
  } catch {
    // DSH may keep prompt-inject.md open on Windows; fall back to an
    // in-place write rather than losing the cleanup or the backup.
    try {
      fs.writeFileSync(file, text, "utf8");
    } finally {
      try {
        fs.unlinkSync(temp);
      } catch {
        // Best-effort temp cleanup.
      }
    }
  }
}

export function previewCleanup(home) {
  const files = FILES.map((name) => {
    const file = path.join(home, name);
    return analyzeText(file, readText(file));
  });
  const json = analyzeJson(path.join(home, JSON_FILE));
  const changed = files.some((item) => item.changed) || json.changed;
  return {
    ok: true,
    home,
    changed,
    files: files.map(({ cleaned: _cleaned, ...rest }) => rest),
    json: {
      path: json.path,
      exists: json.exists,
      changed: json.changed,
      templatesRemoved: json.templatesRemoved || 0,
      error: json.error || null,
    },
    jsonData: json.data,
    fileCleaned: files.map((item) => ({ path: item.path, cleaned: item.cleaned, changed: item.changed })),
  };
}

export function cleanupPojiaInjection(home) {
  const preview = previewCleanup(home);
  if (!preview.changed) {
    return {
      ok: true,
      changed: false,
      backupDir: null,
      message: "没有发现 POJIA/AI-PROMPT 注入块。",
      files: preview.files,
      json: preview.json,
    };
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(home, "armor-forge", "backups", `cleanup-${stamp}`);
  fs.mkdirSync(backupDir, { recursive: true });
  const backups = [];
  const errors = [];
  for (const entry of preview.fileCleaned) {
    if (typeof entry.cleaned !== "string" || !entry.changed) continue;
    const backup = path.join(backupDir, path.basename(entry.path));
    fs.copyFileSync(entry.path, backup);
    backups.push({ source: entry.path, backup });
    try {
      writeReplacing(entry.path, entry.cleaned);
    } catch (error) {
      errors.push({ path: entry.path, error: error.message });
    }
  }
  if (preview.json.changed) {
    const jsonPath = preview.json.path;
    const backup = path.join(backupDir, path.basename(jsonPath));
    fs.copyFileSync(jsonPath, backup);
    backups.push({ source: jsonPath, backup });
    try {
      writeReplacing(jsonPath, `${JSON.stringify(preview.jsonData, null, 2)}\n`);
    } catch (error) {
      errors.push({ path: jsonPath, error: error.message });
    }
  }
  return {
    ok: errors.length === 0,
    changed: errors.length === 0 ? true : backups.length > 0,
    backupDir,
    backups,
    errors,
    files: preview.files,
    json: preview.json,
    message: errors.length
      ? `清理未完成：${errors.map((item) => `${item.path}: ${item.error}`).join("; ")}`
      : "已只移除 AI-PROMPT 标记块和 pojia-default 模板；原文件已备份。",
  };
}
