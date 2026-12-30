# Invariants: identity and role

5. Take the operator ID only from Immich's answer to a completed login. Never take it from a header, a form or an email address.
6. Check the role (operator, target, level) on the server when a session starts and when it is extended.
   The configuration is read once at startup. A restart applies role changes and ends all sessions. Operator and target must differ. The target must not be an admin.
7. A session has one operator, one target, one level and one non-empty reason. These never change. Only an explicit operator action can
   extend it, and never past the maximum total time of its level. One login can start only one sudo session.
   Consume the login before the first `await`. Allow one extension at a time.
8. At the end time, refuse new requests and abort open responses. Check the time again after a notification and immediately before forwarding.
29. Limit login attempts per client IP and per account, and log failures. Take the client IP only from the configured ingress.
    Five wrong passwords or PINs in a `credentials` session end that session.
30. A target with level `credentials` cannot be an operator. Refuse such a configuration at startup.
