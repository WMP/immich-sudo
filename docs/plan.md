# Detailed plan of immich-sudo

Status: approved on 2026-12-30, after the design audit ([results](security-audit-1.md)). Deployment needs a separate approval.
Invariants `[INV-n]` are in `invariants/`.

## 1. Purpose

A trusted person works for a limited time in the account of another person who needs help. That person gets a notification.
The log records who acted, in which account, why, and what they did.

- **Operator:** the person who helps, for example a grandchild.
- **Target:** the person who gets help, for example a grandparent. The target owns the account and the photos.

## 2. Levels

Each level is **`basic` plus exactly one extra capability**. Levels do not add up. An operator who must issue a key does not also get
the right to delete permanently.

| Level | Adds | Immich key | Maximum total time |
|---|---|---|---|
| `basic` | Duplicates, albums, descriptions, dates, tags, people, stacks, trash and restore | `basic` | 240 min |
| `delete` | Permanent deletion of photos and emptying the trash | `basic` | 120 min |
| `credentials` | Change of password, PIN and email | `credentials` | 60 min |
| `keys` | Creation of an API key with a limited list of permissions | `keys` | 60 min |

- The role gives the levels for each pair of operator and target. No entry means no access.
- The target creates a separate key for each type in the column "Immich key". Without the key, the level is not available.
- A change of level needs a new login and a new reason. When the new session opens, the previous session of the same operator for the same
  person ends.

### Limits that come from Immich

- **`credentials`:** a password change needs the current password. The gateway does not reset a forgotten password. The administrator does
  that in Immich. For a reset, the gateway would need an admin key with power over all accounts.
- **`credentials`:** a password change logs the target out on all devices. The bar shows this warning.
- **`credentials`:** an email change is refused when OAuth is enabled and the target's account is not linked to it. Immich links OAuth
  accounts by email, so such a change permits a takeover without a password.
- **`credentials`:** a target with this level cannot be an operator. Otherwise a takeover of that account also opens other accounts.
- **`credentials`:** a PIN can be changed or removed, but not set for the first time. Immich does not show the PIN state to a limited key.
- **`credentials`:** after 5 wrong passwords or PINs, the gateway ends the session.
- **`credentials`:** passkeys and OAuth links are not available, because Immich needs a session or an `all` key for them.
- **`keys`:** Immich keys never expire and work outside the gateway. So a new key can have only the permissions listed in section 6.
- **`delete`:** Immich key permissions do not separate the trash from permanent deletion. Only the gateway enforces this limit.

## 3. Flow

1. The operator opens the sudo host and logs in with a password or OAuth. The gateway uses Immich for this. It adds `prompt=login` to the
   OAuth address. Login attempts are limited for each IP address and account.
2. The gateway reads the operator's ID, then ends the Immich session and removes its token from memory.
3. The operator selects a person and level from their roles, enters a reason (10-200 characters) and a time: 30, 60, 120 or 240 minutes.
   The default is 30. The form is valid for 10 minutes after login. One login is sufficient for one sudo session.
4. The gateway checks in this order: role, Immich version, trash (enabled, at least 14 days; not for `delete`), key (owner, permissions,
   not an admin), injection of the appearance, Apprise channel of the target.
5. The gateway sends a message with a link. With `requireConsent: true` it waits up to 10 minutes for approval. With `false` it opens the
   session at once.
6. The operator works. The bar shows the person, level, time, and the buttons "Extend" and "Return".
7. "Extend" adds 30 minutes, up to the limit in the table. The gateway checks the role and key again and sends a message.
   With `requireConsent: true` a new approval is necessary. Without it, the session ends at the original time.
8. After the time, after "Return" or after revocation by the target, the gateway aborts open connections, clears the browser data and sends
   a summary: how many photos went to the trash.

An error in any step means refusal.

## 4. Notifications

| Event | When |
|---|---|
| Start and extension: name, email and ID of the operator, level, reason, end time | Before the session opens or is extended |
| End: number of photos moved to the trash | After the session. An error does not delay the end |
| Permanent deletion or emptying the trash | Before the operation |
| Change of password, PIN, email or account name | Before the operation |
| Creation of a key: name and permissions | Before the operation |

- Each message goes two ways: to the bell in Immich, and to the target's devices through **Apprise** (phone, email, Telegram and others).
- The gateway uses the channels that the target set in Immich 4.0 (account settings, Apprise). It has no channel list of its own.
- A target without a working Apprise channel cannot be helped through sudo. One working channel is sufficient.
- If the bell or all channels fail, the gateway does not do the operation (except the end of a session).
- A separate admin key with only `notification.create` creates the bell message.
- The operator cannot mark a message as read or delete it, on any level.
- The operator does not see the target's Apprise addresses, because they often contain tokens.

