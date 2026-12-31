# Pelican deployment

## Runtime contract

The Egg installation script clones the configured GitHub repository into the
server data directory, installs dependencies, and builds the frontend. When
`AUTO_UPDATE=1`, the startup command fetches the configured branch, rebuilds,
and then starts the foreground server.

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
- `OAUTH_CLIENT_ID`: public OAuth client identifier used by the Egg build,
  defaulting to the public app URL. Home Assistant requires this to be a URL;
  for this deployment use `https://todo.ehosted.co.uk`. Never provide a client
  secret to the browser or place one in Egg variables.
- `HA_USER_LIST_MAP`: optional JSON object mapping Home Assistant user IDs to
  Todo entity IDs, for example
  `{"31ddb597e03147118f3650fb914b88c9":"todo.alice"}`. The app calls
  `auth/current_user` and automatically matches a user to `todo.<name_slug>`
  or an identically named list; use this map for custom names or overrides.
- `DATA_DIR`: persistent directory, defaulting to `/home/container`.
- `APP_REPOSITORY`: Git repository containing the application.
- `APP_BRANCH`: branch to clone and update, defaulting to `main`.
- `GITHUB_TOKEN`: optional read-only token for a private repository. Keep this
  value private; it is not shown to normal server users.
- `AUTO_UPDATE`: set to `1` to pull and rebuild on every server start.

For a first deployment, import the Egg, create a server from it, configure the
repository variables, and run the server installation. The server must remain
in the foreground so Pelican can restart it.

The default repository is public and does not require a token. If you point
`APP_REPOSITORY` at a private repository, provide a GitHub token with
read-only access. Keep that value private; do not put a token in the
repository URL.

For example, configure the build environment before running the build:

```powershell
$env:VITE_PUBLIC_BASE_URL = "https://todo.example.com"
$env:VITE_HOME_ASSISTANT_ORIGIN = "https://todo.example.com/ha"
$env:VITE_OAUTH_CLIENT_ID = "https://todo.example.com"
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
permissions. To give each user a separate list, create one Todo entity per user in Home
Assistant and name it after the user's Home Assistant display name. For
example, user `Alice Smith` uses `todo.alice_smith`. The app fails closed
instead of showing another user's list. Use `HA_USER_LIST_MAP` when entity
names do not follow that convention. Do not add an unauthenticated `todo.add`
endpoint; public reachability means the app URL is public, while task
mutations still require Home Assistant authorization.
