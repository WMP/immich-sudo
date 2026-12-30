# immich-sudo: rules for agents

A gateway for Immich **v4.0.0**. It lets a trusted person ("operator") work for a limited time as another
Immich user ("target") who needs help with duplicates, albums and similar tasks.

Status: the feasibility probe passed. The design below is a proposal. Do not write product code before the owner approves it.

## Architecture

```
browser -- https://<sudo host> --> immich-sudo (one Node process, one replica) --> Immich (unmodified)
```

- The sudo host is a separate hostname. It never shares an origin, cookies, cache or service worker with normal Immich.
- Operators log in through Immich itself (`/auth/login`, or `/oauth/authorize` + `/oauth/callback`). The gateway has
  no identity code of its own, so each password or OAuth login that Immich supports works.
- The sudo role is gateway configuration: operator user ID -> list of target user IDs. Immich v4.0.0 has no custom roles.
- The gateway uses one API key per target, made by the target, with limited permissions.
- Sudo sessions live in memory only. A restart ends all of them.

## Invariants

Each invariant needs at least one test. A change that breaks one is wrong, even if the tests pass.

Boundaries
1. Never change Immich code or its database. Use only its HTTP API.
2. Fail closed. An unknown route, method, body, version, permission or state is a refusal.
3. Every Immich API request passes one allowlist of method + exact path pattern. There is no denylist and no "forward the rest".
4. Match and forward the same normalized path. Refuse encoded separators, dot segments, `//`, backslashes and uppercase API paths.

Identity and role
5. Take the operator ID only from Immich's answer to a completed login. Never take it from a header, a form or an email address.
6. Check the role on the server when a session starts and on every request. Operator and target must differ. The target must not be an admin.
7. A session has one operator, one target, one non-empty reason and one fixed end time. It cannot be extended or changed.
8. At the end time, refuse new requests and abort open responses.

Blocked in sudo mode, always
9. Permanent deletion of assets or asset files, and emptying the trash. For `DELETE /assets`, parse the body, refuse `force`,
   and send a rebuilt body. Refuse deletion and duplicate resolution when Immich reports that its trash is disabled.
10. Passwords, PIN, passkeys, OAuth links, API keys, sessions, the locked folder, email changes and all admin routes.
11. Anything that keeps access after the session ends: API keys, shared links, partners, album members, workflows, plugins, cluster groups.
12. WebSocket upgrades.

Requests and responses
13. A state-changing request needs a same-origin `Origin` equal to the configured public origin, plus the session cookie
    (`__Host-`, `Secure`, `HttpOnly`, `SameSite=Strict`). GET never changes gateway state, except the OAuth callback, which checks `state`.
14. Forward only allowlisted request headers. Never forward client cookies, `Authorization`, API keys, session tokens or shared-link keys,
    in headers or in the query. Remove `Set-Cookie` from Immich responses.
15. Every response has `Cache-Control: no-store`. The service worker is never served. Session start and end send `Clear-Site-Data`.
16. Keep Immich's CSP. Load the sudo script and style as files from the same origin. Never add `unsafe-inline`.

Appearance
17. No visible sudo marking, no sudo mode. The gateway refuses to start a session, and ends a running one, if it cannot inject into the HTML.
    In the browser, the script sets `immich_is_authenticated` only after the bar, title and style are active.
18. The bar shows the target name, the time left and "Wróć" on every page. It survives client-side navigation.
19. Insert names as text, never as HTML.

Secrets and log
20. Target API keys live only in a Kubernetes Secret, mounted as a file. Never put them in an image, repository, environment variable,
    log, error, HTML page or browser.
21. Refuse a key that has `all` or any permission outside the documented set, or that belongs to a different user than configured.
22. Write one JSON line per request to stdout, before forwarding: time, operator, target, reason, method, path, decision.
    Never log the query, body, headers, cookies or keys.

## Facts verified against v4.0.0

- Immich reads `x-api-key` only if the request has no session. The web UI also needs the non-secret cookie `immich_is_authenticated`.
- With an `all` key, 28 UI routes gave the same result as a normal session.
- With a limited key, the UI works except live updates ("Server Offline" is shown), the locked folder and account sections in settings.
  The photo editor waits for a WebSocket event, so it is not supported.
- Immich itself refuses the blocked account and admin routes for a limited key. It does **not** refuse `force` deletion,
  emptying the trash or an email change, because `asset.delete` and `user.update` cover them. Only the gateway stops those.
- With the trash disabled, `POST /duplicates/resolve` deletes files permanently.
- Thumbnails are sent with `Cache-Control: private, max-age=86400`. The service worker holds responses for up to 5 minutes.

Repeat the probe before you support another Immich version.

## Working rules

- Smallest amount of code. Node standard library, no runtime dependencies, one service.
- Test only on a separate Immich instance with an empty database. Never use real user data.
- Do not deploy without explicit approval from the owner.
- Text for users is in Polish. Code, comments and this file are in English.
- Security gates before release: 3 rounds of `/security-review` and 3 rounds of `/code-review`.
  Fix confirmed findings and rerun all tests after each round. The last round of each must have no open important finding.
