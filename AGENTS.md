# immich-sudo

A gateway for Immich v4.0.0. It lets a trusted person work for a limited time as another Immich user who needs help.

**Status:** stopped on 2026-12-30 after stage 1. The repository is published as a concept, see [README.md](README.md). Do not continue the stages
without a new decision of the owner.

This file is only a table of contents. Read only the files that your task needs.

| Read | When |
|---|---|
| [docs/workflow.md](docs/workflow.md) | Before any change: code rules, approvals, security gates |
| [docs/testing.md](docs/testing.md) | You write or change code or tests |
| [docs/plan.md](docs/plan.md) | You need the scope, levels, allowed operations or stages |
| [docs/security-audit-1.md](docs/security-audit-1.md) | You ask why a security rule exists |
| [docs/security-audit-2.md](docs/security-audit-2.md) | You change permissions, or you need the open decisions |
| [docs/accepted-risks.md](docs/accepted-risks.md) | You review security or find a problem with albums or issued keys |
| [docs/owasp.md](docs/owasp.md) | You write security tests or run a security gate |
| [docs/api-keys.md](docs/api-keys.md) | You need the exact permissions of the Immich keys |
| [docs/i18n.md](docs/i18n.md) | You add or change text that a user sees |
| [docs/architecture.md](docs/architecture.md) | You need the components and the request flow |
| [docs/immich-v4.0.0.md](docs/immich-v4.0.0.md) | You depend on Immich behavior or change its version |

Invariants: a change that breaks one is wrong, even if the tests pass. The numbers are permanent.

| Read | When you touch | No. |
|---|---|---|
| [boundaries](docs/invariants/boundaries.md) | Proxy, allowlist, path handling | 1-4 |
| [identity-and-role](docs/invariants/identity-and-role.md) | Login, roles, sudo sessions, expiry | 5-8, 29-30 |
| [blocked-operations](docs/invariants/blocked-operations.md) | Levels, allowlist, body fields, deletion, accounts, sharing | 9-12, 23-25, 31-32 |
| [requests-and-responses](docs/invariants/requests-and-responses.md) | CSRF, cookies, headers, cache, CSP | 13-16 |
| [appearance](docs/invariants/appearance.md) | HTML injection, style, bar, title, timer | 17-19 |
| [secrets-and-log](docs/invariants/secrets-and-log.md) | API keys, Kubernetes, audit log | 20-22 |
| [notifications](docs/invariants/notifications.md) | Messages to the target | 26-28, 33, 39 |
| [consent-and-revocation](docs/invariants/consent-and-revocation.md) | Approval, links in messages, ending access, the 24-hour block | 34-38, 40 |
