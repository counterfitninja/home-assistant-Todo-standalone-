# Research: Lightweight PWA Hosting

**Date**: 2026-12-31

## Decision 1: Standards-first web application

**Decision**: Use TypeScript, native Web Components, and a standards-compliant
installable web application. Use Vite only for development and production
bundling. Keep the runtime free of a large UI framework.

**Rationale**:

- Native custom elements minimize runtime weight and avoid framework lock-in.
- A standards-first domain/application boundary can be reused by a future
  Android client as shared behavior and contracts rather than browser code.
- Vite provides a small, conventional build pipeline without requiring a
  server-rendering runtime.

**Alternatives considered**:

- Lit was considered as a small productive compromise, but native elements
  better satisfy the explicit minimum-footprint goal.
- Svelte could reduce hand-written UI code, but adds a framework-specific model.
- React/Next would add runtime and server-rendering complexity not needed for a
  static, offline-capable task client.
- HTMX would make offline local-first CRUD and synchronization awkward.

## Decision 2: Pelican deployment shape

**Decision**: Package the application as a Pelican-compatible Egg and Yolk with
one foreground web process. The process must bind to
`0.0.0.0:<allocated-port>`, keep mutable state under `/home/container`, expose
`/healthz`, and treat TLS termination as an external provider concern.

**Rationale**:

- Pelican manages application containers, allocations, lifecycle, and resource
  limits through Eggs/Yolks.
- A single foreground process is lighter and more reliable than a separate
  application server, database, queue, and worker stack.
- The persistent server data directory is the safe location for configuration
  and generated state; container image changes are not a persistence strategy.

**Alternatives considered**:

- Assuming Pelican serves a directory directly was rejected because allocation
  and process lifecycle behavior still need an explicit server.
- A full server-rendered stack was rejected because it adds runtime memory and
  state requirements without improving offline behavior.
- In-process TLS was not selected as the baseline because certificate and proxy
  support vary by provider.

**Uncertainty**: Exact image availability, managed proxy behavior, automatic
crash restart, and backup guarantees vary by Pelican provider and must be
verified during deployment validation.

## Decision 3: Home Assistant connection and task semantics

**Decision**: Use OAuth 2.0 authorization-code flow with PKCE and the
`home-assistant-js-websocket` client for authentication, token refresh,
reconnection, and subscriptions. Treat the Home Assistant Todo entity ID as
the list identity and each Todo item `uid` as the task identity.

**Rationale**:

- A browser client cannot safely contain a shared long-lived secret.
- WebSocket subscriptions support interactive task updates; explicit list reads
  provide resynchronization.
- Home Assistant Todo support is capability-dependent, so the UI must discover
  supported operations before showing controls.
- Todo status values are `needs_action` and `completed`; updates are partial.

**Alternatives considered**:

- REST-only polling is simpler but less responsive and requires more freshness
  coordination.
- A manually implemented OAuth/reconnect layer was rejected in favor of the
  maintained Home Assistant client behavior.
- Summary text was rejected as an identity because duplicate task names are
  valid; UID is the stable identity.

## Decision 4: Offline storage and synchronization

**Decision**: Use IndexedDB as the authoritative local store for cached lists,
tasks, sync metadata, reminders, and a durable outbox. Use the Cache API only
for application assets. Replay mutations with explicit retry, unknown-outcome,
and conflict states.

**Rationale**:

- IndexedDB is asynchronous, transactional, indexed, and designed for
  structured browser data.
- A durable outbox distinguishes optimistic local state from server-confirmed
  state and survives reloads.
- Home Assistant Todo does not expose native revision or idempotency fields, so
  replay must reconcile against a fresh server snapshot before retrying.

**Alternatives considered**:

- `localStorage` is too limited and unsuitable for task records or queued
  mutations.
- A CRDT or real-time collaboration system is unnecessary for the stated
  single-user/small-household scope.
- A server-side operation ledger would provide stronger exactly-once semantics,
  but conflicts with the minimum hosting footprint for the first release.

## Decision 5: Notifications

**Decision**: Treat due dates as task metadata, provide reliable in-app
  reminders, and use service-worker notifications where the browser supports
  them and permission is granted. Do not promise exact closed-app web delivery
  while offline. Future push delivery can use a sender or the native Android
  client.

**Rationale**:

- Home Assistant Todo exposes due dates but not a native reminder/alarm field.
- Browser notification behavior differs by platform, and page-level
  notifications are not reliable on mobile.
- A web-only app cannot guarantee scheduled delivery while completely closed
  and offline without a push sender.

**Alternatives considered**:

- A separate push backend would support closed-app delivery but violates the
  smallest core deployment unless added as an optional service.
- Treating due dates as guaranteed notifications would overstate platform
  behavior and violate the constitution's requirement to surface limitations.

## Decision 6: Validation strategy

**Decision**: Use Vitest for deterministic domain and persistence rules,
  Playwright for browser, offline, responsive, installability, and notification
  scenarios, and axe-core checks for accessibility.

**Rationale**:

- Unit tests cover task state transitions, migrations, serialization, and
  conflict policy quickly.
- Browser tests can exercise service-worker caching, reload persistence,
  offline contexts, mobile viewports, and permission flows.
- Accessibility checks are required by the constitution and feature spec.

**Alternatives considered**:

- Manual-only validation was rejected because offline replay and conflict
  behavior are regression-prone.
- A single browser engine was rejected because mobile and WebKit behavior differ
  materially for installation and notifications.
