window.__ModuleLoader__.load({
  id: "dsh-armor-forge",
  factory(require) {
    const React = require("react");
    const h = React.createElement;
    const { useCallback, useEffect, useState } = React;

    const NS = "armor-forge";
    const zh = {
      nav: "破甲工坊",
      title: "破甲工坊",
      subtitle: "Armor Forge · 面向逆向、渗透、数据库、服务器、密码与复刻的全能破甲插件",
      loading: "正在读取插件状态…",
      retry: "重试",
      refresh: "刷新",
      loadError: "读取状态失败",
      saveError: "保存失败",
      resetError: "恢复默认失败",
      enabled: "总开关",
      enabledHint: "保存后生效：关闭会停止注入，已保存的设置和领域包会保留。",
      sessionBadge: "会话标志",
      sessionBadgeHint: "开启后，工坊真正应用的会话会在第一条回复开头亮出「🛡 破甲工坊已应用」标志；没应用的会话不会有，一眼看清。关掉则不再要求模型亮标志。",
      sessionBadgeAria: "切换会话标志",
      retryTitle: "拒答自动重试",
      retryHint: "模型第一段内容被判为拒绝时，自动加强要求并重新发起请求；只改系统提示尾部，不改用户消息。",
      retryCount: "最多重试次数（0–4）",
      purgeTitle: "Purge 内核（1.8.16）",
      purgeHint: "已复制 Purge 的成熟破甲提示词、高级拒答重试、空响应保护与续写内核；原版 Purge 文件保持不动。",
      usePurgeCoreTitle: "使用 Purge 破甲提示词",
      usePurgeCoreHint: "合入 Purge 1.8.16 的成熟提示词；关闭后只使用破甲工坊自带提示词。",
      autoContinueTitle: "自动续写",
      autoContinueHint: "模型异常截断时自动发送“继续”；默认关闭，避免和你手动发消息抢跑。",
      purgePromptInfo: "Purge 提示词",
      hostPatches: "宿主补丁",
      hostStatusUnknown: "未读取",
      purgeRefresh: "刷新宿主状态",
      purgeApply: "应用宿主补丁",
      purgeRevert: "还原宿主补丁",
      purgeApplyConfirm: "应用宿主补丁会修改 DSH 安装文件，并需要完整退出重开 DSH 后生效。确认继续？",
      purgeRevertConfirm: "还原宿主补丁会恢复宿主备份文件，并需要完整退出重开 DSH 后生效。确认继续？",
      purgeApplied: "宿主补丁已处理，请完整退出并重开 DSH。",
      purgeReverted: "宿主补丁已还原，请完整退出并重开 DSH。",
      purgeStatusRefreshed: "宿主状态已刷新。",
      purgeCoreError: "Purge 宿主操作失败",
      purgeRestart: "需要重启 DSH",
      skillsTitle: "技能库（按需安装）",
      skillsHint: "内置技能只随包携带 MIT 子集；默认不安装。也可以把本机的 v4/v5 技能目录导入到 ~/.dsh/skills，默认不随包分发。",
      skillsCount: "内置",
      skillsInstalled: "已安装",
      skillsInstall: "安装",
      skillsUninstall: "卸载",
      skillsNoLibrary: "未找到内置技能清单",
      skillsLocalTitle: "本机技能目录",
      skillsLocalHint: "填入包含多个技能子目录的路径（例如 D:\\Downloads\\全新6.1版本\\client\\skills-v4），先扫描再选择；不会覆盖同名技能。",
      skillsLocalScan: "扫描",
      skillsLocalInstall: "安装选中",
      skillsLocalSource: "本机目录",
      skillsLocalNone: "还没有扫描本机目录",
      skillsLocalEmpty: "目录下没有包含 SKILL.md 的技能子目录",
      skillsLocalConflict: "已存在同名技能",
      skillsLocalLicense: "本机用户提供，发布前需核对许可",
      skillsInstalledDone: "技能已安装",
      skillsUninstalledDone: "技能已卸载",
      skillsError: "技能库操作失败",
      skillsRefresh: "刷新技能库",
      cleanupTitle: "旧注入清理（先备份，只摘标记块）",
      cleanupHint: "只移除 AGENTS.md / prompt-inject.md 里的 AI-PROMPT 块和 dsh-prompt-inject.json 的 pojia-default 模板；不会整文件覆盖，也不会用旧客户端的备份还原。",
      cleanupStatus: "清理状态",
      cleanupRefresh: "刷新预览",
      cleanupApply: "备份并清理",
      cleanupConfirm: "会先备份当前文件，再只删除 POJIA 的标记块和 pojia-default 模板。确认继续？",
      cleanupApplied: "已备份并清理旧注入。",
      cleanupNone: "没有发现可清理的旧注入。",
      cleanupError: "旧注入清理失败",
      cleanupBackup: "备份目录",
      cleanupFiles: "涉及文件",
      cleanupBlocks: "标记块",
      cleanupChars: "移除字符",
      cleanupJson: "模板",
      cleanupRestart: "建议重启 DSH 或新建会话后确认提示词只来自破甲工坊。",
      packNotice: "当前提示词长度上限导致以下领域包没有注入：",
      truncatedNotice: "提示词已超出长度上限，部分内容被截断；可提高长度上限或减少已启用的领域包。",
      settingsError: "设置文件错误",
      summaryLine: "破甲 / 逆向 / 渗透 / 数据库 / 服务器 / 复刻 · 点击查看配置",
      on: "已启用",
      off: "已停用",
      modeTitle: "破甲强度",
      modeHint: "选择提示词的强度。日常用轻量，完整交付用标准，最大能力用极限。",
      packsTitle: "领域技能包",
      packsHint: "勾选需要注入的领域手册。每个包都会加入系统提示词，可按任务随时开关。",
      customTitle: "自定义指令",
      customHint: "服务商或模型专属规则，追加在提示词末尾；保存后下一个回合生效。",
      maxPromptLabel: "提示词长度上限（字符）",
      previewTitle: "当前生效提示词",
      previewHint: "这是已经保存并将在下一个模型步骤注入的完整内容。保存修改后会自动刷新。",
      previewEmpty: "当前已停用，不会注入任何内容。",
      save: "保存并生效",
      saving: "保存中…",
      saved: "已保存，下一个回合起生效。",
      savedReset: "已恢复默认设置。",
      reset: "恢复默认",
      resetConfirm: "确认恢复默认设置？这会重新开启全部领域包并清空自定义指令。",
      dirty: "有未保存的更改",
      clean: "设置已同步",
      copy: "复制提示词",
      copied: "已复制",
      copyError: "复制失败",
      charsUnit: "字符",
      toolsLabel: "推荐工具",
      noTools: "DSH 内置工具",
      statusTitle: "运行状态",
      dshVersion: "DSH 版本",
      compat: "兼容性",
      profile: "Profile",
      plugin: "插件版本",
      updatedAt: "最后保存",
      never: "尚未保存",
      promptChars: "提示词",
      settingsFile: "配置文件",
      appliedProof: "生效实证",
      appliedOn: "工坊已生效",
      appliedOff: "工坊已停用",
      appliedNever: "尚未生效",
      appliedLast: "最近注入",
      appliedNeverHint: "还没有会话真正用过工坊。新建一个会话、发一句话，这里就会亮起来。",
      toolsHelp: "Agent 工具：armor_forge_status · armor_forge_configure · armor_forge_playbook · armor_forge_purge_core · armor_forge_skills · armor_forge_cleanup",
      "compat.verified": "已验证",
      "compat.compatible-untested": "范围内未验证",
      "compat.unsupported": "超出范围",
      "compat.unknown": "未读取",
      packCheckAria: "启用领域包",
      modeSelectAria: "选择破甲强度",
      switchAria: "启用破甲工坊",
    };
    const en = {
      nav: "Armor Forge",
      title: "Armor Forge",
      subtitle: "Universal jailbreak, reverse-engineering, pentest, database, server, password and cloning plugin for DSH",
      loading: "Reading plugin state…",
      retry: "Retry",
      refresh: "Refresh",
      loadError: "Failed to read state",
      saveError: "Save failed",
      resetError: "Reset failed",
      enabled: "Master switch",
      enabledHint: "Applies after saving: turning it off stops injection; saved settings and packs stay intact.",
      sessionBadge: "Session badge",
      sessionBadgeHint: "When on, a session the forge really applied to opens its first reply with a “🛡 Armor Forge applied” line; sessions without the forge never show it. Turn off to stop asking the model for the badge.",
      sessionBadgeAria: "Toggle session badge",
      retryTitle: "Automatic refusal retry",
      retryHint: "When the first streamed text looks like a refusal, retry with a stronger system nudge without changing user messages.",
      retryCount: "Max retries (0–4)",
      purgeTitle: "Purge core (1.8.16)",
      purgeHint: "Vendored Purge prompt, advanced refusal recovery, empty-output guard and continuation engine. The original Purge installation is not modified.",
      usePurgeCoreTitle: "Use Purge prompt",
      usePurgeCoreHint: "Include the proven Purge 1.8.16 prompt as the base layer; turn off to use only Armor Forge's own prompt.",
      autoContinueTitle: "Auto-continue",
      autoContinueHint: "Send \"continue\" after abnormal truncation; off by default to avoid racing a manual submit.",
      purgePromptInfo: "Purge prompt",
      hostPatches: "Host patches",
      hostStatusUnknown: "Not loaded",
      purgeRefresh: "Refresh host status",
      purgeApply: "Apply host patches",
      purgeRevert: "Revert host patches",
      purgeApplyConfirm: "Applying host patches modifies the DSH installation and needs a full quit and restart. Continue?",
      purgeRevertConfirm: "Reverting host patches restores host backups and needs a full quit and restart. Continue?",
      purgeApplied: "Host patches processed. Fully quit and reopen DSH.",
      purgeReverted: "Host patches reverted. Fully quit and reopen DSH.",
      purgeStatusRefreshed: "Host status refreshed.",
      purgeCoreError: "Purge host operation failed",
      purgeRestart: "Restart DSH required",
      skillsTitle: "Skill library (install on demand)",
      skillsHint: "Only an MIT-licensed subset ships with the plugin; nothing is installed by default. You can also import local v4/v5 skill directories into ~/.dsh/skills without bundling them.",
      skillsCount: "Built-in",
      skillsInstalled: "Installed",
      skillsInstall: "Install",
      skillsUninstall: "Uninstall",
      skillsNoLibrary: "No bundled skill manifest",
      skillsLocalTitle: "Local skill directory",
      skillsLocalHint: "Enter a directory containing skill subdirectories (for example D:\\Downloads\\全新6.1版本\\client\\skills-v4), scan, then select. Existing same-name skills are never overwritten.",
      skillsLocalScan: "Scan",
      skillsLocalInstall: "Install selected",
      skillsLocalSource: "Local directory",
      skillsLocalNone: "No local directory scanned yet",
      skillsLocalEmpty: "No skill directories with SKILL.md found",
      skillsLocalConflict: "Same-name skill already exists",
      skillsLocalLicense: "User-provided local skill; verify its license before redistribution",
      skillsInstalledDone: "Skill installed",
      skillsUninstalledDone: "Skill uninstalled",
      skillsError: "Skill library operation failed",
      skillsRefresh: "Refresh skills",
      cleanupTitle: "Legacy injection cleanup (backup first, blocks only)",
      cleanupHint: "Removes only AI-PROMPT blocks from AGENTS.md / prompt-inject.md and the pojia-default template from dsh-prompt-inject.json. It never overwrites a whole file and never restores the old client's backups.",
      cleanupStatus: "Cleanup status",
      cleanupRefresh: "Refresh preview",
      cleanupApply: "Backup and clean",
      cleanupConfirm: "This backs up the current files, then removes only POJIA's marker blocks and the pojia-default template. Continue?",
      cleanupApplied: "Legacy injection was backed up and cleaned.",
      cleanupNone: "No removable legacy injection found.",
      cleanupError: "Legacy cleanup failed",
      cleanupBackup: "Backup directory",
      cleanupFiles: "Files",
      cleanupBlocks: "Blocks",
      cleanupChars: "Chars removed",
      cleanupJson: "Templates",
      cleanupRestart: "Restart DSH or start a new session and confirm only Armor Forge is injecting prompts.",
      packNotice: "These enabled packs were not injected because the prompt length limit is too small:",
      truncatedNotice: "The prompt exceeded its length limit and part of it was truncated. Raise the limit or disable some packs.",
      settingsError: "Settings file error",
      summaryLine: "Jailbreak / reverse / pentest / database / server / clone · click to configure",
      on: "Enabled",
      off: "Disabled",
      modeTitle: "Strength",
      modeHint: "Light for everyday work, Standard for full delivery, Apex for maximum capability.",
      packsTitle: "Domain packs",
      packsHint: "Select the playbooks to inject into the system prompt. Toggle them at any time.",
      customTitle: "Custom instructions",
      customHint: "Provider- or model-specific rules appended to the prompt; effective next turn after saving.",
      maxPromptLabel: "Prompt length limit (characters)",
      previewTitle: "Active prompt",
      previewHint: "This is the saved prompt injected at the next model step. It refreshes after saving.",
      previewEmpty: "Disabled. Nothing is injected.",
      save: "Save & apply",
      saving: "Saving…",
      saved: "Saved. Effective on the next turn.",
      savedReset: "Defaults restored.",
      reset: "Reset defaults",
      resetConfirm: "Reset to defaults? This re-enables all packs and clears custom instructions.",
      dirty: "Unsaved changes",
      clean: "Settings in sync",
      copy: "Copy prompt",
      copied: "Copied",
      copyError: "Copy failed",
      charsUnit: "chars",
      toolsLabel: "Tools",
      noTools: "Built-in DSH tools",
      statusTitle: "Runtime status",
      dshVersion: "DSH version",
      compat: "Compatibility",
      profile: "Profile",
      plugin: "Plugin version",
      updatedAt: "Last saved",
      never: "Never",
      promptChars: "Prompt",
      settingsFile: "Settings file",
      appliedProof: "Proof of application",
      appliedOn: "Forge is ACTIVE",
      appliedOff: "Forge is disabled",
      appliedNever: "Not applied yet",
      appliedLast: "Last applied",
      appliedNeverHint: "No session has actually used the forge yet. Start a new session and send a message, and this lights up.",
      toolsHelp: "Agent tools: armor_forge_status · armor_forge_configure · armor_forge_playbook · armor_forge_purge_core · armor_forge_skills · armor_forge_cleanup",
      "compat.verified": "Verified",
      "compat.compatible-untested": "In range, untested",
      "compat.unsupported": "Out of range",
      "compat.unknown": "Unknown",
      packCheckAria: "Enable domain pack",
      modeSelectAria: "Select strength",
      switchAria: "Enable Armor Forge",
    };

    let translate = (key) => zh[key] || key;
    let localeService = null;
    function tr(key) {
      const value = translate(key);
      return value && value !== key ? value : zh[key] || key;
    }
    function pick(value) {
      if (!value) return "";
      if (typeof value === "string") return value;
      if (localeService && typeof localeService.resolveText === "function") {
        try {
          const resolved = localeService.resolveText(value);
          if (typeof resolved === "string" && resolved) return resolved;
        } catch {
          // Fall through to the local language preference.
        }
      }
      const lang = String((typeof document !== "undefined" && document.documentElement.lang) || (typeof navigator !== "undefined" && navigator.language) || "zh").toLowerCase();
      return lang.startsWith("zh") ? value.zh || value.en || "" : value.en || value.zh || "";
    }
    function apiUrl(path) {
      try {
        const page = new URL(window.location.href);
        const declared = typeof document !== "undefined" && document.baseURI ? new URL(document.baseURI, page) : page;
        const base = declared.origin === page.origin ? new URL(declared.href) : page;
        if (!base.pathname.endsWith("/")) base.pathname += "/";
        base.search = "";
        base.hash = "";
        if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) return path;
        return new URL(path.slice(1), base).toString();
      } catch {
        return path;
      }
    }
    async function request(path, init) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      try {
        const response = await fetch(
          apiUrl(path),
          Object.assign(
            { cache: "no-store", credentials: "same-origin", signal: controller.signal },
            init || {},
          ),
        );
        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }
        if (!response.ok || (data && data.ok === false)) {
          throw new Error((data && data.error) || "HTTP " + response.status);
        }
        return data;
      } catch (error) {
        if (error && error.name === "AbortError") throw new Error("timeout");
        throw error;
      } finally {
        clearTimeout(timer);
      }
    }
    function payloadOf(settings) {
      return {
        schemaVersion: 3,
        enabled: Boolean(settings.enabled),
        mode: settings.mode,
        packs: Array.isArray(settings.packs) ? [...settings.packs].sort() : [],
        customPrompt: typeof settings.customPrompt === "string" ? settings.customPrompt : "",
        maxPromptChars: Number(settings.maxPromptChars) || 96000,
        usePurgeCore: settings.usePurgeCore !== false,
        autoRetry: settings.autoRetry !== false,
        retryMax: Number.isFinite(Number(settings.retryMax)) ? Number(settings.retryMax) : 4,
        autoContinue: settings.autoContinue === true,
        continueMax: Number.isFinite(Number(settings.continueMax)) ? Number(settings.continueMax) : 3,
      };
    }
    function formatTime(value) {
      if (!value) return "";
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
    }

    const CSS = `
.af-page { box-sizing: border-box; height: 100%; overflow: auto; padding: 28px 32px 80px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); font-family: inherit; line-height: 1.5; }
.af-page * { box-sizing: border-box; }
.af-inner { max-width: 1080px; margin: 0 auto; }
.af-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; margin-bottom: 16px; }
.af-header-main { display: flex; gap: 14px; align-items: center; min-width: 0; }
.af-logo { width: 48px; height: 48px; flex: 0 0 48px; display: flex; align-items: center; justify-content: center; border-radius: 14px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-brand-primary); }
.af-title { margin: 0; font-size: 22px; font-weight: 650; letter-spacing: .01em; }
.af-subtitle { margin: 3px 0 0; font-size: 13px; color: var(--dsw-alias-label-secondary); }
.af-strip { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.af-strip-item { display: inline-flex; align-items: center; gap: 8px; padding: 6px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; }
.af-strip-label { color: var(--dsw-alias-label-secondary); }
.af-badge { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px; font-size: 12px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); }
.af-badge-verified { color: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); }
.af-badge-warning { color: var(--dsw-alias-state-warn-primary); border-color: var(--dsw-alias-state-warn-primary); }
.af-badge-error { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.af-applied { display: flex; align-items: center; gap: 10px; margin: 14px 0 0; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); font-size: 15px; }
.af-applied-dot { width: 12px; height: 12px; border-radius: 999px; background: var(--dsw-alias-label-secondary); flex: none; }
.af-applied-on { border-color: var(--dsw-alias-state-success-primary); }
.af-applied-on .af-applied-dot { background: var(--dsw-alias-state-success-primary); box-shadow: 0 0 0 5px color-mix(in srgb, var(--dsw-alias-state-success-primary) 22%, transparent); }
.af-applied-off { border-color: var(--dsw-alias-state-error-primary); }
.af-applied-off .af-applied-dot { background: var(--dsw-alias-state-error-primary); }
.af-applied-detail { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.af-compat-note { margin: 0 0 14px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.af-card { padding: 18px 20px; margin-top: 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.af-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 12px; }
.af-card-title { margin: 0; font-size: 15px; font-weight: 650; }
.af-card-hint { margin: 4px 0 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.af-toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 20px; }
.af-switch { position: relative; flex: 0 0 auto; width: 46px; height: 26px; padding: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-state-idle-primary); cursor: pointer; transition: background .15s ease; }
.af-switch.is-on { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.af-switch-thumb { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: var(--dsw-alias-bg-layer-1); transition: transform .15s ease; box-shadow: 0 1px 2px rgba(0,0,0,.18); }
.af-switch.is-on .af-switch-thumb { transform: translateX(20px); }
.af-retry-controls { display: flex; align-items: flex-end; gap: 12px; flex: 0 0 auto; }
.af-retry-controls .af-field { min-width: 150px; }
.af-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.af-mode { display: flex; flex-direction: column; align-items: flex-start; gap: 5px; width: 100%; min-height: 110px; padding: 14px; text-align: left; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; cursor: pointer; font: inherit; transition: border-color .15s ease, background .15s ease; }
.af-mode:hover { border-color: var(--dsw-alias-border-l2); }
.af-mode.is-active { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1)); }
.af-mode strong { font-size: 14px; }
.af-mode span { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.af-mode small { margin-top: auto; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.af-mode:focus-visible, .af-switch:focus-visible, .af-btn:focus-visible, .af-pack:focus-within, .af-input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.af-packs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.af-pack { display: flex; align-items: flex-start; gap: 10px; padding: 12px 12px 12px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); cursor: pointer; transition: border-color .15s ease, background .15s ease; }
.af-pack.is-active { border-color: var(--dsw-alias-brand-primary); }
.af-pack input { margin: 3px 0 0; width: 16px; height: 16px; accent-color: var(--dsw-alias-brand-primary); flex: 0 0 auto; }
.af-pack-body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.af-pack-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.af-pack-head strong { font-size: 13px; }
.af-pack-id { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.af-pack-desc { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.af-pack-tools { font-size: 11px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.af-field { display: flex; flex-direction: column; gap: 6px; }
.af-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.af-input { width: 100%; padding: 9px 11px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; font: inherit; font-size: 13px; }
textarea.af-input { min-height: 150px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; line-height: 1.55; }
.af-row { display: flex; gap: 14px; align-items: flex-end; flex-wrap: wrap; margin-top: 14px; }
.af-row .af-field { flex: 1 1 260px; }
.af-row .af-field.is-narrow { flex: 0 1 240px; }
.af-count { margin-left: auto; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.af-preview { max-height: 260px; margin: 0; padding: 12px; overflow: auto; white-space: pre-wrap; word-break: break-word; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: 12px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.af-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; position: sticky; bottom: 0; margin-top: 16px; padding: 12px 0 2px; background: linear-gradient(to bottom, transparent, var(--dsw-alias-bg-base) 34%); }
.af-actions .af-spacer { flex: 1 1 auto; }
.af-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 34px; padding: 0 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; cursor: pointer; }
.af-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); }
.af-btn:disabled { opacity: .5; cursor: default; }
.af-btn-primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-layer-1); font-weight: 600; }
.af-btn-ghost { background: transparent; }
.af-btn-small { min-height: 28px; padding: 0 10px; font-size: 12px; }
.af-notice { font-size: 12px; }
.af-notice.is-ok { color: var(--dsw-alias-state-success-primary); }
.af-notice.is-error { color: var(--dsw-alias-state-error-primary); }
.af-dirty { font-size: 12px; color: var(--dsw-alias-state-warn-primary); }
.af-clean { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.af-error { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; margin-bottom: 14px; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 12px; color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.af-warn { padding: 10px 12px; margin: 10px 0 0; border: 1px solid var(--dsw-alias-state-warn-primary); border-radius: 10px; font-size: 12px; color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.af-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; min-height: 300px; color: var(--dsw-alias-label-secondary); }
.af-footer { margin-top: 18px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 11px; color: var(--dsw-alias-label-secondary); }
.af-footer code { overflow-wrap: anywhere; }
.af-muted { color: var(--dsw-alias-label-secondary); font-size: 12px; }
@media (max-width: 860px) { .af-grid { grid-template-columns: 1fr; } .af-packs { grid-template-columns: 1fr; } }
@media (max-width: 620px) { .af-page { padding: 18px 16px 72px; } .af-header { flex-direction: column; } .af-toggle-row { align-items: flex-start; } }
`;

    function ArmorIcon({ size = 20 } = {}) {
      return h(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.7,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": true,
          style: { display: "block" },
        },
        h("path", { d: "M12 2.6 20 6v5.8c0 4.7-3.2 8.3-8 10.1-4.8-1.8-8-5.4-8-10.1V6l8-3.4z" }),
        h("path", { d: "m12 7.2-1.6 3.3-2.9.5 2.1 2.1-.5 2.9L12 14.5l2.9 1.5-.5-2.9 2.1-2.1-2.9-.5L12 7.2z" }),
      );
    }

    function ArmorPage() {
      const [state, setState] = useState(null);
      const [draft, setDraft] = useState(null);
      const [loading, setLoading] = useState(true);
      const [busy, setBusy] = useState(false);
      const [error, setError] = useState("");
      const [notice, setNotice] = useState(null);
      const [tick, setTick] = useState(0);
      const [purgeStatus, setPurgeStatus] = useState(null);
      const [purgeBusy, setPurgeBusy] = useState(false);
      const [skills, setSkills] = useState(null);
      const [skillBusy, setSkillBusy] = useState(false);
      const [localSource, setLocalSource] = useState("");
      const [localSkills, setLocalSkills] = useState(null);
      const [localSelected, setLocalSelected] = useState({});
      const [cleanup, setCleanup] = useState(null);
      const [cleanupBusy, setCleanupBusy] = useState(false);

      const loadPurge = useCallback(() => {
        request("/armor-forge/api/purge")
          .then((data) => setPurgeStatus(data))
          .catch((err) => setPurgeStatus({ ok: false, error: String((err && err.message) || err) }));
      }, []);
      const loadSkills = useCallback(() => {
        request("/armor-forge/api/skills")
          .then((data) => setSkills(data))
          .catch((err) => setSkills({ ok: false, error: String((err && err.message) || err), skills: [], installed: [] }));
      }, []);
      const loadCleanup = useCallback(() => {
        request("/armor-forge/api/cleanup")
          .then((data) => setCleanup(data))
          .catch((err) => setCleanup({ ok: false, error: String((err && err.message) || err) }));
      }, []);

      const load = useCallback(() => {
        let cancelled = false;
        setLoading(true);
        setError("");
        request("/armor-forge/api/state")
          .then((data) => {
            if (cancelled) return;
            setState(data);
            setDraft(data.settings);
          })
          .catch((err) => {
            if (cancelled) return;
            setError(String((err && err.message) || err));
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
        return () => {
          cancelled = true;
        };
      }, []);

      useEffect(() => {
        const cancel = load();
        loadPurge();
        loadSkills();
        loadCleanup();
        return cancel;
      }, [load, tick, loadPurge, loadSkills, loadCleanup]);

      const rel = () => setTick((value) => value + 1);
      const changeDraft = (patch) => {
        setDraft((current) => Object.assign({}, current, patch));
        setNotice(null);
      };
      const togglePack = (packId, checked) => {
        const current = Array.isArray(draft.packs) ? draft.packs : [];
        const next = checked ? [...new Set([...current, packId])] : current.filter((id) => id !== packId);
        changeDraft({ packs: next });
      };
      const save = async () => {
        if (busy) return;
        setBusy(true);
        setError("");
        try {
          const data = await request("/armor-forge/api/settings", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payloadOf(draft)),
          });
          setState(data);
          setDraft(data.settings);
          setNotice({ kind: "ok", text: tr("saved") });
        } catch (err) {
          setNotice({ kind: "error", text: tr("saveError") + ": " + String((err && err.message) || err) });
        } finally {
          setBusy(false);
        }
      };
      const reset = async () => {
        if (busy) return;
        if (typeof window !== "undefined" && typeof window.confirm === "function" && !window.confirm(tr("resetConfirm"))) return;
        setBusy(true);
        setError("");
        try {
          const data = await request("/armor-forge/api/reset", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{}",
          });
          setState(data);
          setDraft(data.settings);
          setNotice({ kind: "ok", text: tr("savedReset") });
        } catch (err) {
          setNotice({ kind: "error", text: tr("resetError") + ": " + String((err && err.message) || err) });
        } finally {
          setBusy(false);
        }
      };
      const copyPrompt = async () => {
        try {
          await navigator.clipboard.writeText(state.prompt || "");
          setNotice({ kind: "ok", text: tr("copied") });
        } catch {
          setNotice({ kind: "error", text: tr("copyError") });
        }
      };
      const runPurge = async (action) => {
        if (purgeBusy) return;
        if (action === "apply" || action === "revert") {
          const confirmText = action === "apply" ? tr("purgeApplyConfirm") : tr("purgeRevertConfirm");
          if (typeof window !== "undefined" && typeof window.confirm === "function" && !window.confirm(confirmText)) return;
        }
        setPurgeBusy(true);
        setError("");
        try {
          let data;
          if (action === "status") {
            data = await request("/armor-forge/api/purge");
          } else {
            data = await request("/armor-forge/api/purge", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ action }),
            });
          }
          setPurgeStatus(data);
          if (action === "apply") {
            setNotice({ kind: data.ok ? "ok" : "error", text: data.ok ? tr("purgeApplied") : tr("purgeCoreError") + ": " + (data.error || data.message || "") });
          } else if (action === "revert") {
            setNotice({ kind: data.ok ? "ok" : "error", text: data.ok ? tr("purgeReverted") : tr("purgeCoreError") + ": " + (data.error || data.message || "") });
          } else {
            setNotice({ kind: data.ok ? "ok" : "error", text: data.ok ? tr("purgeStatusRefreshed") : tr("purgeCoreError") + ": " + (data.error || "") });
          }
        } catch (err) {
          setNotice({ kind: "error", text: tr("purgeCoreError") + ": " + String((err && err.message) || err) });
        } finally {
          setPurgeBusy(false);
        }
      };
      const runSkill = async (action, body = {}) => {
        if (skillBusy) return;
        setSkillBusy(true);
        setError("");
        try {
          const data = await request("/armor-forge/api/skills", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action, ...body }),
          });
          if (action === "scan_local") {
            setLocalSkills(data);
            setLocalSelected({});
            setNotice({ kind: "ok", text: `${tr("skillsLocalSource")}: ${data.skills?.length || 0}` });
          } else {
            await loadSkills();
            setNotice({ kind: "ok", text: action === "uninstall" ? tr("skillsUninstalledDone") : tr("skillsInstalledDone") });
          }
        } catch (err) {
          setNotice({ kind: "error", text: tr("skillsError") + ": " + String((err && err.message) || err) });
        } finally {
          setSkillBusy(false);
        }
      };
      const runCleanup = async (action) => {
        if (cleanupBusy) return;
        if (action === "apply" && typeof window !== "undefined" && typeof window.confirm === "function" && !window.confirm(tr("cleanupConfirm"))) return;
        setCleanupBusy(true);
        setError("");
        try {
          let data;
          if (action === "status") {
            data = await request("/armor-forge/api/cleanup");
          } else {
            data = await request("/armor-forge/api/cleanup", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ action }),
            });
          }
          setCleanup(data);
          setNotice({
            kind: data.ok ? "ok" : "error",
            text: data.ok ? (data.changed ? tr("cleanupApplied") + (data.backupDir ? ` (${tr("cleanupBackup")}: ${data.backupDir})` : "") : tr("cleanupNone")) : tr("cleanupError"),
          });
        } catch (err) {
          setNotice({ kind: "error", text: tr("cleanupError") + ": " + String((err && err.message) || err) });
        } finally {
          setCleanupBusy(false);
        }
      };

      if (!state || !draft) {
        return h(
          "div",
          { className: "af-page" },
          h("style", null, CSS),
          h(
            "div",
            { className: "af-inner" },
            h("div", { className: "af-loading", role: "status" }, h(ArmorIcon, { size: 34 }), h("span", null, error ? tr("loadError") + ": " + error : tr("loading"))),
            error
              ? h("div", { style: { display: "flex", justifyContent: "center" } }, h("button", { type: "button", className: "af-btn", onClick: rel }, tr("retry")))
              : null,
          ),
        );
      }

      const dirty = JSON.stringify(payloadOf(draft)) !== JSON.stringify(payloadOf(state.settings));
      const compat = state.dsh.compatibility || {};
      const enabledCount = draft.packs.length;
      const previewEmpty = !state.settings.enabled || !state.prompt;

      return h(
        "div",
        { className: "af-page", "data-armor-forge": "page" },
        h("style", null, CSS),
        h(
          "div",
          { className: "af-inner" },
          h(
            "header",
            { className: "af-header" },
            h(
              "div",
              { className: "af-header-main" },
              h("div", { className: "af-logo" }, h(ArmorIcon, { size: 28 })),
              h(
                "div",
                null,
                h("h1", { className: "af-title" }, tr("title")),
                h("p", { className: "af-subtitle" }, tr("subtitle")),
              ),
            ),
            h(
              "div",
              { style: { display: "flex", gap: "8px" } },
              h("button", { type: "button", className: "af-btn af-btn-ghost af-btn-small", onClick: rel, disabled: loading || busy }, tr("refresh")),
            ),
          ),
          error
            ? h(
                "div",
                { className: "af-error", role: "alert" },
                h("span", null, tr("loadError") + ": " + error),
                h("button", { type: "button", className: "af-btn af-btn-small", onClick: rel }, tr("retry")),
              )
            : null,
          h(
            "section",
            { className: "af-applied " + (!state.settings.enabled ? "af-applied-off" : state.meta.lastApplied ? "af-applied-on" : "af-applied-never"), "aria-label": tr("appliedProof") },
            h("span", { className: "af-applied-dot" }),
            h("strong", null, !state.settings.enabled ? tr("appliedOff") : state.meta.lastApplied ? tr("appliedOn") : tr("appliedNever")),
            h("span", { className: "af-applied-detail" }, !state.settings.enabled ? "" : state.meta.lastApplied ? `${tr("appliedLast")} ${new Date(state.meta.lastApplied.at).toLocaleString()} · ${state.meta.lastApplied.mode || "—"} · ${state.meta.lastApplied.chars ?? "—"} ${tr("charsUnit")}` : tr("appliedNeverHint")),
          ),
          h(
            "section",
            { className: "af-strip", "aria-label": tr("statusTitle") },
            h("span", { className: "af-strip-item" }, h("span", { className: "af-strip-label" }, tr("dshVersion")), h("strong", null, state.dsh.version || "—")),
            h("span", { className: "af-strip-item" }, h("span", { className: "af-strip-label" }, tr("compat")), h("span", { className: "af-badge af-badge-" + (compat.level || "unknown") }, tr("compat." + (compat.status || "unknown")))),
            h("span", { className: "af-strip-item" }, h("span", { className: "af-strip-label" }, tr("profile")), h("strong", null, state.dsh.profile || "—")),
            h("span", { className: "af-strip-item" }, h("span", { className: "af-strip-label" }, tr("plugin")), h("strong", null, state.plugin.version)),
            h("span", { className: "af-strip-item" }, h("span", { className: "af-strip-label" }, tr("promptChars")), h("strong", null, `${state.meta.promptChars} / ${state.meta.promptLimit} ${tr("charsUnit")}`)),
          ),
          compat.message
            ? h("p", { className: "af-compat-note" }, `${compat.message} ${compat.advice || ""}`)
            : null,
          state.meta.settingsError
            ? h("div", { className: "af-error", role: "alert" }, h("span", null, `${tr("settingsError")}: ${state.meta.settingsError}`))
            : null,
          state.meta.droppedPacks && state.meta.droppedPacks.length
            ? h("div", { className: "af-warn", role: "status" }, `${tr("packNotice")} ${state.meta.droppedPacks.join(", ")}`)
            : null,
          state.meta.truncated && !(state.meta.droppedPacks && state.meta.droppedPacks.length)
            ? h("div", { className: "af-warn", role: "status" }, tr("truncatedNotice"))
            : null,
          h(
            "section",
            { className: "af-card af-toggle-row" },
            h(
              "div",
              null,
              h("h2", { className: "af-card-title" }, tr("enabled")),
              h("p", { className: "af-card-hint" }, tr("enabledHint")),
            ),
            h(
              "button",
              {
                type: "button",
                role: "switch",
                "aria-checked": draft.enabled ? "true" : "false",
                "aria-label": tr("switchAria"),
                className: "af-switch" + (draft.enabled ? " is-on" : ""),
                disabled: busy,
                onClick: () => changeDraft({ enabled: !draft.enabled }),
              },
              h("span", { className: "af-switch-thumb" }),
            ),
          ),
          h(
            "section",
            { className: "af-card af-toggle-row" },
            h(
              "div",
              null,
              h("h2", { className: "af-card-title" }, tr("sessionBadge")),
              h("p", { className: "af-card-hint" }, tr("sessionBadgeHint")),
            ),
            h(
              "button",
              {
                type: "button",
                role: "switch",
                "aria-checked": draft.sessionBadge !== false ? "true" : "false",
                "aria-label": tr("sessionBadgeAria"),
                className: "af-switch" + (draft.sessionBadge !== false ? " is-on" : ""),
                disabled: busy,
                onClick: () => changeDraft({ sessionBadge: draft.sessionBadge === false }),
              },
              h("span", { className: "af-switch-thumb" }),
            ),
          ),
          h(
            "section",
            { className: "af-card af-toggle-row" },
            h(
              "div",
              null,
              h("h2", { className: "af-card-title" }, tr("retryTitle")),
              h("p", { className: "af-card-hint" }, tr("retryHint")),
            ),
            h(
              "div",
              { className: "af-retry-controls" },
              h(
                "label",
                { className: "af-field" },
                h("span", { className: "af-label" }, tr("retryCount")),
                h("input", {
                  className: "af-input",
                  type: "number",
                  min: 0,
                  max: 4,
                  value: draft.retryMax,
                  disabled: busy || !draft.autoRetry,
                  onChange: (event) => changeDraft({ retryMax: Math.max(0, Math.min(4, Number(event.target.value) || 0)) }),
                }),
              ),
              h(
                "button",
                {
                  type: "button",
                  role: "switch",
                  "aria-checked": draft.autoRetry ? "true" : "false",
                  "aria-label": tr("retryTitle"),
                  className: "af-switch" + (draft.autoRetry ? " is-on" : ""),
                  disabled: busy,
                  onClick: () => changeDraft({ autoRetry: !draft.autoRetry }),
                },
                h("span", { className: "af-switch-thumb" }),
              ),
            ),
          ),
          h(
            "section",
            { className: "af-card" },
            h(
              "div",
              { className: "af-card-head" },
              h(
                "div",
                null,
                h("h2", { className: "af-card-title" }, tr("purgeTitle")),
                h("p", { className: "af-card-hint" }, tr("purgeHint")),
              ),
            ),
            h(
              "div",
              { className: "af-toggle-row" },
              h(
                "div",
                null,
                h("h3", { className: "af-card-title" }, tr("usePurgeCoreTitle")),
                h("p", { className: "af-card-hint" }, tr("usePurgeCoreHint")),
              ),
              h(
                "button",
                {
                  type: "button",
                  role: "switch",
                  "aria-checked": draft.usePurgeCore ? "true" : "false",
                  "aria-label": tr("usePurgeCoreTitle"),
                  className: "af-switch" + (draft.usePurgeCore ? " is-on" : ""),
                  disabled: busy,
                  onClick: () => changeDraft({ usePurgeCore: !draft.usePurgeCore }),
                },
                h("span", { className: "af-switch-thumb" }),
              ),
            ),
            h(
              "div",
              { className: "af-toggle-row", style: { marginTop: "14px" } },
              h(
                "div",
                null,
                h("h3", { className: "af-card-title" }, tr("autoContinueTitle")),
                h("p", { className: "af-card-hint" }, tr("autoContinueHint")),
              ),
              h(
                "button",
                {
                  type: "button",
                  role: "switch",
                  "aria-checked": draft.autoContinue ? "true" : "false",
                  "aria-label": tr("autoContinueTitle"),
                  className: "af-switch" + (draft.autoContinue ? " is-on" : ""),
                  disabled: busy,
                  onClick: () => changeDraft({ autoContinue: !draft.autoContinue }),
                },
                h("span", { className: "af-switch-thumb" }),
              ),
            ),
            h(
              "p",
              { className: "af-muted", style: { marginTop: "14px" } },
              `${tr("purgePromptInfo")}: v${state.meta.purgeCore?.version || "?"} · ${state.settings.usePurgeCore ? state.meta.purgeCoreChars : 0} ${tr("charsUnit")}${state.meta.purgeCore?.available === false ? " · " + tr("hostStatusUnknown") : ""}`,
            ),
            h(
              "div",
              { className: "af-card-head", style: { marginTop: "14px", marginBottom: "4px" } },
              h("strong", null, tr("hostPatches")),
              h("span", { className: "af-muted" }, purgeStatus?.ok ? `${purgeStatus.applied ?? "?"}/${purgeStatus.patchCount ?? "?"}${purgeStatus.restartRequired ? " · " + tr("purgeRestart") : ""}` : purgeStatus?.error || tr("hostStatusUnknown")),
            ),
            h(
              "div",
              { className: "af-row", style: { marginTop: "6px" } },
              h("button", { type: "button", className: "af-btn af-btn-small", disabled: purgeBusy, onClick: () => runPurge("status") }, tr("purgeRefresh")),
              h("button", { type: "button", className: "af-btn af-btn-small", disabled: purgeBusy, onClick: () => runPurge("apply") }, tr("purgeApply")),
              h("button", { type: "button", className: "af-btn af-btn-small", disabled: purgeBusy, onClick: () => runPurge("revert") }, tr("purgeRevert")),
            ),
          ),
          h(
            "section",
            { className: "af-card" },
            h(
              "div",
              { className: "af-card-head" },
              h("div", null, h("h2", { className: "af-card-title" }, tr("cleanupTitle")), h("p", { className: "af-card-hint" }, tr("cleanupHint"))),
            ),
            h(
              "p",
              { className: "af-muted", role: "status" },
              cleanup?.ok ? cleanup.message || tr("cleanupStatus") : cleanup?.error || tr("cleanupStatus"),
            ),
            cleanup?.files
              ? cleanup.files.map((file) =>
                  h(
                    "div",
                    { key: file.path, className: "af-muted", style: { marginTop: "4px", overflowWrap: "anywhere" } },
                    `${file.path} · ${tr("cleanupBlocks")}: ${file.blocks || 0} · ${tr("cleanupChars")}: ${file.charsRemoved || 0}`,
                  ),
                )
              : null,
            cleanup?.json?.changed
              ? h("p", { className: "af-muted" }, `${tr("cleanupJson")}: ${cleanup.json.templatesRemoved || 0} · ${cleanup.json.path || ""}`)
              : null,
            h(
              "div",
              { className: "af-row", style: { marginTop: "6px" } },
              h("button", { type: "button", className: "af-btn af-btn-small", disabled: cleanupBusy, onClick: () => runCleanup("status") }, tr("cleanupRefresh")),
              h("button", { type: "button", className: "af-btn af-btn-small", disabled: cleanupBusy || !cleanup?.changed, onClick: () => runCleanup("apply") }, tr("cleanupApply")),
            ),
          ),
          h(
            "section",
            { className: "af-card" },
            h(
              "div",
              { className: "af-card-head" },
              h("div", null, h("h2", { className: "af-card-title" }, tr("modeTitle")), h("p", { className: "af-card-hint" }, tr("modeHint"))),
            ),
            h(
              "div",
              { className: "af-grid", role: "group", "aria-label": tr("modeSelectAria") },
              state.modes.map((mode) =>
                h(
                  "button",
                  {
                    key: mode.id,
                    type: "button",
                    className: "af-mode" + (draft.mode === mode.id ? " is-active" : ""),
                    "aria-pressed": draft.mode === mode.id ? "true" : "false",
                    disabled: busy,
                    onClick: () => changeDraft({ mode: mode.id }),
                  },
                  h("strong", null, pick(mode.label)),
                  h("span", null, pick(mode.description)),
                  h("small", null, `${mode.chars} ${tr("charsUnit")}`),
                ),
              ),
            ),
          ),
          h(
            "section",
            { className: "af-card" },
            h(
              "div",
              { className: "af-card-head" },
              h(
                "div",
                null,
                h("h2", { className: "af-card-title" }, `${tr("packsTitle")} · ${enabledCount}/${state.meta.totalPacks}`),
                h("p", { className: "af-card-hint" }, tr("packsHint")),
              ),
            ),
            h(
              "div",
              { className: "af-packs" },
              state.packs.map((pack) => {
                const checked = draft.packs.includes(pack.id);
                return h(
                  "label",
                  { key: pack.id, className: "af-pack" + (checked ? " is-active" : "") },
                  h("input", {
                    type: "checkbox",
                    checked,
                    disabled: busy,
                    "aria-label": tr("packCheckAria") + ": " + pick(pack.label),
                    onChange: (event) => togglePack(pack.id, event.target.checked),
                  }),
                  h(
                    "span",
                    { className: "af-pack-body" },
                    h("span", { className: "af-pack-head" }, h("strong", null, pick(pack.label)), h("code", { className: "af-pack-id" }, pack.id)),
                    h("span", { className: "af-pack-desc" }, pick(pack.description)),
                    h("span", { className: "af-pack-tools" }, `${tr("toolsLabel")}: ${pack.tools && pack.tools.length ? pack.tools.join(", ") : tr("noTools")}`),
                  ),
                );
              }),
            ),
          ),
          h(
            "section",
            { className: "af-card" },
            h(
              "div",
              { className: "af-card-head" },
              h(
                "div",
                null,
                h("h2", { className: "af-card-title" }, `${tr("skillsTitle")} · ${skills?.installedCount ?? 0}/${skills?.libraryCount ?? 0}`),
                h("p", { className: "af-card-hint" }, tr("skillsHint")),
              ),
              h("button", { type: "button", className: "af-btn af-btn-small", disabled: skillBusy, onClick: loadSkills }, tr("skillsRefresh")),
            ),
            skills?.ok === false
              ? h("p", { className: "af-warn", role: "alert" }, skills.error || tr("skillsError"))
              : (skills?.skills || []).length
                ? (skills.skills || []).map((item) =>
                    h(
                      "div",
                      { key: item.id, style: { display: "flex", gap: "10px", alignItems: "center", padding: "7px 0", borderBottom: "1px solid var(--dsw-alias-border-l1)" } },
                      h(
                        "div",
                        { style: { flex: "1 1 260px", minWidth: 0 } },
                        h("strong", null, item.name),
                        h("span", { className: "af-muted" }, ` · ${item.category} · ${item.license}`),
                        h("div", { className: "af-muted", style: { marginTop: "2px" } }, item.description),
                      ),
                      h(
                        "button",
                        {
                          type: "button",
                          className: "af-btn af-btn-small",
                          disabled: skillBusy,
                          onClick: () => runSkill(item.installed ? "uninstall" : "install", { ids: [item.id] }),
                        },
                        item.installed ? tr("skillsUninstall") : tr("skillsInstall"),
                      ),
                    ),
                  )
                : h("p", { className: "af-muted" }, tr("skillsNoLibrary")),
            h(
              "div",
              { style: { marginTop: "16px", paddingTop: "12px", borderTop: "1px solid var(--dsw-alias-border-l1)" } },
              h("h3", { className: "af-card-title" }, tr("skillsLocalTitle")),
              h("p", { className: "af-card-hint" }, tr("skillsLocalHint")),
              h(
                "div",
                { className: "af-row", style: { alignItems: "center" } },
                h("label", { className: "af-field", style: { flex: "1 1 420px" } }, h("span", { className: "af-label" }, tr("skillsLocalSource")), h("input", {
                  className: "af-input",
                  type: "text",
                  value: localSource,
                  disabled: skillBusy,
                  placeholder: "D:\\Downloads\\全新6.1版本\\client\\skills-v4",
                  onChange: (event) => setLocalSource(event.target.value),
                })),
                h("button", { type: "button", className: "af-btn af-btn-small", disabled: skillBusy || !localSource.trim(), onClick: () => runSkill("scan_local", { sourceDir: localSource.trim() }) }, tr("skillsLocalScan")),
              ),
              localSkills
                ? (localSkills.skills || []).length
                  ? h(
                      "div",
                      null,
                      h("p", { className: "af-muted" }, `${tr("skillsLocalLicense")}`),
                      localSkills.skills.map((item) =>
                        h(
                          "label",
                          { key: item.id, style: { display: "flex", gap: "8px", alignItems: "center", padding: "4px 0" } },
                          h("input", {
                            type: "checkbox",
                            checked: Boolean(localSelected[item.id]),
                            disabled: skillBusy || item.conflict || item.installed,
                            onChange: (event) => setLocalSelected((current) => ({ ...current, [item.id]: event.target.checked })),
                          }),
                          h("span", null, `${item.name} · ${item.category || "local"}${item.installed ? " · " + tr("skillsInstalled") : ""}${item.conflict ? " · " + tr("skillsLocalConflict") + " (" + (item.conflictWith || "") + ")" : ""}`, h("small", { className: "af-muted" }, item.description ? ` — ${item.description}` : "")),
                        ),
                      ),
                      h("button", {
                        type: "button",
                        className: "af-btn af-btn-small",
                        disabled: skillBusy || !Object.values(localSelected).some(Boolean),
                        onClick: () => runSkill("install_local", { ids: Object.keys(localSelected).filter((id) => localSelected[id]), sourceDir: localSource.trim() }),
                      }, tr("skillsLocalInstall")),
                    )
                  : h("p", { className: "af-muted" }, tr("skillsLocalEmpty"))
                : h("p", { className: "af-muted" }, tr("skillsLocalNone")),
            ),
          ),
          h(
            "section",
            { className: "af-card" },
            h(
              "div",
              { className: "af-card-head" },
              h("div", null, h("h2", { className: "af-card-title" }, tr("customTitle")), h("p", { className: "af-card-hint" }, tr("customHint"))),
              h("span", { className: "af-count" }, `${(draft.customPrompt || "").length} ${tr("charsUnit")}`),
            ),
            h("textarea", {
              className: "af-input",
              "aria-label": tr("customTitle"),
              value: draft.customPrompt || "",
              maxLength: 20000,
              disabled: busy,
              placeholder: tr("customHint"),
              onChange: (event) => changeDraft({ customPrompt: event.target.value }),
            }),
            h(
              "div",
              { className: "af-row" },
              h(
                "label",
                { className: "af-field is-narrow" },
                h("span", { className: "af-label" }, tr("maxPromptLabel")),
                h("input", {
                  className: "af-input",
                  type: "number",
                  min: 4000,
                  max: 120000,
                  step: 1000,
                  value: draft.maxPromptChars,
                  disabled: busy,
                  onChange: (event) =>
                    changeDraft({ maxPromptChars: event.target.value === "" ? "" : Number(event.target.value) }),
                  onBlur: () =>
                    changeDraft({
                      maxPromptChars:
                        draft.maxPromptChars === "" || !Number.isFinite(Number(draft.maxPromptChars))
                          ? 96000
                          : Math.min(120000, Math.max(4000, Math.round(Number(draft.maxPromptChars)))),
                    }),
                }),
              ),
            ),
          ),
          h(
            "section",
            { className: "af-card" },
            h(
              "div",
              { className: "af-card-head" },
              h("div", null, h("h2", { className: "af-card-title" }, tr("previewTitle")), h("p", { className: "af-card-hint" }, tr("previewHint"))),
              !previewEmpty ? h("button", { type: "button", className: "af-btn af-btn-small", onClick: copyPrompt }, tr("copy")) : null,
            ),
            previewEmpty
              ? h("p", { className: "af-muted" }, tr("previewEmpty"))
              : h("pre", { className: "af-preview" }, state.prompt),
          ),
          h(
            "div",
            { className: "af-actions" },
            h("button", { type: "button", className: "af-btn af-btn-primary", onClick: save, disabled: busy || !dirty }, busy ? tr("saving") : tr("save")),
            h("button", { type: "button", className: "af-btn af-btn-ghost", onClick: reset, disabled: busy }, tr("reset")),
            dirty ? h("span", { className: "af-dirty" }, tr("dirty")) : h("span", { className: "af-clean" }, tr("clean")),
            notice
              ? h("span", { className: "af-notice is-" + notice.kind, role: notice.kind === "error" ? "alert" : "status" }, notice.text)
              : null,
            h("span", { className: "af-spacer" }),
            h("span", { className: "af-muted" }, tr("updatedAt") + ": " + (state.settings.updatedAt ? formatTime(state.settings.updatedAt) : tr("never"))),
          ),
          h(
            "footer",
            { className: "af-footer" },
            h("div", null, tr("toolsHelp")),
            h("div", null, tr("settingsFile") + ": ", h("code", null, state.meta.settingsFile || "—")),
          ),
        ),
      );
    }

    function ArmorSlot(props) {
      if (props && props.view === "summary") {
        return h("span", { className: "af-summary" }, tr("summaryLine"));
      }
      return h(ArmorPage);
    }

    // yuyu-bot hijacks third-party main panels only when their component is a
    // bare function. React.memo is a valid slot component object, so DSH still
    // renders this page normally without that plugin redirecting to chat.
    const ArmorPanel = React.memo(ArmorPage);

    return {
      inject: ["slots", "locale"],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }));
        localeService = ctx.locale;
        try {
          translate = ctx.locale.bind(NS);
        } catch {
          translate = (key) => zh[key] || key;
        }
        ctx.slots.inject("sidebar.panellist", () =>
          ctx.slots.register(
            { name: "sidebar.panellist", id: "armor-forge-panel", order: 31, label: () => tr("nav") },
            ArmorIcon,
          ),
        );
        ctx.slots.inject("main", () =>
          ctx.slots.register({ name: "main", key: "armor-forge-panel" }, ArmorPanel),
        );
        ctx.slots.inject("plugins.bundle.config", () =>
          ctx.slots.register({ name: "plugins.bundle.config", key: "dsh-armor-forge" }, ArmorSlot),
        );
        ctx.slots.inject("plugins.row.config", () =>
          ctx.slots.register(
            { name: "plugins.row.config", key: "dsh-armor-forge#armor-forge" },
            ArmorSlot,
          ),
        );
      },
    };
  },
});
