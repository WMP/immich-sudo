import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import {
  KEY_TYPE, LEVELS, Refused, checkBody, decide, isPage, isStatic, keyPermissions, rules, trashedIds,
} from '../src/policy.mjs';

const ALL = ['basic', 'delete', 'credentials', 'keys'];
const ID = '44444444-4444-4444-8444-444444444444';
const OTHER = '55555555-5555-4555-8555-555555555555';
const grandma = '22222222-2222-4222-8222-222222222222';
const ids = [ID];

// What the gateway would send to Immich for one request of the helper, or 'refused'.
function attempt(level, method, url, body) {
  const decision = decide({ method, url, level });
  if (!decision) return 'refused';
  const text = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  try {
    const forwarded = checkBody(decision.rule, text, { level, target: grandma });
    return { rule: decision.rule, path: decision.path, body: forwarded && JSON.parse(forwarded) };
  } catch (error) {
    assert.ok(error instanceof Refused, error);
    return 'refused';
  }
}

const search = { filter: { isFavorite: { eq: true } }, visibility: 'timeline', query: 'cake', page: 1 };

// One example per operation: [method, url, body]
const examples = [
  ['GET', '/api/albums?isOwned=true&name=x'], ['GET', '/api/albums/statistics'], ['GET', `/api/albums/${ID}`],
  ['GET', `/api/albums/${ID}/map-markers`], ['GET', '/api/assets/statistics?visibility=archive'], ['GET', `/api/assets/${ID}`],
  ['GET', `/api/assets/${ID}/edits`], ['GET', `/api/assets/${ID}/metadata`], ['GET', `/api/assets/${ID}/ocr`],
  ['GET', `/api/assets/${ID}/original?edited=true&c=abc`], ['GET', `/api/assets/${ID}/thumbnail?size=preview&c=a%2Bb%3D`],
  ['GET', `/api/assets/${ID}/video/playback?c=abc`], ['GET', '/api/config'], ['GET', '/api/duplicates'], ['GET', `/api/faces?id=${ID}`],
  ['GET', '/api/map/markers?isArchived=false'], ['GET', '/api/map/reverse-geocode?lat=1&lon=2'], ['GET', '/api/memories?type=on_this_day'],
  ['GET', '/api/memories/statistics'], ['GET', `/api/memories/${ID}`], ['GET', '/api/notifications?unread=true'],
  ['GET', '/api/people?page=1&size=50'], ['GET', `/api/people/${ID}`], ['GET', `/api/people/${ID}/statistics`],
  ['GET', `/api/people/${ID}/thumbnail?updatedAt=2026-01-01T00%3A00%3A00.000Z`], ['GET', '/api/public/config'],
  ['GET', '/api/search/cities'], ['GET', '/api/search/explore'], ['GET', '/api/search/person?name=a'], ['GET', '/api/search/places?name=a'],
  ['GET', '/api/search/suggestions?type=country'], ['GET', '/api/server/about'], ['GET', '/api/server/config'],
  ['GET', '/api/server/features'], ['GET', '/api/server/media-types'], ['GET', '/api/server/ping'], ['GET', '/api/server/version'],
  ['GET', '/api/server/version-history'], ['GET', '/api/server/storage'], ['GET', '/api/server/version-check'],
  ['GET', '/api/stacks'], ['GET', `/api/stacks/${ID}`], ['GET', '/api/tags'], ['GET', `/api/tags/${ID}`],
  ['GET', '/api/timeline/bucket?timeBucket=2026-01-01&visibility=timeline'], ['GET', '/api/timeline/buckets?isTrashed=true'],
  ['GET', '/api/users'], ['GET', '/api/users/me'], ['GET', '/api/users/me/calendar-heatmap'], ['GET', '/api/users/me/onboarding'],
  ['GET', '/api/users/me/preferences'], ['GET', `/api/users/${ID}`], ['GET', `/api/users/${ID}/profile-image?updatedAt=1`],
  ['GET', '/api/view/folder?path=%2Fphotos'], ['GET', '/api/view/folder/unique-paths'],
  ['GET', '/api/sessions'], ['GET', '/api/passkeys'], ['GET', '/api/shared-links'], ['GET', '/api/partners?direction=shared-by'],
  ['GET', `/api/cluster-groups/${ID}/users`], ['GET', '/api/api-keys'], ['GET', '/api/auth/status'],
  ['POST', '/api/albums', { albumName: 'Holiday', description: null, assetIds: [] }],
  ['PATCH', `/api/albums/${ID}`, { albumName: 'x', order: 'asc', isPinned: true }],
  ['PUT', `/api/albums/${ID}/assets`, { ids }], ['PUT', '/api/albums/assets', { albumIds: ids, assetIds: ids }],
  ['DELETE', `/api/albums/${ID}/assets`, { ids }],
  ['PATCH', `/api/assets/${ID}`, { rating: null, visibility: 'archive', latitude: 1.5 }],
  ['PATCH', '/api/assets', { ids, duplicateId: null, dateTimeRelative: -60, timeZone: 'UTC' }],
  ['DELETE', '/api/assets', { ids, force: false }],
  ['POST', '/api/trash/restore'], ['POST', '/api/trash/restore/assets', { ids }], ['POST', '/api/trash/empty'],
  ['POST', '/api/duplicates/resolve', { groups: [{ duplicateId: ID, keepAssetIds: [], trashAssetIds: [OTHER] }] }],
  ['DELETE', '/api/duplicates', { ids }], ['DELETE', `/api/duplicates/${ID}`],
  ['POST', '/api/stacks', { assetIds: ids }], ['PATCH', `/api/stacks/${ID}`, { primaryAssetId: ID }],
  ['DELETE', '/api/stacks', { ids }], ['DELETE', `/api/stacks/${ID}`], ['DELETE', `/api/stacks/${ID}/assets/${OTHER}`],
  ['POST', '/api/tags', { name: 'family', parentId: null }], ['PUT', '/api/tags', { tags: ['family/2026'] }],
  ['PATCH', `/api/tags/${ID}`, { color: '#ffffff' }], ['PUT', '/api/tags/assets', { assetIds: ids, tagIds: ids }],
  ['DELETE', '/api/tags/assets', { assetIds: ids, tagIds: ids }], ['PUT', `/api/tags/${ID}/assets`, { ids }],
  ['DELETE', `/api/tags/${ID}/assets`, { ids }], ['POST', '/api/tags/assets/search', { assetIds: ids }],
  ['POST', '/api/people', { name: 'Anna', birthDate: null }], ['PATCH', `/api/people/${ID}`, { featureFaceAssetId: ID }],
  ['PUT', '/api/people', { people: [{ id: ID, isHidden: true }] }],
  ['PUT', `/api/people/${ID}/reassign`, { data: [{ assetId: ID, personId: OTHER }] }],
  ['POST', '/api/faces', { assetId: ID, personId: ID, imageWidth: 10, imageHeight: 10, x: 1, y: 1, width: 2, height: 2 }],
  ['PUT', `/api/faces/${ID}`, { id: OTHER }], ['POST', '/api/download/info', { albumId: ID, archiveSize: 100 }],
  ['POST', '/api/download/archive', { assetIds: ids, edited: true }], ['POST', '/api/search/metadata', search],
  ['POST', '/api/search/smart', search], ['POST', '/api/search/random', { size: 5 }], ['POST', '/api/search/statistics', {}],
  ['POST', '/api/search/large-assets?minFileSize=1&visibility=timeline'],
  ['POST', '/api/auth/change-password', { password: 'old-password', newPassword: 'new-password', invalidateSessions: true }],
  ['PUT', '/api/auth/pin-code', { newPinCode: '123456' }], ['DELETE', '/api/auth/pin-code', { pinCode: '123456' }],
  ['PATCH', '/api/users/me', { email: 'grandma@example.com', name: 'Grandma' }],
  ['POST', '/api/api-keys', { name: 'frame', permissions: ['asset.read', 'asset.view'] }],
];

