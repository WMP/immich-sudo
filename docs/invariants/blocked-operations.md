# Invariants: blocked operations and levels

The levels are `basic`, `delete`, `credentials` and `keys`. See section 2 of [the plan](../plan.md).

9. Only level `delete` can permanently delete assets or empty the trash. On all other levels refuse `force`, and refuse deletion and
   duplicate resolution when Immich reports that its trash is disabled.
10. Only level `credentials` can change the password, PIN, email or account name. Only level `keys` can create an API key. No level can use passkeys,
    OAuth links, sessions, the locked folder, admin routes, or change, rotate or delete existing API keys.
11. No level can share: shared links, partners, album members (also `albumUsers` in album creation), workflows, plugins, cluster groups.
    Adding assets to an album that is already shared is allowed. See R1 in [accepted risks](../accepted-risks.md).
12. No level can open a WebSocket.
23. Each level is `basic` plus exactly one extra capability. Levels are never combined and never inherit from each other.
    An operator has at most one active session for the same target. A new one ends the previous one.
24. Each write has an allowlist of body fields. The gateway parses the body and forwards a body rebuilt from those fields.
    There is no exception. Uploads (`POST /assets`, `/uploads`) are refused. `visibility` can only be `timeline` or `archive`.
    Query parameters have an allowlist too. Changes of people always carry the target's `userId`, so that they do not reach other users.
25. A new API key gets only permissions from the fixed list in the plan. The list never contains `all`, `apiKey.*`, deletion, shared link, partner or account permissions.
    It can contain album permissions. See R2 in [accepted risks](../accepted-risks.md).
31. Refuse an email change when Immich has OAuth enabled and the target has no `oauthId`.
32. Except on level `delete`, refuse to start a session when the Immich trash is disabled or keeps assets for less than 14 days.
