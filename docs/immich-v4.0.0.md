# Facts verified against Immich v4.0.0

- Immich reads `x-api-key` only if the request has no session. The web UI also needs the non-secret cookie `immich_is_authenticated`.
- With an `all` key, 28 UI routes gave the same result as a normal session.
- With a limited key, the UI works except live updates ("Server Offline" is shown), the locked folder and account sections in settings.
  The photo editor waits for a WebSocket event, so it is not supported.
- Immich itself refuses the blocked account and admin routes for a limited key. It does **not** refuse `force` deletion,
  emptying the trash or an email change, because `asset.delete` and `user.update` cover them. Only the gateway stops those.
- With the trash disabled, `POST /duplicates/resolve` deletes files permanently.
- Thumbnails are sent with `Cache-Control: private, max-age=86400`. The service worker holds responses for up to 5 minutes.

- Only an admin key can create a notification (`POST /admin/notifications`). A key with only `notification.create` is sufficient.
  The same permission also opens the SMTP and Apprise test routes, so protect this key.
- `POST /auth/change-password` needs the current password. It ends **all** sessions of the user, also without `invalidateSessions`.
- A PIN can be set without a password if the user has none.
- A key can create a new key only with permissions that it has itself. That includes `apiKey.create`. API keys never expire.
- A key can move an asset to the locked folder, but cannot move it back.
- `POST /albums` accepts `albumUsers`, which shares the album with only the `album.create` permission. `assetIds` in the same request exposes photos.
- A user can add own photos to an album of another user who gave them the editor role. The other user keeps access.
- OAuth login links an account without `oauthId` by email, without a check of `email_verified`.
- `POST /assets` accepts `visibility: locked`. `PATCH /assets` accepts `visibility: hidden`.

Repeat the probe before you support another Immich version.
