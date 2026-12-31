# Local Synchronization State Contract

## User-visible states

The application exposes one of these states for each list or affected task:

| State | Meaning | User action |
|---|---|---|
| `Synced` | Local state matches a confirmed Home Assistant read | None |
| `Pending` | A local mutation is queued | Continue working or open details |
| `Retrying` | A transient failure is being retried | Wait or choose sync now |
| `Needs sign-in` | Authentication is unavailable | Sign in again |
| `Conflict` | Remote and local edits cannot be safely merged | Keep mine, keep theirs, or merge |
| `Failed` | The mutation needs correction or manual retry | Review error and retry |
| `Unknown` | The request may have reached Home Assistant | Reconcile before replay |

## Outbox rules

- Writes update the local store first and enqueue a PendingChange atomically.
- Operations for the same list and task are serialized.
- Safe successive field updates may be coalesced; an unresolved add must not be
  coalesced with later updates.
- Reconnect first performs a fresh list reconciliation, then replays queued
  mutations.
- Retryable failures use exponential backoff with jitter and a bounded retry
  count.
- An unknown add is never blindly replayed.
- Applied operations are retained long enough to support diagnostics, then
  compacted without removing the confirmed task snapshot.

## Conflict rules

- Compare the current server item with the mutation's base snapshot before an
  update or delete.
- If a field changed remotely and locally, show a conflict.
- Merge independent fields where safe; never silently overwrite a remote change.
- A successful server read is authoritative after a user chooses Keep theirs.

## Persistence and migration

- IndexedDB schema versions are explicit and have forward migrations.
- The application requests persistent browser storage after meaningful user
  interaction but handles denial.
- Users can export and import local task data as a recovery aid.
- Cache API entries are versioned separately from IndexedDB records.
