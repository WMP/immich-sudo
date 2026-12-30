# Invariants: notifications

26. Notify the target before a session starts or is extended, and before permanent deletion, a credential change or creation of an API key.
    If Immich does not accept the notification, refuse the operation.
27. The notification key has only `notification.create`. The gateway uses it only for `POST /admin/notifications`.
28. No level can change or delete notifications.
