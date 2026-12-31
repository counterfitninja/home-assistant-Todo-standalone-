---

description: "Task list for Lightweight PWA Hosting"
---

# Tasks: Lightweight PWA Hosting

**Input**: Design documents from `/specs/001-lightweight-pwa-hosting/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/`, and `quickstart.md`

**Tests**: Included because the constitution and feature specification require
focused automated, contract, integration, browser, and accessibility coverage.

**Organization**: Tasks are grouped by user story so each story can be
implemented and validated independently after the foundational phase.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel because it touches different files and has no
  dependency on incomplete work.
- **[Story]**: Maps a task to a user story from `spec.md`.
- Every task includes the exact file path or paths it creates or changes.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the lightweight TypeScript web application and its
tooling.

- [X] T001 Create the root `package.json` with Vite, TypeScript, Vitest,
  Playwright, axe-core, and Home Assistant WebSocket dependencies plus
  `dev`, `build`, `test`, `test:e2e`, `lint`, and `format` scripts.
- [X] T002 [P] Create `tsconfig.json`, `vite.config.ts`, and
  `env.d.ts` for ES2022 browser output and strict TypeScript checking.
- [X] T003 [P] Create `vitest.config.ts`, `playwright.config.ts`, and
  `tests/setup.ts` with unit, integration, contract, and browser test projects.
- [X] T004 [P] Create the source and test directories from
  `plan.md` under `src/`, `tests/`, `public/`, and `deploy/pelican/`.
- [X] T005 [P] Add `public/manifest.webmanifest`, `public/offline.html`, and
  placeholder icon files required for installability tests.
- [X] T006 [P] Configure ESLint and Prettier in `eslint.config.js`,
  `.prettierrc.json`, and `package.json` without adding a runtime UI framework.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish shared contracts, safe configuration, error handling,
and application composition before story implementation.

**CRITICAL**: No user story implementation starts until this phase is complete.

- [X] T007 Create runtime configuration parsing and safe redaction in
  `src/config/runtime-config.ts`, including validation for
  `HostConfiguration.publicBaseUrl`, `HostConfiguration.homeAssistantOrigin`,
  `HostConfiguration.oauthClientId`, `HostConfiguration.allocatedPort`, and
  `HostConfiguration.healthPath` from `data-model.md`.
- [X] T008 [P] Define framework-independent domain commands, repository ports,
  and result/error types in `src/domain/commands.ts`,
  `src/application/ports.ts`, and `src/application/errors.ts`.
- [X] T009 [P] Define sync state values and user-facing error categories in
  `src/application/sync-state.ts` for `Synced`, `Pending`, `Retrying`,
  `Needs sign-in`, `Conflict`, `Failed`, and `Unknown`.
- [X] T010 [P] Add structured, privacy-safe logging and diagnostic redaction in
  `src/app/logging.ts`; prohibit tokens, credentials, and private task content
  from logs and URLs.
- [X] T011 [P] Create the application composition root and route shell in
  `src/app/bootstrap.ts` and `src/app/routes.ts` without binding domain logic
  to browser globals.
- [X] T012 [P] Create shared test factories and Home Assistant fakes in
  `tests/fixtures/task-fixtures.ts` and `tests/fixtures/home-assistant-fake.ts`.
- [X] T013 Add the initial developer README section in `README.md` describing
  local commands, required environment values, and the boundary between browser
  code and future Android-compatible domain logic.

**Checkpoint**: Tooling, shared ports, configuration validation, logging rules,
and test fixtures are ready for independent story work.

---

## Phase 3: User Story 1 - Deploy on Pelican Games Host (Priority: P1) MVP

**Goal**: Deploy and restart a small, reachable application on Pelican Games
Host with documented configuration and health behavior.

**Independent Test**: Build the application, start it through the Pelican
configuration on a clean test instance, request `/healthz` and the application
shell over HTTPS, restart the instance, and verify it returns without manual
repair.

### Tests for User Story 1

- [X] T014 [P] [US1] Add Pelican deployment contract tests in
  `tests/contract/pelican-deployment.test.ts` for allocated-port binding,
  `/home/container` persistence, `/healthz`, safe configuration, and graceful
  shutdown.
