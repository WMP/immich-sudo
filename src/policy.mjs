// The only table of allowed operations. Whatever is not listed here is refused.
import { UUID, isObject, isUuid } from './helpers.mjs';

export const LEVELS = Object.freeze({
  basic: Object.freeze({ maxMinutes: 240 }),
  delete: Object.freeze({ maxMinutes: 120 }),
  credentials: Object.freeze({ maxMinutes: 60 }),
  keys: Object.freeze({ maxMinutes: 60 }),
});
export const KEY_TYPE = Object.freeze({ basic: 'basic', delete: 'basic', credentials: 'credentials', keys: 'keys' });

export class Refused extends Error {}

// Body field checks. A field name that ends in "!" is required.
const array = (check, min, max) => (v) => Array.isArray(v) && v.length >= min && v.length <= max && v.every(check);
const obj = (fields) => {
  const spec = new Map(Object.entries(fields).map(([name, check]) => [name.replace('!', ''), { check, required: name.endsWith('!') }]));
  return (v) => isObject(v)
    && Object.keys(v).every((name) => spec.get(name)?.check(v[name]))
    && [...spec].every(([name, { required }]) => !required || Object.hasOwn(v, name));
};
const list = (fields) => array(obj(fields), 1, 1000);
const uuid = isUuid;
const uuids = array(isUuid, 1, 10_000);
const uuidsOrEmpty = array(isUuid, 0, 10_000);
const str = (v) => typeof v === 'string' && v.length <= 10_000;
const strs = array(str, 1, 10_000);
const num = (v) => Number.isFinite(v);
const bool = (v) => typeof v === 'boolean';
const nul = (check) => (v) => v === null || check(v);
const one = (...values) => (v) => values.includes(v);
const any = () => true;
// Immich also takes visibility inside `filter`; only the top-level field is allowed here [INV-24].
const noVisibility = (v) => !JSON.stringify(v).includes('"visibility":');

// What a new API key may get [INV-25].
const ISSUABLE = [
  'asset.read', 'asset.view', 'asset.download', 'asset.upload', 'asset.statistics', 'album.create', 'album.read',
  'albumAsset.create', 'tag.read', 'server.about', 'user.read',
];

const ALL = Object.keys(LEVELS);

function rule(route, permission, { levels = ALL, query = '', body, ...markers } = {}) {
  const [method, path] = route.split(' ');
  return Object.freeze({
    method,
    path,
    pattern: new RegExp(`^${path.replaceAll(':id', UUID)}$`),
    levels: Object.freeze([...levels]),
    permissions: Object.freeze(permission === '-' ? [] : permission.split(' ')),
    query: Object.freeze(query ? query.split(',') : []),
    body: body && obj(body),
    ...markers,
  });
}

const assetFields = {
  description: nul(str), dateTimeOriginal: str, latitude: num, longitude: num, rating: nul(num), isFavorite: bool,
  visibility: one('timeline', 'archive'),
};
const personFields = { name: nul(str), birthDate: nul(str), color: nul(str), isFavorite: bool, isHidden: bool };
const personPatch = { ...personFields, featureFaceAssetId: uuid, userId: uuid };
// Without userId, Immich also renames the person for other users who share it with the target.
const ownPerson = (person, target) => {
  if (!isUuid(target) || (person.userId ?? target) !== target) throw new Refused('only people of the target');
  return { ...person, userId: target };
};
const resolveBody = { 'groups!': list({ 'duplicateId!': uuid, 'keepAssetIds!': uuidsOrEmpty, 'trashAssetIds!': uuidsOrEmpty }) };
const trashedByResolve = (body) => body.groups.flatMap((group) => group.trashAssetIds);
const trashedByIds = (body) => body.ids;
const searchFields = {
  ...Object.fromEntries((
    'albumIds,checksum,city,country,createdAfter,createdBefore,cursor,description,id,isEncoded,isFavorite,isMotion,'
    + 'isNotInAlbum,isOffline,language,lensModel,make,model,ocr,order,orderBy,originalFileName,originalPath,page,personIds,query,'
    + 'queryAssetId,rating,size,state,tagIds,takenAfter,takenBefore,trashedAfter,trashedBefore,type,updatedAfter,updatedBefore,'
    + 'withDeleted,withExif,withPeople,withStacked'
  ).split(',').map((name) => [name, any])),
  filter: noVisibility,
  visibility: one('timeline', 'archive'),
};
const MEMORY_QUERY = 'for,id,isSaved,isTrashed,isUpcoming,order,page,size,type';
const TIMELINE_QUERY = 'albumId,bbox,hasCoordinates,isFavorite,isTrashed,order,orderBy,personId,tagId,visibility,withCoordinates,withPartners,withStacked';

