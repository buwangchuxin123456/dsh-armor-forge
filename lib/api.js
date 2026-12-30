const MAX_BODY_BYTES = 1024 * 1024;

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body),
    "x-content-type-options": "nosniff",
  });
  response.end(body);
}

function hostnameOf(value) {
  const text = String(value || "").trim().toLowerCase();
  if (!text) return "";
  if (text.startsWith("[")) {
    const end = text.indexOf("]");
    return end === -1 ? text : text.slice(1, end);
  }
  return text.replace(/:\d+$/, "");
}

function isWildcardHostname(hostname) {
  return hostname === "0.0.0.0" || hostname === "::" || hostname === "*";
}

function requestAllowed(request, serverHost) {
  const hostHeader = request.headers?.host;
  const hostname = hostnameOf(hostHeader);
  if (!hostname) return false;
  const server = hostnameOf(serverHost);
  const loopback = hostname === "127.0.0.1" || hostname === "localhost" || hostname === "::1";
  const sameServer = Boolean(server) && hostname === server;
  if (!loopback && !sameServer && !isWildcardHostname(server)) return false;

  const origin = request.headers?.origin;
  if (!origin) return true;
  if (origin === "dsh-app://app") return true;
  try {
    const originUrl = new URL(origin);
    return originUrl.host.toLowerCase() === String(hostHeader).toLowerCase();
  } catch {
    return false;
  }
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) throw new Error("请求体超过 1 MiB 限制");
    chunks.push(buffer);
  }
  if (!size) return {};
  let parsed;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new Error("请求体不是有效的 JSON");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("请求体必须是 JSON 对象");
  }
  return parsed;
}

export function installApi(host, service) {
  const webServer = host.webServer;
  const serverHost = webServer?.host;
  const sources = [];

  const register = (path, label, handler) => {
    const dispose = webServer.register(
      {
        kind: "exact",
        path,
        handler: async (request, response) => {
          try {
            if (!requestAllowed(request, serverHost)) {
              sendJson(response, 403, { ok: false, error: "禁止访问该本机接口" });
              return;
            }
            if (request.method === "OPTIONS") {
              response.writeHead(204);
              response.end();
              return;
            }
            await handler(request, response);
          } catch (error) {
            sendJson(response, 400, {
              ok: false,
              error: error && error.message ? error.message : String(error),
            });
          }
        },
      },
      label,
    );
    if (typeof dispose === "function") sources.push(dispose);
  };

  register("/armor-forge/api/state", "armor-forge state", async (request, response) => {
    if (request.method !== "GET") {
      sendJson(response, 405, { ok: false, error: "只支持 GET" });
      return;
    }
    sendJson(response, 200, service.getState());
  });

  register("/armor-forge/api/settings", "armor-forge settings", async (request, response) => {
    if (request.method !== "POST") {
      sendJson(response, 405, { ok: false, error: "只支持 POST" });
      return;
    }
    const body = await readJsonBody(request);
    sendJson(response, 200, service.applyPatch(body));
  });

  register("/armor-forge/api/reset", "armor-forge reset", async (request, response) => {
    if (request.method !== "POST") {
      sendJson(response, 405, { ok: false, error: "只支持 POST" });
      return;
    }
    await readJsonBody(request);
    sendJson(response, 200, service.reset());
  });

  register("/armor-forge/api/purge", "armor-forge purge core", async (request, response) => {
    if (request.method === "GET") {
      sendJson(response, 200, await service.getPurgeStatus());
      return;
    }
    if (request.method === "POST") {
      const body = await readJsonBody(request);
      sendJson(response, 200, await service.purgeAction(body?.action));
      return;
    }
    sendJson(response, 405, { ok: false, error: "只支持 GET 或 POST" });
  });

  register("/armor-forge/api/skills", "armor-forge skills", async (request, response) => {
    if (request.method === "GET") {
      sendJson(response, 200, service.getSkillsState());
      return;
    }
    if (request.method === "POST") {
      const body = await readJsonBody(request);
      sendJson(response, 200, await service.skillsAction(body.action || "status", body));
      return;
    }
    sendJson(response, 405, { ok: false, error: "只支持 GET 或 POST" });
  });

  register("/armor-forge/api/cleanup", "armor-forge legacy cleanup", async (request, response) => {
    if (request.method === "GET") {
      sendJson(response, 200, service.getCleanupStatus());
      return;
    }
    if (request.method === "POST") {
      const body = await readJsonBody(request);
      sendJson(response, 200, service.cleanupAction(body.action || "status"));
      return;
    }
    sendJson(response, 405, { ok: false, error: "只支持 GET 或 POST" });
  });

  return () => {
    for (const dispose of sources.reverse()) {
      try {
        dispose();
      } catch {
        // Teardown should not block the remaining routes from unloading.
      }
    }
  };
}