test('[A01][INV-3] every rule in the allowlist has an example, so nobody adds a rule without a test', () => {
  const reached = new Set();
  for (const [method, url, body] of examples) {
    for (const level of ALL) {
      const result = attempt(level, method, url, body);
      if (result !== 'refused') reached.add(result.rule);
    }
  }
  assert.deepEqual(rules.filter((r) => !reached.has(r)).map((r) => `${r.method} ${r.path} ${r.levels}`), []);
});

describe('[A01][INV-2] each allowed operation is refused when the request carries something extra', () => {
  for (const [method, url, body] of examples) {
    test(`${method} ${url}`, () => {
      const level = ALL.find((l) => attempt(l, method, url, body) !== 'refused');
      const { rule } = attempt(level, method, url, body);
      const [path, query] = url.split('?');
      assert.equal(attempt('admin', method, url, body), 'refused', 'unknown level');
      assert.equal(attempt(level, method, `${path}?${query ? `${query}&` : ''}apiKey=x`, body), 'refused', 'API key in the query');
      assert.equal(attempt(level, method, `${path}/`, body), 'refused', 'trailing slash');
      const extra = rule.body ? { ...body, unknown: ID } : {};
      assert.equal(attempt(level, method, url, extra), 'refused', 'unknown body field');
    });
  }
});

