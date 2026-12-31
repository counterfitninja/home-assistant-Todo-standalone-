import { describe, expect, it } from "vitest";
import { createRequestHandler, resolveHomeAssistantProxy, resolvePort } from "../../deploy/pelican/serve";

describe("Pelican deployment contract", () => {
  it("validates allocated ports", () => {
    expect(resolvePort({ PORT: "25565" })).toBe(25565);
    expect(() => resolvePort({ PORT: "0" })).toThrow();
  });

  it("keeps the internal Home Assistant origin behind a fixed public path", () => {
    expect(
      resolveHomeAssistantProxy({
        HOME_ASSISTANT_ORIGIN: "http://home-assistant:8123",
        PUBLIC_BASE_URL: "https://todo.example.com",
        HA_PROXY_PATH: "/ha"
      })
    ).toEqual({
      path: "/ha",
      upstreamOrigin: "http://home-assistant:8123",
      publicBaseUrl: "https://todo.example.com"
    });
  });

  it("serves health status", async () => {
    const chunks: Buffer[] = [];
    const response = {
      writeHead: () => response,
      end: (body: string) => chunks.push(Buffer.from(body)),
      once: () => response
    } as never;
    createRequestHandler()({ url: "/healthz" } as never, response);
    expect(Buffer.concat(chunks).toString()).toBe(JSON.stringify({ status: "ok" }));
  });
});
