import { createConnection, type Auth, type Connection } from "home-assistant-js-websocket";
import { TodoError } from "../../application/errors";

export async function connectHomeAssistant(auth: Auth): Promise<Connection> {
  try {
    return await createConnection({ auth, setupRetry: 5 });
  } catch {
    throw new TodoError("network", "Home Assistant could not be reached.");
  }
}

export function closeHomeAssistant(connection: Connection | null): void {
  connection?.close();
}
