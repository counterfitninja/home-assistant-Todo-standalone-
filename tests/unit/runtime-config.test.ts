import { describe, expect, it } from "vitest";
import { resolveOAuthClientId } from "../../src/config/runtime-config";

describe("runtime OAuth configuration", () => {
  it("uses the public URL for the legacy client ID", () => {
    expect(resolveOAuthClientId("todo-standalone", "https://todo.example.com")).toBe("https://todo.example.com");
  });

  it("preserves an explicit URL client ID", () => {
    expect(resolveOAuthClientId("https://client.example.com", "https://todo.example.com")).toBe("https://client.example.com");
  });
});
