import type { Task, TaskList } from "../../src/domain/entities";

export const fixtureList: TaskList = {
  entityId: "todo.demo",
  name: "My Day",
  sortOrder: 0,
  capabilities: {
    add: true,
    update: true,
    delete: true,
    reorder: false,
    due: true,
    description: true
  },
  syncState: "synced",
  lastSyncedAt: "2026-12-31T00:00:00.000Z"
};

export function fixtureTask(overrides: Partial<Task> = {}): Task {
  return {
    uid: "task-1",
    listEntityId: fixtureList.entityId,
    summary: "Review the Todo app",
    description: null,
    status: "needs_action",
    due: null,
    reminderAt: null,
    completedAt: null,
    sortOrder: 0,
    syncState: "synced",
    baseSnapshot: null,
    ...overrides
  };
}
