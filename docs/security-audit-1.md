# Security audit 1: design

Scope: the design documents, compared with the Immich v4.0.0 source. There was no product code. An AI agent did the audit, so a
qualified person must review the result before the gateway opens real accounts.

"Confirmed" means reproduced on a test instance. "Source" means read in the source. "Inferred" means not proven.

| ID | Severity | Finding | Evidence | Decision |
|---|---|---|---|---|
| B1 | Blocker | Operator shares an own album with the target, adds the target's photos in sudo and keeps access | Confirmed | Accepted by the owner: [R1](accepted-risks.md) |
| B2 | Blocker | An issued key with `album.create` can share photos outside the gateway | Confirmed | Accepted by the owner: [R2](accepted-risks.md) |
| M1 | Major | Email change plus OAuth linking by email gives account takeover | Source | INV-31 |
| M2 | Major | A `credentials` target who is also an operator opens more accounts | Inferred | INV-30 |
| M3 | Major | Upload fields and `hidden` bypass the body rules | Confirmed | INV-24, uploads removed |
| M4 | Major | The trash is only a delay, and the log does not show what was deleted | Source | INV-22, 32, 33 |
| M5 | Major | A `Strict` cookie does not arrive on the OAuth return | Inferred | INV-13 |
| M6 | Major | No limit for login and PIN attempts | Source | INV-29 |
| M7 | Major | `GET /shared-links` shows secrets that work after the session | Source | Plan section 6: answer `[]` |
| - | Minor | Bar, role removal, concurrency, merging people, query, CSP, silent SSO, Kubernetes, notification text | Mixed | Plan and INV-6, 7, 8, 16, 17, 20, 26 |

Risks that remain are in section 10 of [the plan](plan.md).
