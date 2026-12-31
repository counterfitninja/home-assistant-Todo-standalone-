import type { TaskStore } from "../../application/ports";
import type { PendingChange, SyncMetadata, Task, TaskList } from "../../domain/entities";

export class MemoryTaskStore implements TaskStore {
  private lists: TaskList[] = [];
  private tasks = new Map<string, Task>();
  private outbox: PendingChange[] = [];
  private metadata: SyncMetadata | null = null;

  async getLists(): Promise<TaskList[]> {
    return structuredClone(this.lists);
  }

  async saveLists(lists: TaskList[]): Promise<void> {
    this.lists = structuredClone(lists);
  }

  async getTasks(listEntityId: string): Promise<Task[]> {
    return [...this.tasks.values()]
      .filter((task) => task.listEntityId === listEntityId)
      .map((task) => structuredClone(task));
  }

  async saveTasks(tasks: Task[]): Promise<void> {
    for (const task of tasks) {
      this.tasks.set(task.uid, structuredClone(task));
    }
  }

  async getTask(uid: string): Promise<Task | null> {
    const task = this.tasks.get(uid);
    return task ? structuredClone(task) : null;
  }

  async saveTask(task: Task): Promise<void> {
    this.tasks.set(task.uid, structuredClone(task));
  }

  async enqueue(change: PendingChange): Promise<void> {
    this.outbox.push(structuredClone(change));
  }

  async getOutbox(): Promise<PendingChange[]> {
    return structuredClone(this.outbox);
  }

  async updatePending(change: PendingChange): Promise<void> {
    const index = this.outbox.findIndex((item) => item.operationId === change.operationId);
    if (index >= 0) this.outbox[index] = structuredClone(change);
  }

  async getMetadata(): Promise<SyncMetadata | null> {
    return this.metadata ? structuredClone(this.metadata) : null;
  }

  async saveMetadata(metadata: SyncMetadata): Promise<void> {
    this.metadata = structuredClone(metadata);
  }
}
