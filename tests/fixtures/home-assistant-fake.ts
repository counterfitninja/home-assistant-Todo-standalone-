import type { RemoteTodoClient } from "../../src/application/ports";
import type { Task, TaskList } from "../../src/domain/entities";
import type { TaskCommand } from "../../src/domain/commands";
import { fixtureList, fixtureTask } from "./task-fixtures";

export function createFakeRemote(): RemoteTodoClient & { tasks: Task[] } {
  const remote = {
    tasks: [fixtureTask()],
    async connect(): Promise<void> {},
    disconnect(): void {},
    async listLists(): Promise<TaskList[]> {
      return [fixtureList];
    },
    async listTasks(): Promise<Task[]> {
      return remote.tasks;
    },
    async execute(command: TaskCommand): Promise<Task | null> {
      if (command.type === "complete") {
        const task = remote.tasks.find((item) => item.uid === command.taskUid);
        if (!task) return null;
        task.status = command.completed ? "completed" : "needs_action";
        task.completedAt = command.completed ? new Date().toISOString() : null;
        return task;
      }
      if (command.type === "update") {
        const task = remote.tasks.find((item) => item.uid === command.taskUid);
        if (!task) return null;
        Object.assign(task, command.changes);
        return task;
      }
      if (command.type === "delete") {
        remote.tasks = remote.tasks.filter((item) => item.uid !== command.taskUid);
        return null;
      }
      const task = fixtureTask({
        uid: `task-${remote.tasks.length + 1}`,
        listEntityId: command.listEntityId,
        summary: command.summary,
        description: command.description ?? null,
        due: command.due ?? null
      });
      remote.tasks.push(task);
      return task;
    },
    async subscribe(): Promise<() => void> {
      return () => {};
    }
  };
  return remote;
}
