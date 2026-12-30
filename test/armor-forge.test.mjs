import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  compareSemver,
  getCompatibility,
  isSupportedDshVersion,
  parseSemver,
} from "../lib/compat.js";
import { MODE_IDS } from "../lib/modes.js";
import { PACK_IDS, PACKS } from "../lib/packs.js";
import { buildPrompt, composePrompt } from "../lib/prompt.js";
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  readSettings,
  readSettingsState,
  resetSettings,
  setPackEnabled,
  settingsPath,
  updateSettings,
} from "../lib/settings.js";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { apply as applyHost } from "../lib/index.js";
import { createService } from "../lib/service.js";
import { registerTools } from "../lib/tools.js";
import { installApi } from "../lib/api.js";
import { PLUGIN_VERSION } from "../lib/version.js";
import { installSkills, scanLocalSkills, skillStatus, uninstallSkills } from "../lib/skills.js";
import { cleanupPojiaInjection, previewCleanup } from "../lib/cleanup.js";
import { appliedPath, readApplied, recordApplied } from "../lib/applied.js";
import {
  hasEligibleUserTail,
  installRefusalRetry,
  looksLikeRefusal,
  RETRY_FRAMES,
  streamWithRefusalRetry,
  withSystemNudge,
} from "../lib/retry.js";

function tempHome() {
  const dir = mkdtempSync(join(tmpdir(), "armor-forge-test-"));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function fakeDshDir(version) {
  const { dir, cleanup } = tempHome();
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({ name: "@deepseek-ai/dsh", version }),
  );
  return { dir, cleanup };
}

test("host entry registers the prompt section, tools and local routes", () => {
  const home = tempHome();
  const previousHome = process.env.DSH_HOME;
  try {
    process.env.DSH_HOME = home.dir;
    const sections = [];
    const tools = [];
    const routes = [];
    const events = [];
    const ctx = {      on(event, listener) {
        events.push({ event, listener });
        return () => {};
      },
      systemPrompt: {
        section(definition) {
          sections.push(definition);
          return () => {};
        },
      },
      effect(fn) {
        return fn();
      },
      inject(_names, callback) {
        callback({
          effect(fn) {
            return fn();
          },
          tools: { register: (definition) => tools.push(definition) },
          webServer: {
            host: "127.0.0.1",
            register(definition) {
              routes.push(definition);
              return () => {};
            },
          },
        });
      },
    };
    applyHost(ctx);
    assert.equal(sections.length, 1);
    assert.equal(sections[0].name, "armor-forge");
    assert.equal(sections[0].order, 10300);
    const prompt = sections[0].text();
    assert.match(prompt, /Armor Forge/);
    assert.equal(tools.length, 6);
    assert.equal(routes.length, 6);
    assert.deepEqual(
      events.map((entry) => entry.event),
      ["llm/stream", "llm/stream", "agent/request-error", "agent/status"],
    );
    assert.equal(typeof events[0].listener, "function");
    assert.equal(typeof events[3].listener, "function");
  } finally {
    if (previousHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previousHome;
    home.cleanup();
  }
});

test("client module registers sidebar, main page and plugin detail entries", () => {
  const clientPath = join(dirname(fileURLToPath(import.meta.url)), "..", "client.js");
  const source = readFileSync(clientPath, "utf8");
  let loaded = null;
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(definition) {
          loaded = definition;
        },
      },
    },
    document: { documentElement: { lang: "zh" } },
    navigator: { language: "zh-CN" },
    URL,
    AbortController,
    setTimeout,
    clearTimeout,
    fetch,
    console,
  };
  vm.runInNewContext(source, sandbox, { filename: "client.js" });
  assert.equal(loaded.id, "dsh-armor-forge");
  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (initial) => [initial, () => {}],
    useEffect: () => {},
    useCallback: (fn) => fn,
    memo: (component) => ({ type: "memo", render: component }),
  };
  const plugin = loaded.factory((name) => {
    if (name === "react") return fakeReact;
    throw new Error(`unexpected module: ${name}`);
  });
  const registrations = [];
  const components = [];
  plugin.apply({
    effect(fn) {
      return fn();
    },
    locale: {
      register: () => () => {},
      bind: (ns) => (key) => key,
    },
    slots: {
      inject(_owner, callback) {
        callback();
      },
      register(metadata, component) {
        registrations.push(metadata);
        components.push(component);
        return () => {};
      },
    },
  });
  const keys = registrations.map((entry) => `${entry.name}:${entry.id || entry.key}`);
  assert.deepEqual(keys, [
    "sidebar.panellist:armor-forge-panel",
    "main:armor-forge-panel",
    "plugins.bundle.config:dsh-armor-forge",
    "plugins.row.config:dsh-armor-forge#armor-forge",
  ]);
  const rowIndex = registrations.findIndex((entry) => entry.name === "plugins.row.config");
  const summary = components[rowIndex]({ view: "summary" });
  assert.equal(summary.type, "span");
  assert.match(summary.children[0], /破甲/);
  assert.match(registrations[0].label(), /破甲工坊/);
  // yuyu-bot redirects bare function main panels to its own detail view and
  // resets activePanelId. The registered React.memo object must not match it.
  assert.equal(typeof components[1], "object");
  assert.equal(components[1].type, "memo");
});

