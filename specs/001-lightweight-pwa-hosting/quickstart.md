# Quickstart Validation Guide

This guide validates the feature end to end without prescribing implementation
code. It assumes a supported Node.js toolchain for local development and a test
Home Assistant Todo instance.

## Prerequisites

- Repository checkout on the feature branch.
- Node.js and npm versions recorded by the implementation.
- A Home Assistant instance with Todo enabled and a test list.
- An HTTPS origin or local HTTPS-capable browser test environment.
- A Pelican Games Host test instance with one allocated port.

## Local setup

```powershell
npm install
npm run build
npm run test
npm run test:e2e
```

Expected outcomes:

- The production build completes without requiring a server database.
- Unit and integration tests cover task state, migrations, outbox replay,
  conflict handling, and Home Assistant contract behavior.
- Browser tests cover mobile and desktop layouts, keyboard access, offline
  changes, reload persistence, reconnect replay, installability, and
  permission-aware notifications.

## Home Assistant validation

1. Configure the test Home Assistant origin and allowed browser origin.
2. Start the application and complete OAuth authorization with PKCE.
3. Select a Todo list and verify the initial list read.
4. Add, edit, complete, reopen, and delete a supported task.
5. Add a task with a due date and optional due time, then verify the displayed
   value matches the Home Assistant item.
6. Confirm updates arrive through the subscription or an explicit resync.
7. Force a disconnect after sending a mutation and verify the UI shows
   `Unknown`, reconciles, and does not create a duplicate.
8. Edit the same task from a second client and verify the conflict choices.

Expected outcome: Home Assistant remains authoritative, stable UIDs are used,
and no failed or uncertain mutation is silently lost or duplicated.

## Offline validation

1. Load a list while online.
2. Disable network access in the browser test context.
3. Create, edit, complete, and reopen supported tasks.
4. Create a task with an explicit reminder time and verify the reminder remains
   in the local task cache after reload.
5. Reload the page while offline.
6. Restore network access.
7. Verify reconciliation, retry/backoff behavior, and final server state.

Expected outcome: cached data remains available, local edits survive reload, the
outbox replays safely, and conflicts or failures are visible.

## Pelican validation

1. Build the production artifact.
2. Configure the Pelican Egg/Yolk with `PORT`, `PUBLIC_BASE_URL`,
   `HOME_ASSISTANT_ORIGIN`, `OAUTH_CLIENT_ID`, and `/home/container` data storage.
3. Start the server and verify it binds to the allocated port.
4. Request `/healthz` and the application shell over the provider's HTTPS path.
5. Restart or recreate the server and verify it returns without manual repair.
6. Review memory, CPU, disk, and log behavior under the representative user
   load defined by the implementation.

Expected outcome: the application runs on the smallest practical supported
Pelican plan with no separately managed database, queue, or worker.

## Accessibility and responsive validation

- Test phone, tablet, and desktop viewports.
- Complete primary task flows with keyboard only.
- Complete the same flows with touch input.
- Verify visible focus, accessible names, contrast, reduced motion, and no
  horizontal scrolling.
- Add a task with a due date/time and a separate reminder time on phone and
  desktop viewports.

Expected outcome: at least 90% of representative users complete primary task
flows without instruction, and automated accessibility checks report no
critical violations.
