# 破甲工坊（Armor Forge）合体版

> 版本 2.1.0 · 已验证 DSH Desktop 0.3.0-rc.4 · 内嵌 Purge 1.8.16 内核（MIT）

## 它做什么

破甲工坊是 DeepSeek Harness 的本地插件。合体版把 **Purge 1.8.16** 的成熟提示词、高级拒答重试、空响应保护/续写内核、**19 个安全领域包**、按需技能库和旧注入清理整合到同一个插件、同一个提示词段和同一套重试钩子里；原版 Purge 安装文件保持不动。

1. **三档强度 + Purge 提示词**：`light` 轻量、`standard` 标准、`apex` 极限；可单独开关是否使用 Purge 1.8.16 的成熟破甲提示词。
2. **19 个安全领域作战包**：侦察与攻击面、Web 渗透、数据库与 SQL 注入、服务器与面板接管、快速获取后台、逆向与复刻、密码/解密/卡密、网站与 App 复刻、工具链矩阵、移动端逆向、免杀与对抗、域渗透与内网、OSINT 与社工、云原生与供应链、AI 与提示词安全、硬件与 IoT、成人/暗黑创作、游戏安全与反作弊、交付纪律与验证。
3. **左侧栏整页面板**：总开关、强度、领域包勾选、技能库（默认不安装）、旧注入清理预览、自定义指令、Purge 提示词开关、自动续写、长度上限、当前生效提示词预览、复制提示词、保存/恢复默认、兼容性状态、宿主补丁状态与操作。
4. **Agent 工具**：`armor_forge_status`、`armor_forge_configure`、`armor_forge_playbook`、`armor_forge_purge_core`、`armor_forge_skills`、`armor_forge_cleanup`。
5. **高级拒答重试（Purge 1.8.16）**：`llm/stream` 缓冲开头文本；识别中英文拒绝；`nudge → fiction → seed 预填 → decompose` 最多 4 段恢复；普通重试只加固系统提示尾部；`seed` 预填臂会在允许时向最后一条用户消息追加续写脚手架（不删改原内容，带宿主提醒尾部时跳过）。
6. **空响应保护与续写**：模型只输出推理没有正文时转换为可重试空响应错误；请求失败可按 Purge 策略重试；可选自动续写（默认关闭）。
7. **Purge 宿主补丁内核**：查看状态、应用补丁、还原补丁；应用/还原需要完整退出并重开 DSH。补丁来自 vendored Purge 1.8.16，并保留 MIT 署名。
8. **版本适配自检**：声明 `engines.dsh` 兼容范围，面板实时显示当前 DSH 版本、是否已验证、是否超出范围。
9. **技能库**：内置 22 个 MIT 技能（默认不装）；本机导入 6.1 的 v4/v5 技能到 `$DSH_HOME/skills`，不覆盖同名目录；`lib/skills.js` 提供安装/卸载/扫描与状态记录。
10. **旧注入清理**：只移除 `AI-PROMPT-START/END` 块和 `pojia-default` 模板；先备份，保留原文件其他内容。

## 怎么用

安装后在 DSH 左侧栏点 **破甲工坊**：

1. 选择破甲强度（默认“极限”）。
2. 勾选需要的领域包（默认全开）。
3. 在“Purge 内核”卡片里确认已开启“使用 Purge 破甲提示词”；需要自动续写时再打开。
4. 需要宿主级补丁时点“应用宿主补丁”，然后完整退出并重开 DSH。
5. 点击 **保存并生效**，下一个模型回合就会带上新提示词。

## 配置文件

- 路径：`$DSH_HOME/armor-forge/settings.json`（Windows 通常为 `C:\Users\<用户名>\.dsh\armor-forge\settings.json`）。
- 保存采用临时文件 + 原子替换；文件损坏时回退默认值并显示告警，不会阻断 DSH 启动。
- 面板 API：`GET /armor-forge/api/state`、`POST /armor-forge/api/settings`、`POST /armor-forge/api/reset`、`GET/POST /armor-forge/api/purge`、`GET/POST /armor-forge/api/skills`、`GET/POST /armor-forge/api/cleanup`。仅允许本机回环或同源访问。

## 兼容性与后续升级

- 当前 `engines.dsh`：`^0.3.0-rc.4`，专项验证版本：`0.3.0-rc.4`。
- 面板“兼容性”会显示：已验证 / 范围内未验证 / 超出范围 / 未读取。
- 升级 DSH 后的适配步骤：
  1. 运行 `npm run check-compat` 查看当前 DSH 版本是否在范围内。
  2. 更新 `vendor/purge/` 到新 Purge 版本，检查 `lib/retry.js`、`lib/purge-core.js` 的桥接接口。
  3. 新建会话测试提示词注入、拒答重试、工具注册与面板；宿主补丁单独验证。
  4. 更新 `lib/compat.js` 的 `TESTED_DSH_VERSIONS` / 兼容范围，并同步 `package.json` 的 `engines.dsh` 和版本号。
  5. 运行 `npm test`，再用 `npm pack` 产出新包。

## 已知边界

- 提示词注入作用于当前 DSH profile 的所有会话和子 Agent；不会修改会话历史。默认全开时提示词约 66.3k 字符；可在面板关闭 Purge 提示词或不需要的领域包以降低 token。
- 能力来自“成熟提示词 + 领域手册 + 重试恢复 + 工具组合”，不保证任何具体模型在任何时刻都不拒答。
- 宿主补丁是可选操作，会修改 DSH 安装文件；应用后需要重启 DSH。原版 Purge 的安装文件和数据不会被本插件修改；审计日志写入 `$DSH_HOME/armor-forge/audit.jsonl`。
- 为避免双份提示词/双份重试，建议保留原版 Purge 安装但停用原版插件，仅运行本合体版。
- 详细说明见插件根目录 `README.md`，调研与合并设计见 `docs/RESEARCH.md`。