// Written by hand from the plan, not derived from the table.
const singleLevel = {
  delete: [
    ['DELETE', '/api/assets', { ids, force: true }],
    ['POST', '/api/trash/empty'],
  ],
  credentials: [
    ['POST', '/api/auth/change-password', { password: 'old-password', newPassword: 'new-password' }],
    ['PUT', '/api/auth/pin-code', { newPinCode: '123456', password: 'p' }],
    ['DELETE', '/api/auth/pin-code', { password: 'p' }],
    ['PATCH', '/api/users/me', { email: 'x@example.com', name: 'x' }],
  ],
  keys: [['POST', '/api/api-keys', { name: 'frame', permissions: ['asset.read'] }]],
};

describe('[A01][INV-9][INV-10][INV-23] each extra capability belongs to exactly one level', () => {
  for (const [own, operations] of Object.entries(singleLevel)) {
    for (const [method, url, body] of operations) {
      for (const level of ALL) {
        test(`a helper on level ${level} ${level === own ? 'can' : 'cannot'} ${method} ${url}`, () => {
          assert.equal(attempt(level, method, url, body) === 'refused', level !== own);
        });
      }
    }
  }
});

test('[A01][INV-10] only level keys reads the real key list, the others get an empty list from the gateway', () => {
  for (const level of ALL) {
    const { rule } = attempt(level, 'GET', '/api/api-keys');
    assert.deepEqual(rule.answer, level === 'keys' ? undefined : []);
  }
});

const forbidden = [
  'GET /api/admin/users', 'POST /api/admin/notifications', 'GET /api/system-config', 'POST /api/shared-links', 'POST /api/partners',
  `PUT /api/albums/${ID}/users`, `PUT /api/albums/${ID}/user/${OTHER}`, 'GET /api/workflows', 'POST /api/workflows', 'GET /api/plugins',
  'POST /api/assets', 'POST /api/uploads', `PATCH /api/uploads/${ID}`, 'POST /api/jobs', 'POST /api/sync/stream', 'GET /api/sync/ack',
  'DELETE /api/sessions', `DELETE /api/sessions/${ID}`, `DELETE /api/api-keys/${ID}`, `PUT /api/api-keys/${ID}`,
  `PATCH /api/api-keys/${ID}`, `POST /api/api-keys/${ID}/rotate`, 'POST /api/oauth/link', 'POST /api/oauth/unlink',
  'POST /api/passkeys/registration/start', `DELETE /api/passkeys/${ID}`, 'POST /api/auth/session/unlock', 'POST /api/auth/logout',
  `DELETE /api/albums/${ID}`, `DELETE /api/people/${ID}`, 'DELETE /api/people', 'POST /api/people/merge', `POST /api/people/${ID}/merge`,
  'PUT /api/people/users', `DELETE /api/faces/${ID}`, `DELETE /api/tags/${ID}`, 'PUT /api/notifications', 'DELETE /api/notifications',
  `PUT /api/notifications/${ID}`, `DELETE /api/notifications/${ID}`, 'PATCH /api/users/me/preferences', 'PUT /api/users/me/preferences',
  'GET /api/socket.io/?EIO=4&transport=websocket', 'GET /api/socket.io', `DELETE /api/asset-files/${ID}`, 'PUT /api/assets/copy',
  'POST /api/assets/jobs', 'PUT /api/users/me/license', 'POST /api/auth/pin-code',
  'HEAD /api/users/me', 'OPTIONS /api/users/me', 'TRACE /api/users/me', 'get /api/users/me', 'CONNECT /api/users/me',
];

