import type { HostConfiguration } from "../domain/entities";

export function validateRuntimeUrl(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`${name} is required`);
  }
  const url = new URL(value);
  if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new Error(`${name} must use HTTPS`);
  }
  return url.toString().replace(/\/$/, "");
}

export function resolveOAuthClientId(value: string | undefined, publicBaseUrl: string): string {
  if (!value || value === "todo-standalone") {
    return publicBaseUrl;
  }
  return value;
}

export function parseUserListMap(value: string | undefined): Record<string, string> | null {
  if (!value || value.trim() === "" || value.trim() === "{}") {
    return null;
  }
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("VITE_HA_USER_LIST_MAP must be a JSON object");
  }
  const entries = Object.entries(parsed);
  if (entries.some(([userId, entityId]) => !userId || typeof entityId !== "string" || !entityId.startsWith("todo."))) {
    throw new Error("VITE_HA_USER_LIST_MAP values must be Todo entity IDs");
  }
  return Object.fromEntries(entries);
}

export function loadRuntimeConfig(): HostConfiguration {
  const homeAssistantOrigin = import.meta.env.VITE_HOME_ASSISTANT_ORIGIN;
  const publicBaseUrl = import.meta.env.VITE_PUBLIC_BASE_URL ?? window.location.origin;
  const oauthClientId = resolveOAuthClientId(import.meta.env.VITE_OAUTH_CLIENT_ID, publicBaseUrl);

  return {
    publicBaseUrl: validateRuntimeUrl(publicBaseUrl, "VITE_PUBLIC_BASE_URL"),
    homeAssistantOrigin: validateRuntimeUrl(homeAssistantOrigin ?? "http://localhost:8123", "VITE_HOME_ASSISTANT_ORIGIN"),
    oauthClientId,
    userListMap: parseUserListMap(import.meta.env.VITE_HA_USER_LIST_MAP),
    allocatedPort: Number(import.meta.env.VITE_PORT ?? (window.location.port || 4173)),
    healthPath: "/healthz"
  };
}

export function redactConfig(config: HostConfiguration): Omit<HostConfiguration, "oauthClientId"> & { oauthClientId: "[redacted]" } {
  return { ...config, oauthClientId: "[redacted]" };
}