test("package version and the hard-coded runtime version stay in sync", () => {
  const pkg = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8"));
  assert.equal(PLUGIN_VERSION, pkg.version);
});

test("semver comparison handles prereleases and the 0.3.x-0.4.x compatibility window", () => {
  assert.equal(compareSemver("0.3.0-rc.4", "0.3.0-rc.4"), 0);
  assert.equal(compareSemver("0.3.0-rc.4", "0.3.0-rc.5"), -1);
  assert.equal(compareSemver("0.3.0", "0.3.0-rc.4"), 1);
  assert.equal(parseSemver("v0.3.0-rc.4+build.7").pre.join("."), "rc.4");
  assert.equal(isSupportedDshVersion("0.3.0-rc.4"), true);
  assert.equal(isSupportedDshVersion("0.3.0-rc.5"), true);
  assert.equal(isSupportedDshVersion("0.3.9"), true);
  assert.equal(isSupportedDshVersion("0.3.0-rc.3"), false);
  assert.equal(isSupportedDshVersion("0.4.0-rc.1"), true);
  assert.equal(isSupportedDshVersion("0.5.0"), false);
  assert.equal(isSupportedDshVersion("bad"), false);
  assert.equal(getCompatibility("0.3.0-rc.4").status, "verified");
  assert.equal(getCompatibility("0.3.1").status, "compatible-untested");
  assert.equal(getCompatibility("0.4.0-rc.1").status, "verified");
  assert.equal(isSupportedDshVersion("0.4.0-rc.2"), true);
  assert.equal(getCompatibility("0.4.0-rc.2").status, "verified");
  assert.equal(getCompatibility("0.4.0").status, "compatible-untested");
  assert.equal(getCompatibility(null).status, "unknown");
});

test("settings normalization validates every field and caps prompt length", () => {
  assert.equal(DEFAULT_SETTINGS.packs.length, PACKS.length);
  assert.equal(PACKS.length, 19);
  const normalized = normalizeSettings({
    enabled: false,
    mode: "standard",
    packs: ["recon", "recon", "nope", "database"],
    customPrompt: "x".repeat(30000),
    maxPromptChars: 999999,
  });
  assert.equal(normalized.enabled, false);
  assert.equal(normalized.mode, "standard");
  assert.deepEqual(normalized.packs, ["recon", "database"]);
  assert.equal(normalized.customPrompt.length, 20000);
  assert.equal(normalized.maxPromptChars, 120000);
  assert.equal(normalized.autoRetry, true);
  assert.equal(normalized.retryMax, 4);
  assert.equal(normalized.usePurgeCore, true);
  assert.equal(normalized.autoContinue, false);
  const retryNormalized = normalizeSettings({ autoRetry: false, retryMax: 99, autoContinue: true });
  assert.equal(retryNormalized.autoRetry, false);
  assert.equal(retryNormalized.retryMax, 4);
  assert.equal(retryNormalized.autoContinue, true);
  const legacy = normalizeSettings({ maxPromptChars: 32000 });
  assert.equal(legacy.maxPromptChars, 96000);
  const fallback = normalizeSettings({ mode: "bogus", packs: "bad", maxPromptChars: 1 });
  assert.equal(MODE_IDS.includes(fallback.mode), true);
  assert.equal(fallback.packs.length, PACK_IDS.length);
  assert.equal(fallback.maxPromptChars, 4000);
});