describe('[A01][INV-3][INV-10][INV-11][INV-12][INV-28] operations that no level may use', () => {
  for (const operation of forbidden) {
    test(operation, () => {
      const [method, url] = operation.split(' ');
      for (const level of ALL) assert.equal(decide({ method, url, level }), undefined, level);
    });
  }
});

const bypasses = [
  '/api/users/%6de', '/api/users/me/%2e%2e', '/api/assets%2f' + ID, '//api/users/me', '/api//users/me', '/api/users/me/', '/API/users/me',
  '/api/Users/me', '/api\\users\\me', '/api/users/me;x=1', '/api/users/../users/me', '/api/./users/me', '/api/users/.me',
  'http://immich-server:2283/api/users/me', 'api/users/me', '', '/api/users/me#x', '/api/users/me?#', '/api/users/me\0', '/api/users/me\n',
  '/api/users/me ', `/api/users/${'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'.toUpperCase()}`, `/api/users/${ID}0`, '/api/users/me?x=1',
  '/api/users/me?apiKey=x', '/api/users/me?key=x', `/api/assets/${ID}?slug=x`, `/api/assets/${ID}?sessionKey=x`,
  '/api/timeline/buckets?visibility=locked', '/api/timeline/buckets?visibility=hidden', '/api/timeline/buckets?visibility=timeline&visibility=locked',
  '/api/timeline/buckets?userId=x', `/api/timeline/buckets?%6Bey=x`, '/api/timeline/buckets?=x', '/api/search/places?name=a#b',
  '/api/assets/statistics?visibility=locked', `/api/faces?id=${ID}&apiKey=x`,
];

test('[A01][A05][INV-4][INV-14] a helper cannot reach anything by disguising the path or the query', () => {
  for (const url of bypasses) {
    for (const level of ALL) assert.equal(decide({ method: 'GET', url, level }), undefined, JSON.stringify(url));
  }
  assert.equal(decide({ method: 'GET', url: undefined, level: 'basic' }), undefined);
});

test('[A05][INV-4] the query that reaches Immich is written again from the parsed values', () => {
  assert.equal(decide({ method: 'GET', url: '/api/search/places?name=a b&', level: 'basic' }).path, '/api/search/places?name=a+b');
  assert.equal(decide({ method: 'GET', url: '/api/users/me?', level: 'basic' }).path, '/api/users/me');
});

test('[A05][INV-24] duplicate JSON keys cannot turn a move to the trash into a permanent deletion', () => {
  const forceLast = `{"ids":["${ID}"],"force":false,"force":true}`;
  const forceFirst = `{"ids":["${ID}"],"force":true,"force":false}`;
  assert.equal(attempt('basic', 'DELETE', '/api/assets', forceLast), 'refused');
  assert.deepEqual(attempt('basic', 'DELETE', '/api/assets', forceFirst).body, { ids, force: false });
});

