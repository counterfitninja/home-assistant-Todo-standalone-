import { describe, expect, it } from "vitest";
import { createPendingChange, retryDelayMs } from "../../src/application/sync-engine";
import { findConflictingFields, mergeTask } from "../../src/application/conflict-resolver";
import { fixtureTask } from "../fixtures/task-fixtures";

describe("offline outbox and conflict rules", () => {
  it("creates durable changes and uses bounded exponential retry", () => {
    const change = createPendingChange("todo.demo", "update", "task-1", { summary: "New" }, null);
    expect(change.status).toBe("pending");
    expect(change.operationId).toBeTruthy();
    expect(retryDelayMs(1)).toBe(1000);
    expect(retryDelayMs(20)).toBe(60_000);
  });

  it("detects and merges independent field changes", () => {
    const base = fixtureTask({ summary: "Base", description: "One" });
    const remote = { ...base, summary: "Remote" };
    const desired = { ...base, description: "Two" };
    expect(findConflictingFields(base, remote, desired)).toEqual([]);
    expect(mergeTask(base, remote, desired)).toMatchObject({ summary: "Remote", description: "Two" });
  });
});
