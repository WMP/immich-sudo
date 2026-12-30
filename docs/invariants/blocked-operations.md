# Invariants: blocked operations and levels

The levels are `basic`, `delete`, `credentials` and `keys`. See section 2 of [the plan](../plan.md).

9. Only level `delete` can permanently delete assets or empty the trash. On all other levels refuse `force`, and refuse deletion and
   duplicate resolution when Immich reports that its trash is disabled.
10. Only level `credentials` can change the password, PIN or email. Only level `keys` can create an API key. No level can use passkeys,
    OAuth links, sessions, the locked folder, admin routes, or change, rotate or delete existing API keys.
11. No level can share: shared links, partners, album members (also `albumUsers` in album creation), workflows, plugins, cluster groups.
    Before assets are added to an album, read each album from Immich. Refuse if the target is not its owner, or if `shared` or `hasSharedLink` is true.
12. No level can open a WebSocket.
23. Each level is `basic` plus exactly one extra capability. Levels are never combined and never inherit from each other.
24. Each write has an allowlist of body fields. The gateway parses the body and forwards a body rebuilt from those fields.
    There is no exception. Uploads (`POST /assets`, `/uploads`) are refused. `visibility` can only be `timeline` or `archive`.
    Query parameters have an allowlist too.
25. A new API key gets only permissions from the fixed list in the plan. The list never contains `all`, `apiKey.*`, deletion, sharing or account permissions,
    and also not `album.create` or `albumAsset.create`, because both can share photos.
31. Refuse an email change when Immich has OAuth enabled and the target has no `oauthId`.
32. Except on level `delete`, refuse to start a session when the Immich trash is disabled or keeps assets for less than 14 days.
