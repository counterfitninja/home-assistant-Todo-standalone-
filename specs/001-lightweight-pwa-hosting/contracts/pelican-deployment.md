# Pelican Deployment Contract

## Runtime

- Provide a Pelican-compatible Egg and Yolk.
- Run one foreground web process.
- Bind the allocated port on `0.0.0.0`, never only on `localhost`.
- Keep mutable configuration, generated state, and logs under
  `/home/container`.
- Expose `GET /healthz` with a success response only when the process can serve
  the application shell.
- Handle termination signals cleanly so Panel/Wings restarts do not corrupt
  generated state.

## Configuration

The deployment must document these values and their safe handling:

| Setting | Required | Handling |
|---|---|---|
| `PORT` | Yes | Supplied by Pelican allocation; process binds to it |
| `PUBLIC_BASE_URL` | Yes | HTTPS origin used for browser and OAuth redirect validation |
| `HOME_ASSISTANT_ORIGIN` | Yes | HTTPS Home Assistant origin |
| `OAUTH_CLIENT_ID` | Yes | Public identifier; never treated as a secret |
| `DATA_DIR` | Yes | Defaults to `/home/container` |

No private token or OAuth client secret is placed in the browser bundle or
ordinary editable Egg variables.

## Operational assumptions

- HTTPS termination, DNS, reverse proxying, firewall rules, backups, and crash
  restart are provider-specific and must be verified during deployment.
- The application must start successfully after a container recreation when all
  required persistent files remain under `/home/container`.
- Resource guidance begins at approximately 1 vCPU and 128-256 MiB RAM for a
  static-first build, then is measured against the actual Pelican plan.
- The deployment guide must include allocation setup, configuration, health
  verification, restart verification, and recovery steps.
