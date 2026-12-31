# Feature Specification: Lightweight PWA Hosting

**Feature Branch**: `001-lightweight-pwa-hosting`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "i want this to be able to be hosted within pelican games host and use the be lightest weight technology possible while maintain the look and feel of MS todo"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Deploy on Pelican Games Host (Priority: P1)

As a host operator, I want to deploy the application inside Pelican Games Host
using the host's normal controls and a small resource allocation, so that I can
run it without maintaining a large application stack.

**Why this priority**: If the application cannot be hosted reliably in the
target environment, users cannot access any other capability.

**Independent Test**: Start with a clean Pelican Games Host instance, follow the
deployment documentation, and verify that the application is reachable over
HTTPS and remains available after a restart.

**Acceptance Scenarios**:

1. **Given** a clean supported Pelican Games Host instance, **When** an operator
   follows the documented deployment steps, **Then** the application becomes
   reachable without manual changes to the host operating system.
2. **Given** the application is running, **When** the host instance restarts,
   **Then** the application returns to a usable state without data loss or
   manual repair.
3. **Given** the application is deployed, **When** the operator reviews the
   documented configuration, **Then** required settings and their safe values
   are clearly identified.

---

### User Story 2 - Manage Tasks with a Familiar Interface (Priority: P1)

As a task owner, I want the application to look and behave like Microsoft To Do
for common task-management activities, so that I can manage Home Assistant Todo
items without learning a new interaction model.

**Why this priority**: Familiar task workflows are the primary user value and
must remain intact while the hosting footprint is minimized.

**Independent Test**: On both a phone-sized and desktop-sized viewport, create,
edit, complete, organize, and reopen tasks using only the visible interface.

**Acceptance Scenarios**:

1. **Given** an authenticated user with an available Home Assistant Todo list,
   **When** the user opens the application, **Then** the list and its task state
   are presented in a clear, familiar task-management layout.
2. **Given** a visible task list, **When** the user creates or edits a task,
   **Then** the change is reflected in the interface and synchronized with the
   Home Assistant Todo service.
3. **Given** a task is complete, **When** the user reopens or uncompletes it,
   **Then** the task returns to the active state without creating a duplicate.

---

### User Story 3 - Continue Working During Network Loss (Priority: P1)

As a mobile or desktop user, I want to view and change recently used tasks while
offline, so that a temporary connection problem does not interrupt my planning.

**Why this priority**: Offline use is required for reliable mobile access and is
part of the project's core data-integrity promise.

**Independent Test**: Load a task list, disable the network, make supported task
changes, restore the network, and verify that the changes are synchronized.

**Acceptance Scenarios**:

1. **Given** the user has previously loaded a task list, **When** the network
   becomes unavailable, **Then** the user can still view the cached list and
   the application clearly indicates offline status.
2. **Given** the application is offline, **When** the user creates, edits, or
   completes a supported task, **Then** the change is retained locally and
   visibly marked as pending synchronization.
3. **Given** pending local changes exist, **When** connectivity returns, **Then**
   the changes are replayed and the interface reports whether synchronization
   succeeded or needs user attention.

---

### User Story 4 - Receive Permission-Aware Reminders (Priority: P2)

As a task owner, I want reminders for tasks with due dates when I permit
notifications, while retaining full task access when I decline permission.

**Why this priority**: Reminders improve task completion, but they must not make
basic task management dependent on a browser permission.

**Independent Test**: Configure a task reminder, test both notification permission
outcomes, and verify the resulting reminder and fallback behavior.

**Acceptance Scenarios**:

1. **Given** notifications are permitted, **When** a task reminder becomes due,
   **Then** the user receives one actionable notification for that reminder.
2. **Given** notifications are denied or unavailable, **When** a reminder becomes
   due, **Then** task management remains available and the user sees a clear
   in-application reminder state.
3. **Given** a reminder has already been delivered, **When** the application
   reconnects or reloads, **Then** it does not deliver a duplicate for the same
   reminder occurrence.

### Edge Cases

- The Pelican Games Host instance has less capacity than the documented minimum.
- The host restarts while a task change is waiting to synchronize.
- Home Assistant is unreachable, returns an authentication error, or changes a
  task after the user edited its cached copy.
