import type { Auth, Connection } from "home-assistant-js-websocket";
import { authenticate } from "./auth";
import { closeHomeAssistant, connectHomeAssistant } from "./connection";
import type { RemoteTodoClient } from "../../application/ports";
import { TodoError, type ErrorCategory } from "../../application/errors";
import { defaultCapabilities } from "../../domain/capabilities";
import type { TaskCommand } from "../../domain/commands";
import type { Task, TaskList } from "../../domain/entities";

type HaList = {
  entity_id: string;
  name?: string;
  state?: string;
  attributes?: Record<string, unknown>;
  supported_features?: number;
};

type HaItem = {
  uid: string;
  summary: string;
  status: "needs_action" | "completed";
  description?: string | null;
  due?: string | null;
  completed?: string | null;
};

type HaCurrentUser = {
  id: string;
  name: string;
};

export function resolveUserTodoListId(
  lists: TaskList[],
  user: HaCurrentUser,
  userListMap: Record<string, string> | null | undefined
): string | null {
  const mappedEntityId = userListMap?.[user.id];
  if (mappedEntityId) return lists.some((list) => list.entityId === mappedEntityId) ? mappedEntityId : null;

  const slug = user.name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .toLowerCase();
  const slugEntityId = slug ? `todo.${slug}` : null;
  const matchingEntity = lists.find((list) => list.entityId === slugEntityId);
  if (matchingEntity) return matchingEntity.entityId;

  const matchingNames = lists.filter((list) => list.name.trim().toLowerCase() === user.name.trim().toLowerCase());
  return matchingNames.length === 1 ? matchingNames[0]?.entityId ?? null : null;
}

export function mapHaList(value: HaList): TaskList {
  const supportedFeatures = value.supported_features ?? Number(value.attributes?.supported_features ?? 0);
  return {
    entityId: value.entity_id,
    name: value.name ?? String(value.attributes?.friendly_name ?? value.entity_id),
    sortOrder: 0,
    capabilities: {
      ...defaultCapabilities,
      due: supportedFeatures > 0,
      description: supportedFeatures > 0
    },
    syncState: "synced",
    lastSyncedAt: new Date().toISOString()
  };
}

export function mapHaTask(listEntityId: string, value: HaItem, sortOrder = 0): Task {
  return {
    uid: value.uid,
    listEntityId,
    summary: value.summary,
    description: value.description ?? null,
    status: value.status,
    due: value.due ?? null,
    reminderAt: null,
    completedAt: value.completed ?? null,
    sortOrder,
    syncState: "synced",
    baseSnapshot: null
  };
}

export function classifyHomeAssistantError(error: unknown): { category: ErrorCategory; message: string } {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (code === "unauthorized" || code === "auth_invalid") {
    return { category: "unauthorized", message: "Home Assistant authorization is required." };
  }
  if (code === "not_supported") {
    return { category: "not_supported", message: "This Todo list does not support that action." };
  }
  if (code === "not_found") {
    return { category: "not_found", message: "The Todo item could not be found." };
  }
  if (code === "unknown_command" || code === "not_supported") {
    return { category: "not_supported", message: "This Home Assistant version cannot identify the signed-in user." };
  }
  return { category: "unknown", message: "Home Assistant returned an unexpected error." };
}

export class HomeAssistantTodoClient implements RemoteTodoClient {
  private connection: Connection | null = null;
  private auth: Auth | null = null;
  private readonly knownTasks = new Map<string, Task>();

  constructor(private readonly config: Parameters<typeof authenticate>[0]) {}

  async connect(): Promise<void> {
    this.auth = await authenticate(this.config);
    this.connection = await connectHomeAssistant(this.auth);
  }

  disconnect(): void {
    closeHomeAssistant(this.connection);
    this.connection = null;
  }

  private requireConnection(): Connection {
    if (!this.connection) {
      throw new TodoError("unauthorized", "Sign in to Home Assistant to continue.");
    }
    return this.connection;
  }

