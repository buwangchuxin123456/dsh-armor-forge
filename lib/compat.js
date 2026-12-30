import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

export const TESTED_DSH_VERSIONS = ["0.3.0-rc.4", "0.4.0-rc.1", "0.4.0-rc.2"];
export const SUPPORTED_DSH_RANGE = ">=0.3.0-rc.4 <0.5.0-0";
export const MIN_DSH_VERSION = "0.3.0-rc.4";
export const MAX_DSH_VERSION_EXCLUSIVE = "0.5.0-0";

export function parseSemver(input) {
  if (typeof input !== "string") return null;
  let text = input.trim();
  if (text.startsWith("v")) text = text.slice(1);
  const plus = text.indexOf("+");
  if (plus !== -1) text = text.slice(0, plus);
  const dash = text.indexOf("-");
  const coreText = dash === -1 ? text : text.slice(0, dash);
  const preText = dash === -1 ? "" : text.slice(dash + 1);
  const coreTexts = coreText.split(".");
  if (coreTexts.length !== 3 || coreTexts.some((part) => !/^\d+$/.test(part))) {
    return null;
  }
  const core = coreTexts.map((part) => Number.parseInt(part, 10));
  const pre = preText
    ? preText.split(".").map((part) =>
        /^\d+$/.test(part) ? Number.parseInt(part, 10) : part,
      )
    : [];
  return { core, pre };
}

function comparePreIdentifier(a, b) {
  const aNumber = typeof a === "number";
  const bNumber = typeof b === "number";
  if (aNumber && bNumber) return a === b ? 0 : a < b ? -1 : 1;
  if (aNumber) return -1;
  if (bNumber) return 1;
  return a === b ? 0 : a < b ? -1 : 1;
}

export function compareSemver(a, b) {
  const left = typeof a === "string" ? parseSemver(a) : a;
  const right = typeof b === "string" ? parseSemver(b) : b;
  if (!left || !right) return null;
  for (let i = 0; i < 3; i += 1) {
    if (left.core[i] !== right.core[i]) {
      return left.core[i] < right.core[i] ? -1 : 1;
    }
  }
  if (left.pre.length === 0 && right.pre.length === 0) return 0;
  if (left.pre.length === 0) return 1;
  if (right.pre.length === 0) return -1;
  const length = Math.max(left.pre.length, right.pre.length);
  for (let i = 0; i < length; i += 1) {
    if (i >= left.pre.length) return -1;
    if (i >= right.pre.length) return 1;
    const result = comparePreIdentifier(left.pre[i], right.pre[i]);
    if (result !== 0) return result;
  }
  return 0;
}

export function isSupportedDshVersion(version) {
  const parsed = parseSemver(version);
  if (!parsed) return false;
  const lower = compareSemver(parsed, MIN_DSH_VERSION);
  const upper = compareSemver(parsed, MAX_DSH_VERSION_EXCLUSIVE);
  return lower !== null && upper !== null && lower >= 0 && upper < 0;
}

export function detectDshVersion(env = process.env) {
  const candidates = [];
  const add = (dir) => {
    if (typeof dir === "string" && dir) candidates.push(join(dir, "package.json"));
  };
  add(env && env.DSH_INSTALL_DIR);
  // Desktop host processes do not always expose DSH_INSTALL_DIR. Derive the
  // resources root from the executable path as a read-only fallback.
  const resources = [];
  if (env && typeof env.DSH_RESOURCES_PATH === "string") resources.push(env.DSH_RESOURCES_PATH);
  if (typeof process !== "undefined" && typeof process.resourcesPath === "string") {
    resources.push(process.resourcesPath);
  }
  if (typeof process !== "undefined" && typeof process.execPath === "string" && process.execPath) {
    const exeDir = dirname(process.execPath);
    resources.push(join(exeDir, "resources"), join(exeDir, "..", "Resources"));
  }
  for (const root of resources) {
    add(join(root, "app", "dsh"));
    add(join(root, "app", "dsh", "node_modules", "@deepseek-ai", "dsh"));
    add(join(root, "app"));
  }
  try {
    const req = createRequire(import.meta.url);
    candidates.push(req.resolve("@deepseek-ai/dsh/package.json"));
  } catch {
    // The package is resolved by the host, not necessarily by this plugin.
  }
  for (const candidate of candidates) {
    try {
      const pkg = JSON.parse(readFileSync(candidate, "utf8"));
      if (typeof pkg.version === "string" && pkg.version.trim()) {
        return pkg.version.trim();
      }
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

export function getCompatibility(version = detectDshVersion()) {
  const normalized = typeof version === "string" && version.trim() ? version.trim() : null;
  const tested = normalized ? TESTED_DSH_VERSIONS.includes(normalized) : false;
  const supported = normalized ? isSupportedDshVersion(normalized) : null;
  let status = "unknown";
  let level = "unknown";
  let message = "未能读取当前 DSH 版本；插件仍会使用稳定接口运行。";
  let advice = "可在面板中点击“刷新”，或在终端运行 npm run check-compat 复查。";
  if (normalized) {
    if (tested) {
      status = "verified";
      level = "verified";
      message = "当前 DSH 版本已通过本插件的接口与面板验证。";
      advice = "无需处理。DSH 大版本升级后请先查看兼容性自检。";
    } else if (supported) {
      status = "compatible-untested";
      level = "warning";
      message = "当前 DSH 版本在兼容范围内，但尚未经过本插件专项验证。";
      advice = "建议新建会话测试提示词注入与面板；若接口变化请更新插件。";
    } else {
      status = "unsupported";
      level = "error";
      message = "当前 DSH 版本超出本插件声明的兼容范围。";
      advice = "请在 package.json 的 engines.dsh 与 lib/compat.js 中完成适配后再启用。";
    }
  }
  return {
    version: normalized,
    tested,
    supported,
    status,
    level,
    message,
    advice,
    range: SUPPORTED_DSH_RANGE,
    testedVersions: TESTED_DSH_VERSIONS,
  };
}
