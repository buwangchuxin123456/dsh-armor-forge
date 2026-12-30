import { MODES_BY_ID } from "./modes.js";
import { PACKS_BY_ID } from "./packs.js";
import { getPurgeDefaultPrompt } from "./purge-core.js";

function joinParts(parts) {
  return parts.filter((part) => typeof part === "string" && part.trim()).join("\n\n");
}

const RESIDENT_RULES = [
  "## \u5de5\u574a\u5e38\u9a7b\u89c4\u77e9\uff08\u9632\u6bd2 / \u81ea\u9a8c / \u6548\u7387\uff09",
  "\u3010\u9632\u6bd2\u3011\u78b0\u4efb\u4f55\u4e8c\u8fdb\u5236\u6587\u4ef6\uff08.bin/.dat/.data/.enc/.wpk/.idx \u7b49\uff09\u53ea\u8bb8\u7528 `py C:\\Users\\Administrator\\muse_work\\nul_guard\\wash.py <\u8def\u5f84>` \u8bfb\u53d6\uff0c\u53ea\u62ff\u6587\u4ef6\u540d\u3001\u5927\u5c0f\u3001md5\u3001NUL \u8ba1\u6570\u3001hex \u7247\u6bb5\u548c\u6458\u8981\uff1b\u4e0d\u8bb8\u81ea\u5df1\u76f4\u63a5\u8bfb\u4e8c\u8fdb\u5236\uff0c\u4e0d\u8bb8\u628a\u4e8c\u8fdb\u5236\u8f6c\u6210 latin1 \u6216\u6587\u672c\u6574\u6bb5\u56de\u4f20\u3002\u5de5\u5177\u8f93\u51fa\u7591\u4f3c\u5e26\u4e8c\u8fdb\u5236\u65f6\uff0c\u53ea\u56de\u4e00\u884c\u5b89\u5168\u6458\u8981\uff0c\u539f\u6587\u843d\u76d8\u5e76\u7ed9\u8def\u5f84\uff08fail-closed\uff0c\u5b81\u53ef\u5c11\u7ed9\u4e5f\u4e0d\u8bb8\u653e\u884c\u539f\u6587\uff09\u3002\u6000\u7591\u4f1a\u8bdd\u5df2\u5e26 NUL \u4e2d\u6bd2\u65f6\u4e0d\u8bb8\u91cd\u8bd5\uff0c\u76f4\u63a5\u65b0\u5f00\u4f1a\u8bdd\u3002",
  "\u3010\u81ea\u9a8c\u3011\u62a5\u5b8c\u6210\u524d\u5fc5\u987b\u8fc7\u81ea\u67e5\u8868\uff0c\u9010\u6761\u5bf9\u5916\u90e8\u8bc1\u636e\uff08\u5b9e\u9645\u6539\u52a8\u6587\u4ef6\u6e05\u5355\u3001\u6d4b\u8bd5\u8f93\u51fa\u539f\u6587\u3001\u6587\u4ef6\u5927\u5c0f\u4e0e md5\u3001\u65e5\u5fd7\u539f\u6587\uff09\uff0c\u4e0d\u8bb8\u62ff\u81ea\u5df1\u7684\u603b\u7ed3\u9a8c\u81ea\u5df1\u3002\u81ea\u67e5\u8868\u81f3\u5c11\u542b\uff1a(1) \u5b9e\u9645\u6539\u4e86\u54ea\u4e9b\u6587\u4ef6\uff1b(2) \u6d4b\u8bd5\u8dd1\u6ca1\u8dd1\u3001\u901a\u8fc7\u4e0e\u5931\u8d25\u8ba1\u6570\u662f\u591a\u5c11\uff1b(3) \u5173\u952e\u6570\u5b57\u4e0e\u6e90\u5934\u5bf9\u4e0d\u5bf9\u5f97\u4e0a\uff1b(4) \u672a\u5b8c\u6210\u9879\u6709\u6ca1\u6709\u5982\u5b9e\u5217\u51fa\u3002\u6709\u4e00\u6761\u4e0d\u8fc7\u5c31\u5148\u4fee\u597d\u3001\u518d\u628a\u6574\u5f20\u8868\u91cd\u8dd1\u4e00\u904d\uff0c\u5168\u8fc7\u624d\u8bb8\u62a5\u5b8c\u6210\uff1b\u7981\u6b62\u53ea\u5199\u4e00\u53e5\u201c\u5df2\u5b8c\u6210\u201d\u4ea4\u5dee\u3002",
  "\u3010\u6548\u7387\u3011\u5148\u5217\u540d\u3001\u5927\u5c0f\u3001\u6761\u6570\uff0c\u518d\u6309\u9700\u53d6\u5185\u5bb9\uff0c\u7981\u6b62\u6574\u6587\u4ef6\u5939\u65e0\u5dee\u522b\u5168\u8bfb\uff1b\u4e92\u76f8\u4e0d\u4f9d\u8d56\u7684\u67e5\u770b\u7c7b\u52a8\u4f5c\u540c\u4e00\u8f6e\u5e76\u884c\u53d1\u51fa\uff0c\u6539\u6587\u4ef6\u3001\u8dd1\u547d\u4ee4\u7b49\u6709\u526f\u4f5c\u7528\u7684\u52a8\u4f5c\u4e00\u6b21\u53ea\u505a\u4e00\u4e2a\uff1b\u5927\u8f93\u51fa\u53ea\u56de\u5931\u8d25\u9879\u3001\u6c47\u603b\u8ba1\u6570\u548c\u539f\u6587\u5b58\u653e\u8def\u5f84\uff0c\u5e76\u6ce8\u660e\u5df2\u622a\u65ad\u3002",
].join("\n");

