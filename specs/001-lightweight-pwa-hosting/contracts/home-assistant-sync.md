# Home Assistant Todo Synchronization Contract

## Authentication

- The browser client uses OAuth 2.0 authorization-code flow with PKCE.
- The client validates the OAuth `state` value and uses HTTPS.
- No shared client secret or long-lived user token is bundled into the browser
  application.
- Home Assistant must allow the deployed origin through its configured CORS
  policy.
- Authentication failures transition the UI to `Needs sign-in` and do not
  discard locally queued changes.

## List and item identity

- A Todo entity ID is the stable list identity.
- A Todo item's `uid` is the stable task identity.
- Task summary text is never used as the identity because duplicate summaries
  are valid.
- Supported capabilities are discovered before optional controls are displayed.

## Reads and subscriptions

1. Establish an authenticated WebSocket connection.
2. Read the selected list to create a server-confirmed snapshot.
3. Subscribe to item updates for the selected list.
4. Apply incoming updates by `uid`.
5. Perform an explicit list read after reconnect or an uncertain mutation.

The client must not cache authenticated API or authentication responses in the
application-shell cache.

## Mutations

- Add operations send the supported summary, due, and description fields.
- Update operations are partial and send only changed supported fields.
- Completion changes map to the Home Assistant `needs_action` and `completed`
  statuses.
- Delete and reorder operations are sent only when the discovered capabilities
  support them.
- Every mutation is assigned a local operation ID and remains pending until a
  server-confirmed read or successful response establishes the desired state.

## Error handling

| Condition | Required behavior |
|---|---|
| Network loss or WebSocket disconnect | Mark affected changes retryable and reconnect with backoff |
| Unauthorized/auth invalid | Refresh once; otherwise require sign-in |
| Unsupported feature | Hide or disable the control with a clear explanation |
| Validation error | Keep the mutation visible and require correction |
| Missing item on delete | Treat as applied after reconciliation |
| Missing item on update | Show a conflict after reconciliation |
| Timeout after mutation was sent | Mark outcome unknown; reconcile before replay |
| Server conflict | Show Keep mine, Keep theirs, and Merge where field-level merge is safe |

## Source references

This contract follows Home Assistant Todo entity/service semantics and the
documented Home Assistant WebSocket and authentication behavior. The exact
supported fields must be read from the connected integration at runtime.
