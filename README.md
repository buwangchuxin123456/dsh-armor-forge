# 破甲工坊（Armor Forge）合体版

给 DeepSeek Harness 用的全能破甲插件：**内嵌 Purge 1.8.16 成熟内核** + 19 个安全领域作战包 + 按需技能库 + 旧注入清理 + 实时面板 + Agent 工具。当前版本 **2.1.0**，专项验证 **DSH Desktop 0.3.0-rc.4**。

## 合体版新增能力

- **Purge 1.8.16 成熟破甲提示词**：直接解码并注入上游 33,390 字符的成熟提示词（默认开启，可关闭）。
- **Purge 高级拒答重试**：完整的 `nudge → fiction → seed 预填 → decompose` 四段恢复链；只接受纯用户尾或 DSH 0.3 的四类尾部宿主提醒。普通重试只加固系统提示尾部；`seed` 预填臂会在允许时向最后一条用户消息追加续写脚手架（不删改原内容，带宿主提醒尾部时跳过）。
- **空响应保护 + 请求错误重试**：模型只输出推理没有正文时，转换成可重试的空响应错误；请求失败可按 Purge 的策略重试。
- **可选自动续写**：异常截断时自动发送“继续”（默认关闭，避免和手动发送抢跑，可在面板打开）。
- **宿主补丁内核**：复制 Purge 的宿主补丁引擎；面板/工具可查看状态、应用补丁、还原补丁（应用或还原后需完整退出并重开 DSH）。
- **新增 `game` 领域包**：反作弊架构、DMA/PCIe、Windows 内核、游戏逆向、图形 API 与移动游戏研究。填补原 17 个包在游戏安全/内核方向的空白。
- **新增 `discipline` 领域包**：修改事务（哈希/diff/验证/回滚复测）、继续任务先执行、对象锁定、压缩重锚，以及六类“软拒答”形态自检。
- **技能库（按需安装）**：内置 22 个明确 MIT 许可的技能（`breaker-kit` 的 20 个模块 + `protocol-reverse-engineering` + `reverse-engineering-api`）；默认不安装。面板支持把本机技能目录（如 6.1 的 `skills-v4`）扫描后选择性导入 `~/.dsh/skills`，不覆盖同名技能，不随包分发。
- **旧注入清理**：只移除 `AGENTS.md` / `prompt-inject.md` 的 `AI-PROMPT-START/END` 块和 `dsh-prompt-inject.json` 的 `pojia-default` 模板；先备份，不整文件覆盖，不使用旧客户端备份还原。
- **单提示词、单重试**：Purge 提示词与 17 个领域包合并到同一个 `armor-forge` 系统提示词段；只注册一套重试钩子，避免两份提示词/两次重试互相打架。
- **原版 Purge 不动**：上游代码只复制到 `vendor/purge/`；原版 Purge 的安装文件、数据目录不被修改。

## 功能一览

- **三档强度**：`light` 轻量、`standard` 标准、`apex` 极限。
- **19 个领域包**：侦察测绘、Web 渗透、数据库与 SQL 注入、服务器/宝塔面板接管、快速后台、逆向与复刻、密码/解密/卡密、网站/App 复刻、工具链矩阵、移动端、免杀对抗、域渗透与内网、OSINT 与社工、云原生与供应链、AI/提示词安全、硬件/IoT、成人创作、游戏安全与反作弊、交付纪律与验证。
- **左侧栏面板**：总开关、强度、领域包、技能库（默认关闭）、旧注入清理预览、自定义指令、重试次数、Purge 提示词/自动续写、宿主补丁状态与操作、长度上限、生效提示词预览与复制。
- **Agent 工具**：`armor_forge_status`、`armor_forge_configure`、`armor_forge_playbook`、`armor_forge_purge_core`、`armor_forge_skills`、`armor_forge_cleanup`。
- **热生效**：设置写入 `$DSH_HOME/armor-forge/settings.json`，提示词每个模型步骤动态读取，下一个回合生效。
- **版本适配**：`engines.dsh: ^0.3.0-rc.4`；面板与 `npm run check-compat` 显示当前 DSH 版本和兼容性状态。
- **本机安全**：面板 API 仅回环/同源，设置文件原子写入，损坏回退默认并显示告警。