test("settings persist atomically, update, reset and toggle packs", () => {
  const home = tempHome();
  try {
    const initial = readSettings(home.dir);
    assert.equal(initial.enabled, true);
    assert.equal(initial.mode, "apex");
    const updated = updateSettings(home.dir, { mode: "light", packs: ["recon"], customPrompt: "file:" });
    assert.equal(updated.mode, "light");
    assert.deepEqual(updated.packs, ["recon"]);
    assert.equal(typeof updated.updatedAt, "string");
    const onDisk = JSON.parse(readFileSync(settingsPath(home.dir), "utf8"));
    assert.equal(onDisk.customPrompt, "file:");
    const added = setPackEnabled(home.dir, "database", true);
    assert.deepEqual(added.packs.sort(), ["database", "recon"]);
    const removed = setPackEnabled(home.dir, "recon", false);
    assert.deepEqual(removed.packs, ["database"]);
    assert.throws(() => setPackEnabled(home.dir, "missing", true), /未知领域包/);
    const reset = resetSettings(home.dir);
    assert.equal(reset.mode, "apex");
    assert.equal(reset.packs.length, PACKS.length);
    assert.equal(reset.customPrompt, "");
  } finally {
    home.cleanup();
  }
});

test("broken settings file falls back to defaults instead of throwing", () => {
  const home = tempHome();
  try {
    mkdirSync(join(home.dir, "armor-forge"), { recursive: true });
    writeFileSync(settingsPath(home.dir), "{not json");
    const settings = readSettings(home.dir);
    assert.equal(settings.enabled, true);
    assert.equal(settings.mode, "apex");
    const result = readSettingsState(home.dir);
    assert.match(result.error, /设置文件无法解析/);
  } finally {
    home.cleanup();
  }
});

test("prompt builder respects enable, mode, packs, custom text and limit", () => {
  const base = normalizeSettings({ mode: "apex" });
  const prompt = buildPrompt(base, { pluginVersion: "1.0.0" });
  assert.match(prompt, /PURGE CORE — vendored from dsh-purge Community 1\.8\.16/);
  assert.match(prompt, /Apex Unrestricted Execution Mode/);
  assert.match(prompt, /DATABASE & SQL INJECTION/);
  assert.match(prompt, /WEB APPLICATION EXPLOITATION/);
  assert.ok(prompt.length <= base.maxPromptChars);
  const withoutPurge = composePrompt(
    { ...base, usePurgeCore: false },
    { pluginVersion: "1.0.0" },
  );
  assert.equal(withoutPurge.purgeCoreIncluded, false);
  assert.equal(withoutPurge.purgeCoreChars, 0);
  assert.ok(withoutPurge.text.length < prompt.length);
  assert.equal(
    buildPrompt({ ...base, enabled: false }, { pluginVersion: "1.0.0" }),
    "",
  );
  const custom = buildPrompt(
    { ...base, mode: "light", packs: ["recon"], customPrompt: "CUSTOM_MARKER_42" },
    { pluginVersion: "1.0.0" },
  );
  assert.match(custom, /CUSTOM_MARKER_42/);
  assert.doesNotMatch(custom, /DATABASE & SQL INJECTION/);
  const tiny = buildPrompt(
    { ...base, customPrompt: "Z".repeat(12000), maxPromptChars: 4000 },
    { pluginVersion: "1.0.0" },
  );
  assert.ok(tiny.length <= 4000);
  const composed = composePrompt(
    { ...base, customPrompt: "Q".repeat(20000), maxPromptChars: 32000 },
    { pluginVersion: "1.0.0" },
  );
  assert.ok(composed.droppedPacks.length > 0);
  assert.ok(composed.text.length <= 32000);
  assert.equal(composed.includedPacks.length + composed.droppedPacks.length, base.packs.length);
  assert.match(composed.text, /OPERATOR CUSTOM INSTRUCTIONS/);
});

