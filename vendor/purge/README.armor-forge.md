# 随包复制的 Purge 内核

本目录原样复制自 **dsh-purge Community v1.8.16**：

- 上游仓库：<https://github.com/kingcharleslzy-ai/dsh-purge>
- 复制提交：`6ada8e6a435eecfec00ed0e4f8488f8bf540dc09`（记录见 `SOURCE-COMMIT.txt`）
- 许可证：MIT，原版权与 `LICENSE`、`NOTICE.md`、`CONTRIBUTORS.md` 一并保留。
- 原插件安装文件与 `$DSH_HOME` 下的 Purge 数据没有被修改；这里是独立副本。

## 本副本唯一的本地改动

- `lib/audit.js` 的审计目录从 `$DSH_HOME/dsh-purge-community` 改为 `$DSH_HOME/armor-forge`，避免写入原版 Purge 的审计文件。

## 破甲工坊实际使用的模块

- `lib/core.js`：解码 Purge 成熟破甲提示词、读取宿主状态、应用/还原宿主补丁内核。
- `lib/refusal-retry.js`（及其依赖）：高级拒答重试：`nudge → fiction → seed 预填 → decompose`。
- `lib/continue-retry.js`（及其依赖）：空响应保护、请求错误重试、可选的自动续写。

完整 `lib/` 一并保留，方便后续升级时对照与补齐依赖；未使用的 Redteam、更新器、换包助手等模块不会在破甲工坊中自动激活。
