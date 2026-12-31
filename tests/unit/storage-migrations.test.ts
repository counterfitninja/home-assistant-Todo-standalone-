import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { IndexedDbTaskStore } from "../../src/adapters/storage/indexed-db";
import { fixtureList, fixtureTask } from "../fixtures/task-fixtures";

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

describe("IndexedDB task store", () => {
  it("persists lists, tasks, and pending changes", async () => {
    const store = new IndexedDbTaskStore("test-todo");
    await store.saveLists([fixtureList]);
    await store.saveTasks([fixtureTask()]);
    await store.enqueue({
      operationId: "op-1",
      listEntityId: fixtureList.entityId,
      operationType: "update",
      uid: "task-1",
      payload: { summary: "Updated" },
      baseSnapshot: null,
      createdAt: new Date().toISOString(),
      attemptCount: 0,
      nextAttemptAt: null,
      status: "pending",
      lastError: null
    });
    expect(await store.getLists()).toHaveLength(1);
    expect(await store.getTasks(fixtureList.entityId)).toHaveLength(1);
    expect(await store.getOutbox()).toHaveLength(1);
  });

  it("exports and imports local state", async () => {
    const first = new IndexedDbTaskStore("export-source");
    await first.saveLists([fixtureList]);
    await first.saveTasks([fixtureTask()]);
    const exported = await first.exportData();
    const second = new IndexedDbTaskStore("export-target");
    await second.importData(exported);
    expect(await second.getTasks(fixtureList.entityId)).toHaveLength(1);
  });
});