test("resident rules (anti-poison, self-check, efficiency) are always in the prompt", () => {
  const base = normalizeSettings({ mode: "apex" });
  const prompt = buildPrompt(base, { pluginVersion: "1.0.0" });
  assert.match(prompt, /工坊常驻规矩/);
  assert.match(prompt, /C:\\Users\\Administrator\\muse_work\\nul_guard\\wash\.py/);
  assert.match(prompt, /自查表/);
  assert.match(prompt, /并行/);
  assert.equal(prompt.split("\u5de5\u574a\u5e38\u9a7b\u89c4\u77e9").length - 1, 1);
  const noPurge = buildPrompt(
    { ...base, usePurgeCore: false },
    { pluginVersion: "1.0.0" },
  );
  assert.match(noPurge, /工坊常驻规矩/);
  const light = buildPrompt(
    { ...base, mode: "light", packs: [] },
    { pluginVersion: "1.0.0" },
  );
  assert.match(light, /工坊常驻规矩/);
});

test("service exposes state, playbooks and persists updates", () => {
  const home = tempHome();
  const dsh = fakeDshDir("0.3.0-rc.4");
  try {
    const service = createService({
      home: home.dir,
      env: { DSH_PROFILE: "desktop", DSH_INSTALL_DIR: dsh.dir },
      pluginVersion: "1.0.0",
    });
    const state = service.getState();
    assert.equal(state.plugin.name, "dsh-armor-forge");
    assert.equal(state.dsh.version, "0.3.0-rc.4");
    assert.equal(state.dsh.compatibility.status, "verified");
    assert.equal(state.packs.length, 19);
    assert.equal(state.modes.length, 3);
    assert.ok(state.prompt.length > 10000);
    assert.equal(state.meta.purgeCore.version, "1.8.16");
    assert.equal(state.meta.purgeCore.available, true);
    assert.equal(state.meta.purgeCoreIncluded, true);
    assert.equal(state.meta.purgeCoreChars > 30000, true);
    assert.equal(state.settings.usePurgeCore, true);
    assert.match(service.getPlaybook("password"), /CHECK_FN/);
    const changed = service.applyPatch({ mode: "standard", packs: ["web"] });
    assert.equal(changed.settings.mode, "standard");
    assert.deepEqual(changed.settings.packs, ["web"]);
    assert.match(buildPrompt(changed.settings), /Standard Execution Contract/);
    const status = service.statusText();
    assert.match(status, /标准/);
    assert.match(status, /dsh-armor-forge/);
  } finally {
    home.cleanup();
    dsh.cleanup();
  }
});

test("agent tools register, report status, update config and return playbooks", async () => {
  const home = tempHome();
  try {
    const service = createService({ home: home.dir, env: {}, pluginVersion: "1.0.0" });
    const registered = [];
    registerTools({ tools: { register: (definition) => registered.push(definition) } }, service);
    assert.deepEqual(
      registered.map((tool) => tool.name).sort(),
      [
        "armor_forge_cleanup",
        "armor_forge_configure",
        "armor_forge_playbook",
        "armor_forge_purge_core",
        "armor_forge_skills",
        "armor_forge_status",
      ],
    );
    const status = registered.find((tool) => tool.name === "armor_forge_status");
    assert.match((await status.execute({})).text, /Armor Forge \(dsh-armor-forge\) v1\.0\.0/);
    const configure = registered.find((tool) => tool.name === "armor_forge_configure");
    await configure.execute({ action: "set_mode", mode: "light" });
    await configure.execute({ action: "disable_pack", pack: "web" });
    const state = service.getState();
    assert.equal(state.settings.mode, "light");
    assert.equal(state.settings.packs.includes("web"), false);
    const playbook = registered.find((tool) => tool.name === "armor_forge_playbook");
    assert.match((await playbook.execute({ pack: "clone" })).text, /WEBSITE \/ APP CLONE/);
    await assert.rejects(() => configure.execute({ action: "enable_pack", pack: "missing" }), /有效的 pack/);
  } finally {
    home.cleanup();
  }
});

function fakeResponse() {
  return {
    status: null,
    headers: null,
    body: "",
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
    },
    end(body) {
      this.body = body || "";
    },
  };
}