- [X] T015 [P] [US1] Add process lifecycle integration tests in
  `tests/integration/pelican-health.test.ts` covering cold start, health
  response, restart, and missing-configuration errors.

### Implementation for User Story 1

- [X] T016 [P] [US1] Implement the foreground static web server in
  `deploy/pelican/serve.ts` with `0.0.0.0` binding, allocated `PORT` support,
  application-shell fallback, `/healthz`, and graceful termination.
- [X] T017 [P] [US1] Create the Pelican Egg definition in
  `deploy/pelican/egg.json` with startup variables, readiness marker, stop
  behavior, and persistent working directory under `/home/container`.
- [X] T018 [P] [US1] Create the compatible Pelican Yolk definition in
  `deploy/pelican/yolk.json` with a pinned runtime image and reproducible
  installation steps.
- [X] T019 [US1] Document deployment, allocation, HTTPS/proxy assumptions,
  configuration, health checks, restart behavior, resource sizing, backups, and
  recovery in `deploy/pelican/README.md`.
- [X] T020 [US1] Add an end-to-end deployment smoke test in
  `tests/e2e/pelican-deployment.spec.ts` that validates the built shell and
  `/healthz` through the configured host URL.

**Checkpoint**: The application shell can be hosted and restarted on Pelican
without a separate database, queue, or worker.

---

## Phase 4: User Story 2 - Manage Tasks with a Familiar Interface (Priority: P1)

**Goal**: Authenticate to Home Assistant, render supported Todo lists and
tasks, and provide familiar responsive task interactions.

**Independent Test**: With a Home Assistant Todo test list, sign in, load the
list, create/edit/complete/reopen supported tasks on phone and desktop
viewports, and verify the final server state.

### Tests for User Story 2

- [X] T021 [P] [US2] Add Home Assistant synchronization contract tests in
  `tests/contract/home-assistant-sync.test.ts` for PKCE authentication, list
  identity, UID identity, capability discovery, partial updates, and supported
  status values.
- [X] T022 [P] [US2] Add domain task and list tests in
  `tests/unit/task-domain.test.ts` covering required titles, supported
  capabilities, `needs_action`/`completed` transitions, ordering, and
  server-confirmed snapshots.
- [X] T023 [P] [US2] Add browser task-flow tests in
  `tests/e2e/task-management.spec.ts` for sign-in, list loading, add/edit,
  complete/reopen, responsive layout, keyboard access, and touch interaction.

### Implementation for User Story 2

- [X] T024 [P] [US2] Implement TaskList and Task domain entities in
  `src/domain/entities.ts`, explicitly implementing the canonical fields
  `data-model.md TaskList.entityId`, `TaskList.name`, `TaskList.sortOrder`,
  `TaskList.capabilities`, `TaskList.syncState`, `TaskList.lastSyncedAt`,
  `Task.uid`, `Task.listEntityId`, `Task.summary`, `Task.description`,
  `Task.status`, `Task.due`, `Task.completedAt`, `Task.sortOrder`,
  `Task.syncState`, and `Task.baseSnapshot`.
- [X] T025 [P] [US2] Implement capability discovery and supported-action
  validation in `src/domain/capabilities.ts` using
  `data-model.md TaskList.capabilities` and preventing unsupported priority,
  recurrence, reorder, or metadata controls from appearing as confirmed server
  features.
- [X] T026 [US2] Implement OAuth PKCE, token refresh, WebSocket connection, and
  reconnect handling in `src/adapters/home-assistant/auth.ts` and
  `src/adapters/home-assistant/connection.ts` using
  `data-model.md SyncMetadata.homeAssistantOrigin`,
  `SyncMetadata.sessionState`, `SyncMetadata.lastConnectionError`, and the
  configured `HostConfiguration.homeAssistantOrigin`.
- [X] T027 [US2] Implement Todo list reads, subscriptions, and supported
  mutations in `src/adapters/home-assistant/todo-client.ts` using the canonical
  `TaskList.entityId`, `Task.uid`, `Task.summary`, `Task.description`,
  `Task.status`, `Task.due`, and `Task.sortOrder` fields from `data-model.md`.
