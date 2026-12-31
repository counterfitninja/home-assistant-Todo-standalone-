import { describe, expect, it } from "vitest";
import { applyDueServiceData, classifyHomeAssistantError, mapHaList, mapHaTask } from "../../src/adapters/home-assistant/todo-client";

describe("Home Assistant Todo contract", () => {
  it("maps stable list and item identities", () => {
    expect(
      mapHaList({
        entity_id: "todo.house",
        name: "House",
        supported_features: 3
      })
    ).toMatchObject({ entityId: "todo.house", name: "House" });

    expect(
      mapHaTask("todo.house", {
        uid: "item-1",
        summary: "Buy milk",
        status: "needs_action",
        description: "2%",
        due: "2026-12-31"
      })
    ).toMatchObject({
      uid: "item-1",
      listEntityId: "todo.house",
      summary: "Buy milk",
      status: "needs_action"
    });
  });

  it("classifies errors without exposing raw credentials", () => {
    expect(classifyHomeAssistantError({ code: "unauthorized", message: "token secret" })).toEqual({
      category: "unauthorized",
      message: "Home Assistant authorization is required."
    });
  });

  it("uses Home Assistant's separate date and datetime fields", () => {
    const dateOnly: Record<string, string | boolean | null> = {};
    applyDueServiceData(dateOnly, "2026-12-31");
    expect(dateOnly).toEqual({ due_date: "2026-12-31" });

    const dateTime: Record<string, string | boolean | null> = {};
    applyDueServiceData(dateTime, "2026-12-31T09:30:00.000Z");
    expect(dateTime).toEqual({ due_datetime: "2026-12-31T09:30:00.000Z" });
  });
});
