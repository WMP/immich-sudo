# immich-sudo

A gateway for Immich v4.0.0. It lets a trusted person work for a limited time as another Immich user who needs help.

**Status:** design proposal. Do not write product code before the owner approves it.

This file is only a table of contents. Read only the files that your task needs.

| Read | When |
|---|---|
| [docs/workflow.md](docs/workflow.md) | Before any change: code rules, approvals, security gates |
| [docs/testing.md](docs/testing.md) | You write or change code or tests |
| [docs/architecture.md](docs/architecture.md) | You need the components and the request flow |
| [docs/immich-v4.0.0.md](docs/immich-v4.0.0.md) | You depend on Immich behavior or change its version |

Invariants: a change that breaks one is wrong, even if the tests pass. The numbers are permanent.

| Read | When you touch | No. |
|---|---|---|
| [boundaries](docs/invariants/boundaries.md) | Proxy, allowlist, path handling | 1-4 |
| [identity-and-role](docs/invariants/identity-and-role.md) | Login, roles, sudo sessions, expiry | 5-8 |
| [blocked-operations](docs/invariants/blocked-operations.md) | Allowlist, deletion, accounts, sharing | 9-12 |
| [requests-and-responses](docs/invariants/requests-and-responses.md) | CSRF, cookies, headers, cache, CSP | 13-16 |
| [appearance](docs/invariants/appearance.md) | HTML injection, style, bar, title, timer | 17-19 |
| [secrets-and-log](docs/invariants/secrets-and-log.md) | API keys, Kubernetes, audit log | 20-22 |
