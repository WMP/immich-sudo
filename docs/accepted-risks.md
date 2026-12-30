# Risks accepted by the project owner

Decision: 2026-12-30. Do not report these points again as defects, and do not add blocks for them without a new decision.

- **Operator:** the person who helps, for example a grandchild.
- **Target:** the person who gets help and owns the account, for example a grandparent.

## R1. Shared album (audit 1, B1)

**What can happen:** the operator creates an album in their own account and lets the target add photos to it. Then, in sudo, the operator adds the
target's photos to this album. After the session, the operator still sees them. The same applies to an album of the target that is already
shared or has a public link.

**Effect:** access to the selected photos continues after the session, until somebody removes them from the album.

**Why it is accepted:** the operator is a trusted person and can download the same photos during the session. Work with family albums is necessary.

**What still protects:** role, reason, message, revocation link and log. Sudo does not create new sharing: no links, partners or album members.

**How to undo it:** the target removes the photos from the album or leaves the album.

## R2. API key issued on level `keys` (audit 1, B2)

**What can happen:** the operator issues an API key for the target's account. The key connects directly to Immich. The blocks, the time limit,
revocation and the log of this gateway do not apply to it. The key can read photos, and with `album.create` it can also share them.

**Effect:** access continues until somebody deletes the key. Immich keys never expire.

**Why it is accepted:** the separate level `keys` exists for this purpose. The administrator gives it deliberately, only to selected persons.

**What still protects:** the key cannot have `all`, key creation, deletion, account changes, public links or partners. The target gets a message
with the name and permissions of the key.

**How to undo it:** the target deletes the key in the account settings. **The sudo revocation link does not delete issued keys.**
