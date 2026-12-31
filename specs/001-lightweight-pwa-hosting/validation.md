# Validation record

## Automated validation

| Check | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm test -- --run` | Passed: 23 tests |
| `npm run build` | Passed |
| `npm run test:e2e` | Passed: 20 tests across Chromium, Firefox, WebKit, and mobile Chromium |
| Pelican-style local health check | Passed: `/healthz` returned `200 {"status":"ok"}` |

The browser suite covers task creation/completion with due date/time and
separate reminder time, offline interaction, permission-aware reminders,
accessibility, responsive layouts, and startup performance.

## External validation requiring deployment credentials

The following quickstart scenarios require a live Home Assistant instance or a
Pelican allocation and were not executable in this local checkout:

- Home Assistant OAuth/PKCE authorization and live subscription updates.
- Unknown-mutation reconciliation and multi-client conflict handling against a
  real Home Assistant server.
- Public Pelican HTTPS, restart persistence, and representative resource-load
  measurement.
