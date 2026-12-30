# Invariants: boundaries

1. Never change Immich code or its database. Use only its HTTP API.
2. Fail closed. An unknown route, method, body, version, permission or state is a refusal.
3. Every Immich API request passes one allowlist of method + exact path pattern. There is no denylist and no "forward the rest".
4. Match and forward the same normalized path. Refuse encoded separators, dot segments, `//`, backslashes and uppercase API paths.
