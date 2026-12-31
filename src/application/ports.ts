import type { PendingChange, SyncMetadata, Task, TaskList, TaskSnapshot } from "../domain/entities";
import type { TaskCommand } from "../domain/commands";

export type TaskStore = {
  getLists(): Promise<TaskList[]>;
  saveLists(lists: TaskList[]): Promise<void>;
  getTasks(listEntityId: string): Promise<Task[]>;
  saveTasks(tasks: Task[]): Promise<void>;
  getTask(uid: string): Promise<Task | null>;
  saveTask(task: Task): Promise<void>;
  enqueue(change: PendingChange): Promise<void>;
  getOutbox(): Promise<PendingChange[]>;
  updatePending(change: PendingChange): Promise<void>;
  getMetadata(): Promise<SyncMetadata | null>;
  saveMetadata(metadata: SyncMetadata): Promise<void>;
};

export type RemoteTodoClient = {
  connect(): Promise<void>;
  disconnect(): void;
  listLists(): Promise<TaskList[]>;
  listTasks(listEntityId: string): Promise<Task[]>;
  execute(command: TaskCommand): Promise<Task | null>;
  subscribe(listEntityId: string, onChange: (tasks: Task[]) => void): Promise<() => void>;
};

export type NotificationPort = {
  requestPermission(): Promise<NotificationPermission | "unsupported">;
  notify(title: string, options: NotificationOptions): Promise<void>;
};

export type Clock = {
  now(): string;
};

export type TaskSnapshotReader = (task: Task) => TaskSnapshot;