- Two devices edit the same task while one device is offline.
- A browser denies notification permission, revokes it later, or does not
  support the required notification behavior.
- Cached data is unavailable, expired, corrupted, or cleared by the user.
- A user opens the application on a narrow viewport or with touch and keyboard
  input mixed together.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product MUST be deployable within Pelican Games Host using the
  host's supported controls and documented configuration.
- **FR-002**: The product MUST minimize operational resource use and MUST NOT
  require a separately managed database, queue, or background worker for core
  task management.
- **FR-003**: The product MUST provide a familiar Microsoft To Do-style task
  experience for supported lists, tasks, completion, notes, due dates, reminders,
  priorities, and organization.
- **FR-004**: The product MUST use Home Assistant Todo as the authoritative
  synchronized task source and MUST preserve supported server identifiers and
  task state.
- **FR-005**: The product MUST make synchronization failures, authentication
  failures, conflicts, and pending changes visible and recoverable.
- **FR-006**: The product MUST cache the application shell and recently used task
  data for offline use, retain supported offline edits durably, and reconcile
  them after reconnection without silent data loss.
- **FR-007**: The product MUST provide responsive layouts for phone, tablet, and
  desktop viewports without requiring horizontal scrolling for normal task work.
- **FR-008**: The product MUST support keyboard navigation, touch interaction,
  visible focus, and accessible names for all core task-management controls.
- **FR-009**: The product MUST support permission-aware reminders and MUST keep
  core task management usable when notification permission is denied.
- **FR-010**: The product MUST expose stable task behavior and synchronization
  rules that a future native Android client can reuse without changing task
  semantics.
- **FR-011**: The deployment documentation MUST identify required configuration,
  expected resource needs, health checks, restart behavior, and backup or recovery
  considerations.
- **FR-012**: The product MUST avoid exposing credentials, tokens, or private task
  content in URLs, logs, analytics, or user-visible diagnostic output.

### Key Entities

- **Task list**: A named collection of tasks synchronized with a Home Assistant
  Todo list, including its identity, display name, and ordering.
- **Task**: A user action item with completion state and supported metadata such
  as title, notes, due date, reminder, priority, and ordering.
- **Pending change**: A locally retained task mutation that has not yet received
  server confirmation.
- **Reminder**: A scheduled task notification occurrence with permission and
  delivery state.
- **Host configuration**: The deployment settings required to connect the
  application to Home Assistant and run it inside Pelican Games Host.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new operator can deploy the application on a supported Pelican
  Games Host instance in 15 minutes or less using only the documented steps.
- **SC-002**: The application runs on the smallest practical supported host tier
  without requiring a separately managed database, queue, or background worker.
- **SC-003**: On a typical mobile connection, 95% of users see their task list
  and can begin a task action within 2.5 seconds of opening the application.
- **SC-004**: At least 90% of representative users complete the primary task
  workflows on their first attempt without instruction.
- **SC-005**: In an offline/reconnect test set, at least 95% of supported local
  changes synchronize within 30 seconds of reconnection with no lost or
  duplicated task changes.
- **SC-006**: In reminder tests where permission is granted, each scheduled
  reminder occurrence produces no more than one notification; when permission
  is denied, 100% of tested reminders remain visible in the application.
- **SC-007**: Core task workflows pass on the supported phone, tablet, and
  desktop viewport sizes defined by the project without horizontal scrolling.

## Assumptions

- Pelican Games Host can serve an HTTPS web application or a minimal web service
  and can persist the application's required configuration.
- The target Home Assistant instance exposes a supported Todo service and the
  user can provide valid credentials or an approved connection method.
- The first release targets a single Home Assistant account per application
  session; multi-user administration and sharing permissions are separate scope.
- The browser provides storage and notification capabilities needed for the
  supported offline and reminder experience; unsupported capabilities degrade
  gracefully without blocking task management.
- Microsoft To Do visual familiarity means comparable information hierarchy,
  navigation, task interactions, and responsive behavior, not use of Microsoft
  trademarks or proprietary assets.
- Exact resource limits will be finalized against the smallest supported Pelican
  Games Host plan during planning and validation.
