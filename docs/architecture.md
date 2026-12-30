# Architecture

```
browser -- https://<sudo host> --> immich-sudo (one Node process, one replica) --> Immich (unmodified)
```

- `src/policy.mjs` has the only table of allowed operations. The required key permissions come from the same table.
- `src/helpers.mjs` has the shared helpers.
- The sudo host is a separate hostname. It never shares an origin, cookies, cache or service worker with normal Immich.
- Operators log in through Immich itself (`/auth/login`, or `/oauth/authorize` + `/oauth/callback`). The gateway has
  no identity code of its own, so each password or OAuth login that Immich supports works.
- The sudo role is gateway configuration: operator user ID -> target user ID -> allowed levels. Immich v4.0.0 has no custom roles.
- The gateway uses limited API keys made by the target, one per key type, and one admin key that can only create notifications.
- The gateway sends messages to the Immich bell and, through the same Apprise API server that Immich uses, to the target's own devices.
- The consent page is on the sudo host. The target's devices must be able to open it.
- Sudo sessions live in memory only. A restart ends all of them.