const badBodies = {
  '[INV-11] sharing an album at creation': ['POST', '/api/albums', { albumName: 'x', albumUsers: [{ userId: ID, role: 'editor' }] }],
  '[INV-24] moving a photo to the locked folder': ['PATCH', `/api/assets/${ID}`, { visibility: 'locked' }],
  '[INV-24] hiding photos': ['PATCH', '/api/assets', { ids, visibility: 'hidden' }],
  '[INV-24] linking a motion video': ['PATCH', `/api/assets/${ID}`, { livePhotoVideoId: OTHER }],
  '[INV-24] searching the locked folder': ['POST', '/api/search/metadata', { visibility: 'locked' }],
  '[INV-24] searching the locked folder through a filter': ['POST', '/api/search/metadata', { filter: { visibility: { eq: 'locked' } } }],
  '[INV-24] searching hidden assets in a filter branch': ['POST', '/api/search/random', { filter: { or: [{ visibility: { in: ['hidden'] } }] } }],
  '[INV-24] searching as another user': ['POST', '/api/search/metadata', { userIds: ids }],
  '[INV-24] giving a person to another user': ['PATCH', `/api/people/${ID}`, { userId: OTHER }],
  '[INV-24] the same inside a list': ['PUT', '/api/people', { people: [{ id: ID, userId: OTHER }] }],
  '[INV-24] downloading as another user': ['POST', '/api/download/info', { userId: ID }],
  'a __proto__ field': ['PATCH', `/api/assets/${ID}`, '{"__proto__":{"force":true}}'],
  'a __proto__ field in a list': ['PUT', '/api/people', `{"people":[{"id":"${ID}","__proto__":1}]}`],
  'a constructor field': ['PATCH', `/api/assets/${ID}`, { constructor: 'x' }],
  'a field name with the required mark': ['POST', '/api/albums', { albumName: 'x', 'albumName!': 'y' }],
  'an array instead of an object': ['DELETE', '/api/assets', [ID]],
  'null instead of an object': ['DELETE', '/api/assets', 'null'],
  'a missing required field': ['DELETE', '/api/assets', {}],
  'an empty body': ['DELETE', '/api/assets'],
  'force as text': ['DELETE', '/api/assets', { ids, force: 'true' }],
  'an empty id list': ['DELETE', '/api/assets', { ids: [] }],
  'a huge id list': ['DELETE', '/api/assets', { ids: Array(10_001).fill(ID) }],
  'an id that is not a UUID': ['DELETE', '/api/assets', { ids: ['*'] }],
  'a too long text': ['PATCH', `/api/assets/${ID}`, { description: 'a'.repeat(10_001) }],
  'an infinite number': ['PATCH', `/api/assets/${ID}`, '{"latitude":1e999}'],
  'a body on an operation without one': ['POST', '/api/trash/restore', { ids }],
  'a body on a read': ['GET', '/api/users/me', {}],
  'too deeply nested search filter': ['POST', '/api/search/metadata', `{"filter":${'['.repeat(100_000)}${']'.repeat(100_000)}}`],
};

describe('[A05][INV-24] bodies that must not reach Immich', () => {
  for (const [name, [method, url, body]] of Object.entries(badBodies)) {
    test(name, () => {
      for (const level of ['basic', 'credentials', 'keys']) assert.equal(attempt(level, method, url, body), 'refused', level);
    });
  }
});

test('[A09][INV-20] a refused body with a password is not quoted in the error', () => {
  const { rule } = decide({ method: 'POST', url: '/api/auth/change-password', level: 'credentials' });
  assert.throws(() => checkBody(rule, '{"password": hunter2}', { level: 'credentials' }), (e) => e instanceof Refused && !e.message.includes('hunter2'));
});

test('[A01][INV-23] a rule found for one level cannot be used to check a body for another', () => {
  const { rule } = decide({ method: 'DELETE', url: '/api/assets', level: 'delete' });
  assert.throws(() => checkBody(rule, JSON.stringify({ ids, force: true }), { level: 'basic' }), Refused);
});

