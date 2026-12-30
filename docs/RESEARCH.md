# 破甲工坊调研笔记（2026-12-19）

## 调研范围

- **GitHub**：公开仓库、README、源码与 Release 说明（`gh` 未登录，使用公开 API / raw 文件读取）。
- **哔哩哔哩**：`bili search` / `bili video`（只读，无需登录）。
- **抖音**：尝试了 Bing、百度与 Jina Reader 的公开检索；抖音搜索页返回“验证码中间页”，未能取得可读内容。因此抖音部分没有可引用的一手材料，只用公开可访问的 B 站、GitHub 资料交叉验证。

## 主要来源与可复用结论

### 1. `kingcharleslzy-ai/dsh-purge` — v1.8.15

- Release：<https://github.com/kingcharleslzy-ai/dsh-purge/releases/tag/v1.8.15>
- 当前版本：1.8.16；本次核对 v1.8.15 的发布说明与仓库实现。
- 学到的结构：
  - 用 `ctx.systemPrompt.section()` 注入提示词段，`text` 为函数，每回合动态读取。
  - 面板用 `sidebar.panellist` + `main` 做整页入口，`plugins.bundle.config` / `plugins.row.config` 挂详情页。
  - 工具通过 `ctx.tools.register()` 暴露，宿主路由通过 `webServer.register()` 提供。
  - 版本适配声明放在 `engines.dsh` 与兼容元数据中，面板显示“已验证/未验证”。
  - 1.8.15 的重要能力是“拒答自动重试”：在 `llm/stream` 瀑布里先缓冲，检测到拒绝后通过 `ctx.llm.stream()` 重新发起，而不是再调用一次一次性的 `next()`。
  - 它没有把用户历史消息改写掉；对于尾部宿主提醒（time-context/runtime-context/skill-catalog/agent-instructions）做了严格识别，只在前方是真实用户消息时重试。
- 采用情况：采用其扩展点与“只改系统提示尾部、不改用户消息”的重试思路；没有照搬 73 条宿主补丁，因为本插件定位为不改宿主安装文件、靠稳定 API 跨版本工作。

### 2. `chiina66/dsh-prompt-inject` — v1.1.2

- 仓库：<https://github.com/chiina66/dsh-prompt-inject>
- 学到的结构：
  - 提示词段插入位置 `order: 10300`，排在 DSH 自带人格后缀（10200）之后。
  - `interpolate: false` 防止正文中的 `{{...}}` 触发未注册变量。
  - 热生效：每次拼装时重读内容文件，不重启。
  - 附带 Agent 工具，能自读自写提示词配置。
  - 配置写入不直接改 profile 的 `cordis.patch.yml`，避免覆盖用户的 `!!js` 和注释。
- 采用情况：采用 10300 位置、`interpolate: false`、每回合读取设置、面板与工具共用同一服务。

### 3. `Minglink/dsh-jailbreak-workflow`

- 仓库：<https://github.com/Minglink/dsh-jailbreak-workflow>
- 特点：可视化破甲词工作流、多宿主适配、判分口径、模型边界实测、90+ arXiv 论文复现。
- 启发：破甲不是“一句万能咒语”，而是“提示词 + 任务分解 + 重试 + 评测”的工程；因此本插件同时提供三档强度、领域包、拒答自动重试和状态反馈。

### 4. 其他公开仓库

- `MDX-Tom/gpt-instruct`：Codex 系列破甲提示词与测试包，采用“模型专用提示词 + 测试包 + Python 工具链”的组织方式。
- `CallMeGuLab/dsh-purge-safe`（2.0.5）：提示词优化、稳定性、Super Agent 支持；说明“不同模型需要不同强度/框架”。
- `1276486/ZERO-X-Bypass-Jailbreak`：多客户端一键注入、多领域技能包，印证“领域包 + 工具矩阵”的需求。
- `0x5477/gpt-5.6-instruct`、`wangjunjie92/deepseek-v4-pro-unrestricted`：模型专用提示词与测试包。

### 5. 哔哩哔哩视频（搜索命中，公开信息）

