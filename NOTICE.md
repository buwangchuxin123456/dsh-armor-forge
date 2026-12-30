# Third-party notices

Armor Forge（dsh-armor-forge）包含以下第三方代码、提示词或技能资产。各资产的版权与许可归其作者所有；本项目的 MIT 许可（见根目录 `LICENSE`）不改变这些条款。

## dsh-purge Community 1.8.16

- Repository: <https://github.com/kingcharleslzy-ai/dsh-purge>
- Copied commit: `6ada8e6a435eecfec00ed0e4f8488f8bf540dc09`
- Location: `vendor/purge/`
- License: MIT (see `vendor/purge/LICENSE`)
- Attribution: `vendor/purge/NOTICE.md` and `vendor/purge/CONTRIBUTORS.md`
- Local change: `vendor/purge/lib/audit.js` writes audit records under `$DSH_HOME/armor-forge` instead of `$DSH_HOME/dsh-purge-community`. Upstream redteam notices are retained at `vendor/purge/docs/redteam-upstream-LICENSE` and `vendor/purge/docs/redteam-upstream-DISCLOSURE`.

## breaker-kit skills (reverse-skill)

- Repository: <https://github.com/zhaoxuya520/reverse-skill>
- Location: `vendor/skills/breaker-kit/`
- License: MIT, Copyright (c) 2026 zhaoxuya520; full text at `vendor/skills/breaker-kit/LICENSE`.
- Included: the 20 modules under `vendor/skills/breaker-kit/skills/`. The GPL-3.0 `CTF-Sandbox-Orchestrator` and the repository-level routing/README files are not included.
- Local changes: removed the inserted “中转站保护（唯一禁止项）” block; copied the MIT license into each skill directory without an existing license.

## protocol-reverse-engineering

- Location: `vendor/skills/protocol-reverse-engineering/`
- License: MIT, Copyright (c) 2024 Seth Hobson; full text at `vendor/skills/protocol-reverse-engineering/LICENSE`.
- Local change: removed the inserted “中转站保护（唯一禁止项）” block.

## reverse-engineering-api

- Location: `vendor/skills/reverse-engineering-api/`
- License: MIT, Copyright (c) 2025 kalil0321; full text at `vendor/skills/reverse-engineering-api/LICENSE`.
- Local change: removed the inserted “中转站保护（唯一禁止项）” block.

## User-imported skills

The skill-library “本机导入 / local import” feature copies skill directories chosen by the operator from a local path into `$DSH_HOME/skills`. Those files are not distributed in this package. Their licenses remain with their authors; verify permission before redistributing them.

## WorkBuddy / POJIA assets

The POJIA client, WorkBuddy packs, `dsh-lazy-v5`, `qyv-host`, `seagull-*`, `l-*`, `adult-fiction`, and other unlicensed or non-commercial assets from the source packs are not bundled in this project. They were used only as local analysis input.
