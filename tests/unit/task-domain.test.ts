import { describe, expect, it } from "vitest";
import { createTask, taskSnapshot, toggleTask, validateSummary } from "../../src/domain/entities";

describe("task domain", () => {
  it("requires a non-empty summary", () => {
    expect(() => validateSummary("   ")).toThrow("Task title is required");
  });

  it("creates and toggles task state without changing identity", () => {
    const task = createTask("todo.demo", "Plan dinner");
    const completed = toggleTask(task, true);
    expect(completed).toMatchObject({
      uid: task.uid,
      listEntityId: "todo.demo",
      summary: "Plan dinner",
      status: "completed"
    });
    expect(taskSnapshot(completed)).not.toHaveProperty("baseSnapshot");
  });
});