- [X] T028 [US2] Implement task-list use cases and repository orchestration in
  `src/application/task-service.ts`, including authoritative server reads,
  visible authentication errors, and no duplicate creation after completion
  changes.
- [X] T029 [P] [US2] Implement native custom-element task list, task row,
  editor, and navigation components in
  `src/ui/components/task-list.ts`, `src/ui/components/task-row.ts`,
  `src/ui/components/task-editor.ts`, and `src/ui/components/app-shell.ts`.
- [X] T030 [P] [US2] Implement responsive, keyboard, touch, focus, contrast,
  and reduced-motion styles in `src/ui/styles/app.css` and
  `src/ui/styles/accessibility.css`.
- [X] T031 [US2] Connect the Home Assistant adapter, application use cases, and
  UI components in `src/app/bootstrap.ts` and `src/app/routes.ts`.

**Checkpoint**: A signed-in user can manage supported Home Assistant Todo tasks
through the familiar responsive interface, independently of offline features.

---

## Phase 5: User Story 3 - Continue Working During Network Loss (Priority: P1)

**Goal**: Cache task data, retain local mutations durably, and reconcile
offline changes safely after reconnecting.

**Independent Test**: Load a list online, disable network access, create/edit/
complete/reopen tasks, reload offline, restore connectivity, and verify
server-confirmed state with visible retry or conflict handling.

### Tests for User Story 3

- [X] T032 [P] [US3] Add IndexedDB schema and migration tests in
  `tests/unit/storage-migrations.test.ts` for schema version changes,
  persistence denial, export/import, and corrupted-record recovery.
- [X] T033 [P] [US3] Add outbox and conflict unit tests in
  `tests/unit/outbox-conflict.test.ts` for ordering, coalescing, retries,
  unknown outcomes, base-snapshot comparison, and safe merge choices.
- [X] T034 [P] [US3] Add synchronization contract tests in
  `tests/contract/sync-state.test.ts` for every user-visible sync state and
  retry classification.
- [X] T035 [P] [US3] Add offline browser tests in
  `tests/e2e/offline-sync.spec.ts` for cached startup, offline mutation,
  reload persistence, reconnect replay, duplicate prevention, and conflict UI.

### Implementation for User Story 3

- [X] T036 [US3] Implement IndexedDB schema, migrations, repositories, and
  export/import in `src/adapters/storage/indexed-db.ts`, explicitly covering
  `data-model.md PendingChange.operationId`, `PendingChange.listEntityId`,
  `PendingChange.operationType`, `PendingChange.uid`, `PendingChange.payload`,
  `PendingChange.baseSnapshot`, `PendingChange.createdAt`,
  `PendingChange.attemptCount`, `PendingChange.nextAttemptAt`,
  `PendingChange.status`, `PendingChange.lastError`,
  `data-model.md SyncMetadata.homeAssistantOrigin`,
  `SyncMetadata.sessionState`, `SyncMetadata.schemaVersion`,
  `SyncMetadata.lastFullSyncAt`, `SyncMetadata.lastConnectionError`, and
  `SyncMetadata.clientInstanceId`.
- [X] T037 [US3] Implement atomic local-write and outbox enqueue behavior in
  `src/application/local-task-service.ts`, preserving the canonical
  `data-model.md Task.syncState` and `PendingChange.status` transitions.
- [X] T038 [US3] Implement serialized outbox replay, exponential backoff,
  reconnect resynchronization, unknown-mutation reconciliation, and safe
  compaction in `src/application/sync-engine.ts`.
- [X] T039 [US3] Implement field-level conflict detection and Keep mine, Keep
  theirs, and Merge actions in `src/application/conflict-resolver.ts` using the
  canonical `data-model.md Task.baseSnapshot` and
  `PendingChange.baseSnapshot` values.
- [X] T040 [P] [US3] Implement versioned service-worker caching, offline
  fallback, and installability behavior in
  `src/adapters/service-worker/service-worker.ts`,
  `src/adapters/storage/cache-assets.ts`, and
  `public/manifest.webmanifest`.
- [X] T041 [P] [US3] Add offline status, pending badges, retry actions, conflict
  dialogs, and sync detail views in
  `src/ui/components/sync-status.ts`,
  `src/ui/components/conflict-dialog.ts`, and
  `src/ui/styles/sync-status.css`.
