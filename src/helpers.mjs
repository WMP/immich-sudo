// Helpers that more than one module uses. Extend one with a parameter before you add a new one.

export const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const UUID_ONLY = new RegExp(`^${UUID}$`);
export const isUuid = (v) => typeof v === 'string' && UUID_ONLY.test(v);

export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
