# Invariants: blocked operations and levels

The levels are `basic`, `delete`, `credentials` and `keys`. See section 2 of [the plan](../plan.md).

9. Only level `delete` can permanently delete assets or empty the trash. On all other levels refuse `force`, and refuse deletion and
   duplicate resolution when Immich reports that its trash is disabled.
10. Only level `credentials` can change the password, PIN or email. Only level `keys` can create an API key. No level can use passkeys,
    OAuth links, sessions, the locked folder, admin routes, or change, rotate or delete existing API keys.
11. No level can share: shared links, partners, album members (also `albumUsers` in album creation), workflows, plugins, cluster groups.
12. No level can open a WebSocket.
23. Each level is `basic` plus exactly one extra capability. Levels are never combined and never inherit from each other.
24. Each write has an allowlist of body fields. The gateway parses the body and forwards a body rebuilt from those fields.
    Multipart uploads are the only exception.
25. A new API key gets only permissions from the fixed list in the plan. The list never contains `all`, `apiKey.*`, deletion, sharing or account permissions.
