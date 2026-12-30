import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { resolveHome } from "./settings.js";

// "Proof of application": every time the host actually pulls the forge's
// system-prompt section for a session, recordApplied() leaves a small
// receipt on disk. The panel reads it back (readApplied) and shows a
// traffic-light banner, so "is the forge really in effect?" is answered
// by evidence instead of by the enabled switch alone.
//
// Writes are throttled per home: the host may rebuild prompts on every
// model step, and the receipt only needs to prove recent application.
const MIN_WRITE_INTERVAL_MS = 30_000;
const lastWriteByHome = new Map();

export function appliedPath(home = resolveHome()) {
  return join(home, "armor-forge", "last-applied.json");
}

export function recordApplied(home, info = {}, now = new Date()) {
  try {
    const at = now instanceof Date ? now : new Date(now);
    if (Number.isNaN(at.getTime())) return false;
    const path = appliedPath(home);
    const last = lastWriteByHome.get(path) || 0;
    if (at.getTime() - last < MIN_WRITE_INTERVAL_MS) return false;
    const record = {
      at: at.toISOString(),
      mode: typeof info.mode === "string" ? info.mode : null,
      packs: Number.isFinite(info.packs) ? info.packs : null,
      chars: Number.isFinite(info.chars) ? info.chars : null,
      pluginVersion: typeof info.pluginVersion === "string" ? info.pluginVersion : null,
    };
    mkdirSync(dirname(path), { recursive: true });
    const tmp = `${path}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(record, null, 2)}\n`, "utf8");
    renameSync(tmp, path);
    lastWriteByHome.set(path, at.getTime());
    return true;
  } catch {
    // Recording the receipt must never break prompt assembly.
    return false;
  }
}

export function readApplied(home = resolveHome()) {
  try {
    const path = appliedPath(home);
    if (!existsSync(path)) return null;
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    if (!parsed || typeof parsed !== "object" || typeof parsed.at !== "string") return null;
    if (Number.isNaN(Date.parse(parsed.at))) return null;
    return {
      at: parsed.at,
      mode: typeof parsed.mode === "string" ? parsed.mode : null,
      packs: Number.isFinite(parsed.packs) ? parsed.packs : null,
      chars: Number.isFinite(parsed.chars) ? parsed.chars : null,
      pluginVersion: typeof parsed.pluginVersion === "string" ? parsed.pluginVersion : null,
    };
  } catch {
    return null;
  }
}
