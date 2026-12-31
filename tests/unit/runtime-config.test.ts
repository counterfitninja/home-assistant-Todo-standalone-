import { describe, expect, it } from "vitest";
import { parseUserListMap, resolveOAuthClientId } from "../../src/config/runtime-config";

describe("runtime OAuth configuration", () => {
  it("uses the public URL for the legacy client ID", () => {
    expect(resolveOAuthClientId("todo-standalone", "https://todo.example.com")).toBe("https://todo.example.com");
  });

  it("preserves an explicit URL client ID", () => {
    expect(resolveOAuthClientId("https://client.example.com", "https://todo.example.com")).toBe("https://client.example.com");
  });

  it("parses and validates per-user Todo assignments", () => {
    expect(parseUserListMap('{"user-1":"todo.alice"}')).toEqual({ "user-1": "todo.alice" });
    expect(parseUserListMap("{}")).toBeNull();
    expect(() => parseUserListMap('{"user-1":"sensor.alice"}')).toThrow();
  });
});
