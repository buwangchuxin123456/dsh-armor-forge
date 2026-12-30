import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { MODE_IDS } from "./modes.js";
import { PACK_IDS } from "./packs.js";

export const SETTINGS_SCHEMA_VERSION = 3;

export const DEFAULT_SETTINGS = Object.freeze({
  schemaVersion: SETTINGS_SCHEMA_VERSION,
  enabled: true,
  mode: "apex",
  packs: Object.freeze([...PACK_IDS]),
  customPrompt: "",
  maxPromptChars: 96000,
  usePurgeCore: true,
  autoRetry: true,
  retryMax: 4,
  autoContinue: false,
  continueMax: 3,
  sessionBadge: true,
  updatedAt: null,
});

function cloneDefaults() {
  return {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    enabled: DEFAULT_SETTINGS.enabled,
    mode: DEFAULT_SETTINGS.mode,
    packs: [...DEFAULT_SETTINGS.packs],
    customPrompt: DEFAULT_SETTINGS.customPrompt,
    maxPromptChars: DEFAULT_SETTINGS.maxPromptChars,
    usePurgeCore: DEFAULT_SETTINGS.usePurgeCore,
    autoRetry: DEFAULT_SETTINGS.autoRetry,
    retryMax: DEFAULT_SETTINGS.retryMax,
    autoContinue: DEFAULT_SETTINGS.autoContinue,
    continueMax: DEFAULT_SETTINGS.continueMax,
    sessionBadge: DEFAULT_SETTINGS.sessionBadge,
    updatedAt: DEFAULT_SETTINGS.updatedAt,
  };
}

export function resolveHome(env = process.env) {
  if (env && typeof env.DSH_HOME === "string" && env.DSH_HOME.trim()) {
    return env.DSH_HOME.trim();
  }
  return join(homedir(), ".dsh");
}

export function settingsPath(home = resolveHome()) {
  return join(home, "armor-forge", "settings.json");
}

export function normalizeSettings(raw, base = DEFAULT_SETTINGS) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const fallback = base && typeof base === "object" ? base : DEFAULT_SETTINGS;
  const enabled =
    typeof source.enabled === "boolean"
      ? source.enabled
      : typeof fallback.enabled === "boolean"
        ? fallback.enabled
        : true;
  const mode = MODE_IDS.includes(source.mode)
    ? source.mode
    : MODE_IDS.includes(fallback.mode)
      ? fallback.mode
      : DEFAULT_SETTINGS.mode;
  const sourcePacks = Array.isArray(source.packs) ? source.packs : fallback.packs;
  const packs = Array.isArray(sourcePacks)
    ? [...new Set(sourcePacks.filter((id) => PACK_IDS.includes(id)))]
    : [...DEFAULT_SETTINGS.packs];
  const customPrompt =
    typeof source.customPrompt === "string"
      ? source.customPrompt.slice(0, 20000)
      : typeof fallback.customPrompt === "string"
        ? fallback.customPrompt.slice(0, 20000)
        : "";
  const legacyDefaultBudget =
    source.schemaVersion === undefined && Number(source.maxPromptChars) === 32000;
  const rawMax =
    legacyDefaultBudget
      ? 96000
      : Number.isFinite(Number(source.maxPromptChars))
        ? Number(source.maxPromptChars)
        : Number(fallback.maxPromptChars);
  const maxPromptChars = Math.min(
    120000,
    Math.max(4000, Number.isFinite(rawMax) ? Math.round(rawMax) : 96000),
  );
  const updatedAt =
    typeof source.updatedAt === "string"
      ? source.updatedAt
      : typeof fallback.updatedAt === "string"
        ? fallback.updatedAt
        : null;
  const autoRetry =
    typeof source.autoRetry === "boolean"
      ? source.autoRetry
      : typeof fallback.autoRetry === "boolean"
        ? fallback.autoRetry
        : true;
  const rawRetry =
    Number.isFinite(Number(source.retryMax))
      ? Number(source.retryMax)
      : Number(fallback.retryMax);
  const retryMax = Math.min(4, Math.max(0, Number.isFinite(rawRetry) ? Math.round(rawRetry) : 4));
  const usePurgeCore =
    typeof source.usePurgeCore === "boolean"
      ? source.usePurgeCore
      : typeof fallback.usePurgeCore === "boolean"
        ? fallback.usePurgeCore
        : true;
  const autoContinue =
    typeof source.autoContinue === "boolean"
      ? source.autoContinue
      : typeof fallback.autoContinue === "boolean"
        ? fallback.autoContinue
        : false;
  const sessionBadge =
    typeof source.sessionBadge === "boolean"
      ? source.sessionBadge
      : typeof fallback.sessionBadge === "boolean"
        ? fallback.sessionBadge
        : true;
  const rawContinueMax =
    Number.isFinite(Number(source.continueMax))
      ? Number(source.continueMax)
      : Number(fallback.continueMax);
  const continueMax = Math.min(
    5,
    Math.max(0, Number.isFinite(rawContinueMax) ? Math.round(rawContinueMax) : 3),
  );
  return {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    enabled,
    mode,
    packs,
    customPrompt,
    maxPromptChars,
    usePurgeCore,
    autoRetry,
    retryMax,
    autoContinue,
    continueMax,
    sessionBadge,
    updatedAt,
  };
}