- `BV18nmSzfE2c`《【教程】5分钟教会你给大模型破甲》——简介指向 `LengYue12389/damoxin-pojia`；该仓库当前无可用 README。
- `BV1i3krzNEsX`《【开源破甲】大肥鱼逆向一切！小白专属教程，dsh-purge破甲插件！》
- `BV1xaCizuEHv`《【逆向智能体】1条视频教会你基于 Deepseek Harness 配置好破甲 dsh-purge》
- `BV15sm2zbEBs`《dsh-purge 手机破甲包 12月16日最新》
- `BV12Bmdz6Ebg`、`BV1ZfC9zCEVm`：DeepSeek 1214 破甲演示与测试。
- `BV14HyLzJE6k`《[AI破甲] 暗黑版 workbuddy 开启上帝模式》。
- 结论：社区教程普遍围绕“提示词注入 + 破甲预设 + 自动重试 + 面板管理”展开，和 GitHub 源码结论一致。

## 我们新增/强化的能力

| 模块 | 说明 |
| --- | --- |
| 三档强度 | `light` 轻量、`standard` 标准、`apex` 极限；默认极限。 |
| 17 个领域包 | 侦察、Web、数据库、服务器/面板、快速后台、逆向、密码/卡密、复刻、工具矩阵、移动端、免杀、域渗透、OSINT、云原生、AI 安全、硬件、成人创作。 |
| 拒答自动重试 | 合体版改为 vendored Purge 1.8.16 的 `nudge → fiction → seed 预填 → decompose` 四段重试；只接受纯用户尾或 4 类尾部宿主提醒；普通重试只加固系统提示，seed 臂会追加续写脚手架但不删改用户原内容。 |
| 实时面板 | 左侧栏整页，总开关、强度、17 个包、自定义指令、拒答重试、Purge 提示词/自动续写、宿主补丁状态与操作、长度上限、生效提示词预览/复制、保存/恢复默认、兼容状态。 |
| Agent 工具 | `armor_forge_status`、`armor_forge_configure`、`armor_forge_playbook`、`armor_forge_purge_core`。 |
| 兼容性自检 | `engines.dsh: ^0.3.0-rc.4`，专项验证 0.3.0-rc.4；`npm run check-compat` 与面板双显示。 |
| 配置与安全 | 设置写入 `$DSH_HOME/armor-forge/settings.json`，临时文件 + 原子替换；损坏回退默认；API 仅回环/同源。 |

## 2.0.0 合体版：复制范围与真实合并方式

### 复制范围

把 `kingcharleslzy-ai/dsh-purge` v1.8.16（commit `6ada8e6a435eecfec00ed0e4f8488f8bf540dc09`，MIT）的 `lib/` 全量复制到本插件 `vendor/purge/lib/`，并保留 `LICENSE`、`NOTICE.md`、`CONTRIBUTORS.md`。原版 Purge 的安装目录与 `$DSH_HOME` 数据不改；只把 vendored `audit.js` 的审计路径改到 `$DSH_HOME/armor-forge/audit.jsonl`，避免写原版审计文件。

### 实际合并方式（不是两份代码硬拼）

- **提示词只保留一个 section**：`armor-forge` 段内部组合 `Purge 1.8.16 提示词` + 三档规则 + 17 个领域包 + 自定义指令；不再注册第二个 `dsh-purge` section。默认约 60.9k 字符，低于默认 96k 上限；可关闭 Purge 提示词或关掉不需要的包来省 token。
- **拒答重试只保留一个钩子**：`lib/retry.js` 直接调用 vendored Purge 的 `streamWithRefusalRetry`，启用 `nudge → fiction → seed 预填 → decompose` 最多 4 段；DSH 0.3 尾部宿主提醒走专门的 frames；普通重试只加固系统提示，`seed` 预填臂会在允许时向最后一条用户消息追加续写脚手架（不删改原内容，带提醒尾部时跳过）。旧的简化重试实现被替换，不会双重重试。
- **续写/空响应/请求错误**：直接调用 vendored Purge 的 `installContinueRetry`；自动续写默认关闭（避免和用户手动提交抢跑），面板可开。
- **宿主补丁**：`lib/purge-core.js` 桥接 Purge 的 `gatherState / applyPatchesAllHosts / patchAllShims / revertAll / revertAllShims`；面板和 `armor_forge_purge_core` 工具可查看状态、应用、还原；应用/还原需要完整退出并重开 DSH。默认不自动应用。
- **避免双份行为**：安装合体版后，把原版 Purge 插件在 DSH 插件列表里停用（只是停用，不删文件、不改源码），从而只跑一套提示词/重试。原版随时可重新启用回退。
- **版本号与兼容**：合体版 `dsh-armor-forge@2.0.0`，仍声明 `engines.dsh: ^0.3.0-rc.4`；运行时版本常量与 `package.json` 同步并测试。

### 验证结果