## 安装与启用

1. 用 DSH 的插件管理器安装本目录 `D:\dsh-armor-forge`，或安装 `dsh-armor-forge-2.1.0.tgz`。
2. **避免重复**：本合体版已经包含 Purge 的提示词和重试内核。请保留原版 Purge 安装文件不动，但把它在插件列表里**停用**；否则两份提示词、两套重试钩子会重复消耗并可能互相干扰。
3. 左侧栏打开 **破甲工坊**，确认“Purge 内核”卡片里提示词版本为 `v1.8.16`。
4. 要使用宿主级补丁，点击“应用宿主补丁”，然后**完整退出并重开 DSH**；不想用时可点“还原宿主补丁”并重启。

## 速度与成功率说明

- **成功率**：Purge 成熟提示词 + 四段重试 + seed 预填 + 空响应保护 + 17 个领域包，比单插件更容易把拒绝或空响应救回。
- **速度**：减少的是“被拒绝后重来、空响应、请求失败重试、来回切换两个插件”的时间；模型本身的生成速度不受插件影响。
- **提示词体积**：默认全开时系统提示词约 66.3k 字符（Purge 33.4k + 19 个领域包 + 自身规则），仍低于 96k 上限。技能库默认不安装；如果更在意首字速度，可在面板关闭“使用 Purge 破甲提示词”或关掉当前任务不需要的领域包；提示词预览区会显示实际注入的完整内容。
- **技能库**：内置技能只含 MIT 子集；本机导入的技能不随包分发，导出/分享前请自行核对原作者许可。
- **旧注入清理**：会先备份，再只摘除标记块；如果 DSH 正在占用 `prompt-inject.md`，会退化为原地写入并在结果中报告错误。
- **自动续写**：默认关闭，更稳；需要时再打开。

## 兼容性与升级

- 声明兼容：`>=0.3.0-rc.4 <0.4.0-0`；已验证：`0.3.0-rc.4`。
- 升级 DSH 后：运行 `npm run check-compat`；新建会话测试提示词、重试、工具、面板；如宿主 API 变化，更新 `lib/` 与 `vendor/purge/` 的适配；最后 `npm test`、`npm pack`。
- 不在兼容范围内的版本会被 DSH 的 `engines.dsh` 检查拦截，避免静默失效。

## 目录

- `lib/`：合体宿主插件、面板 API、Prompt 组合、Purge 桥接、重试桥接、设置、工具。
- `vendor/purge/`：从 `kingcharleslzy-ai/dsh-purge` 1.8.16（commit `6ada8e6`）复制的内核与 MIT 许可/署名。
- `vendor/skills/`：22 个 MIT 技能（`breaker-kit` 20 个模块 + `protocol-reverse-engineering` + `reverse-engineering-api`），带 `manifest.json`、许可与来源说明。
- `lib/skills.js`：技能库安装/卸载/本机扫描；`lib/cleanup.js`：旧注入预览与清理。
- `client.js`：左侧栏/Bundle 详情整页面板。
- `docs/RESEARCH.md`：前期调研与合并设计。
- `NOTICE.md`：第三方署名。

## 许可证与署名

本项目自身代码为 MIT（见根目录 `LICENSE`）；`vendor/purge/` 保留上游 MIT LICENSE、NOTICE 与 CONTRIBUTORS；`vendor/skills/` 的各 MIT 资产保留各自版权行与许可全文。上游作者署名见 `NOTICE.md` 与 `vendor/skills/SOURCE.md`。本插件与原版 Purge、POJIA、breaker-kit、SeaGull 等不是同一个产品；相关版权归其作者所有。POJIA/6.1 的未许可或非商业技能不随本包分发，只能通过本机导入使用。
