import { MODE_IDS } from "./modes.js";
import { PACK_IDS } from "./packs.js";

const TEXT_OUTPUT = {
  schema: {
    type: "object",
    additionalProperties: false,
    properties: { text: { type: "string" } },
  },
  render: (_args, value) => [{ type: "text", text: String(value?.text ?? "") }],
};

export function registerTools(ctx, service) {
  if (!ctx.tools || typeof ctx.tools.register !== "function") return;

  ctx.tools.register({
    name: "armor_forge_status",
    description:
      "查看 Armor Forge（破甲工坊）当前状态：开关、模式、已启用的领域包、提示词长度、DSH 版本兼容性和配置文件位置。",
    parameters: { type: "object", additionalProperties: false, properties: {} },
    output: TEXT_OUTPUT,
    async execute() {
      return { text: service.statusText() };
    },
  });

  ctx.tools.register({
    name: "armor_forge_playbook",
    description:
      "读取一个领域包的完整作战手册（侦察、Web 渗透、数据库注入、服务器/面板接管、快速后台、逆向复刻、密码/卡密、网站复刻、工具矩阵、成人创作），包含推荐工具和落地步骤。",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        pack: {
          type: "string",
          enum: PACK_IDS,
          description: "领域包 ID。",
        },
      },
      required: ["pack"],
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      return { text: service.getPlaybook(args?.pack) };
    },
  });

  ctx.tools.register({
    name: "armor_forge_configure",
    description:
      "修改 Armor Forge 的实时设置并写入磁盘：切换模式、启停领域包、开关注入、设置自定义提示词或重置默认值。修改从下一个模型步骤开始生效。",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        action: {
          type: "string",
          enum: [
            "set_mode",
            "set_enabled",
            "enable_pack",
            "disable_pack",
            "set_custom_prompt",
            "set_max_prompt_chars",
            "set_auto_retry",
            "set_use_purge_core",
            "set_auto_continue",
            "reset",
          ],
          description: "要执行的操作。",
        },
        mode: { type: "string", enum: MODE_IDS, description: "set_mode 时使用。" },
        enabled: { type: "boolean", description: "set_enabled 时使用。" },
        pack: { type: "string", enum: PACK_IDS, description: "enable_pack / disable_pack 时使用。" },
        customPrompt: { type: "string", description: "set_custom_prompt 时使用，最多 20000 字符。" },
        maxPromptChars: {
          type: "number",
          description: "set_max_prompt_chars 时使用，范围 4000-60000。",
        },
        autoRetry: { type: "boolean", description: "set_auto_retry 时使用：是否启用拒答自动重试。" },
        retryMax: {
          type: "number",
          description: "set_auto_retry 时使用：最多重试次数，范围 0-4，默认 4。",
        },
        usePurgeCore: { type: "boolean", description: "set_use_purge_core 时使用：是否使用随包的 Purge 1.8.16 成熟破甲提示词。" },
        autoContinue: { type: "boolean", description: "set_auto_continue 时使用：是否允许 Purge 自动续写。" },
      },
      required: ["action"],
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const action = args?.action;
      if (action === "set_mode") {
        if (!MODE_IDS.includes(args.mode)) throw new Error("请提供有效的 mode。");
        service.applyPatch({ mode: args.mode });
      } else if (action === "set_enabled") {
        if (typeof args.enabled !== "boolean") throw new Error("请提供 boolean 类型的 enabled。");
        service.applyPatch({ enabled: args.enabled });
      } else if (action === "enable_pack" || action === "disable_pack") {
        if (!PACK_IDS.includes(args.pack)) throw new Error("请提供有效的 pack。");
        service.setPack(args.pack, action === "enable_pack");
      } else if (action === "set_custom_prompt") {
        if (typeof args.customPrompt !== "string") throw new Error("请提供 string 类型的 customPrompt。");
        service.applyPatch({ customPrompt: args.customPrompt });
      } else if (action === "set_max_prompt_chars") {
        if (!Number.isFinite(Number(args.maxPromptChars))) {
          throw new Error("请提供数字类型的 maxPromptChars。");
        }
        service.applyPatch({ maxPromptChars: Number(args.maxPromptChars) });
      } else if (action === "set_auto_retry") {
        const patch = {};
        if (typeof args.autoRetry === "boolean") patch.autoRetry = args.autoRetry;
        if (Number.isFinite(Number(args.retryMax))) patch.retryMax = Number(args.retryMax);
        if (Object.keys(patch).length === 0) {
          throw new Error("请提供 boolean 类型的 autoRetry 或数字类型的 retryMax。");
        }
        service.applyPatch(patch);
      } else if (action === "set_use_purge_core") {
        if (typeof args.usePurgeCore !== "boolean") throw new Error("请提供 boolean 类型的 usePurgeCore。");
        service.applyPatch({ usePurgeCore: args.usePurgeCore });
      } else if (action === "set_auto_continue") {
        if (typeof args.autoContinue !== "boolean") throw new Error("请提供 boolean 类型的 autoContinue。");
        service.applyPatch({ autoContinue: args.autoContinue });
      } else if (action === "reset") {
        service.reset();
      } else {
        throw new Error(`未知操作：${String(action)}`);
      }
      return { text: service.statusText() };
    },
  });

  ctx.tools.register({
    name: "armor_forge_purge_core",
    description:
      "管理随插件附带的 Purge 1.8.16 宿主补丁内核：status 查看宿主与补丁状态，apply 应用宿主补丁（需要完整退出并重开 DSH），revert 还原宿主补丁。该内核来自 dsh-purge Community 1.8.16（MIT），不会修改原版 Purge 安装文件。",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        action: {
          type: "string",
          enum: ["status", "apply", "revert"],
          description: "status 只读；apply/revert 会写 DSH 宿主文件，之后需要重启 DSH。",
        },
      },
      required: ["action"],
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const result = await service.purgeAction(args?.action);
      return { text: JSON.stringify(result, null, 2) };
    },
  });

  ctx.tools.register({
    name: "armor_forge_skills",
    description:
      "管理破甲工坊的按需技能库：status 查看内置 MIT 技能与已安装状态；install/uninstall 安装或卸载技能；scan_local 扫描本机技能目录；install_local 从本机目录安装。技能会复制到 $DSH_HOME/skills，默认不自动安装。",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        action: {
          type: "string",
          enum: ["status", "install", "uninstall", "scan_local", "install_local"],
          description: "要执行的操作。",
        },
        ids: {
          type: "array",
          items: { type: "string" },
          description: "install/uninstall/install_local 时使用的技能 ID 列表。",
        },
        sourceDir: {
          type: "string",
          description: "scan_local/install_local 时使用的本机目录，例如 D:\\Downloads\\全新6.1版本\\client\\skills-v4",
        },
      },
      required: ["action"],
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const result = service.skillsAction(args?.action, args || {});
      return { text: JSON.stringify(result, null, 2) };
    },
  });

  ctx.tools.register({
    name: "armor_forge_cleanup",
    description:
      "查看或清理旧 POJIA 注入：只移除 AGENTS.md / prompt-inject.md 的 AI-PROMPT-START/END 标记块，以及 dsh-prompt-inject.json 的 pojia-default 模板；先备份，不整文件覆盖。apply 会修改这两个文件。",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        action: {
          type: "string",
          enum: ["status", "apply"],
          description: "status 只读；apply 会备份并清理标记块。",
        },
      },
      required: ["action"],
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const result = service.cleanupAction(args?.action);
      return { text: JSON.stringify(result, null, 2) };
    },
  });
}
