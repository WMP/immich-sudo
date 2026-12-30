# Invariants: identity and role

5. Take the operator ID only from Immich's answer to a completed login. Never take it from a header, a form or an email address.
6. Check the role (operator, target, level) on the server when a session starts, when it is extended and on every request. Operator and target must differ. The target must not be an admin.
7. A session has one operator, one target, one level and one non-empty reason. These never change. Only an explicit operator action can
   extend it, and never past the maximum total time of its level. One login can start only one sudo session.
8. At the end time, refuse new requests and abort open responses.
