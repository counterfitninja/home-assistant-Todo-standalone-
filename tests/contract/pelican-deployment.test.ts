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

  it("keeps the exported Egg compatible with Pelican PLCN v3", () => {
    const egg = JSON.parse(readFileSync("deploy/pelican/egg.json", "utf8")) as {
      meta: { version: string };
      uuid: string;
      features: unknown;
      docker_images: Record<string, string>;
      file_denylist: unknown[];
      config: Record<string, string>;
      startup_commands: Record<string, string>;
      scripts: { installation: Record<string, unknown> };
      variables: Array<Record<string, unknown>>;
    };
    expect(egg.meta.version).toBe("PLCN_v3");
    expect(egg.uuid).toMatch(/^[0-9a-f-]{36}$/);
    expect(egg.features).toBeNull();
    expect(Object.keys(egg.docker_images)).not.toHaveLength(0);
    expect(egg.file_denylist).toEqual([]);
    expect(egg.config).toEqual(expect.objectContaining({ files: "{}", logs: "{}", stop: expect.any(String) }));
    expect(egg.startup_commands).toHaveProperty("Default");
    expect(egg.startup_commands.Default).toContain("VITE_HOME_ASSISTANT_ORIGIN");
    expect(egg.scripts.installation).toEqual(expect.objectContaining({ container: "node:22-bookworm-slim", entrypoint: "bash" }));
    expect(egg.scripts.installation.script).toContain("apt-get install -y --no-install-recommends ca-certificates git");
    expect(egg.scripts.installation.script).toContain("VITE_HOME_ASSISTANT_ORIGIN");
    expect(egg.scripts.installation.script).toContain("git clone");
    expect(egg.variables.map((variable) => variable.env_variable)).toEqual(
      expect.arrayContaining(["APP_REPOSITORY", "APP_BRANCH", "GITHUB_TOKEN", "AUTO_UPDATE", "OAUTH_CLIENT_ID", "HA_USER_LIST_MAP"]),
    );
    expect(egg.variables.every((variable) => !("field_type" in variable))).toBe(true);
  });
});
