import { describe, expect, it } from "vitest";
import { parseUserListMap, resolveOAuthClientId } from "../../src/config/runtime-config";
import { classifyHomeAssistantError, mapHaList, resolveUserTodoListId } from "../../src/adapters/home-assistant/todo-client";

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

  it("matches a Home Assistant user to a conventional Todo entity", () => {
    const lists = [mapHaList({ entity_id: "todo.alice_smith", name: "Alice Smith" })];
    expect(resolveUserTodoListId(lists, { id: "user-1", name: "Alice Smith" }, null)).toBe("todo.alice_smith");
  });

  it("explains when Home Assistant lacks user lookup support", () => {
    expect(classifyHomeAssistantError({ code: "unknown_command" }).category).toBe("not_supported");
  });
});
