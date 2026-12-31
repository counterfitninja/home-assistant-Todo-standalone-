# Data Model: Lightweight PWA Hosting

## TaskList

Represents one Home Assistant Todo entity and its locally cached presentation.

| Field | Type | Rules |
|---|---|---|
| `entityId` | string | Required stable Home Assistant list identity |
| `name` | string | Required display name; preserve server value |
| `sortOrder` | integer | Local presentation order only |
| `capabilities` | object | Controls which optional task actions are available |
| `syncState` | enum | `synced`, `pending`, `retrying`, `conflict`, `failed`, `unknown` |
| `lastSyncedAt` | datetime | Set only after a successful list reconciliation |

Relationships: one TaskList has many Tasks and PendingChanges.

## Task

Represents a Home Assistant Todo item plus local synchronization metadata.

| Field | Type | Rules |
|---|---|---|
| `uid` | string | Required stable Home Assistant item identity |
| `listEntityId` | string | Required reference to TaskList |
| `summary` | string | Required non-empty task title |
| `description` | string or null | Supported only when the list capability allows it |
| `status` | enum | Home Assistant values: `needs_action` or `completed` |
| `due` | datetime/date or null | Preserved with timezone semantics |
| `reminderAt` | datetime or null | Local-only reminder schedule; never sent as authoritative Home Assistant task data |
| `completedAt` | datetime or null | Local/server metadata when available |
| `sortOrder` | integer or null | Used only when reordering is supported |
| `syncState` | enum | Mirrors the task's local confirmation state |
| `baseSnapshot` | object or null | Server-confirmed values used for conflict detection |

Unsupported Microsoft To Do concepts such as priority or recurrence remain
hidden unless the connected Home Assistant integration advertises a compatible
capability. They must not be fabricated as server-confirmed fields.

## PendingChange

Represents a durable local mutation awaiting server confirmation.

| Field | Type | Rules |
|---|---|---|
| `operationId` | string | Locally unique mutation identifier |
| `listEntityId` | string | Required target list |
| `operationType` | enum | `add`, `update`, `complete`, `delete`, or `reorder` |
| `uid` | string or null | Required except for an unresolved add |
| `payload` | object | Only supported fields for the operation |
| `baseSnapshot` | object or null | Snapshot used to detect remote changes |
| `createdAt` | datetime | Immutable enqueue time |
| `attemptCount` | integer | Incremented for each retry |
| `nextAttemptAt` | datetime or null | Backoff schedule |
| `status` | enum | `pending`, `retrying`, `unknown`, `conflict`, `failed`, `applied` |
| `lastError` | object or null | Preserves safe Home Assistant error category/message |

State transitions:

```text
pending -> retrying -> applied
pending -> unknown -> applied
pending -> conflict
pending -> failed
retrying -> pending
unknown -> pending | conflict | applied
```

Unknown mutation outcomes must be reconciled before replaying, especially for
adds, to avoid duplicate tasks.

## Reminder

Represents a local reminder occurrence derived from supported task due metadata.

| Field | Type | Rules |
|---|---|---|
| `reminderId` | string | Stable local identity |
| `taskUid` | string | Required reference to Task |
| `occurrenceKey` | string | Deduplicates one due occurrence |
| `scheduledAt` | datetime | Required schedule |
| `deliveryMode` | enum | `in_app` or `service_worker` |
| `permissionState` | enum | `default`, `granted`, `denied`, or `unsupported` |
| `deliveryState` | enum | `scheduled`, `delivered`, `suppressed`, or `failed` |

Reminders are delivery hints and never replace authoritative task state.

## SyncMetadata

Stores connection and schema state for a Home Assistant session.

| Field | Type | Rules |
|---|---|---|
| `homeAssistantOrigin` | URL | HTTPS origin validated before use |
| `sessionState` | enum | `signed_out`, `authorizing`, `connected`, `reconnecting`, `error` |
| `schemaVersion` | integer | Drives IndexedDB migrations |
| `lastFullSyncAt` | datetime or null | Last successful explicit reconciliation |
| `lastConnectionError` | object or null | Safe user-visible error details |
| `clientInstanceId` | string | Stable local instance identifier |

## HostConfiguration

Describes deployment settings without storing browser secrets.

| Field | Type | Rules |
|---|---|---|
| `publicBaseUrl` | URL | HTTPS URL used for OAuth redirect validation |
| `homeAssistantOrigin` | URL | Configured Home Assistant origin |
| `oauthClientId` | string | Public client identifier only |
| `allocatedPort` | integer | Pelican-provided runtime port |
| `healthPath` | string | Fixed at `/healthz` |

Client refresh tokens and private task data must not be emitted into logs,
bundled assets, URLs, or public deployment metadata.
