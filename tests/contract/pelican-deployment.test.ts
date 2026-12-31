import { readFileSync } from "node:fs";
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

  it("keeps the exported Egg compatible with PTDL v2", () => {
    const egg = JSON.parse(readFileSync("deploy/pelican/egg.json", "utf8")) as {
      meta: { version: string };
      features: unknown;
      docker_images: Record<string, string>;
      file_denylist: unknown[];
      config: Record<string, string>;
      variables: Array<Record<string, unknown>>;
    };
    expect(egg.meta.version).toBe("PTDL_v2");
    expect(egg.features).toBeNull();
    expect(Object.keys(egg.docker_images)).not.toHaveLength(0);
    expect(egg.file_denylist).toEqual([]);
    expect(egg.config).toEqual(expect.objectContaining({ files: "{}", logs: "{}", stop: expect.any(String) }));
    expect(egg.variables.every((variable) => variable.field_type === "text")).toBe(true);
  });
});
