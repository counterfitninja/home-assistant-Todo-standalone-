import type { RemoteTodoClient } from "../../application/ports";
import type { Task, TaskList } from "../../domain/entities";
import type { TaskCommand } from "../../domain/commands";
import { defaultCapabilities } from "../../domain/capabilities";
import { createTask, toggleTask } from "../../domain/entities";

export function createDemoClient(): RemoteTodoClient {
  const list: TaskList = {
    entityId: "todo.demo",
    name: "My Day",
    sortOrder: 0,
    capabilities: { ...defaultCapabilities, due: true, description: true },
    syncState: "synced",
    lastSyncedAt: new Date().toISOString()
  };
  let tasks: Task[] = [
    createTask(list.entityId, "Welcome to Home Assistant Todo"),
    createTask(list.entityId, "Connect a Home Assistant instance")
  ].map((task) => ({ ...task, syncState: "synced", baseSnapshot: null }));

  return {
    async connect(): Promise<void> {},
    disconnect(): void {},
    async listLists(): Promise<TaskList[]> {
      return [list];
    },
    async listTasks(): Promise<Task[]> {
      return structuredClone(tasks);
    },
    async execute(command: TaskCommand): Promise<Task | null> {
      if (command.type === "add") {
        const task = createTask(command.listEntityId, command.summary);
        task.description = command.description ?? null;
        task.due = command.due ?? null;
        task.syncState = "synced";
        tasks = [...tasks, task];
        return structuredClone(task);
      }
      const existing = tasks.find((task) => task.uid === command.taskUid);
      if (!existing) return null;
      if (command.type === "delete") {
        tasks = tasks.filter((task) => task.uid !== command.taskUid);
        return null;
      }
      const next =
        command.type === "complete"
          ? toggleTask(existing, command.completed)
          : { ...existing, ...command.changes, syncState: "synced" as const };
      tasks = tasks.map((task) => (task.uid === next.uid ? next : task));
      return structuredClone(next);
    },
    async subscribe(): Promise<() => void> {
      return () => {};
    }
  };
}
