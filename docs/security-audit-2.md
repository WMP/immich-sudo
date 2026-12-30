# Security audit 2: permissions

Scope: are all permissions documented and implemented correctly? Commit `825ba64`, stage 1. A separate AI session did the audit with the Immich v4.0.0
source and a disposable test instance. The main session checked each finding in the Immich source. A qualified person must review the result
before the gateway opens real accounts.

Result: every allowed route exists and has the correct permission. No level gives permanent deletion, account changes or key creation by another way.

| No. | Severity | Finding | Decision |
|---|---|---|---|
| 1 | High | The instruction to undo R1 was wrong: leaving the album does not remove the photos | Fixed in [accepted risks](accepted-risks.md) |
| 2 | High | R1 did not name photos of third persons, further sharing and the effect of duplicate resolution | Described. **Open decision 1** |
| 3 | High | R2 did not name the effects of `asset.upload`, and albums stay shared after the key is deleted | Described. **Open decision 2** |
| 4 | Medium | Several levels could be active at once for one target | Fixed, INV-23 |
| 5 | Medium | The power of the keys outside the gateway was not described | Fixed in [API keys](api-keys.md) |
| 6 | Medium | A changed name of a person reached other users, and the option "only for me" was refused | Fixed, INV-24 |
| 7 | Medium | Tests did not protect the list of permissions for new keys and some markers | Fixed |
| 8 | Medium | The operator changes albums of other people in which the target is an editor | Described in the plan. **Open decision 3** |
| 9 | Low | Moving all faces has the effect of a merge | Described in the plan |
| 10 | Low | A tag can start a workflow of the target | Described in the plan |
| 11 | Low | `timeline.read` has no effect | Removed |
| 12 | Low | The list of deleted assets can be inexact | Open point for stage 2 |

`/memory` is not in the list of pages. It only redirects to `/memories`, so nothing changes.

## Open decisions for the owner

1. Can the operator add photos of **third persons** (partners, shared albums) to an album? These persons gave no role and no consent.
2. Does a new key on level `keys` need `asset.upload`?
3. Can the operator change albums that belong to **other people**, where the target is only an editor?
