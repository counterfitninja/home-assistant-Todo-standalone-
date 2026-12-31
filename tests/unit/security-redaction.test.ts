import { describe, expect, it } from "vitest";
import { redactConfig, validateRuntimeUrl } from "../../src/config/runtime-config";
import { logger } from "../../src/app/logging";

describe("security redaction", () => {
  it("redacts public diagnostics that contain OAuth identifiers", () => {
    const value = redactConfig({
      publicBaseUrl: "https://todo.example",
      homeAssistantOrigin: "https://ha.example",
      oauthClientId: "client-id",
      allocatedPort: 25565,
      healthPath: "/healthz"
    });
    expect(value.oauthClientId).toBe("[redacted]");
  });

  it("does not throw when logging sensitive context", () => {
    expect(() => logger.info("test", { access_token: "secret", visible: true })).not.toThrow();
  });

  it("rejects non-HTTPS runtime origins outside local development", () => {
    expect(() => validateRuntimeUrl("http://todo.example", "origin")).toThrow("must use HTTPS");
    expect(validateRuntimeUrl("http://localhost:8123", "origin")).toBe("http://localhost:8123");
  });
});
