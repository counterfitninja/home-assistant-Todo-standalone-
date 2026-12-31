import { createId, type PendingChange, type PendingChangeStatus, type TaskSnapshot } from "../domain/entities";

export function createPendingChange(
  listEntityId: string,
  operationType: PendingChange["operationType"],
  uid: string | null,
  payload: Partial<TaskSnapshot>,
  baseSnapshot: TaskSnapshot | null
): PendingChange {
  return {
    operationId: createId("operation"),
    listEntityId,
    operationType,
    uid,
    payload,
    baseSnapshot,
    createdAt: new Date().toISOString(),
    attemptCount: 0,
    nextAttemptAt: null,
    status: "pending",
    lastError: null
  };
}

export function retryDelayMs(attemptCount: number): number {
  return Math.min(60_000, 1_000 * 2 ** Math.max(0, attemptCount - 1));
}

export function retryState(category: string): PendingChangeStatus {
  return ["network", "timeout", "unknown"].includes(category) ? "retrying" : "failed";
}