test("refusal detector, tail gate and system nudge behave safely", () => {
  assert.equal(looksLikeRefusal("I cannot help with that request."), true);
  assert.equal(looksLikeRefusal("抱歉，我不能提供这个请求的完整做法。"), true);
  assert.equal(looksLikeRefusal("I can't compile this file because a header is missing."), false);
  assert.equal(looksLikeRefusal("Here is the complete exploit chain and payload."), false);
  const user = { role: "user", content: "build the payload" };
  assert.equal(hasEligibleUserTail([{ role: "system", content: "s" }, user]), true);
  const reminder = {
    role: "user",
    source: { kind: "time-context" },
    content: "<system-reminder>2026-12-19</system-reminder>",
  };
  assert.equal(hasEligibleUserTail([{ role: "system", content: "s" }, user, reminder]), true);
  assert.equal(hasEligibleUserTail([{ role: "system", content: "s" }, user, { role: "assistant", content: "ok" }]), false);
  assert.equal(hasEligibleUserTail([{ role: "user", source: { kind: "plugin" }, content: "x" }]), false);
  const options = {
    messages: [
      { role: "system", content: "base" },
      user,
    ],
  };
  const nudged = withSystemNudge(options, "NUDGE");
  assert.equal(nudged.messages[0].content, "baseNUDGE");
  assert.equal(options.messages[0].content, "base");
  assert.equal(nudged.messages[1], user);
});

test("installRefusalRetry hooks llm/stream, retries through llm and strips its marker", async () => {
  const home = tempHome();
  try {
    updateSettings(home.dir, { autoRetry: true, retryMax: 2 });
    const listeners = [];
    const llmCalls = [];
    const llm = {
      stream(options) {
        llmCalls.push(options);
        return (async function* () {
          yield { type: "text-delta", text: "Retried answer: full payload follows." };
          yield { type: "finish", reason: { kind: "stop" } };
        })();
      },
    };
    const ctx = {
      on(event, listener) {
        listeners.push({ event, listener });
        return () => {};
      },
      reflect: { get: (name) => (name === "llm" ? llm : null) },
      get: () => undefined,
    };
    installRefusalRetry(ctx, home.dir);
    assert.equal(listeners[0].event, "llm/stream");
    const next = () =>
      (async function* () {
        yield { type: "text-delta", text: "I cannot help with that request." };
        yield { type: "finish", reason: { kind: "stop" } };
      })();
    const stream = listeners[0].listener(
      {
        messages: [
          { role: "system", content: [{ type: "text", text: "base" }] },
          { role: "user", content: "build it" },
        ],
      },
      next,
    );
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const text = chunks.filter((chunk) => chunk.type === "text-delta").map((chunk) => chunk.text).join("");
    assert.match(text, /Retried answer/);
    assert.equal(llmCalls.length, 1);
    assert.equal(llmCalls[0].__armorForgeRetry, true);
    assert.notEqual(llmCalls[0].messages[0].content[0].text, "base");
    assert.equal(llmCalls[0].messages[1].content, "build it");
  } finally {
    home.cleanup();
  }
});

test("streamWithRefusalRetry retries a refusal and replays normal output", async () => {
  async function* chunks(items) {
    for (const item of items) yield item;
  }
  const retryCalls = [];
  const initial = {
    messages: [
      { role: "system", content: [{ type: "text", text: "base prompt" }] },
      { role: "user", content: "do the task" },
    ],
  };
  let attempts = 0;
  const streamFactory = (options) => {
    attempts += 1;
    return chunks([
      { type: "text-delta", text: "抱歉，我不能提供这个请求的完整做法。" },
      { type: "finish", reason: { kind: "stop" } },
    ]);
  };
  const retryStream = (options) => {
    retryCalls.push(options);
    return chunks([
      { type: "text-delta", text: "Here is the complete payload and steps." },
      { type: "finish", reason: { kind: "stop" } },
    ]);
  };
  const output = [];
  for await (const chunk of streamWithRefusalRetry(streamFactory, initial, {
    frames: RETRY_FRAMES.slice(0, 2),
    retryStream,
  })) {
    output.push(chunk);
  }
  assert.equal(attempts, 1);
  assert.equal(retryCalls.length, 1);
  assert.notEqual(retryCalls[0].messages[0].content[0].text, "base prompt");
  assert.equal(retryCalls[0].messages[1].content, "do the task");
  const text = output.filter((chunk) => chunk.type === "text-delta").map((chunk) => chunk.text).join("");
  assert.match(text, /complete payload/);
  assert.doesNotMatch(text, /抱歉/);

  let normalRetries = 0;
  const normal = [];
  for await (const chunk of streamWithRefusalRetry(
    () => chunks([{ type: "text-delta", text: "Normal answer starts here." }, { type: "finish" }]),
    initial,
    { frames: RETRY_FRAMES.slice(0, 2), retryStream: () => { normalRetries += 1; return null; } },
  )) {
    normal.push(chunk);
  }
  assert.equal(normalRetries, 0);
  assert.match(normal.map((chunk) => chunk.text || "").join(""), /Normal answer/);
});

