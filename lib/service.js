import { basename } from "node:path";
import { MODES } from "./modes.js";
import { PACKS, PACKS_BY_ID } from "./packs.js";
import { composePrompt } from "./prompt.js";
import {
  readSettings,
  readSettingsState,
  resetSettings,
  resolveHome,
  setPackEnabled,
  settingsPath,
  updateSettings,
} from "./settings.js";
import { detectDshVersion, getCompatibility } from "./compat.js";
import {
  applyPurgeHostCore,
  getPurgeHostStatus,
  getPurgePromptInfo,
  revertPurgeHostCore,
} from "./purge-core.js";
import { cleanupPojiaInjection, previewCleanup } from "./cleanup.js";
import {
  installSkills,
  listLibrary,
  scanLocalSkills,
  skillStatus,
  uninstallSkills,
} from "./skills.js";
import { PLUGIN_NAME, PLUGIN_VERSION } from "./version.js";
import { readApplied } from "./applied.js";

function profileName(env) {
  if (env && typeof env.DSH_PROFILE === "string" && env.DSH_PROFILE.trim()) {
    return env.DSH_PROFILE.trim();
  }
  if (env && typeof env.DSH_PROFILE_DIR === "string" && env.DSH_PROFILE_DIR.trim()) {
    return basename(env.DSH_PROFILE_DIR.trim()) || "unknown";
  }
  return "unknown";
}

