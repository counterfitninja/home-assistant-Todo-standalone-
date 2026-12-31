import { getAuth, type Auth } from "home-assistant-js-websocket";
import type { HostConfiguration } from "../../domain/entities";

export async function authenticate(config: HostConfiguration): Promise<Auth> {
  return getAuth({
    hassUrl: config.homeAssistantOrigin,
    clientId: config.oauthClientId,
    redirectUrl: config.publicBaseUrl
  });
}
