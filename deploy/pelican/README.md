# Pelican deployment

## Runtime contract

Build the application, copy the resulting `dist/` directory and
`deploy/pelican/serve.ts` runtime into the server data directory, and run the
compiled foreground server on the Pelican allocation.

The process must bind to `0.0.0.0:$PORT`. Mutable configuration and generated
state belong under `/home/container`; do not rely on image-layer writes.

## Configuration

- `PORT`: supplied by the Pelican allocation.
- `PUBLIC_BASE_URL`: public HTTPS URL used by the internal proxy for OAuth
  origin headers and redirect rewriting.
- `HOME_ASSISTANT_ORIGIN`: internal HTTP(S) Home Assistant origin reachable from
  the Pelican server. Do not expose this address directly to browsers.
- `HA_PROXY_PATH`: same-origin public path for OAuth and WebSocket proxying,
  defaulting to `/ha`.
- `VITE_OAUTH_CLIENT_ID`: build-time public OAuth client identifier, defaulting
  to `todo-standalone`. Never provide a client secret to the browser or place
  one in Egg variables.
- `DATA_DIR`: persistent directory, defaulting to `/home/container`.

For a first deployment, set these variables in the Pelican startup settings,
install the production dependencies, and run:

```powershell
npm install --omit=dev
npm run host:start
```

The server must remain in the foreground so Pelican can restart it. Build the
frontend before copying `dist/` to the server data directory:

```powershell
npm install
npm run build
```

For example, configure the build environment before running the build:

```powershell
$env:VITE_PUBLIC_BASE_URL = "https://todo.example.com"
$env:VITE_HOME_ASSISTANT_ORIGIN = "https://todo.example.com/ha"
$env:VITE_OAUTH_CLIENT_ID = "todo-standalone"
npm run build
```

At runtime, set `PUBLIC_BASE_URL=https://todo.example.com`,
`HOME_ASSISTANT_ORIGIN=http://home-assistant:8123`, and
`HA_PROXY_PATH=/ha`. After startup, visit `/healthz`, then open the public HTTPS
URL and complete Home Assistant OAuth. Each user signs in with their own Home
Assistant account; the public app does not provide anonymous task writes.

## Validation

1. Build with `npm run build`.
2. Start the foreground process with the configured allocation.
3. Request `/healthz` and verify `{"status":"ok"}`.
4. Open the public HTTPS URL and verify the application shell loads.
5. Restart or recreate the server and verify it starts without manual repair.

TLS termination, DNS, reverse proxying, firewall rules, backups, and crash
restart are provider-specific and must be validated with the host operator.

If an updated shell is not visible, restart the server and clear the browser
site data so the versioned service-worker cache can be replaced. IndexedDB
holds pending task changes locally; do not delete site data until queued changes
have synchronized or been exported.

## Resource target

Start with approximately 1 vCPU and 128-256 MiB RAM for the static-first
deployment, then measure the actual plan under representative use. The core
deployment does not require a separate database, queue, or worker.

## Task scheduling behavior

The task form supports a due date, optional due time, and an independent local
reminder time. Due date/time is synchronized with the Home Assistant Todo item.
The reminder time is stored in the browser's local task cache because Home
Assistant Todo does not provide a native reminder/alarm field. Export or retain
the browser site data when recovering a queued offline reminder configuration.

## Private Home Assistant and multiple users

The public frontend connects to the Pelican server's same-origin `/ha` proxy.
The server forwards OAuth, REST, and WebSocket traffic to the internal
`HOME_ASSISTANT_ORIGIN`, so Home Assistant does not need to be publicly
reachable. Configure Home Assistant's OAuth redirect and trusted-origin policy
for the public app URL, not the internal hostname.

Multiple users are supported through Home Assistant's own accounts and
permissions. Every browser keeps its own OAuth token and sees only the Todo
lists allowed to that Home Assistant account. Do not add an unauthenticated
`todo.add` endpoint; public reachability means the app URL is public, while
task mutations still require Home Assistant authorization.