export const rules = Object.freeze([
  // Reads, all levels
  rule('GET /api/albums', 'album.read', { query: 'assetId,id,isOwned,isShared,name' }),
  rule('GET /api/albums/statistics', 'album.statistics'),
  rule('GET /api/albums/:id', 'album.read'),
  rule('GET /api/albums/:id/map-markers', 'album.read'),
  rule('GET /api/assets/statistics', 'asset.statistics', { query: 'isFavorite,isTrashed,visibility' }),
  rule('GET /api/assets/:id', 'asset.read'),
  rule('GET /api/assets/:id/edits', 'asset.edit.get'),
  rule('GET /api/assets/:id/metadata', 'asset.read'),
  rule('GET /api/assets/:id/ocr', 'asset.read'),
  rule('GET /api/assets/:id/original', 'asset.download', { query: 'edited,c' }),
  rule('GET /api/assets/:id/thumbnail', 'asset.view', { query: 'edited,size,c' }),
  rule('GET /api/assets/:id/video/playback', 'asset.view', { query: 'c' }),
  rule('GET /api/config', 'userConfig.read'),
  rule('GET /api/duplicates', 'duplicate.read'),
  rule('GET /api/faces', 'face.read', { query: 'id' }),
  rule('GET /api/map/markers', 'map.read', { query: 'fileCreatedAfter,fileCreatedBefore,isArchived,isFavorite,withPartners,withSharedAlbums' }),
  rule('GET /api/map/reverse-geocode', 'map.search', { query: 'lat,lon' }),
  rule('GET /api/memories', 'memory.read', { query: MEMORY_QUERY }),
  rule('GET /api/memories/statistics', 'memory.statistics', { query: MEMORY_QUERY }),
  rule('GET /api/memories/:id', 'memory.read'),
  rule('GET /api/notifications', 'notification.read', { query: 'id,level,type,unread' }),
  rule('GET /api/people', 'person.read', { query: 'closestAssetId,closestPersonId,isFavorite,isHidden,name,page,size,withHidden' }),
  rule('GET /api/people/:id', 'person.read'),
  rule('GET /api/people/:id/statistics', 'person.statistics'),
  rule('GET /api/people/:id/thumbnail', 'person.read', { query: 'updatedAt' }),
  rule('GET /api/public/config', '-'),
  rule('GET /api/search/cities', 'asset.read'),
  rule('GET /api/search/explore', 'asset.read'),
  rule('GET /api/search/person', 'person.read', { query: 'name,withHidden' }),
  rule('GET /api/search/places', 'asset.read', { query: 'name' }),
  rule('GET /api/search/suggestions', 'asset.read', { query: 'country,includeNull,lensModel,make,model,state,type' }),
  rule('GET /api/server/about', 'server.about'),
  rule('GET /api/server/config', '-'),
  rule('GET /api/server/features', '-'),
  rule('GET /api/server/media-types', '-'),
  rule('GET /api/server/ping', '-'),
  rule('GET /api/server/version', '-'),
  rule('GET /api/server/version-history', '-'),
  rule('GET /api/server/storage', 'server.storage'),
  rule('GET /api/server/version-check', 'server.versionCheck'),
  rule('GET /api/stacks', 'stack.read', { query: 'primaryAssetId' }),
  rule('GET /api/stacks/:id', 'stack.read'),
  rule('GET /api/tags', 'tag.read'),
  rule('GET /api/tags/:id', 'tag.read'),
  rule('GET /api/timeline/bucket', 'asset.read', { query: `${TIMELINE_QUERY},timeBucket` }),
  rule('GET /api/timeline/buckets', 'asset.read', { query: TIMELINE_QUERY }),
  rule('GET /api/users', 'user.read'),
  rule('GET /api/users/me', 'user.read'),
  rule('GET /api/users/me/calendar-heatmap', 'user.read', { query: 'from,to,type' }),
  rule('GET /api/users/me/onboarding', 'userOnboarding.read'),
  rule('GET /api/users/me/preferences', 'userPreference.read', { redact: 'apprise' }), // INV-39
  rule('GET /api/users/:id', 'user.read'),
  rule('GET /api/users/:id/profile-image', 'userProfileImage.read', { query: 'updatedAt' }),
  rule('GET /api/view/folder', 'folder.read', { query: 'path' }),
  rule('GET /api/view/folder/unique-paths', 'folder.read'),

  // Answered by the gateway itself, never forwarded
  rule('GET /api/sessions', '-', { answer: Object.freeze([]) }),
  rule('GET /api/passkeys', '-', { answer: Object.freeze([]) }),
  rule('GET /api/shared-links', '-', { answer: Object.freeze([]) }),
  rule('GET /api/partners', '-', { query: 'direction', answer: Object.freeze([]) }),
  rule('GET /api/cluster-groups/:id/users', '-', { answer: Object.freeze([]) }),
  rule('GET /api/api-keys', '-', { levels: ['basic', 'delete', 'credentials'], answer: Object.freeze([]) }),
  rule('GET /api/api-keys', 'apiKey.read', { levels: ['keys'] }),
  // Immich needs an `all` key for this, so the gateway cannot know the real state.
  rule('GET /api/auth/status', '-', { answer: Object.freeze({ pinCode: true, password: true, isElevated: false }) }),

  // Writes, all levels. guard, notify, guess: acted on by the server.
  rule('POST /api/albums', 'album.create', { body: { 'albumName!': str, description: nul(str), assetIds: uuidsOrEmpty } }),
  rule('PATCH /api/albums/:id', 'album.update', {
    body: { albumName: str, description: nul(str), albumThumbnailAssetId: uuid, isPinned: bool, order: one('asc', 'desc') },
  }),
  rule('PUT /api/albums/:id/assets', 'albumAsset.create', { body: { 'ids!': uuids } }),
  rule('PUT /api/albums/assets', 'albumAsset.create', { body: { 'albumIds!': uuids, 'assetIds!': uuids } }),
  rule('DELETE /api/albums/:id/assets', 'albumAsset.delete', { body: { 'ids!': uuids } }),
  rule('PATCH /api/assets/:id', 'asset.update', { body: assetFields }),
  rule('PATCH /api/assets', 'asset.update', {
    body: { 'ids!': uuids, ...assetFields, dateTimeRelative: num, timeZone: str, duplicateId: one(null) },
  }),
  rule('DELETE /api/assets', 'asset.delete', {
    levels: ['basic', 'credentials', 'keys'], body: { 'ids!': uuids, force: one(false) }, guard: 'trash', trashed: trashedByIds,
  }),
  // Permanent deletion, level delete only [INV-9].
  // notify 'permanent': only when force is true or the Immich trash is disabled [INV-26].
  rule('DELETE /api/assets', 'asset.delete', {
    levels: ['delete'], body: { 'ids!': uuids, force: bool }, notify: 'permanent', trashed: trashedByIds,
  }),
  rule('POST /api/trash/restore', 'asset.delete'),
  rule('POST /api/trash/restore/assets', 'asset.delete', { body: { 'ids!': uuids } }),
  rule('POST /api/trash/empty', 'asset.delete', { levels: ['delete'], notify: true }),
  rule('POST /api/duplicates/resolve', 'duplicate.delete asset.delete', {
    levels: ['basic', 'credentials', 'keys'], body: resolveBody, guard: 'trash', trashed: trashedByResolve,
  }),
  rule('POST /api/duplicates/resolve', 'duplicate.delete asset.delete', {
    levels: ['delete'], body: resolveBody, notify: 'permanent', trashed: trashedByResolve,
  }),
  rule('DELETE /api/duplicates', 'duplicate.delete', { body: { 'ids!': uuids } }),
  rule('DELETE /api/duplicates/:id', 'duplicate.delete'),
  rule('POST /api/stacks', 'stack.create', { body: { 'assetIds!': uuids } }),
  rule('PATCH /api/stacks/:id', 'stack.update', { body: { primaryAssetId: uuid } }),
  rule('DELETE /api/stacks', 'stack.delete', { body: { 'ids!': uuids } }),
  rule('DELETE /api/stacks/:id', 'stack.delete'),
  rule('DELETE /api/stacks/:id/assets/:id', 'stack.update'),
  rule('POST /api/tags', 'tag.create', { body: { 'name!': str, color: nul(str), parentId: nul(uuid) } }),
  rule('PUT /api/tags', 'tag.create', { body: { 'tags!': strs } }),
  rule('PATCH /api/tags/:id', 'tag.update', { body: { name: str, color: nul(str) } }),
  rule('PUT /api/tags/assets', 'tag.asset', { body: { 'assetIds!': uuids, 'tagIds!': uuids } }),
  rule('DELETE /api/tags/assets', 'tag.asset', { body: { 'assetIds!': uuids, 'tagIds!': uuids } }),
  rule('PUT /api/tags/:id/assets', 'tag.asset', { body: { 'ids!': uuids } }),
  rule('DELETE /api/tags/:id/assets', 'tag.asset', { body: { 'ids!': uuids } }),
  rule('POST /api/tags/assets/search', 'tag.read', { body: { 'assetIds!': uuids } }),
  rule('POST /api/people', 'person.create', { body: personFields }),
  rule('PATCH /api/people/:id', 'person.update', { body: personPatch, rebuild: ownPerson }),
  rule('PUT /api/people', 'person.update', {
    body: { 'people!': list({ 'id!': uuid, ...personPatch }) },
    rebuild: ({ people }, target) => ({ people: people.map((person) => ownPerson(person, target)) }),
  }),
  rule('PUT /api/people/:id/reassign', 'person.reassign', { body: { 'data!': list({ 'assetId!': uuid, 'personId!': uuid }) } }),
  rule('POST /api/faces', 'face.create', {
    body: {
      'assetId!': uuid, 'personId!': uuid, 'imageWidth!': num, 'imageHeight!': num,
      'x!': num, 'y!': num, 'width!': num, 'height!': num,
    },
  }),
  rule('PUT /api/faces/:id', 'face.update', { body: { 'id!': uuid } }),
  rule('POST /api/download/info', 'asset.download', { body: { albumId: uuid, archiveSize: num, assetIds: uuids } }),
  rule('POST /api/download/archive', 'asset.download', { body: { 'assetIds!': uuids, archiveName: str, edited: bool } }),
  rule('POST /api/search/metadata', 'asset.read', { body: searchFields }),
  rule('POST /api/search/smart', 'asset.read', { body: searchFields }),
  rule('POST /api/search/random', 'asset.read', { body: searchFields }),
  rule('POST /api/search/statistics', 'asset.statistics', { body: searchFields }),
  rule('POST /api/search/large-assets', 'asset.read', { query: 'minFileSize,size,visibility,isFavorite,type,withExif' }),

  // One level only
  rule('POST /api/auth/change-password', 'auth.changePassword', {
    levels: ['credentials'], body: { 'password!': str, 'newPassword!': str, invalidateSessions: bool }, notify: true, guess: true,
  }),
  rule('PUT /api/auth/pin-code', 'pinCode.update', {
    levels: ['credentials'], body: { 'newPinCode!': str, pinCode: str, password: str }, notify: true, guess: true,
  }),
  rule('DELETE /api/auth/pin-code', 'pinCode.delete', {
    levels: ['credentials'], body: { pinCode: str, password: str }, notify: true, guess: true,
  }),
  rule('PATCH /api/users/me', 'user.update', { levels: ['credentials'], body: { email: str, name: str }, notify: true, guard: 'email' }),
  rule('POST /api/api-keys', 'apiKey.create', {
    levels: ['keys'],
    body: {
      'name!': (v) => str(v) && v.length >= 1 && v.length <= 100,
      'permissions!': (v) => array(one(...ISSUABLE), 1, ISSUABLE.length)(v) && new Set(v).size === v.length,
    },
    rebuild: (body) => ({ ...body, name: `[SUDO] ${body.name}` }),
    notify: true,
  }),
]);