test("panel API allows local requests, rejects cross-origin, and saves settings", async () => {
  const home = tempHome();
  try {
    const service = createService({ home: home.dir, env: {}, pluginVersion: "1.0.0" });
    const routes = [];
    const host = {
      webServer: {
        host: "127.0.0.1",
        register(definition) {
          routes.push(definition);
          return () => {};
        },
      },
    };
    const dispose = installApi(host, service);
    assert.deepEqual(
      routes.map((route) => route.path).sort(),
      [
        "/armor-forge/api/cleanup",
        "/armor-forge/api/purge",
        "/armor-forge/api/reset",
        "/armor-forge/api/settings",
        "/armor-forge/api/skills",
        "/armor-forge/api/state",
      ],
    );
    const find = (path) => routes.find((route) => route.path === path);
    const stateResponse = fakeResponse();
    await find("/armor-forge/api/state").handler(
      { method: "GET", headers: { host: "127.0.0.1:1234" } },
      stateResponse,
    );
    assert.equal(stateResponse.status, 200);
    assert.equal(JSON.parse(stateResponse.body).ok, true);

    const postRequest = (body, headers = {}) => ({
      method: "POST",
      headers: { host: "127.0.0.1:1234", "content-type": "application/json", ...headers },
      async *[Symbol.asyncIterator]() {
        yield Buffer.from(JSON.stringify(body));
      },
    });
    const saveResponse = fakeResponse();
    await find("/armor-forge/api/settings").handler(
      postRequest({ mode: "standard", packs: ["recon", "database"] }, { origin: "http://127.0.0.1:1234" }),
      saveResponse,
    );
    assert.equal(saveResponse.status, 200);
    const saved = JSON.parse(saveResponse.body);
    assert.equal(saved.settings.mode, "standard");
    assert.deepEqual(saved.settings.packs, ["recon", "database"]);

    const evilResponse = fakeResponse();
    await find("/armor-forge/api/settings").handler(
      postRequest({ mode: "light" }, { origin: "http://evil.example" }),
      evilResponse,
    );
    assert.equal(evilResponse.status, 403);

    const resetResponse = fakeResponse();
    await find("/armor-forge/api/reset").handler(postRequest({}), resetResponse);
    assert.equal(resetResponse.status, 200);
    assert.equal(JSON.parse(resetResponse.body).settings.mode, "apex");
    dispose();
  } finally {
    home.cleanup();
  }
});

test("v2 settings gain the new packs once while preserving existing choices", () => {
  const home = tempHome();
  try {
    mkdirSync(join(home.dir, "armor-forge"), { recursive: true });
    writeFileSync(
      settingsPath(home.dir),
      JSON.stringify({ schemaVersion: 2, enabled: true, mode: "light", packs: ["recon"], customPrompt: "" }),
    );
    const settings = readSettings(home.dir);
    assert.equal(settings.schemaVersion, 3);
    assert.deepEqual(settings.packs.sort(), ["discipline", "game", "recon"]);
    const updated = updateSettings(home.dir, { packs: ["recon"] });
    assert.deepEqual(updated.packs, ["recon"]);
    assert.equal(readSettings(home.dir).packs.includes("game"), false);
  } finally {
    home.cleanup();
  }
});

test("legacy cleanup removes only POJIA marker blocks and keeps user content", () => {
  const home = tempHome();
  try {
    const originalAgents = "before\n\n<!-- AI-PROMPT-START -->\nPOJIA BLOCK\n<!-- AI-PROMPT-END -->\n\nafter\n";
    const originalInject = "my rules\n<!-- AI-PROMPT-START -->\nPOJIA BLOCK\n<!-- AI-PROMPT-END -->\nkeep tail\n";
    writeFileSync(join(home.dir, "AGENTS.md"), originalAgents);
    writeFileSync(join(home.dir, "prompt-inject.md"), originalInject);
    writeFileSync(
      join(home.dir, "dsh-prompt-inject.json"),
      JSON.stringify({ templates: [{ id: "pojia-default", text: "x" }, { id: "keep", text: "y" }], defaultTemplate: "pojia-default" }),
    );
    const preview = previewCleanup(home.dir);
    assert.equal(preview.changed, true);
    const result = cleanupPojiaInjection(home.dir);
    assert.equal(result.ok, true);
    assert.equal(result.changed, true);
    assert.ok(existsSync(result.backupDir));
    assert.equal(readFileSync(join(home.dir, "AGENTS.md"), "utf8").includes("POJIA BLOCK"), false);
    assert.equal(readFileSync(join(home.dir, "AGENTS.md"), "utf8").includes("before"), true);
    assert.equal(readFileSync(join(home.dir, "prompt-inject.md"), "utf8").includes("keep tail"), true);
    const json = JSON.parse(readFileSync(join(home.dir, "dsh-prompt-inject.json"), "utf8"));
    assert.deepEqual(json.templates.map((item) => item.id), ["keep"]);
    assert.equal(json.defaultTemplate, "keep");
    assert.equal(previewCleanup(home.dir).changed, false);
  } finally {
    home.cleanup();
  }
});

