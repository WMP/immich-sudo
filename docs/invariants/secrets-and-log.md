# Invariants: secrets and log

20. API keys live only in a Kubernetes Secret, mounted as a file. Never put them in an image, repository, environment variable,
    log, error, HTML page or browser. The only exception is the one response that creates a new key on level `keys`.
21. Use a separate target key for `basic`/`delete`, for `credentials` and for `keys`. Refuse a key that has `all` or any permission outside
    the documented set for its type, or that belongs to a different user than configured.
22. Write one JSON line per request to stdout, before forwarding: time, operator, target, level, reason, method, path, decision.
    Never log the query, body, headers, cookies or keys. For deletion, duplicate resolution and emptying the trash,
    also log the number of assets and their IDs. Log each approval, refusal, revocation and refused request.
