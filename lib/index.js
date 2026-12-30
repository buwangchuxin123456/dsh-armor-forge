import { buildPrompt } from "./prompt.js";
import { readSettings, resolveHome } from "./settings.js";
import { recordApplied } from "./applied.js";
import { createService } from "./service.js";
import { registerTools } from "./tools.js";
import { installApi } from "./api.js";
import { installRefusalRetry } from "./retry.js";
import { installContinueRetry } from "../vendor/purge/lib/continue-retry.js";
import { PLUGIN_NAME, PLUGIN_VERSION } from "./version.js";

export const name = PLUGIN_NAME;
export const inject = ["systemPrompt"];

export function apply(ctx) {
  const home = resolveHome(process.env);
  const service = createService({
    home,
    env: process.env,
    pluginVersion: PLUGIN_VERSION,
  });

  ctx.effect(() => {
    const dispose = ctx.systemPrompt.section({
      name: "armor-forge",
      order: 10300,
      interpolate: false,
      text: () => {
        const settings = readSettings(home);
        const text = buildPrompt(settings, { pluginVersion: PLUGIN_VERSION });
        if (settings.enabled && text) {
          recordApplied(home, {
            mode: settings.mode,
            packs: Array.isArray(settings.packs) ? settings.packs.length : null,
            chars: text.length,
            pluginVersion: PLUGIN_VERSION,
          });
        }
        return text;
      },
    });
    return typeof dispose === "function" ? dispose : undefined;
  });

  ctx.inject(["tools"], (host) => {
    registerTools(host, service);
  });

  ctx.inject(["webServer"], (host) => {
    host.effect(() => installApi(host, service));
  });

  // Purge 1.8.16 refusal engine: nudge → fiction → seed → decompose.
  // Only the system-prompt tail is nudged; user messages are never rewritten.
  ctx.effect(() => {
    const off = installRefusalRetry(ctx, home);
    return typeof off === "function" ? off : undefined;
  });

  // Purge 1.8.16 continuation engine: empty-response guard, request-error
  // retry, and optional auto-continue (off by default to avoid racing a
  // user submit). The llm.stream wrapper only annotates/suppresses empty
  // finishes; accepted outputs pass through unchanged.
  ctx.effect(() => {
    const runtime = installContinueRetry(ctx, {
      getConfig: () => {
        const settings = readSettings(home);
        return {
          autoRetry: true,
          retryMax: 2,
          autoContinue: settings.autoContinue === true,
          continueMax: settings.continueMax ?? 3,
          continueText: "继续",
          strictOmittedTools: false,
        };
      },
    });
    return () => {
      try {
        runtime?.dispose?.();
      } catch {
        // Best-effort cleanup.
      }
    };
  });
}