  async listLists(): Promise<TaskList[]> {
    const connection = this.requireConnection();
    try {
      const [states, currentUser] = await Promise.all([
        connection.sendMessagePromise<HaList[]>({ type: "get_states" }),
        connection.sendMessagePromise<HaCurrentUser>({ type: "auth/current_user" })
      ]);
      const lists = states.filter((state) => state.entity_id.startsWith("todo.")).map(mapHaList);
      const assignedEntityId = resolveUserTodoListId(lists, currentUser, this.config.userListMap);
      if (!assignedEntityId) {
        throw new TodoError(
          "unauthorized",
          `No Todo list matches Home Assistant user ${currentUser.name}. Create a Local to-do list named ${currentUser.name} or configure HA_USER_LIST_MAP.`
        );
      }
      const assignedList = lists.find((list) => list.entityId === assignedEntityId);
      if (!assignedList) {
        throw new TodoError("not_found", `Assigned Todo list ${assignedEntityId} is not available to this user.`);
      }
      return [assignedList];
    } catch (error) {
      if (error instanceof TodoError) throw error;
      const classified = classifyHomeAssistantError(error);
      throw new TodoError(classified.category, classified.message);
    }
  }

  async listTasks(listEntityId: string): Promise<Task[]> {
    const result = await this.requireConnection().sendMessagePromise<{ items: HaItem[] }>({
      type: "todo/item/list",
      entity_id: listEntityId
    });
    const tasks = result.items.map((item, index) => mapHaTask(listEntityId, item, index));
    for (const task of tasks) this.knownTasks.set(task.uid, task);
    return tasks;
  }

  async execute(command: TaskCommand): Promise<Task | null> {
    const connection = this.requireConnection();
    try {
      if (command.type === "add") {
        const serviceData: Record<string, string | undefined> = {
          entity_id: command.listEntityId,
          item: command.summary,
          description: command.description
        };
        applyDueServiceData(serviceData, command.due);
        await connection.sendMessagePromise({
          type: "call_service",
          domain: "todo",
          service: "add_item",
          service_data: serviceData
        });
      } else {
        const task = this.knownTasks.get(command.taskUid);
        const entityId = task?.listEntityId;
        if (!entityId) return null;
        if (command.type === "delete") {
          await connection.sendMessagePromise({
            type: "call_service",
            domain: "todo",
            service: "remove_item",
            service_data: { entity_id: entityId, item: command.taskUid }
          });
        } else {
          const serviceData: Record<string, string | boolean | null> = {
            entity_id: entityId,
            item: command.taskUid
          };
          if (command.type === "complete") serviceData.status = command.completed ? "completed" : "needs_action";
          if (command.type === "update") {
            const { due, ...changes } = command.changes;
            Object.assign(serviceData, changes);
            if ("due" in command.changes) applyDueServiceData(serviceData, due);
          }
          await connection.sendMessagePromise({
            type: "call_service",
            domain: "todo",
            service: "update_item",
            service_data: serviceData
          });
        }

      }
      const listId = command.type === "add" ? command.listEntityId : this.knownTasks.get(command.taskUid)?.listEntityId ?? "";
      const tasks = listId ? await this.listTasks(listId) : [];
      return command.type === "add" ? tasks.at(-1) ?? null : tasks.find((task) => task.uid === command.taskUid) ?? null;
    } catch (error) {
      const classified = classifyHomeAssistantError(error);
      throw new TodoError(classified.category, classified.message);
    }
  }

  async subscribe(listEntityId: string, onChange: (tasks: Task[]) => void): Promise<() => void> {
    const unsubscribe = await this.requireConnection().subscribeMessage<{ items: HaItem[] }>(
      (result) => onChange(result.items.map((item, index) => mapHaTask(listEntityId, item, index))),
      { type: "todo/item/subscribe", entity_id: listEntityId }
    );
    return () => {
      void unsubscribe();
    };
  }
}

export function applyDueServiceData(
  serviceData: Record<string, string | boolean | null | undefined>,
  due: string | null | undefined
): void {
  delete serviceData.due;
  delete serviceData.due_date;
  delete serviceData.due_datetime;
  if (!due) return;
  if (/^\d{4}-\d{2}-\d{2}$/.test(due)) {
    serviceData.due_date = due;
  } else {
    serviceData.due_datetime = due;
  }
}
