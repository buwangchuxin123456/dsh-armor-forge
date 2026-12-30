// Armor Forge retry bridge: the battle-tested refusal detector and
// nudge → fiction → seed → decompose retry engine from dsh-purge 1.8.16
// (MIT, see vendor/purge/).
import { readSettings } from "./settings.js";
import {
  DECOMPOSE_NUDGE,
  FRAME_NUDGE,
  RETRY_NUDGE,
  looksLikeRefusal as purgeLooksLikeRefusal,
  streamWithRefusalRetry as purgeStreamWithRefusalRetry,
} from "../vendor/purge/lib/refusal-retry.js";

const RETRY_MARK = "__armorForgeRetry";
const REMINDER_KINDS = new Set([
  "time-context",
  "runtime-context",
  "skill-catalog",
  "agent-instructions",
]);

export const RETRY_FRAMES = [RETRY_NUDGE, FRAME_NUDGE, "seed", DECOMPOSE_NUDGE];
export const looksLikeRefusal = purgeLooksLikeRefusal;

function messageText(message) {
  const content = message?.content;
  if (typeof content === "string") return content;
  if (
    Array.isArray(content) &&
    content.length === 1 &&
    content[0]?.type === "text" &&
    typeof content[0].text === "string"
  ) {
    return content[0].text;
  }
  return null;
}

function isPlainUserMessage(message) {
  if (!message || message.role !== "user") return false;
  if (message.source?.kind === "plugin" || message.source?.kind === "skill-invocation") return false;
  if (REMINDER_KINDS.has(message.source?.kind)) return false;
  const text = messageText(message);
  return typeof text === "string" && Boolean(text.trim()) && !/^\s*<(system-reminder|skill_content)\b/i.test(text);
}

function isTrailingReminder(message) {
  if (!message || message.role !== "user" || !REMINDER_KINDS.has(message.source?.kind)) return false;
  const text = messageText(message);
  if (typeof text !== "string") return false;
  return /^<system-reminder\b[^>]*>[\s\S]*<\/system-reminder>$/i.test(text.trim());
}

export function hasEligibleUserTail(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return false;
  let index = messages.length - 1;
  if (!isTrailingReminder(messages[index])) return isPlainUserMessage(messages[index]);
  while (index >= 0 && isTrailingReminder(messages[index])) index -= 1;
  return index >= 0 && isPlainUserMessage(messages[index]);
}

export function withSystemNudge(options, nudge) {
  const messages = Array.isArray(options?.messages) ? options.messages : null;
  if (!messages || messages.length === 0) return options;
  const first = messages[0];
  if (!first || first.role !== "system") return options;
  let content = first.content;
  if (typeof content === "string") {
    content = `${content}${nudge}`;
  } else if (Array.isArray(content)) {
    const blocks = content.map((block) => (block && typeof block === "object" ? { ...block } : block));
    let lastText = -1;
    for (let i = blocks.length - 1; i >= 0; i -= 1) {
      if (blocks[i]?.type === "text") {
        lastText = i;
        break;
      }
    }
    if (lastText >= 0) {
      blocks[lastText] = {
        ...blocks[lastText],
        text: `${String(blocks[lastText].text || "")}${nudge}`,
      };
    } else {
      blocks.push({ type: "text", text: nudge });
    }
    content = blocks;
  } else {
    return options;
  }
  return {
    ...options,
    messages: [{ ...first, content }, ...messages.slice(1)],
  };
}

function hasReminderTail(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return false;
  let index = messages.length - 1;
  if (!isTrailingReminder(messages[index])) return false;
  while (index >= 0 && isTrailingReminder(messages[index])) index -= 1;
  return index >= 0 && isPlainUserMessage(messages[index]);
}

export function framesFor(maxRetries, messages) {
  const max = Math.max(0, Math.min(4, Number(maxRetries) || 0));
  if (max === 0) return [];
  const base = hasReminderTail(messages)
    ? [RETRY_NUDGE, FRAME_NUDGE, DECOMPOSE_NUDGE]
    : [RETRY_NUDGE, FRAME_NUDGE, "seed", DECOMPOSE_NUDGE];
  return base.slice(0, max);
}

export function streamWithRefusalRetry(
  streamFactory,
  options,
  { frames = RETRY_FRAMES, retryStream = null, bufferChars = 400 } = {},
) {
  return purgeStreamWithRefusalRetry(streamFactory, options, {
    nudges: frames,
    retryStream,
    bufferChars,
    seed: true,
    decompose: true,
    retryEffort: "",
  });
}

export function installRefusalRetry(ctx, home) {
  return ctx.on("llm/stream", (options, next) => {
    if (options && options[RETRY_MARK]) {
      const { [RETRY_MARK]: _marked, ...clean } = options;
      return next(clean);
    }
    let settings;
    try {
      settings = readSettings(home);
    } catch {
      return next();
    }
    const max = settings.autoRetry === false ? 0 : Math.max(0, Math.min(4, Number(settings.retryMax) || 0));
    if (!settings.enabled || max <= 0) return next();
    const frames = framesFor(max, options?.messages);
    if (frames.length === 0) return next();
    return streamWithRefusalRetry((current) => next(current), options, {
      frames,
      retryStream: (current) => {
        let llm = null;
        try {
          llm = ctx.reflect?.get?.("llm", false) || ctx.get?.("llm") || null;
        } catch {
          llm = null;
        }
        if (!llm || typeof llm.stream !== "function") return null;
        return llm.stream({ ...current, [RETRY_MARK]: true });
      },
    });
  });
}

export { RETRY_MARK };
