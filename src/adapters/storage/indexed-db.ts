import type { TaskStore } from "../../application/ports";
import type { PendingChange, SyncMetadata, Task, TaskList } from "../../domain/entities";

type ExportedData = {
  lists: TaskList[];
  tasks: Task[];
  outbox: PendingChange[];
  metadata: SyncMetadata | null;
};

export class IndexedDbTaskStore implements TaskStore {
  private readonly databaseName: string;
  private databasePromise: Promise<IDBDatabase> | null = null;

  constructor(databaseName = "todo-standalone") {
    this.databaseName = databaseName;
  }

  private open(): Promise<IDBDatabase> {
    if (!this.databasePromise) {
      this.databasePromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(this.databaseName, 1);
        request.onerror = () => reject(request.error ?? new Error("Could not open local task storage."));
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains("lists")) db.createObjectStore("lists", { keyPath: "entityId" });
          if (!db.objectStoreNames.contains("tasks")) {
            const store = db.createObjectStore("tasks", { keyPath: "uid" });
            store.createIndex("listEntityId", "listEntityId");
          }
          if (!db.objectStoreNames.contains("outbox")) {
            const store = db.createObjectStore("outbox", { keyPath: "operationId" });
            store.createIndex("status", "status");
          }
          if (!db.objectStoreNames.contains("metadata")) db.createObjectStore("metadata", { keyPath: "id" });
        };
        request.onsuccess = () => resolve(request.result);
      });
    }
    return this.databasePromise;
  }

  private request<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Local storage request failed."));
    });
  }

  private async readAll<T>(storeName: string): Promise<T[]> {
    const db = await this.open();
    const transaction = db.transaction(storeName, "readonly");
    return this.request(transaction.objectStore(storeName).getAll()) as Promise<T[]>;
  }

  private async put<T>(storeName: string, value: T): Promise<void> {
    const db = await this.open();
    const transaction = db.transaction(storeName, "readwrite");
    await this.request(transaction.objectStore(storeName).put(value));
  }

  async getLists(): Promise<TaskList[]> {
    return this.readAll<TaskList>("lists");
  }

  async saveLists(lists: TaskList[]): Promise<void> {
    for (const list of lists) await this.put("lists", list);
  }

  async getTasks(listEntityId: string): Promise<Task[]> {
    const db = await this.open();
    const transaction = db.transaction("tasks", "readonly");
    const index = transaction.objectStore("tasks").index("listEntityId");
    return this.request(index.getAll(listEntityId));
  }

  async saveTasks(tasks: Task[]): Promise<void> {
    for (const task of tasks) await this.saveTask(task);
  }

  async getTask(uid: string): Promise<Task | null> {
    const db = await this.open();
    const result = await this.request(db.transaction("tasks", "readonly").objectStore("tasks").get(uid));
    return (result as Task | undefined) ?? null;
  }

  async saveTask(task: Task): Promise<void> {
    await this.put("tasks", task);
  }

  async enqueue(change: PendingChange): Promise<void> {
    await this.put("outbox", change);
  }

  async getOutbox(): Promise<PendingChange[]> {
    return this.readAll<PendingChange>("outbox");
  }

  async updatePending(change: PendingChange): Promise<void> {
    await this.put("outbox", change);
  }

  async getMetadata(): Promise<SyncMetadata | null> {
    const db = await this.open();
    const result = await this.request(db.transaction("metadata", "readonly").objectStore("metadata").get("session"));
    if (!result) return null;
    const metadata = { ...(result as SyncMetadata & { id: string }) };
    Reflect.deleteProperty(metadata, "id");
    return metadata;
  }

  async saveMetadata(metadata: SyncMetadata): Promise<void> {
    await this.put("metadata", { id: "session", ...metadata });
  }

  async exportData(): Promise<string> {
    return JSON.stringify({
      lists: await this.getLists(),
      tasks: (await this.readAll<Task>("tasks")),
      outbox: await this.getOutbox(),
      metadata: await this.getMetadata()
    } satisfies ExportedData);
  }

  async importData(serialized: string): Promise<void> {
    const data = JSON.parse(serialized) as ExportedData;
    await this.saveLists(data.lists);
    await this.saveTasks(data.tasks);
    for (const change of data.outbox) await this.enqueue(change);
    if (data.metadata) await this.saveMetadata(data.metadata);
  }
}
