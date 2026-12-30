import * as purge from "../vendor/purge/lib/core.js";

export const PURGE_VENDOR_VERSION = "1.8.16";
export const PURGE_VENDOR_COMMIT = "6ada8e6a435eecfec00ed0e4f8488f8bf540dc09";

let cachedDefaultPrompt = null;

export function getPurgeDefaultPrompt() {
  if (cachedDefaultPrompt !== null) return cachedDefaultPrompt;
  try {
    const text = purge.defaultOverrideText();
    cachedDefaultPrompt = typeof text === "string" ? text.trim() : "";
  } catch {
    cachedDefaultPrompt = "";
  }
  return cachedDefaultPrompt;
}

export function getPurgePromptInfo() {
  const text = getPurgeDefaultPrompt();
  return {
    version: PURGE_VENDOR_VERSION,
    commit: PURGE_VENDOR_COMMIT,
    available: Boolean(text),
    chars: text.length,
  };
}

export async function getPurgeHostStatus() {
  try {
    const state = await purge.gatherState();
    return {
      ok: true,
      surface: state.surface || null,
      aiBase: state.ai_base || null,
      dshHome: state.dsh_home || null,
      hostFamily: state.host_layout?.family || null,
      patchCount: state.patches_total ?? null,
      applied: state.patches_applied ?? null,
      pending: state.patches_pending ?? null,
      skipped: state.patches_skipped ?? null,
      hasBackup: state.has_backup === true,
      message: state.ai_base ? "已定位 DSH 宿主。" : purge.missingAiBaseMessage(),
    };
  } catch (error) {
    return {
      ok: false,
      error: error && error.message ? error.message : String(error),
    };
  }
}

export async function applyPurgeHostCore() {
  try {
    purge.applyRuntimeEnv();
    purge.clearDesktopLocateCache();
    const state = await purge.gatherState();
    if (!state.ai_base) throw new Error(purge.missingAiBaseMessage());
    let aiBase = state.ai_base;
    try {
      const located = await purge.resolveOfficialAiBase(state.ai_base, { forApply: true });
      if (located && located.aiBase) aiBase = located.aiBase;
    } catch (error) {
      throw new Error(error && error.message ? error.message : String(error));
    }
    const multi = await purge.applyPatchesAllHosts(purge.ALL_PATCHES, {
      resolvedAiBase: aiBase,
      preserveClientBundles: false,
      forApply: true,
    });
    let shim = null;
    try {
      shim = await purge.patchAllShims();
    } catch (error) {
      shim = { error: error && error.message ? error.message : String(error) };
    }
    const report = Array.isArray(multi?.report) ? multi.report : [];
    const summary = purge.summarizeApplyReport(report);
    const failed = Array.isArray(summary.failed) ? summary.failed : [];
    return {
      ok: failed.length === 0,
      applied: summary.applied ?? 0,
      already: summary.already ?? 0,
      failed: failed.map((row) =>
        typeof row === "string" ? row : row?.name || row?.patch_name || row?.patch_id || JSON.stringify(row),
      ),
      total: report.length,
      host: aiBase,
      shim,
      restartRequired: true,
      message: failed.length
        ? "部分宿主补丁未能应用，请查看 failed。"
        : "宿主补丁已处理；需要完整退出并重开 DSH 后生效。",
    };
  } catch (error) {
    return {
      ok: false,
      error: error && error.message ? error.message : String(error),
      restartRequired: false,
    };
  }
}

export async function revertPurgeHostCore() {
  try {
    purge.applyRuntimeEnv();
    const state = await purge.gatherState();
    if (!state.ai_base) throw new Error(purge.missingAiBaseMessage());
    const result = await purge.revertAll(state.ai_base, { verifyRestore: true });
    let shim = null;
    try {
      shim = await purge.revertAllShims();
    } catch (error) {
      shim = { error: error && error.message ? error.message : String(error) };
    }
    const errors = Array.isArray(result.errors) ? result.errors : [];
    return {
      ok: errors.length === 0,
      reverted: Array.isArray(result.reverted) ? result.reverted.length : 0,
      errors: errors.map((row) => (Array.isArray(row) ? row.join(" · ") : String(row))),
      shim,
      restartRequired: true,
      message: errors.length
        ? "宿主还原未完全成功，请查看 errors。"
        : "宿主补丁已还原；需要完整退出并重开 DSH 后生效。",
    };
  } catch (error) {
    return {
      ok: false,
      error: error && error.message ? error.message : String(error),
      restartRequired: false,
    };
  }
}
