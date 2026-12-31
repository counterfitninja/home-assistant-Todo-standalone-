import { createReadStream, existsSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createServer, request as httpRequest, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { request as httpsRequest } from "node:https";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocket, WebSocketServer } from "ws";

const root = resolve(fileURLToPath(new URL("../../dist", import.meta.url)));

const contentTypes: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

const homeAssistantServiceWorkerCleanup = [
  "self.addEventListener('install', () => self.skipWaiting());",
  "self.addEventListener('activate', (event) => event.waitUntil(",
  "  self.clients.claim().then(() => self.registration.unregister())",
  "));"
].join("\n");

export function resolvePort(env: NodeJS.ProcessEnv = process.env): number {
  const value = env.PORT ?? env.VITE_PORT ?? "4173";
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }
  return port;
}

export type HomeAssistantProxyConfig = {
  path: string;
  upstreamOrigin: string;
  publicBaseUrl: string;
};

export type VersionInfo = {
  commit: string | null;
  upstreamCommit: string | null;
  branch: string | null;
  committedAt: string | null;
  autoUpdate: boolean;
  upToDate: boolean | null;
};

function gitValue(args: string[]): string | null {
  try {
    const value = execFileSync("git", args, {
      cwd: process.cwd(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
    return value || null;
  } catch {
    return null;
  }
}

export function getVersionInfo(env: NodeJS.ProcessEnv = process.env): VersionInfo {
  const branch = env.APP_BRANCH ?? gitValue(["rev-parse", "--abbrev-ref", "HEAD"]);
  const commit = gitValue(["rev-parse", "HEAD"]);
  const upstreamCommit = branch ? gitValue(["rev-parse", `origin/${branch}`]) : null;
  return {
    commit,
    upstreamCommit,
    branch,
    committedAt: gitValue(["log", "-1", "--format=%cI"]),
    autoUpdate: env.AUTO_UPDATE === "1",
    upToDate: commit && upstreamCommit ? commit === upstreamCommit : null
  };
}

export function resolveHomeAssistantProxy(env: NodeJS.ProcessEnv = process.env): HomeAssistantProxyConfig | null {
  const upstreamOrigin = env.HOME_ASSISTANT_ORIGIN;
  if (!upstreamOrigin) return null;
  const parsed = new URL(upstreamOrigin);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("HOME_ASSISTANT_ORIGIN must use HTTP or HTTPS");
  }
  return {
    path: normalizeProxyPath(env.HA_PROXY_PATH ?? "/ha"),
    upstreamOrigin: parsed.toString().replace(/\/$/, ""),
    publicBaseUrl: (env.PUBLIC_BASE_URL ?? "").replace(/\/$/, "")
  };
}

function normalizeProxyPath(path: string): string {
  const value = path.trim();
  if (!value.startsWith("/") || value.includes("..") || value.length > 64) {
    throw new Error("HA_PROXY_PATH must be a simple absolute URL path");
  }
  return value.replace(/\/+$/, "") || "/";
}

function safePath(urlPath: string): string | null {
  const decoded = decodeURIComponent(urlPath.split("?")[0] ?? "/");
  const relative = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const candidate = normalize(join(root, relative));
  return candidate.startsWith(root) ? candidate : null;
}

function isProxyRequest(requestPath: string, proxy: HomeAssistantProxyConfig): boolean {
  return (
    requestPath === proxy.path ||
    requestPath.startsWith(`${proxy.path}/`) ||
    requestPath === "/auth" ||
    requestPath.startsWith("/auth/") ||
    requestPath === "/api" ||
    requestPath.startsWith("/api/") ||
    requestPath === "/frontend_latest" ||
    requestPath.startsWith("/frontend_latest/") ||
    requestPath === "/static" ||
    requestPath.startsWith("/static/") ||
    requestPath === "/manifest.json"
  );
}

function proxyPath(requestPath: string, proxy: HomeAssistantProxyConfig): string {
  if (requestPath !== proxy.path && !requestPath.startsWith(`${proxy.path}/`)) return requestPath;
  const suffix = requestPath.slice(proxy.path.length);
  return suffix || "/";
}

function rewriteLocation(location: string | undefined, proxy: HomeAssistantProxyConfig): string | undefined {
  if (!location) return undefined;
  if (location.startsWith("/")) return `${proxy.path}${location}`;
  try {
    const parsed = new URL(location);
    const upstream = new URL(proxy.upstreamOrigin);
    if (parsed.origin !== upstream.origin) return location;
    return `${proxy.publicBaseUrl}${proxy.path}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return location;
  }
}

function proxyHttpRequest(
  request: IncomingMessage,
  response: ServerResponse,
  proxy: HomeAssistantProxyConfig
): void {
  const incomingUrl = new URL(request.url ?? "/", "http://localhost");
  const target = new URL(proxy.upstreamOrigin);
  target.pathname = `${target.pathname.replace(/\/$/, "")}${proxyPath(incomingUrl.pathname, proxy)}`;
  target.search = incomingUrl.search;
  const headers = { ...request.headers, host: target.host };
  if (proxy.publicBaseUrl) headers.origin = proxy.publicBaseUrl;
  const requestFunction = target.protocol === "https:" ? httpsRequest : httpRequest;
  const upstream = requestFunction(target, { method: request.method, headers }, (upstreamResponse) => {
    const responseHeaders = { ...upstreamResponse.headers };
    const location = rewriteLocation(upstreamResponse.headers.location, proxy);
    if (location) responseHeaders.location = location;
    responseHeaders["cache-control"] = "no-store";
    response.writeHead(upstreamResponse.statusCode ?? 502, responseHeaders);
    upstreamResponse.pipe(response);
  });
  upstream.on("error", () => {
    if (!response.headersSent) response.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
    response.end("Home Assistant proxy unavailable.");
  });
  request.pipe(upstream);
}

export function createRequestHandler(staticRoot = root, proxy = resolveHomeAssistantProxy()) {
  return (request: IncomingMessage, response: ServerResponse): void => {
    const requestPath = request.url ?? "/";
    if (requestPath.split("?")[0] === "/healthz") {
      response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ status: "ok" }));
      return;
    }
    if (requestPath.split("?")[0] === "/version") {
      response.writeHead(200, {
        "cache-control": "no-store",
        "content-type": "application/json; charset=utf-8"
      });
      response.end(JSON.stringify(getVersionInfo()));
      return;
    }
    if (["/sw-modern.js", "/sw-es5.js"].includes(requestPath.split("?")[0] ?? "")) {
      response.writeHead(200, {
        "cache-control": "no-store",
        "content-type": "text/javascript; charset=utf-8"
      });
      response.end(homeAssistantServiceWorkerCleanup);
      return;
    }
    if (proxy && isProxyRequest(requestPath.split("?")[0] ?? "/", proxy)) {
      proxyHttpRequest(request, response, proxy);
      return;
    }

    const candidate = safePath(requestPath.replace(/^\/+/, "/"));
    const filePath = candidate && existsSync(candidate) && statSync(candidate).isFile()
      ? candidate
      : join(staticRoot, "index.html");

    if (!existsSync(filePath)) {
      response.writeHead(503, { "content-type": "text/plain; charset=utf-8" });
      response.end("Application bundle is not available.");
      return;
    }

    response.writeHead(200, {
      "cache-control": requestPath.includes(".") ? "public, max-age=31536000, immutable" : "no-cache",
      "content-type": contentTypes[extname(filePath)] ?? "application/octet-stream"
    });
    createReadStream(filePath).pipe(response);
  };
}

function attachWebSocketProxy(server: Server, proxy: HomeAssistantProxyConfig | null): () => void {
  if (!proxy) return () => undefined;
  const webSocketServer = new WebSocketServer({ noServer: true });
  const connections = new Set<{ client: WebSocket; upstream: WebSocket }>();
  server.on("upgrade", (request, socket, head) => {
    const requestPath = (request.url ?? "/").split("?")[0] ?? "/";
    if (requestPath !== proxy.path && !requestPath.startsWith(`${proxy.path}/`)) {
      socket.destroy();
      return;
    }
    const target = new URL(proxy.upstreamOrigin);
    target.protocol = target.protocol === "https:" ? "wss:" : "ws:";
    target.pathname = `${target.pathname.replace(/\/$/, "")}${proxyPath(requestPath, proxy)}`;
    target.search = new URL(request.url ?? "/", "http://localhost").search;
    webSocketServer.handleUpgrade(request, socket, head, (client) => {
      const upstream = new WebSocket(target.toString(), {
        headers: proxy.publicBaseUrl ? { origin: proxy.publicBaseUrl } : undefined
      });
      const connection = { client, upstream };
      connections.add(connection);
      const closeBoth = () => {
        if (client.readyState === WebSocket.OPEN || client.readyState === WebSocket.CONNECTING) client.close();
        if (upstream.readyState === WebSocket.OPEN || upstream.readyState === WebSocket.CONNECTING) upstream.close();
      };
      client.on("message", (data, isBinary) => {
        if (upstream.readyState === WebSocket.OPEN) upstream.send(data, { binary: isBinary });
      });
      upstream.on("message", (data, isBinary) => {
        if (client.readyState === WebSocket.OPEN) client.send(data, { binary: isBinary });
      });
      client.on("close", closeBoth);
      upstream.on("close", closeBoth);
      client.on("error", closeBoth);
      upstream.on("error", closeBoth);
      client.on("close", () => connections.delete(connection));
      upstream.on("close", () => connections.delete(connection));
    });
  });
  return () => {
    for (const { client, upstream } of connections) {
      if (client.readyState === WebSocket.OPEN || client.readyState === WebSocket.CONNECTING) client.terminate();
      if (upstream.readyState === WebSocket.OPEN || upstream.readyState === WebSocket.CONNECTING) upstream.terminate();
    }
    connections.clear();
    webSocketServer.close();
  };
}

export function startServer(env: NodeJS.ProcessEnv = process.env): ReturnType<typeof createServer> {
  const port = resolvePort();
  const proxy = resolveHomeAssistantProxy(env);
  const server = createServer(createRequestHandler(root, proxy));
  const closeWebSocketProxy = attachWebSocketProxy(server, proxy);
  server.listen(port, "0.0.0.0", () => {
    console.log(`Todo server listening on 0.0.0.0:${port}`);
  });
  server.once("close", closeWebSocketProxy);
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = startServer();
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    server.close();
    server.closeIdleConnections();
    server.closeAllConnections();
    const forceExit = setTimeout(() => process.exit(0), 1_000);
    forceExit.unref();
  };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
}