- [X] T042 [US3] Integrate the local repository, sync engine, service worker,
  and UI status components in `src/app/bootstrap.ts` and
  `src/application/task-service.ts`.

**Checkpoint**: Cached tasks and supported offline changes survive reload and
reconcile without silent loss or duplicate mutations.

---

## Phase 6: User Story 4 - Receive Permission-Aware Reminders (Priority: P2)

**Goal**: Schedule local/in-app reminders and supported service-worker
notifications without blocking task management when permission is denied.

**Independent Test**: Configure a due task, test granted, denied, revoked, and
unsupported notification permissions, and verify one reminder occurrence and a
visible in-app fallback.

### Tests for User Story 4

- [X] T043 [P] [US4] Add reminder scheduling and deduplication unit tests in
  `tests/unit/reminders.test.ts` for due occurrences, permission states,
  delivery states, reloads, and duplicate suppression.
- [X] T044 [P] [US4] Add notification adapter contract tests in
  `tests/contract/notifications.test.ts` for in-app fallback,
  service-worker delivery, permission denial, and safe error reporting.
- [X] T045 [P] [US4] Add browser notification tests in
  `tests/e2e/notifications.spec.ts` for permission grants, denial, revocation,
  one-delivery behavior, and reminder visibility while the app is open.

### Implementation for User Story 4

- [X] T046 [US4] Implement reminder records and due-occurrence scheduling in
  `src/domain/reminders.ts`, explicitly covering
  `data-model.md Reminder.reminderId`, `Reminder.taskUid`,
  `Reminder.occurrenceKey`, `Reminder.scheduledAt`, `Reminder.deliveryMode`,
  `Reminder.permissionState`, and `Reminder.deliveryState`.
- [X] T047 [US4] Implement permission-aware in-app and service-worker
  notification adapters in `src/adapters/notifications/notification-adapter.ts`
  and `src/adapters/notifications/notification-permissions.ts`, never treating
  delivery as authoritative task state.
- [X] T048 [US4] Add reminder settings, due-state indicators, and denied/
  unsupported fallbacks in `src/ui/components/reminder-settings.ts`,
  `src/ui/components/reminder-indicator.ts`, and
  `src/ui/styles/reminders.css`.
- [X] T049 [US4] Integrate reminder scheduling with task updates, service-worker
  lifecycle, and IndexedDB persistence in
  `src/application/reminder-service.ts` and `src/app/bootstrap.ts`.

**Checkpoint**: Supported reminders are permission-aware, deduplicated, visible
in the application, and do not block core task management.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Validate the integrated product against the constitution, success
criteria, and deployment guide.

- [X] T050 [P] Add bundle-size and startup performance checks in
  `tests/e2e/performance.spec.ts` enforcing the plan's 150 KB compressed
  JavaScript target and the 2.5-second first-task-interaction goal.
- [X] T051 [P] Add cross-browser accessibility and responsive checks in
  `tests/e2e/accessibility.spec.ts` for Chromium, Firefox, WebKit, phone,
  tablet, desktop, keyboard, touch, focus, contrast, and reduced motion.
- [X] T052 [P] Add security review assertions in
  `tests/unit/security-redaction.test.ts` for token redaction, safe URLs,
  non-cached authentication responses, and private task-content handling.
- [X] T053 Update `README.md` and `deploy/pelican/README.md` with final
  configuration names, supported browser limitations, closed-app reminder
  limitations, recovery steps, and future Android portability boundaries.
- [ ] T054 Run every scenario in `specs/001-lightweight-pwa-hosting/quickstart.md`
  and record the results in `specs/001-lightweight-pwa-hosting/validation.md`.
- [X] T055 Run `npm run lint`, `npm run test`, `npm run test:e2e`, and
  `npm run build`; resolve failures before marking the feature complete.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; T001-T006 can begin immediately.
- **Foundational (Phase 2)**: Depends on Setup; T007-T013 block all story work.
- **User Stories (Phases 3-6)**: Depend on the Foundational checkpoint.
- **Polish (Phase 7)**: Depends on the desired user stories being integrated.

### User Story Dependencies