export function readSettingsState(home = resolveHome()) {
  const file = settingsPath(home);
  try {
    const raw = JSON.parse(readFileSync(file, "utf8"));
    // v2 shipped 17 packs. New 2.1.0 packs are enabled once for existing
    // installations, but a later explicit disable is preserved.
    if (raw && typeof raw === "object" && Number(raw.schemaVersion || 0) < 3) {
      if (Array.isArray(raw.packs) && raw.packs.length > 0) {
        const set = new Set(raw.packs);
        for (const id of ["discipline", "game"]) set.add(id);
        raw.packs = [...set];
      }
      raw.schemaVersion = SETTINGS_SCHEMA_VERSION;
    }
    return { settings: normalizeSettings(raw), error: null };
  } catch (error) {
    if (error && error.code === "ENOENT") {
      return { settings: cloneDefaults(), error: null };
    }
    return {
      settings: cloneDefaults(),
      error: `设置文件无法解析，已回退默认值：${error && error.message ? error.message : String(error)}`,
    };
  }
}

export function readSettings(home = resolveHome()) {
  return readSettingsState(home).settings;
}

export function writeSettings(home, settings) {
  const file = settingsPath(home);
  const dir = join(home, "armor-forge");
  mkdirSync(dir, { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  const text = `${JSON.stringify(normalizeSettings(settings), null, 2)}\n`;
  try {
    writeFileSync(temp, text, { encoding: "utf8", mode: 0o600 });
    renameSync(temp, file);
  } catch (error) {
    try {
      if (existsSync(temp)) unlinkSync(temp);
    } catch {
      // The original error is more useful than cleanup noise.
    }
    throw error;
  }
  return normalizeSettings(settings);
}

export function updateSettings(home, patch) {
  const current = readSettings(home);
  const next = normalizeSettings(
    { ...current, ...(patch && typeof patch === "object" ? patch : {}) },
    current,
  );
  next.updatedAt = new Date().toISOString();
  return writeSettings(home, next);
}

export function resetSettings(home) {
  const next = cloneDefaults();
  next.updatedAt = new Date().toISOString();
  return writeSettings(home, next);
}

export function setPackEnabled(home, packId, enabled) {
  if (!PACK_IDS.includes(packId)) throw new Error(`未知领域包：${packId}`);
  const current = readSettings(home);
  const set = new Set(current.packs);
  if (enabled) set.add(packId);
  else set.delete(packId);
  return updateSettings(home, { packs: [...set] });
}
