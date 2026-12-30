# API keys for immich-sudo

The supported person creates the keys in their own Immich account.
Create only the keys that you need.
Create one key for each type.
Never choose "select all".

## Create a key

1. Sign in to Immich.
2. Open the account settings.
3. Open "API keys".
4. Select "New API key".
5. Give the key a clear name, for example `immich-sudo basic`.
6. Select exactly the permissions in the list for this key type.
7. Create the key.
8. Copy the key.

## Keep the key secret

Do not send the key by email or chat.
Put the key only in the Kubernetes Secret.
Do not put the key in the repository, an image or an environment variable.
Use a different value for each key.

## What a key can do outside the gateway

A key connects directly to Immich. A person who has the key is not limited by the levels, the time limit or the log of the gateway.
Every permission in the lists is necessary for the gateway, but Immich permits more with it:

| Permission | Also permits directly in Immich |
|---|---|
| `asset.delete` | Permanent deletion and emptying the trash |
| `album.create` | Sharing photos with other users |
| `person.update` | Giving other users access to people |
| `user.update` | Change of the email, also when the gateway refuses it |
| `apiKey.create` | Creation of keys with every permission of this key, also `apiKey.create` and `asset.delete` |
| `asset.upload` | Hiding a video, adding files to the locked folder |
| `notification.create` | Notifications to every user, and the SMTP and Apprise test routes |

If a key leaks, delete it in Immich at once. Then examine the albums, the people and the list of API keys.

## Revoke a key

1. Open the account settings.
2. Open "API keys".
3. Delete the key.
4. Remove the key from the Kubernetes Secret.
5. Restart immich-sudo.

The supported person can do steps 1 to 3 at any time.
Immich then refuses the key at once.

## Key `basic`

The levels `basic` and `delete` use this key.
With `asset.delete`, Immich also permits permanent deletion. Only the gateway stops it on level `basic`.

```text
album.create
album.read
album.statistics
album.update
albumAsset.create
albumAsset.delete
asset.delete
asset.download
asset.edit.get
asset.read
asset.statistics
asset.update
asset.view
duplicate.delete
duplicate.read
face.create
face.read
face.update
folder.read
map.read
map.search
memory.read
memory.statistics
notification.read
person.create
person.read
person.reassign
person.statistics
person.update
server.about
server.storage
server.versionCheck
stack.create
stack.delete
stack.read
stack.update
tag.asset
tag.create
tag.read
tag.update
user.read
userConfig.read
userOnboarding.read
userPreference.read
userProfileImage.read
```

## Key `credentials`

The level `credentials` uses this key.

```text
album.create
album.read
album.statistics
album.update
albumAsset.create
albumAsset.delete
asset.delete
asset.download
asset.edit.get
asset.read
asset.statistics
asset.update
asset.view
auth.changePassword
duplicate.delete
duplicate.read
face.create
face.read
face.update
folder.read
map.read
map.search
memory.read
memory.statistics
notification.read
person.create
person.read
person.reassign
person.statistics
person.update
pinCode.delete
pinCode.update
server.about
server.storage
server.versionCheck
stack.create
stack.delete
stack.read
stack.update
tag.asset
tag.create
tag.read
tag.update
user.read
user.update
userConfig.read
userOnboarding.read
userPreference.read
userProfileImage.read
```

## Key `keys`

The level `keys` uses this key.
Immich lets a key grant only its own permissions. For this reason the list contains permissions for new keys, such as `asset.upload`.

```text
album.create
album.read
album.statistics
album.update
albumAsset.create
albumAsset.delete
apiKey.create
apiKey.read
asset.delete
asset.download
asset.edit.get
asset.read
asset.statistics
asset.update
asset.upload
asset.view
duplicate.delete
duplicate.read
face.create
face.read
face.update
folder.read
map.read
map.search
memory.read
memory.statistics
notification.read
person.create
person.read
person.reassign
person.statistics
person.update
server.about
server.storage
server.versionCheck
stack.create
stack.delete
stack.read
stack.update
tag.asset
tag.create
tag.read
tag.update
user.read
userConfig.read
userOnboarding.read
userPreference.read
userProfileImage.read
```

## Admin key for notifications

An administrator creates this key in an administrator account.
Select only this permission.
The configuration field is `notifyKey`.

```text
notification.create
```
