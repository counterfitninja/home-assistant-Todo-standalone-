# Implementation Plan: Lightweight PWA Hosting

**Branch**: `001-lightweight-pwa-hosting` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

Deliver a lightweight, installable web task client that preserves the familiar
Microsoft To Do interaction model while synchronizing with Home Assistant Todo,
working offline, and deploying as one small foreground web process in Pelican
Games Host. The implementation uses standards-first TypeScript and native web
components, IndexedDB for local task state and an outbox, the Cache API for the
application shell, and Home Assistant's OAuth/PKCE and WebSocket capabilities.

## Technical Context

**Language/Version**: TypeScript targeting modern evergreen browsers and ES2022

**Primary Dependencies**: Vite for build/dev tooling; native Web Components for
UI; `home-assistant-js-websocket` for OAuth, token refresh, WebSocket
authentication, reconnects, and subscriptions; Vitest and Playwright for tests

**Storage**: IndexedDB for task lists, tasks, pending mutations, sync metadata,
and reminder state; Cache API for immutable application assets; no server
database, queue, or worker in the core deployment

**Testing**: Vitest for domain, reducer, migration, serialization, and conflict
rules; Playwright for browser, responsive, offline, installability, and
notification flows; axe-core checks for accessibility

**Target Platform**: HTTPS-capable Pelican Games Host allocation running one
foreground web process; evergreen desktop and mobile browsers; Home Assistant
Todo; future Android client consuming the same domain and synchronization rules

**Project Type**: Installable progressive web application with a browser client
and a minimal hosting process

**Performance Goals**: First task interaction within 2.5 seconds for 95% of
mobile starts on a typical connection; initial compressed JavaScript target of
150 KB or less; offline task actions respond immediately; 95% of queued changes
reconcile within 30 seconds after reconnection

**Constraints**: Bind to `0.0.0.0` on the Pelican allocation; keep mutable state
under `/home/container`; expose `/healthz`; treat HTTPS termination, backups,
crash restart, and proxying as provider-specific; use OAuth PKCE without a
browser-shipped client secret; treat Home Assistant Todo writes as at-least-once
until reconciled; no silent data loss; no broad framework runtime

**Scale/Scope**: Single-user or small household deployment with roughly 1-10
simultaneous active users and one Home Assistant instance per deployment.
Multi-tenant administration, real-time collaboration, and guaranteed closed-app
web reminders are outside the first implementation scope.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Microsoft To Do Feature Parity**: PASS. The feature spec covers supported
  task-list workflows and requires intentional gaps to be documented.
- **Home Assistant Backend Contract**: PASS. Home Assistant Todo remains the
  authoritative source; UID-based operations, capability discovery, and visible
  failures are defined in the contracts.
- **Offline-First Data Integrity**: PASS. IndexedDB stores a durable outbox;
  pending, retrying, unknown, conflict, and failed states are explicit.
- **Responsive, Accessible Experience**: PASS. Responsive viewports, keyboard
  navigation, touch input, focus, and accessible names are test requirements.
- **Notifications and Platform Extensibility**: PASS with bounded scope.
  Foreground/in-app reminders and supported service-worker notifications are
  required; closed-app push is not promised until a sender or native client is
  available.
- **Product Constraints and Governance**: PASS. The design avoids exposed
  secrets, uses progressive enhancement, documents deployment assumptions, and
  includes the required automated and browser-level validation.

## Project Structure

### Documentation (this feature)

```text
specs/001-lightweight-pwa-hosting/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
└── quickstart.md
```

### Source Code (repository root)

```text
src/
├── app/                  # Composition root and application lifecycle
├── domain/               # Task/list/reminder rules, commands, and value types
├── application/          # Use cases, repositories, sync/conflict policies
├── adapters/
│   ├── home-assistant/   # OAuth, WebSocket, Todo service adapter
│   ├── storage/          # IndexedDB and Cache API implementations
│   ├── notifications/    # Permission and service-worker notification adapter
│   └── service-worker/   # Cache lifecycle and supported background work
├── ui/
│   ├── components/       # Native custom elements
│   ├── views/            # List, task, settings, and sync-status views
│   └── styles/           # Responsive and accessibility styles
└── config/               # Runtime configuration parsing and validation

tests/
├── unit/
├── integration/
├── contract/
└── e2e/

public/
├── manifest.webmanifest
├── icons/
└── offline.html

deploy/
└── pelican/
    ├── egg.json
    ├── yolk.json
    └── README.md
```

**Structure Decision**: Use one browser application with framework-independent
domain and application layers. Browser, Home Assistant, storage, notification,
and service-worker concerns remain adapters so future Android code can reuse
task commands, identifiers, validation, and sync semantics without importing
browser globals. Deployment metadata is isolated under `deploy/pelican`.

## Complexity Tracking

No constitution violations were identified, so no complexity exception is
required.