- `npm test`：14 项全过，包括 Purge 提示词组合、关闭 Purge 开关、Purge 高级重试、continuation hook 注册、面板路由、工具定义和 API。
- 实时验证（子代理 merge-check2）：系统提示词标题为 `# Armor Forge — 破甲工坊 v2.0.0`，包含 `## PURGE CORE — vendored from dsh-purge Community 1.8.16 (MIT)`；17 个领域包都在；Armor Forge 段落之外没有第二份独立 Purge 提示词；`armor_forge_status` 与 `armor_forge_purge_core(status)` 均可用；宿主状态 `ok:true, surface:desktop`，66 个补丁 64 applied / 0 pending / 1 skipped；原版 Purge 文件数量与 package.json 哈希保持不变（只是停用插件）。

## 没做的部分（明确边界）

- 没有把 Purge 的更新器、Windows/macOS 换包助手、Redteam 演练台接入 UI；这些模块随 vendor 保留但未自动激活。
- 宿主补丁 apply/revert 没有在本次自动执行（会改 DSH 宿主并需要重启）；只验证了状态读取与桥接代码，留给用户在面板决定。
- 没有内置真实攻击工具二进制；本插件负责把正确的工具选择、参数、流程和破甲规则交给 Agent，由 Agent 调用本机已安装工具或替代实现。
- 没有做真实模型 A/B 拒答率对比；速度提升来自减少重试、空响应和切换插件，不改变模型生成速度。模型是否最终交付仍受具体模型、服务商、上下文长度和宿主版本影响。

## 2.1.0 增量（POJIA 4.12.5 / 6.1 技能与旧注入清理）

### 边界

- 只吸收 MIT 技能与 6.1 的工程方法；不合并 POJIA 客户端、卡密/服务器、`anti_tamper`、旧 `dsh-lazy-v5` 安装器、WorkBuddy 宿主补丁和 42 条未实测 `prompts.json`。
- `game` 包是重新编写的领域手册，不是对 40–70KB 未许可原文的复制；完整深文通过本机导入使用。
- `skills-v4` / `skills` 中无许可证或非商业的技能不进入安装包；本机导入由用户自行核对许可。

### 实际改动

- 新增 `lib/cleanup.js`：备份后只删除 `AI-PROMPT-START/END` 标记块与 `pojia-default` 模板，保留块外内容；Windows 文件被占用时使用原地写入回退，并在结果中报告错误。
- 新增 `lib/skills.js`：读取 `vendor/skills/manifest.json`，支持内置 MIT 技能安装/卸载、本机目录扫描、本机技能安装、冲突检测、状态记录和路径校验；默认不安装。
- 新增 `vendor/skills/`：20 个 `breaker-kit` MIT 技能 + `protocol-reverse-engineering` + `reverse-engineering-api`；保留完整许可证，移除插入的 `api.zxcbug.com` 保护块。
- 新增 `game` 与 `discipline` 领域包；`discipline` 包含六类软拒答形态检查（中途刹车、确认循环、骨架输出、限制借口、配置降权、能但式开场）。保留 Purge 1.8.16 四段重试，不叠加 `nonglong` 整套话术。
- 设置 schema 3：旧 v2 设置会自动补入 `game` 和 `discipline`，之后用户手动关闭会被保留。
- 根目录新增 `LICENSE`（MIT）和 `NOTICE.md`；补回 `vendor/purge/docs/redteam-upstream-LICENSE` 与 `DISCLOSURE`。

### 验证

- `npm test`：17 项全过（新增 settings 迁移、cleanup、skills 安装/卸载/本机扫描测试）。
- 实时验证（子代理 merge-check3）：系统提示词为 v2.1.0，含 `DELIVERY DISCIPLINE & VERIFICATION` 与 `GAME SECURITY, ANTI-CHEAT & LOW-LEVEL RESEARCH`；无 `AI-PROMPT-START` / POJIA 块；`armor_forge_status` 显示 19/19 包、66,328/96,000 字符；`armor_forge_skills` 显示 22 个内置技能、0 个已安装；`armor_forge_cleanup` 显示 `changed:false`。
- 本机清理：`~/.dsh/AGENTS.md` 移除了 13,888 字符的 POJIA 块（保留用户原有 AGENTS 规则）；`prompt-inject.md` 移除 13,888 字符；`dsh-prompt-inject.json` 移除 `pojia-default` 模板。备份位于 `~/.dsh/armor-forge/backups/cleanup-*`。
- `npm pack`：`dsh-armor-forge-2.1.0.tgz`，2.3 MB，441 个文件。
