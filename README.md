# Home Assistant Todo Standalone

An installable, responsive task application that uses Home Assistant Todo as
its synchronized task source.

## Development

```powershell
npm install
npm run dev
npm test
npm run build
```

Open `http://localhost:4173/` after `npm run dev`. Without Home Assistant
environment variables, the app uses a local demo list so the task, due-date,
offline, and reminder UI can be tested immediately.

## Configuration

For a real Home Assistant connection, create `.env.local` in the project root:

```dotenv
VITE_HOME_ASSISTANT_ORIGIN=https://home-assistant.example.com
VITE_PUBLIC_BASE_URL=https://todo.example.com
VITE_OAUTH_CLIENT_ID=https://todo.example.com
VITE_HA_USER_LIST_MAP={"HOME_ASSISTANT_USER_ID":"todo.alice"}
```

Use the public HTTPS URL as the OAuth redirect origin. The OAuth client ID is
public; never put a client secret in the browser or in Pelican variables.
Configure Home Assistant to allow the deployed app origin through its CORS
settings, then restart the dev server or rebuild after changing `.env.local`.

## Pelican setup

1. Run `npm install` and build with the public proxy URL:
   `VITE_HOME_ASSISTANT_ORIGIN=https://todo.example.com/ha`.
2. Copy `dist/`, `deploy/pelican/serve.ts`, `package.json`, and the lockfile to
   the server data directory, or build the project in the Pelican image.
3. Install production dependencies and start the foreground server with
   `npm run host:start`.
4. Set `PORT`, `PUBLIC_BASE_URL`, `HOME_ASSISTANT_ORIGIN`, and `HA_PROXY_PATH`
   at runtime. The complete variable reference is in
   [`deploy/pelican/README.md`](deploy/pelican/README.md).
5. Verify `/healthz`, then open the public HTTPS URL and complete the Home
   Assistant authorization flow.

The deployment is static-first and does not require a database, queue, or
worker. Keep `/home/container` persistent so local operational files and
recovery data survive a restart.

The browser client is intentionally standards-first: domain and application
logic do not depend on DOM globals so a future Android client can reuse task
commands, identifiers, validation, and synchronization semantics.

Runtime configuration is supplied through `VITE_HOME_ASSISTANT_ORIGIN`,
`VITE_PUBLIC_BASE_URL`, `VITE_OAUTH_CLIENT_ID`, and optionally
`VITE_HA_USER_LIST_MAP`. The application uses a
URL-based Home Assistant OAuth client ID. Use the public HTTPS app URL for this
value; Home Assistant rejects opaque values such as `todo-standalone`. The
application uses a local demo adapter when no Home Assistant origin is
configured in development.

## Home Assistant connection

Configure Home Assistant CORS and OAuth trusted origins for the deployed
public HTTPS origin. The browser uses OAuth authorization-code flow with PKCE
and WebSocket subscriptions through the same-origin `/ha` proxy. Todo list
capabilities are discovered at runtime, so unsupported fields or actions are
not presented as server-backed features.

The public app is not an anonymous write API. Each user authenticates with a
Home Assistant account, and Home Assistant permissions determine which Todo
lists and mutations that user can access.

To enforce one separate list per Home Assistant user, create one Todo entity
per user named after that user's Home Assistant display name. For example,
`Alice Smith` maps automatically to `todo.alice_smith`. Use
`VITE_HA_USER_LIST_MAP` for custom entity names; users without a match cannot
access another user's list.

## Offline and reminders

Task state and pending mutations are stored in IndexedDB. The application shell
is cached by the service worker, and queued changes are reconciled after
reconnection with visible pending, retry, conflict, and failure states.

Due dates can produce in-app reminders and supported service-worker
notifications. Exact closed-app delivery while offline is not guaranteed by a
web-only client; use a future push sender or native Android client when that
requirement becomes mandatory.

## Due dates and reminder times

Expand **Schedule** when adding a task:

- **Due date** stores a Home Assistant-compatible date.
- **Due time** adds a local time and is sent as a timezone-aware datetime.
- **Reminder time** is local to this app and can be set independently of the
  Home Assistant due value.

The task row displays both values. A reminder is delivered once when its
scheduled time is reached while the app is running; granted browser
notifications use the service worker, while denied or unsupported permission
falls back to the in-app reminder state. Web browsers cannot guarantee exact
closed-app delivery while offline.

## Browser support and recovery

Use a current Chromium, Firefox, or WebKit-based browser over HTTPS in
production. Notification permission and closed-app delivery vary by browser;
the app always keeps in-app reminders available when notifications are denied or
unsupported. If a stale shell is displayed after an upgrade, reload once and
clear the site's cached data before retrying. Pending task changes remain in
IndexedDB and are replayed after connectivity returns.

The domain and synchronization layers are intentionally browser-independent.
That boundary is the planned reuse point for a future native Android client;
native background delivery is not included in the web deployment.
