import type { PendingChangeStatus, SyncState } from "../domain/entities";

export type UserSyncState =
  | "Synced"
  | "Pending"
  | "Retrying"
  | "Needs sign-in"
  | "Conflict"
  | "Failed"
  | "Unknown";

export function toUserSyncState(state: SyncState | PendingChangeStatus): UserSyncState {
  switch (state) {
    case "synced":
    case "applied":
      return "Synced";
    case "pending":
      return "Pending";
    case "retrying":
      return "Retrying";
    case "conflict":
      return "Conflict";
    case "failed":
      return "Failed";
    case "unknown":
      return "Unknown";
  }
}