### Consent and revocation

The setting `requireConsent` applies to the whole gateway:

| Value | What the target gets | When the session starts |
|---|---|---|
| `true` (default) | "... asks for access" and a link | After "Allow" |
| `false` | "... got access" and a link | At once |

- The link opens a simple page: who, level, reason, time, and the buttons "Allow" and "Refuse", or "End access". No login is necessary.
- Opening the link changes nothing, because messengers open links to show a preview.
- The link is only in the Apprise message. The bell has the information without the link, because the operator can see the bell in sudo.
- "Refuse" and "End access" block this operator for this account for 24 hours. A restart of the gateway removes the block.
- **Mistake:** the target can remove the block early. The target logs in on the sudo host with their own Immich account and presses "Unblock"
  next to the operator's name. The page shows this instruction after "Refuse" and "End access". The link alone is not sufficient.
- Unblocking does not open a session. The operator must send a new request. The target gets a message about the removal.
- An operator can send at most 3 requests per hour.
- The person who has the link decides. The target must not forward it.
- Revocation does not delete API keys that were issued on level `keys`.

## 5. Structure

One Node 22 process, no dependencies, one replica. State is only in memory.

| File | Responsible for |
|---|---|
| `src/config.mjs` | Reads and checks the file from the Secret. An error stops the start |
| `src/helpers.mjs` | Helpers that more than one module uses |
| `src/policy.mjs` | List of operations: method, path, levels, allowed fields, notification |
| `src/sessions.mjs` | Login, sudo sessions, time, extension |
| `src/immich.mjs` | Calls to Immich: login, version, key, bell |
| `src/consent.mjs` | Apprise, links, approval, refusal, revocation |
| `src/server.mjs` | HTTP, CSRF, proxy, headers, injection, log |
| `public/` | Start page, consent page, matrix style and script |
| `i18n/` | One translation file for each Immich language, see [i18n.md](i18n.md) |
| `test/` | Tests, fake Immich, Playwright tests |
| `k8s/` | Manifests without real values |

### Configuration (one file in a Kubernetes Secret)

```json
{
  "publicOrigin": "https://sudo.example.com",
  "immichUrl": "http://immich-server:2283",
  "notifyKey": "<key with notification.create>",
  "requireConsent": true,
  "language": "en",
  "apprise": { "url": "http://apprise:8000", "configId": "", "username": "", "password": "" },
  "operators": { "<operator ID>": { "<target ID>": ["basic", "delete"] } },
  "targets": { "<target ID>": { "basic": "<key>", "credentials": "<key>", "keys": "<key>" } }
}
```

## 6. List of operations

Every other operation is refused. A write also has a list of allowed body fields. The gateway builds the body again from these fields.

| Area | Writes on level `basic` |
|---|---|
| Albums | Create (without `albumUsers`), change name and description, add and remove photos |
| Photos | Change description, date, place, rating, favorite, visibility (only `timeline` and `archive`), move to the trash |
| Trash | Restore |
| Duplicates | Resolve a group, dismiss a group |
| Stacks and tags | Create, change, assign, remove the assignment |
| People | Name, date of birth, hide, assign faces. Changes apply only to the target, not to users who share the person |
| Search and download | `POST` requests that only read data |

- **Also on `delete`:** `DELETE /assets` with `force`, and `POST /trash/empty`.
- **Also on `credentials`:** `POST /auth/change-password`, `PUT` and `DELETE /auth/pin-code`, `PATCH /users/me` with only `email` and `name`
  (the Immich form always sends both).
- **Also on `keys`:** `POST /api-keys` and reading the list of keys. The gateway adds the prefix `[SUDO]` to the name.
  Permissions that a new key can have: `asset.read`, `asset.view`, `asset.download`, `asset.upload`, `asset.statistics`,
  `album.create`, `album.read`, `albumAsset.create`, `tag.read`, `server.about`, `user.read`.
- **Refused on every level:** administration, sharing, links, partners, workflows, plugins, the locked folder, sessions, passkeys, change and
  rotation of existing keys, deletion of whole albums, merging people (irreversible), change of notifications, and
  uploads (`POST /assets`, `/uploads`), because their fields bypass the body check.
- **Refused because the first version does not need them:** deletion of faces and tags, linking of live photos, comments and likes in albums, changes of
  memories, refresh of thumbnails and metadata (`POST /assets/jobs`), HLS video streams.
