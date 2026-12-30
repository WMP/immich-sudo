# Invariants: secrets and log

20. Target API keys live only in a Kubernetes Secret, mounted as a file. Never put them in an image, repository, environment variable,
    log, error, HTML page or browser.
21. Refuse a key that has `all` or any permission outside the documented set, or that belongs to a different user than configured.
22. Write one JSON line per request to stdout, before forwarding: time, operator, target, reason, method, path, decision.
    Never log the query, body, headers, cookies or keys.