export function createService({
  home = resolveHome(),
  env = process.env,
  pluginVersion = PLUGIN_VERSION,
} = {}) {
  const getSettings = () => readSettings(home);
  function getState() {
    const read = readSettingsState(home);
    const settings = read.settings;
    const version = detectDshVersion(env);
    const compatibility = getCompatibility(version);
    const composed = composePrompt(settings, { pluginVersion });
    const prompt = composed.text;
    const modes = MODES.map((mode) => ({
      id: mode.id,
      label: mode.label,
      description: mode.description,
      chars: mode.text.length,
      active: mode.id === settings.mode,
    }));
    const packs = PACKS.map((pack) => ({
      id: pack.id,
      label: pack.label,
      description: pack.description,
      tools: pack.tools,
      chars: pack.text.length,
      enabled: settings.packs.includes(pack.id),
    }));
    return {
      ok: true,
      plugin: {
        name: PLUGIN_NAME,
        displayName: { zh: "破甲工坊", en: "Armor Forge" },
        version: pluginVersion,
      },
      dsh: {
        version: version || null,
        profile: profileName(env),
        compatibility,
      },
      settings,
      modes,
      packs,
      prompt,
      meta: {
        promptChars: prompt.length,
        promptLimit: settings.maxPromptChars,
        enabledPacks: settings.packs.length,
        totalPacks: PACKS.length,
        includedPacks: composed.includedPacks,
        droppedPacks: composed.droppedPacks,
        truncated: composed.truncated,
        purgeCoreChars: composed.purgeCoreChars || 0,
        purgeCoreIncluded: composed.purgeCoreIncluded === true,
        purgeCore: getPurgePromptInfo(),
        settingsError: read.error || null,
        settingsFile: settingsPath(home),
        lastApplied: readApplied(home),
      },
    };
  }

  function applyPatch(patch) {
    updateSettings(home, patch);
    return getState();
  }

  function reset() {
    resetSettings(home);
    return getState();
  }

  function setPack(packId, enabled) {
    setPackEnabled(home, packId, enabled);
    return getState();
  }

  function getPlaybook(packId, locale = "zh") {
    const pack = PACKS_BY_ID[packId];
    if (!pack) throw new Error(`未知领域包：${packId}`);
    const label = locale === "en" ? pack.label.en : pack.label.zh;
    const description = locale === "en" ? pack.description.en : pack.description.zh;
    const tools = pack.tools.length ? pack.tools.join(", ") : "DSH 内置工具";
    return `# ${label} (${packId})\n\n${description}\n\n推荐调用工具：${tools}\n\n${pack.text}`;
  }

  function statusText() {
    const state = getState();
    const mode = state.modes.find((item) => item.id === state.settings.mode);
    const enabledPacks = state.packs.filter((pack) => pack.enabled).map((pack) => pack.id);
    const compat = state.dsh.compatibility;
    let installedSkills = 0;
    try {
      installedSkills = skillStatus(home).installedCount;
    } catch {
      // The status command should still work if the optional skill manifest is missing.
    }
    return [
      `Armor Forge (dsh-armor-forge) v${state.plugin.version}`,
      `状态：${state.settings.enabled ? "已开启" : "已停用"}`,
      `生效实证：${state.meta.lastApplied ? `最近注入 ${state.meta.lastApplied.at}（${state.meta.lastApplied.mode || "未知模式"}，${state.meta.lastApplied.chars ?? "?"} 字符）` : "暂无记录（还没有会话真正用过工坊）"}`,
      `模式：${mode ? `${mode.label.zh} (${mode.id})` : state.settings.mode}`,
      `领域包（${enabledPacks.length}/${state.packs.length}）：${enabledPacks.join(", ") || "无"}`,
      `提示词：${state.meta.promptChars}/${state.meta.promptLimit} 字符${state.settings.usePurgeCore ? `（含 Purge ${state.meta.purgeCore.version} 提示词 ${state.meta.purgeCoreChars} 字符）` : "（未使用 Purge 提示词）"}`,
      `拒答自动重试：${state.settings.autoRetry ? `开（Purge 内核，最多 ${state.settings.retryMax} 次）` : "关"}`,
      `自动续写：${state.settings.autoContinue ? `开（最多 ${state.settings.continueMax} 次）` : "关"}`,
      `技能库：${installedSkills} 个技能已安装（默认不影响提示词）`,
      `DSH：${state.dsh.version || "未知"}（${compat.message}）`,
      `配置文件：${state.meta.settingsFile}`,
    ].join("\n");
  }

  async function getPurgeStatus() {
    return getPurgeHostStatus();
  }

  async function purgeAction(action) {
    if (action === "status") return getPurgeHostStatus();
    if (action === "apply") return applyPurgeHostCore();
    if (action === "revert") return revertPurgeHostCore();
    throw new Error(`未知 Purge 宿主操作：${String(action)}`);
  }

  function getSkillsState() {
    return skillStatus(home);
  }

  function skillsAction(action, payload = {}) {
    if (action === "status") return skillStatus(home);
    if (action === "download" || action === "library") return listLibrary(home);
    if (action === "install") return installSkills(home, payload.ids);
    if (action === "uninstall") return uninstallSkills(home, payload.ids);
    if (action === "scan_local") return scanLocalSkills(home, payload.sourceDir);
    if (action === "install_local") {
      return installSkills(home, payload.ids, { sourceDir: payload.sourceDir });
    }
    throw new Error(`未知技能库操作：${String(action)}`);
  }

  function getCleanupStatus() {
    const preview = previewCleanup(home);
    return {
      ok: true,
      home: preview.home,
      changed: preview.changed,
      files: preview.files,
      json: preview.json,
      fileCleaned: preview.fileCleaned,
      message: preview.changed
        ? "检测到可清理的 POJIA/AI-PROMPT 注入块。"
        : "没有发现 POJIA/AI-PROMPT 注入块。",
    };
  }

  function cleanupAction(action) {
    if (action === "status") return getCleanupStatus();
    if (action === "apply") return cleanupPojiaInjection(home);
    throw new Error(`未知清理操作：${String(action)}`);
  }

  return {
    getSettings,
    getState,
    applyPatch,
    reset,
    setPack,
    getPlaybook,
    statusText,
    getPurgeStatus,
    purgeAction,
    getSkillsState,
    skillsAction,
    getCleanupStatus,
    cleanupAction,
  };
}
