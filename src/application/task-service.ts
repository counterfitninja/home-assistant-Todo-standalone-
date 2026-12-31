import type { RemoteTodoClient, TaskStore } from "./ports";
import { safeError } from "./errors";
import type { Task, TaskList } from "../domain/entities";
import { createTask, taskSnapshot, toggleTask } from "../domain/entities";
import type { TaskCommand } from "../domain/commands";
import { createPendingChange } from "./sync-engine";

export type TaskServiceState = {
  lists: TaskList[];
  selectedListId: string | null;
  tasks: Task[];
  loading: boolean;
  error: string | null;
  online: boolean;
  connectionState: "idle" | "connecting" | "connected" | "offline" | "error";
};

export class TaskService extends EventTarget {
  state: TaskServiceState = {
    lists: [],
    selectedListId: null,
    tasks: [],
    loading: true,
    error: null,
    online: typeof navigator === "undefined" ? true : navigator.onLine,
    connectionState: "idle"
  };

  constructor(
    private readonly remote: RemoteTodoClient,
    private readonly store: TaskStore
  ) {
    super();
    if (typeof window !== "undefined") {
      window.addEventListener("online", () => this.setOnline(true));
      window.addEventListener("offline", () => this.setOnline(false));
    }
  }

  private notify(): void {
    this.dispatchEvent(new Event("change"));
  }

  private setOnline(online: boolean): void {
    this.state = { ...this.state, online, connectionState: online ? this.state.connectionState : "offline" };
    this.notify();
    if (online) void this.replayPending();
  }

  async initialize(): Promise<void> {
    try {
      this.state = { ...this.state, connectionState: this.state.online ? "connecting" : "offline" };
      this.notify();
      const cachedLists = await this.store.getLists();
      const cachedSelectedListId = cachedLists[0]?.entityId ?? null;
      const cachedTasks = cachedSelectedListId ? await this.store.getTasks(cachedSelectedListId) : [];
      if (cachedLists.length) {
        this.state = {
          ...this.state,
          lists: cachedLists,
          selectedListId: cachedSelectedListId,
          tasks: cachedTasks,
          loading: false
        };
        this.notify();
      }
      if (!this.state.online) {
        this.state = { ...this.state, loading: false, connectionState: "offline" };
        this.notify();
        return;
      }
      await this.remote.connect();
      const lists = await this.remote.listLists();
      const selectedListId = lists[0]?.entityId ?? null;
      const remoteTasks = selectedListId ? await this.remote.listTasks(selectedListId) : [];
      const cachedReminderTimes = new Map(cachedTasks.map((task) => [task.uid, task.reminderAt]));
      const tasks = remoteTasks.map((task) => ({ ...task, reminderAt: cachedReminderTimes.get(task.uid) ?? null }));
      this.state = { ...this.state, lists, selectedListId, tasks, loading: false, error: null, connectionState: "connected" };
      await this.store.saveLists(lists);
      await this.store.saveTasks(tasks);
      await this.replayPending();
      this.notify();
    } catch (error) {
      const cachedLists = await this.store.getLists();
      const selectedListId = cachedLists[0]?.entityId ?? null;
      const cachedTasks = selectedListId ? await this.store.getTasks(selectedListId) : [];
      const classified = safeError(error);
      this.state = {
        ...this.state,
        lists: cachedLists,
        selectedListId,
        tasks: cachedTasks,
        loading: false,
        error: classified.message,
        connectionState: this.state.online ? "error" : "offline"
      };
      this.notify();
    }
  }

  async add(
    summary: string,
    due: string | null = null,
    reminderAt: string | null = null,
    description: string | null = null
  ): Promise<void> {
    const listEntityId = this.state.selectedListId;
    if (!listEntityId) return;
    const optimistic = createTask(listEntityId, summary);
    optimistic.due = due;
    optimistic.reminderAt = reminderAt;
    optimistic.description = description;
    if (!this.state.online) {
      await this.store.saveTask(optimistic);
      await this.store.enqueue(createPendingChange(listEntityId, "add", optimistic.uid, taskSnapshot(optimistic), null));
      this.state = { ...this.state, tasks: [optimistic, ...this.state.tasks] };
      this.notify();
      return;
    }
    this.state = { ...this.state, tasks: [optimistic, ...this.state.tasks], error: null };
    this.notify();
    try {
      const confirmed = await this.remote.execute({
        type: "add",
        listEntityId,
        summary,
        description: description ?? undefined,
        due: due ?? undefined
      });
      const task = confirmed ? { ...confirmed, reminderAt } : optimistic;
      task.syncState = confirmed ? "synced" : "pending";
      this.state = { ...this.state, tasks: this.state.tasks.map((item) => (item.uid === optimistic.uid ? task : item)) };
      await this.store.saveTask(task);
      this.notify();
    } catch (error) {
      this.state = { ...this.state, error: safeError(error).message };
      this.notify();
    }
  }

