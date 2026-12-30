# Invariants: notifications

26. Notify the target before a session starts or is extended, and before permanent deletion, a credential change or creation of an API key.
    Send to the Immich bell and to the target's Apprise channels. If the bell or all Apprise channels fail, refuse the operation.
    Include the operator's email and ID, because users can change their own names.
27. The notification key has only `notification.create`. The gateway uses it only for `POST /admin/notifications`.
28. No level can change or delete notifications, or change preferences. Otherwise an operator could redirect the messages.
33. When a session ends, notify the target how many assets went to the trash. A failure here is logged and does not keep the session open.
39. Remove the Apprise URLs and tag from the preferences response before it goes to the browser. The URLs often contain tokens.

Links in messages: see [consent and revocation](consent-and-revocation.md).