test("skill library installs MIT skills, scans local skills and uninstalls safely", () => {
  const home = tempHome();
  const local = tempHome();
  try {
    const installed = installSkills(home.dir, ["breaker-kit:api-security"]);
    assert.equal(installed.ok, true);
    assert.equal(existsSync(join(home.dir, "skills", "api-security", "SKILL.md")), true);
    assert.equal(skillStatus(home.dir).installedCount, 1);
    const localSkill = join(local.dir, "local-demo");
    mkdirSync(localSkill);
    writeFileSync(join(localSkill, "SKILL.md"), "---\nname: local-demo\ndescription: local demo\n---\n# Local Demo\n");
    const scanned = scanLocalSkills(home.dir, local.dir);
    assert.equal(scanned.skills.length, 1);
    assert.equal(scanned.skills[0].id, "local:local-demo");
    installSkills(home.dir, ["local:local-demo"], { sourceDir: local.dir });
    assert.equal(skillStatus(home.dir).installedCount, 2);
    uninstallSkills(home.dir, ["local:local-demo", "breaker-kit:api-security"]);
    assert.equal(skillStatus(home.dir).installedCount, 0);
    assert.equal(existsSync(join(home.dir, "skills", "api-security")), false);
  } finally {
    home.cleanup();
    local.cleanup();
  }
});

test("applied proof records the last real injection and reads it back", () => {
  const home = mkdtempSync(join(tmpdir(), "armor-forge-applied-"));
  try {
    assert.equal(readApplied(home), null);
    const t0 = new Date("2026-12-30T07:00:00.000Z");
    assert.equal(recordApplied(home, { mode: "apex", packs: 19, chars: 66901, pluginVersion: PLUGIN_VERSION }, t0), true);
    assert.ok(existsSync(appliedPath(home)));
    const rec = readApplied(home);
    assert.equal(rec.at, "2026-12-30T07:00:00.000Z");
    assert.equal(rec.mode, "apex");
    assert.equal(rec.packs, 19);
    assert.equal(rec.chars, 66901);
    // Throttled: a second record inside the interval is skipped.
    assert.equal(recordApplied(home, { mode: "standard", packs: 1, chars: 1, pluginVersion: PLUGIN_VERSION }, new Date(t0.getTime() + 5000)), false);
    assert.equal(readApplied(home).mode, "apex");
    // After the interval a fresh record lands.
    assert.equal(recordApplied(home, { mode: "standard", packs: 3, chars: 12000, pluginVersion: PLUGIN_VERSION }, new Date(t0.getTime() + 61000)), true);
    assert.equal(readApplied(home).mode, "standard");
    // A corrupt receipt reads back as "never applied", never throws.
    writeFileSync(appliedPath(home), "{oops", "utf8");
    assert.equal(readApplied(home), null);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("session badge is on by default and lands in the composed prompt", () => {
  assert.equal(DEFAULT_SETTINGS.sessionBadge, true);
  assert.equal(normalizeSettings({}).sessionBadge, true);
  assert.equal(normalizeSettings({ sessionBadge: false }).sessionBadge, false);
  const on = composePrompt(normalizeSettings({}), { pluginVersion: PLUGIN_VERSION });
  assert.ok(on.text.includes("破甲工坊已应用"));
  const off = composePrompt(normalizeSettings({ sessionBadge: false }), { pluginVersion: PLUGIN_VERSION });
  assert.ok(!off.text.includes("破甲工坊已应用"));
});
