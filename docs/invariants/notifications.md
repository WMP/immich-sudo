# Invariants: notifications

26. Notify the target before a session starts or is extended, and before permanent deletion, a credential change or creation of an API key.
    If Immich does not accept the notification, refuse the operation.
    Include the operator's email and ID, because users can change their own names.
33. When a session ends, notify the target how many assets went to the trash. A failure here is logged and does not keep the session open.
27. The notification key has only `notification.create`. The gateway uses it only for `POST /admin/notifications`.
28. No level can change or delete notifications.
