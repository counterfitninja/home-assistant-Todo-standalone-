import { describe, expect, it } from "vitest";
import { createRequestHandler, getVersionInfo } from "../../deploy/pelican/serve";

describe("Pelican health integration", () => {
  it("returns a healthy response without starting a process", () => {
    const writes: string[] = [];
    const response = {
      writeHead: () => response,
      end: (body: string) => writes.push(body)
    } as never;
    createRequestHandler()({ url: "/healthz" } as never, response);
    expect(writes).toEqual([JSON.stringify({ status: "ok" })]);
  });

  it("reports version metadata without requiring Git", () => {
    const version = getVersionInfo({ AUTO_UPDATE: "1", APP_BRANCH: "main" });
    expect(version.autoUpdate).toBe(true);
    expect(version.branch).toBe("main");
    expect(version).toHaveProperty("commit");
    expect(version).toHaveProperty("upToDate");
  });
});
