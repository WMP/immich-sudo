# Invariants: blocked in sudo mode, always

9. Permanent deletion of assets or asset files, and emptying the trash. For `DELETE /assets`, parse the body, refuse `force`,
   and send a rebuilt body. Refuse deletion and duplicate resolution when Immich reports that its trash is disabled.
10. Passwords, PIN, passkeys, OAuth links, API keys, sessions, the locked folder, email changes and all admin routes.
11. Anything that keeps access after the session ends: API keys, shared links, partners, album members, workflows, plugins, cluster groups.
12. WebSocket upgrades.