- **US1 (P1)**: Starts after Phase 2; independent of the other stories.
- **US2 (P1)**: Starts after Phase 2; provides the task adapter and UI contracts
  used by later integration.
- **US3 (P1)**: Starts after Phase 2 using shared ports, but its final
  integration depends on the US2 domain and task-service contracts.
- **US4 (P2)**: Starts after Phase 2 using task ports, but its final integration
  depends on the US2 task model and US3 persistence/service-worker boundaries.

### Within Each User Story

- Tests are written before implementation and must fail for the missing behavior.
- Data-model entities and contract adapters precede application services.
- Application services precede UI integration.
- Each story's checkpoint must pass before its final integration is used by a
  later story.

## Parallel Opportunities

- Setup tasks T002-T006 can run in parallel after T001 establishes the package.
- Foundational tasks T008-T012 can run in parallel after T007 defines config
  conventions.
- After Phase 2, US1 and US2 can proceed in parallel; US3 and US4 can begin
  contract/unit work in parallel while US2 is implemented.
- Within US1, T014-T015 and T017-T018 can run in parallel.
- Within US2, T021-T023 and T024-T025 and T029-T030 can run in parallel.
- Within US3, T032-T035 and T040-T041 can run in parallel.
- Within US4, T043-T045 and T046 can run in parallel.
- Polish tasks T050-T052 can run in parallel after integrated story behavior is
  available.

## Parallel Example: User Story 1

```text
Task: T014 [US1] Pelican deployment contract tests in tests/contract/pelican-deployment.test.ts
Task: T015 [US1] Process lifecycle tests in tests/integration/pelican-health.test.ts
Task: T017 [US1] Pelican Egg definition in deploy/pelican/egg.json
Task: T018 [US1] Pelican Yolk definition in deploy/pelican/yolk.json
```

## Parallel Example: User Story 2

```text
Task: T021 [US2] Home Assistant contract tests in tests/contract/home-assistant-sync.test.ts
Task: T022 [US2] Domain task tests in tests/unit/task-domain.test.ts
Task: T024 [US2] TaskList and Task entities in src/domain/entities.ts
Task: T029 [US2] Native task UI components in src/ui/components/
```

## Parallel Example: User Story 3

```text
Task: T032 [US3] Storage migration tests in tests/unit/storage-migrations.test.ts
Task: T033 [US3] Outbox/conflict tests in tests/unit/outbox-conflict.test.ts
Task: T034 [US3] Sync-state contract tests in tests/contract/sync-state.test.ts
Task: T040 [US3] Service-worker/cache implementation in src/adapters/service-worker/
```

## Parallel Example: User Story 4

```text
Task: T043 [US4] Reminder unit tests in tests/unit/reminders.test.ts
Task: T044 [US4] Notification contract tests in tests/contract/notifications.test.ts
Task: T046 [US4] Reminder domain model in src/domain/reminders.ts
```

## Implementation Strategy

### MVP First (User Story 1 and the deployable shell)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: User Story 1.
4. Run the Pelican deployment checkpoint and validate the shell, health endpoint,
   restart behavior, and configuration documentation.
5. Treat the result as the infrastructure MVP; add US2 before calling the
   product user-ready.

### Incremental Delivery

1. Add US2 for authenticated Home Assistant task management.
2. Add US3 for offline caching, durable mutations, and conflict handling.
3. Add US4 for permission-aware reminders.
4. Complete Phase 7 and rerun the full quickstart before release.

### Parallel Team Strategy

1. Complete Setup and Foundational phases together.
2. Assign US1 deployment to one developer and US2 task management to another.
3. Start US3 storage and sync contract tests while US2 UI work proceeds.
4. Start US4 reminder domain and contract work once the shared task model is
   stable.
5. Integrate at each checkpoint and keep the quickstart validation current.

## Task Coverage Notes

- Every user story has independent acceptance criteria, contract/unit tests,
  implementation tasks, and a checkpoint.
- `data-model.md` constrained fields are explicitly cited in T007, T024,
  T025, T026, T027, T036, T037, T039, and T046.
- All tasks use the required `- [ ] T### [P?] [US?]` checklist format and
  include concrete file paths.