// No %, ;, backslash or other characters, no empty or dot segments: what is matched is what is forwarded [INV-4].
const isSafePath = (path) => /^\/[A-Za-z0-9/_.-]*$/.test(path) && !path.includes('//') && !path.includes('/.');

export function decide({ method, url, level }) {
  if (typeof url !== 'string' || url.includes('#')) return undefined;
  const mark = url.indexOf('?');
  const path = mark < 0 ? url : url.slice(0, mark);
  if (!isSafePath(path)) return undefined;
  const found = rules.find((r) => r.method === method && r.levels.includes(level) && r.pattern.test(path));
  if (!found) return undefined;
  const params = new URLSearchParams(mark < 0 ? '' : url.slice(mark + 1));
  for (const [name, value] of params) {
    if (!found.query.includes(name)) return undefined;
    // Never the locked or hidden folder [INV-10, INV-24].
    if (name === 'visibility' && value !== 'timeline' && value !== 'archive') return undefined;
  }
  const query = params.toString();
  return { rule: found, path: query ? `${path}?${query}` : path };
}

export function checkBody(rule, text, { level, target }) {
  if (!rule.levels.includes(level)) throw new Refused('operation not allowed on this level');
  if (!rule.body) {
    if (text !== '') throw new Refused('this operation takes no body');
    return undefined;
  }
  // The body is parsed and written again, so duplicate keys cannot mean two things [INV-24].
  // No error text from the parser: it quotes the source, which can hold a password.
  let body;
  try {
    body = JSON.parse(text);
    if (!rule.body(body)) body = undefined;
  } catch {
    throw new Refused('invalid JSON body');
  }
  if (!body) throw new Refused('body field not allowed, missing or invalid');
  return JSON.stringify(rule.rebuild ? rule.rebuild(body, target) : body);
}

export function keyPermissions(keyType) {
  const permissions = rules
    .filter((r) => r.levels.some((level) => KEY_TYPE[level] === keyType))
    .flatMap((r) => r.permissions);
  // Immich lets a key grant only what it has itself.
  if (keyType === 'keys') permissions.push(...ISSUABLE);
  return [...new Set(permissions)].sort();
}

export const trashedIds = (rule, body) => rule.trashed?.(body) ?? [];

const STATIC_FILES = new Set([
  '/_app/version.json', '/favicon.ico', '/icon.svg', '/apple-icon-180.png', '/light_skeleton.png', '/dark_skeleton.png',
  '/feature-panel.png', '/manifest.json', '/manifest-icon-192.maskable.png', '/manifest-icon-512.maskable.png',
]);
const PAGE = /^\/((photos|albums|archive|explore|favorites|folders|map|memories|people|places|recently-added|search|sharing|tags|trash|user-settings|utilities)(\/[A-Za-z0-9/_-]*)?)?$/;

export const isStatic = (path) => isSafePath(path) && (STATIC_FILES.has(path) || /^\/_app\/immutable\/./.test(path));
export const isPage = (path) => isSafePath(path) && PAGE.test(path);