- **Reads:** a list of exact paths and query parameters. The source is the table `rules` in `src/policy.mjs`.
  For sessions, passkeys, public links, partners and (except on `keys`) keys, the gateway itself answers `[]`.
- Trash disabled in Immich: deletion and duplicate resolution work only on level `delete`.

## 7. Appearance

- The bar and background are outside `body`, so a page change does not remove them.
- Background: animated characters on a `canvas`. Photos stay readable and have no filters. With `prefers-reduced-motion` there is no animation.
- The script sets the flag `immich_is_authenticated` only when the bar, title and style work. Without the flag, the UI does not log in.
- All text follows the browser language, in the same way as Immich.

## 8. Tests

The rules are in `testing.md`. The most important scenarios:

| Area | Positive | Negative |
|---|---|---|
| Role | Operator opens an assigned account | Stranger, wrong level, own account, admin account, two starts from one login |
| Levels | Each level does its operation | Each extra operation on each of the three other levels |
| Time | Extension up to the limit | After the end, above the limit, two extensions at once, end while a message is sent, download aborted at the end |
| Notifications | Target gets the reason, one of two channels works | Failure of the bell or of all channels, deletion of a message, change of preferences, leak of Apprise addresses |
| Consent | Approval opens a session, mode without consent, revocation during a download, unblocking after a mistake | Unblocking by the operator, by link or by another person, refusal, no answer, old or foreign link, only opening the link, fourth request, request during a block |
| CSRF | Own page | Foreign `Origin`, no `Origin`, `null` |
| Bypasses | Normal path | Encoding, letter case, duplicate JSON keys, `albumUsers`, `locked`, `hidden`, extra headers |
| Appearance | Bar after a page change | Changed HTML, blocked script or style |
| Languages | Each Immich language has all texts | Missing text or placeholder, unknown language, HTML in a translation |
| Secrets | The log has all fields | No keys in the log, errors, HTML and headers |

## 9. Stages

| Stage | Result | Gate |
|---|---|---|
| 1. Policy, sessions, configuration | Modules, tests, exact list of reads and key permissions | 90% coverage |
| 2. Login, proxy, notifications, consent, OWASP ZAP scan | Working gateway without the appearance, English texts | Round 1: `/security-review`, `/code-review` and [OWASP](owasp.md) |
| 3. Appearance and translations | Matrix mode, all languages, Playwright tests | Round 2 |
| 4. Kubernetes | Manifests, NetworkPolicy, no service account token, image without root and read-only, limits, key instructions | Round 3 |
| 5. Trial with Authentik | Test in the owner's environment | Separate approval for deployment |

### Open points for stage 2

- `notify: 'permanent'` in the table means: send the message when `force` is true or the Immich trash is disabled.
- `POST /trash/empty` has no asset IDs. The gateway must read the content of the trash from Immich before it forwards the request (INV-22).
- Take the number of deleted assets for the log and the summary from the answer of Immich. Immich ignores IDs that are not in the duplicate group,
  and permanent deletion of a live photo also deletes its video.
- Walk through a shared album in the UI. Immich reads `/activities` there, which the gateway refuses.
- `Refused` messages are English texts for the log. The pages must show a translated text instead.

## 10. Remaining risks

- A person who can read the Secret has access to all configured accounts. The controls are namespace access and etcd encryption.
- On level `credentials`, an operator who knows the new password can enter the account after the session. This is inherent in the level.
- Two accepted risks: shared albums and issued API keys. See [accepted-risks.md](accepted-risks.md).
- Apprise confirms that a message was sent, not that it was read. With `requireConsent: false` the target may not notice it.
- During a session, the operator can download all photos. The operator also sees photos that others share with the target. The log shows this
  but does not prevent it.
- In a shared album where the target is an editor, the operator can change the name and remove photos of other people. The files stay.
- The operator can move all faces from one person to another. Immich then removes the empty person. This has the effect of a merge.
- A change can start a workflow of the target, for example when a photo gets a tag. The workflow has the full rights of the target.
- The bar protects an honest operator from mistakes. It is not a control against an operator who changes the page in the browser.
- Removal of a role needs a change of the Secret and a restart. A restart ends all sessions. An operator account that is disabled in Immich
  keeps a running session.
- Immich links accounts by email. Link the operator accounts to the identity provider in advance, and do not let operators change their own email there.
- Each new Immich version needs a new probe. The gateway refuses to work with a version other than v4.0.0.
