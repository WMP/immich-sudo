# Invariants: identity and role

5. Take the operator ID only from Immich's answer to a completed login. Never take it from a header, a form or an email address.
6. Check the role on the server when a session starts and on every request. Operator and target must differ. The target must not be an admin.
7. A session has one operator, one target, one non-empty reason and one fixed end time. It cannot be extended or changed.
8. At the end time, refuse new requests and abort open responses.
