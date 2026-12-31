import type { PendingChange, Task, TaskList, TaskSnapshot } from "./entities";

export type TaskCommand =
  | { type: "add"; listEntityId: string; summary: string; description?: string; due?: string }
  | { type: "update"; taskUid: string; changes: Partial<TaskSnapshot> }
  | { type: "complete"; taskUid: string; completed: boolean }
  | { type: "delete"; taskUid: string };

export type TaskRepository = {
  listLists(): Promise<TaskList[]>;
  listTasks(listEntityId: string): Promise<Task[]>;
  execute(command: TaskCommand): Promise<Task>;
  getPendingChanges(): Promise<PendingChange[]>;
};
