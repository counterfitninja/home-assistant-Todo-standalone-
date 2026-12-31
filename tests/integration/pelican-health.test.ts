import { describe, expect, it } from "vitest";
import { createRequestHandler } from "../../deploy/pelican/serve";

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
});