  async toggle(uid: string, completed: boolean): Promise<void> {
    const current = this.state.tasks.find((task) => task.uid === uid);
    if (!current) return;
    const optimistic = toggleTask(current, completed);
    if (!this.state.online) {
      await this.store.saveTask(optimistic);
      await this.store.enqueue(createPendingChange(current.listEntityId, "complete", uid, taskSnapshot(optimistic), taskSnapshot(current)));
      this.state = { ...this.state, tasks: this.state.tasks.map((task) => (task.uid === uid ? optimistic : task)) };
      this.notify();
      return;
    }
    this.state = { ...this.state, tasks: this.state.tasks.map((task) => (task.uid === uid ? optimistic : task)) };
    this.notify();
    try {
      const confirmed = await this.remote.execute({ type: "complete", taskUid: uid, completed });
      const task = confirmed ? { ...confirmed, reminderAt: current.reminderAt } : optimistic;
      task.syncState = confirmed ? "synced" : "pending";
      this.state = { ...this.state, tasks: this.state.tasks.map((item) => (item.uid === uid ? task : item)) };
      await this.store.saveTask(task);
      this.notify();
    } catch (error) {
      this.state = { ...this.state, error: safeError(error).message };
      this.notify();
    }
  }

  async update(uid: string, changes: Partial<Task>): Promise<void> {
    const current = this.state.tasks.find((task) => task.uid === uid);
    if (!current) return;
    const optimistic = { ...current, ...changes, syncState: "pending" as const };
    if (!this.state.online) {
      await this.store.saveTask(optimistic);
      await this.store.enqueue(createPendingChange(current.listEntityId, "update", uid, taskSnapshot(optimistic), taskSnapshot(current)));
      this.state = { ...this.state, tasks: this.state.tasks.map((task) => (task.uid === uid ? optimistic : task)) };
      this.notify();
      return;
    }
    this.state = { ...this.state, tasks: this.state.tasks.map((task) => (task.uid === uid ? optimistic : task)) };
    this.notify();
    try {
      const command: TaskCommand = { type: "update", taskUid: uid, changes: taskSnapshot(optimistic) };
      const confirmed = await this.remote.execute(command);
      const task = confirmed ? { ...confirmed, reminderAt: current.reminderAt } : optimistic;
      task.syncState = confirmed ? "synced" : "pending";
      this.state = { ...this.state, tasks: this.state.tasks.map((item) => (item.uid === uid ? task : item)) };
      await this.store.saveTask(task);
      this.notify();
    } catch (error) {
      this.state = { ...this.state, error: safeError(error).message };
      this.notify();
    }
  }

  private async replayPending(): Promise<void> {
    if (!this.state.online) return;
    const pending = await this.store.getOutbox();
    for (const change of pending.filter((item) => item.status !== "applied")) {
      try {
        let command: TaskCommand;
        if (change.operationType === "add") {
          command = {
            type: "add",
            listEntityId: change.listEntityId,
            summary: String(change.payload.summary ?? ""),
            description: typeof change.payload.description === "string" ? change.payload.description : undefined,
            due: change.payload.due ?? undefined
          };
        } else if (change.operationType === "complete") {
          command = {
            type: "complete",
            taskUid: change.uid ?? "",
            completed: change.payload.status === "completed"
          };
        } else {
          command = { type: "update", taskUid: change.uid ?? "", changes: change.payload };
        }
        const confirmed = await this.remote.execute(command);
        change.status = "applied";
        await this.store.updatePending(change);
        if (confirmed) {
          const localTask = this.state.tasks.find((task) => task.uid === change.uid);
          this.state = {
            ...this.state,
            tasks: this.state.tasks.map((task) =>
              task.uid === change.uid ? { ...confirmed, reminderAt: localTask?.reminderAt ?? confirmed.reminderAt } : task
            )
          };
          await this.store.saveTask(this.state.tasks.find((task) => task.uid === change.uid) ?? confirmed);
        }
      } catch (error) {
        const classified = safeError(error);
        change.status = classified.category === "network" ? "retrying" : "failed";
        change.lastError = classified;
        change.attemptCount += 1;
        await this.store.updatePending(change);
        this.state = { ...this.state, error: classified.message };
      }
    }
    this.notify();
  }
}