test('[INV-9][INV-10][INV-26][INV-29][INV-39] the server learns from the rule when to guard, warn, count guesses, redact or answer itself', () => {
  // Written by hand from the plan. Every rule that is not listed here has no marker.
  const others = 'basic,credentials,keys';
  const expected = {
    [`DELETE /api/assets ${others}`]: { guard: 'trash' },
    [`POST /api/duplicates/resolve ${others}`]: { guard: 'trash' },
    'DELETE /api/assets delete': { notify: 'permanent' },
    'POST /api/duplicates/resolve delete': { notify: 'permanent' },
    'POST /api/trash/empty delete': { notify: true },
    'POST /api/auth/change-password credentials': { notify: true, guess: true },
    'PUT /api/auth/pin-code credentials': { notify: true, guess: true },
    'DELETE /api/auth/pin-code credentials': { notify: true, guess: true },
    'PATCH /api/users/me credentials': { notify: true, guard: 'email' },
    'POST /api/api-keys keys': { notify: true },
    'GET /api/users/me/preferences *': { redact: 'apprise' },
    'GET /api/sessions *': { answer: [] },
    'GET /api/passkeys *': { answer: [] },
    'GET /api/shared-links *': { answer: [] },
    'GET /api/partners *': { answer: [] },
    'GET /api/cluster-groups/:id/users *': { answer: [] },
    'GET /api/api-keys basic,delete,credentials': { answer: [] },
    'GET /api/auth/status *': { answer: { pinCode: true, password: true, isElevated: false } },
  };
  const markers = ['guard', 'notify', 'guess', 'redact', 'answer'];
  const actual = Object.fromEntries(rules
    .map((r) => [`${r.method} ${r.path} ${r.levels.length === ALL.length ? '*' : r.levels}`,
      Object.fromEntries(markers.filter((m) => m in r).map((m) => [m, r[m]]))])
    .filter(([, found]) => Object.keys(found).length > 0));
  assert.deepEqual(actual, expected);
});

test('[A09][INV-22] the log can name every photo that a request deletes or trashes', () => {
  const trashed = (level, method, url, body) => {
    const result = attempt(level, method, url, body);
    return trashedIds(result.rule, result.body);
  };
  assert.deepEqual(trashed('basic', 'DELETE', '/api/assets', { ids: [ID, OTHER] }), [ID, OTHER]);
  assert.deepEqual(trashed('delete', 'DELETE', '/api/assets', { ids, force: true }), ids);
  const groups = [{ duplicateId: ID, keepAssetIds: ids, trashAssetIds: [OTHER] }, { duplicateId: ID, keepAssetIds: [], trashAssetIds: ids }];
  assert.deepEqual(trashed('basic', 'POST', '/api/duplicates/resolve', { groups }), [OTHER, ID]);
  assert.deepEqual(trashed('delete', 'POST', '/api/duplicates/resolve', { groups }), [OTHER, ID]);
  assert.deepEqual(trashed('basic', 'PUT', `/api/albums/${ID}/assets`, { ids }), []);
});

test('[A01][INV-24] a changed name of a person never reaches other users who share that person', () => {
  const rename = (person) => attempt('basic', 'PATCH', `/api/people/${ID}`, person).body;
  assert.deepEqual(rename({ name: 'Anna' }), { name: 'Anna', userId: grandma });
  assert.deepEqual(rename({ name: 'Anna', userId: grandma }), { name: 'Anna', userId: grandma });
  assert.deepEqual(attempt('basic', 'PUT', '/api/people', { people: [{ id: ID, name: 'Anna' }] }).body,
    { people: [{ id: ID, name: 'Anna', userId: grandma }] });
  const { rule } = decide({ method: 'PATCH', url: `/api/people/${ID}`, level: 'basic' });
  assert.throws(() => checkBody(rule, '{"name":"Anna"}', { level: 'basic' }), Refused, 'without a known target');
});

