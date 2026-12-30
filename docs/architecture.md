# Architecture

```
browser -- https://<sudo host> --> immich-sudo (one Node process, one replica) --> Immich (unmodified)
```

- The sudo host is a separate hostname. It never shares an origin, cookies, cache or service worker with normal Immich.
- Operators log in through Immich itself (`/auth/login`, or `/oauth/authorize` + `/oauth/callback`). The gateway has
  no identity code of its own, so each password or OAuth login that Immich supports works.
- The sudo role is gateway configuration: operator user ID -> list of target user IDs. Immich v4.0.0 has no custom roles.
- The gateway uses one API key per target, made by the target, with limited permissions.
- Sudo sessions live in memory only. A restart ends all of them.
