# Invariants: consent and revocation

The setting `requireConsent` applies to the whole gateway. `true` (default): the target must approve. `false`: the target is only informed.
In both modes the message contains a link that can end the access.

34. The link goes only through Apprise. Never put it in the Immich bell, the log, an error or the operator's browser, because an operator in
    an earlier sudo session can read the bell.
35. The link token has 256 random bits, belongs to one session request and expires with it. Put it in the URL fragment, so that servers and link
    previews do not receive it. Keep only its hash in memory. The link can only approve, refuse or end that one session.
36. Opening the link changes nothing. A change needs a button and a `POST` with the correct `Origin`, because messengers open links for previews.
37. Revocation ends the session at once and aborts open responses. After a refusal or revocation, block new sessions of this operator for
    this target for 24 hours.
40. Only the target can remove this block early, after a login on the sudo host (INV-5). The link cannot do it, and the operator cannot do it.
    Removal opens no session and does not reset the request limit. Notify the target and log the removal.
38. With `requireConsent: true`, no session starts and no extension applies before approval. A request is valid for 10 minutes. Allow at most
    3 requests per hour for each operator and target. Before approval, use the target's key only to check the key and read the Apprise settings.