test('[INV-25] a new key is marked as made by sudo, so the owner of the account can find it', () => {
  const { body } = attempt('keys', 'POST', '/api/api-keys', { name: 'frame', permissions: ['asset.read'] });
  assert.equal(body.name, '[SUDO] frame');
});

test('[INV-25] a new key can get exactly the permissions of the plan', () => {
  // Written by hand. Compare with section 6 of the plan before you change it.
  const allowed = ['album.create', 'album.read', 'albumAsset.create', 'asset.download', 'asset.read', 'asset.statistics', 'asset.upload',
    'asset.view', 'server.about', 'tag.read', 'user.read'];
  const known = [...new Set([...allowed, ...['basic', 'credentials', 'keys'].flatMap(keyPermissions), 'timeline.read', 'all'])].sort();
  assert.deepEqual(known.filter((p) => attempt('keys', 'POST', '/api/api-keys', { name: 'frame', permissions: [p] }) !== 'refused'), allowed);
});

test('[A01][INV-25] a helper cannot issue a key with more power than the fixed list', () => {
  const issue = (permissions, name = 'frame') => attempt('keys', 'POST', '/api/api-keys', { name, permissions });
  for (const permissions of [['all'], ['apiKey.create'], ['asset.delete'], ['asset.read', 'all'], ['asset.read', 'asset.read'], [], 'asset.read']) {
    assert.equal(issue(permissions), 'refused', JSON.stringify(permissions));
  }
  for (const name of ['', 'a'.repeat(101), 5]) assert.equal(issue(['asset.read'], name), 'refused');
});

test('[A02][INV-21][INV-25] no key type ever needs all, and the basic key has no account power', () => {
  for (const type of new Set(Object.values(KEY_TYPE))) {
    assert.ok(!keyPermissions(type).includes('all'));
    assert.ok(!keyPermissions(type).some((p) => /^(sharedLink|partner|admin|session)|^notification\.(update|delete|create)/.test(p)));
  }
  assert.deepEqual(keyPermissions('basic').filter((p) => /^(user\.update|auth\.|pinCode\.|apiKey\.)/.test(p)), []);
  assert.deepEqual(keyPermissions('unknown'), []);
});

test('[INV-21] the owner is told to select exactly the permissions that the gateway accepts', () => {
  const document = readFileSync(new URL('../docs/api-keys.md', import.meta.url), 'utf8');
  const blocks = [...document.matchAll(/```text\n([\s\S]*?)\n```/g)].map((m) => m[1].split('\n'));
  assert.deepEqual(blocks, [keyPermissions('basic'), keyPermissions('credentials'), keyPermissions('keys'), ['notification.create']]);
});

test('[A06] the time limits of the levels are those of the plan', () => {
  assert.deepEqual(ALL.map((level) => LEVELS[level].maxMinutes), [240, 120, 60, 60]);
});

test('[A01][INV-10] a helper gets the photo pages and files, not the account, sharing or admin pages', () => {
  for (const path of ['/', '/photos', `/photos/${ID}`, '/albums', '/user-settings', '/utilities/duplicates', '/search']) {
    assert.ok(isPage(path), path);
  }
  for (const path of ['/admin', '/admin/users', '/auth/login', '/share/x', '/s/x', '/locked', '/partners/x', '/shared-links', '/workflows',
    '/buy', '/maintenance', '/link', '/unknown', '/photosx', '/photos/../admin', '/photos/%2e%2e/admin', '//photos', '/photos//x', '/photos?x', 'photos']) {
    assert.ok(!isPage(path), path);
  }
  for (const path of ['/_app/immutable/chunks/a.B-1_c.js', '/_app/version.json', '/favicon.ico', '/manifest.json']) {
    assert.ok(isStatic(path), path);
  }
  for (const path of ['/service-worker.js', '/custom.css', '/_app/immutable/', '/_app/immutable/../x', '/_app/other.js', '/favicon.ico/x',
    '/_app/immutable/a%2fb', '/api/users/me']) {
    assert.ok(!isStatic(path), path);
  }
});