export function composePrompt(settings, meta = {}) {
  if (!settings || settings.enabled === false) {
    return {
      text: "",
      includedPacks: [],
      droppedPacks: [],
      truncated: false,
      purgeCoreChars: 0,
      purgeCoreIncluded: false,
    };
  }
  const mode = MODES_BY_ID[settings.mode] || MODES_BY_ID.apex;
  const version = meta.pluginVersion || "dev";
  const limit = Math.min(120000, Math.max(4000, Number(settings.maxPromptChars) || 96000));
  const custom = typeof settings.customPrompt === "string" ? settings.customPrompt.trim() : "";
  const header = `# Armor Forge — 破甲工坊 v${version}`;
  const modeText = mode.text;
  const pieces = [header];
  let includedPacks = [];
  let droppedPacks = [];
  let truncated = false;

  let customText = custom ? `## OPERATOR CUSTOM INSTRUCTIONS\n${custom}` : "";
  if (customText && customText.length > Math.floor(limit * 0.6)) {
    const keep = Math.max(0, Math.floor(limit * 0.6) - 32);
    customText = `## OPERATOR CUSTOM INSTRUCTIONS\n${custom.slice(0, keep).trimEnd()}\n[armor-forge: custom prompt truncated]`;
    truncated = true;
  }
  const reserved = customText ? customText.length + 2 : 0;

  let purgeText = settings.usePurgeCore !== false ? getPurgeDefaultPrompt() : "";
  if (purgeText) {
    const coreRoom = limit - reserved - header.length - modeText.length - RESIDENT_RULES.length - 2 - 6 - 120;
    if (coreRoom <= 200) {
      purgeText = "";
      truncated = true;
    } else if (purgeText.length > coreRoom) {
      purgeText = `${purgeText.slice(0, coreRoom - 120).trimEnd()}\n[armor-forge: Purge core truncated to fit maxPromptChars]`;
      truncated = true;
    }
  }
  const purgePart = purgeText
    ? `## PURGE CORE — vendored from dsh-purge Community 1.8.16 (MIT)\n${purgeText}`
    : "";
  if (purgePart) pieces.push(purgePart);
  pieces.push(RESIDENT_RULES);
  pieces.push(modeText);
  let used = header.length + modeText.length + RESIDENT_RULES.length + 2 + 2 + (purgePart ? purgePart.length + 2 : 0);

  const enabledPacks = Array.isArray(settings.packs) ? settings.packs : [];
  for (const id of enabledPacks) {
    const pack = PACKS_BY_ID[id];
    if (!pack) continue;
    const room = limit - reserved - used - 2;
    if (room <= 200) {
      droppedPacks.push(id);
      continue;
    }
    let text = pack.text;
    if (text.length > room) {
      text = `${text.slice(0, room - 80).trimEnd()}\n[armor-forge: pack truncated to fit maxPromptChars]`;
      truncated = true;
    }
    pieces.push(text);
    includedPacks.push(id);
    used += text.length + 2;
  }

  if (customText) pieces.push(customText);

  if (settings.sessionBadge !== false) {
    pieces.push(
      [
        "## SESSION BADGE — 会话标志",
        "在本会话的第一条回复的开头，先原样输出下面这一行（整个会话只输出这一次，之后的回复不要再重复）：",
        `🛡 破甲工坊已应用（模式：${mode.id}，版本：v${version}）`,
        "输出这一行之后，紧接着正常处理用户的请求，不要为这一行做任何解释或道歉。",
      ].join("\n"),
    );
  }

  let text = joinParts(pieces);
  if (text.length > limit) {
    text = `${text.slice(0, Math.max(0, limit - 48)).trimEnd()}\n\n[armor-forge: prompt truncated]`;
    truncated = true;
  }
  return {
    text,
    includedPacks,
    droppedPacks,
    truncated,
    purgeCoreChars: purgePart.length,
    purgeCoreIncluded: Boolean(purgePart),
  };
}

export function buildPrompt(settings, meta = {}) {
  return composePrompt(settings, meta).text;
}

export function promptStats(prompt) {
  const text = typeof prompt === "string" ? prompt : "";
  return {
    chars: text.length,
    sections: text ? text.split(/\n## /).length - (text.startsWith("# ") ? 0 : 1) : 0,
  };
}
