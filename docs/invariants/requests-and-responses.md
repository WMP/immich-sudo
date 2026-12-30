# Invariants: requests and responses

13. A state-changing request needs a same-origin `Origin` equal to the configured public origin, plus the session cookie
    (`__Host-`, `Secure`, `HttpOnly`, `SameSite=Strict`). GET never changes gateway state, except the OAuth callback, which checks `state`.
14. Forward only allowlisted request headers. Never forward client cookies, `Authorization`, API keys, session tokens or shared-link keys,
    in headers or in the query. Remove `Set-Cookie` from Immich responses.
15. Every response has `Cache-Control: no-store`. The service worker is never served. Session start and end send `Clear-Site-Data`.
16. Keep Immich's CSP. Load the sudo script and style as files from the same origin. Never add `unsafe-inline`.
