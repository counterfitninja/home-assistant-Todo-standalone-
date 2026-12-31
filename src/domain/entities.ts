export type TodoStatus = "needs_action" | "completed";

export type SyncState = "synced" | "pending" | "retrying" | "conflict" | "failed" | "unknown";

export type TaskCapabilities = {
  add: boolean;
  update: boolean;
  delete: boolean;
  reorder: boolean;
  due: boolean;
  description: boolean;
};

export type TaskList = {
  entityId: string;
  name: string;
  sortOrder: number;
  capabilities: TaskCapabilities;
  syncState: SyncState;
  lastSyncedAt: string | null;
};

export type Task = {
  uid: string;
  listEntityId: string;
  summary: string;
  description: string | null;
  status: TodoStatus;
  due: string | null;
  reminderAt: string | null;
  completedAt: string | null;
  sortOrder: number | null;
  syncState: SyncState;
  baseSnapshot: TaskSnapshot | null;
};

export type TaskSnapshot = Pick<
  Task,
  "uid" | "listEntityId" | "summary" | "description" | "status" | "due" | "sortOrder"
>;

export type PendingChangeStatus = "pending" | "retrying" | "unknown" | "conflict" | "failed" | "applied";

export type PendingChange = {
  operationId: string;
  listEntityId: string;
  operationType: "add" | "update" | "complete" | "delete" | "reorder";
  uid: string | null;
  payload: Partial<TaskSnapshot>;
  baseSnapshot: TaskSnapshot | null;
  createdAt: string;
  attemptCount: number;
  nextAttemptAt: string | null;
  status: PendingChangeStatus;
  lastError: { category: string; message: string } | null;
};

export type Reminder = {
  reminderId: string;
  taskUid: string;
  occurrenceKey: string;
  scheduledAt: string;
  deliveryMode: "in_app" | "service_worker";
  permissionState: NotificationPermission | "unsupported";
  deliveryState: "scheduled" | "delivered" | "suppressed" | "failed";
};

export type SyncMetadata = {
  homeAssistantOrigin: string;
  sessionState: "signed_out" | "authorizing" | "connected" | "reconnecting" | "error";
  schemaVersion: number;
  lastFullSyncAt: string | null;
  lastConnectionError: { category: string; message: string } | null;
  clientInstanceId: string;
};

export type HostConfiguration = {
  publicBaseUrl: string;
  homeAssistantOrigin: string;
  oauthClientId: string;
  userListMap?: Record<string, string> | null;
  allocatedPort: number;
  healthPath: "/healthz";
};

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function validateSummary(summary: string): string {
  const value = summary.trim();
  if (!value) {
    throw new Error("Task title is required");
  }
  return value;
}

export function createTask(listEntityId: string, summary: string): Task {
  return {
    uid: createId("task"),
    listEntityId,
    summary: validateSummary(summary),
    description: null,
    status: "needs_action",
    due: null,
    reminderAt: null,
    completedAt: null,
    sortOrder: null,
    syncState: "pending",
    baseSnapshot: null
  };
}

export function toggleTask(task: Task, completed: boolean): Task {
  return {
    ...task,
    status: completed ? "completed" : "needs_action",
    completedAt: completed ? new Date().toISOString() : null,
    syncState: "pending"
  };
}

export function taskSnapshot(task: Task): TaskSnapshot {
  return {
    uid: task.uid,
    listEntityId: task.listEntityId,
    summary: task.summary,
    description: task.description,
    status: task.status,
    due: task.due,
    sortOrder: task.sortOrder
  };
}
