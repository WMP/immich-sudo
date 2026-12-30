import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { loadConfig, parseConfig } from '../src/config.mjs';

const helper = '11111111-1111-4111-8111-111111111111';
const grandma = '22222222-2222-4222-8222-222222222222';
const uncle = '33333333-3333-4333-8333-333333333333';
const SECRET = 'S3CRET-do-not-print';

const valid = () => ({
  publicOrigin: 'https://sudo.example.com',
  immichUrl: 'http://immich-server:2283',
  notifyKey: `${SECRET}-notify`,
  apprise: { url: 'http://apprise:8000', password: `${SECRET}-password` },
  operators: { [helper]: { [grandma]: ['basic', 'delete', 'credentials', 'keys'] } },
  targets: { [grandma]: { basic: `${SECRET}-basic`, credentials: `${SECRET}-credentials`, keys: `${SECRET}-keys` } },
});
const changed = (change) => {
  const config = valid();
  change(config);
  return JSON.stringify(config);
};

test('[A02] the owner starts the gateway with a complete configuration and gets safe defaults', () => {
  const config = parseConfig(JSON.stringify(valid()));
  assert.equal(config.requireConsent, true);
  assert.equal(config.language, 'en');
  assert.deepEqual({ ...config.apprise }, { url: 'http://apprise:8000', password: `${SECRET}-password`, configId: '', username: '' });
  assert.throws(() => config.operators[helper][grandma].push('keys'), TypeError);
  assert.throws(() => { config.targets[grandma].basic = 'other'; }, TypeError);
  assert.throws(() => { config.requireConsent = false; }, TypeError);
});

test('[A02] the owner may turn consent off, choose a language and use localhost over http', () => {
  const config = parseConfig(changed((c) => {
    c.requireConsent = false;
    c.language = 'zh_Hant';
    c.publicOrigin = 'http://localhost:3000';
    c.immichUrl = 'https://photos.example.com';
    c.apprise.url = 'https://apprise.example.com/api';
  }));
  assert.equal(config.requireConsent, false);
  assert.equal(config.language, 'zh_Hant');
});

test('[A02] the configuration is read from the mounted file', () => {
  const directory = mkdtempSync(join(tmpdir(), 'sudo-'));
  try {
    writeFileSync(join(directory, 'config.json'), JSON.stringify(valid()));
    assert.equal(loadConfig(join(directory, 'config.json')).immichUrl, 'http://immich-server:2283');
    assert.throws(() => loadConfig(join(directory, 'missing.json')), /ENOENT/);
  } finally {
    rmSync(directory, { recursive: true });
  }
});

const invalid = {
  'broken JSON next to a key': [`{"notifyKey":"${SECRET}",}`, /invalid JSON/],
  'a key without quotes': [`{"notifyKey": ${SECRET}}`, /invalid JSON/],
  'not an object': [JSON.stringify([SECRET]), /the file must be an object/],
  'null': ['null', /the file must be an object/],
  'an unknown top field': [changed((c) => { c[SECRET] = SECRET; }), /the file has an unknown field/],
  'a __proto__ field': [changed(() => {}).replace('{', `{"__proto__":{"x":"${SECRET}"},`), /unknown field/],
  'no public origin': [changed((c) => { delete c.publicOrigin; }), /publicOrigin must be a URL/],
  'a public origin with a slash': [changed((c) => { c.publicOrigin = 'https://sudo.example.com/'; }), /publicOrigin must be an origin only/],
  'a public origin over http': [changed((c) => { c.publicOrigin = 'http://sudo.example.com'; }), /publicOrigin must use https/],
  'a public origin with another scheme': [changed((c) => { c.publicOrigin = 'ftp://sudo.example.com'; }), /http or https/],
  'an Immich URL with a path': [changed((c) => { c.immichUrl = 'http://immich:2283/api'; }), /immichUrl must not have a path/],
  'an Immich URL with a password': [changed((c) => { c.immichUrl = `http://u:${SECRET}@immich`; }), /immichUrl must not have credentials/],
  'an Immich URL with a query': [changed((c) => { c.immichUrl = `http://immich?k=${SECRET}`; }), /immichUrl must not have/],
  'an Immich URL that is not a URL': [changed((c) => { c.immichUrl = SECRET; }), /immichUrl must be a URL/],
  'an Apprise URL with a fragment': [changed((c) => { c.apprise.url = `http://apprise#${SECRET}`; }), /apprise.url must not have/],
  'an Apprise URL with another scheme': [changed((c) => { c.apprise.url = `json://apprise/${SECRET}`; }), /apprise.url must use http/],
  'no Apprise section': [changed((c) => { delete c.apprise; }), /apprise must be an object/],
  'no Apprise URL': [changed((c) => { delete c.apprise.url; }), /apprise.url must be a URL/],
  'an unknown Apprise field': [changed((c) => { c.apprise.tag = SECRET; }), /apprise has an unknown field/],
  'an Apprise password that is a number': [changed((c) => { c.apprise.password = 1; }), /apprise.password must be a string/],
  'an empty notify key': [changed((c) => { c.notifyKey = ''; }), /notifyKey must be a non-empty string/],
  'a key with a space': [changed((c) => { c.targets[grandma].basic = `${SECRET} x`; }), /basic must be a non-empty string/],
  '[INV-21] one key for two types': [changed((c) => { c.targets[grandma].keys = c.targets[grandma].basic; }), /repeats another key/],
  '[INV-27] the notify key used for a target': [changed((c) => { c.targets[grandma].basic = c.notifyKey; }), /repeats another key/],
  'consent as text': [changed((c) => { c.requireConsent = 'false'; }), /requireConsent must be true or false/],
  'consent as null': [changed((c) => { c.requireConsent = null; }), /requireConsent must be true or false/],
  'a language with path characters': [changed((c) => { c.language = '../../etc'; }), /language must be a language code/],
  'a language that is not text': [changed((c) => { c.language = ['en']; }), /language must be a language code/],
  'targets as a list': [changed((c) => { c.targets = []; }), /targets must be an object/],
  'a key used as a target name': [changed((c) => { c.targets[SECRET] = {}; }), /targets: every field name must be a lowercase UUID/],
  'an unknown key type': [changed((c) => { c.targets[grandma].admin = SECRET; }), /has an unknown field/],
  'no operators': [changed((c) => { c.operators = {}; }), /at least one operator/],
  'an operator that is an email': [changed((c) => { c.operators = { 'a@example.com': {} }; }), /lowercase UUID/],
  'roles as a list': [changed((c) => { c.operators[helper] = []; }), /must be an object/],
  '[INV-6] an operator who opens their own account': [
    changed((c) => { c.operators[helper] = { [helper]: ['basic'] }; c.targets[helper] = { basic: 'k' }; }), /must differ/],
  'no levels': [changed((c) => { c.operators[helper][grandma] = []; }), /different, known levels/],
  'levels as text': [changed((c) => { c.operators[helper][grandma] = 'basic'; }), /different, known levels/],
  'a level twice': [changed((c) => { c.operators[helper][grandma] = ['basic', 'basic']; }), /different, known levels/],
  '[INV-23] an unknown level': [changed((c) => { c.operators[helper][grandma] = ['admin']; }), /different, known levels/],
  'a level named like an object method': [changed((c) => { c.operators[helper][grandma] = ['constructor']; }), /known levels/],
  'a target without keys': [changed((c) => { delete c.targets[grandma]; }), /the target is missing/],
  '[INV-21] level delete without a basic key': [changed((c) => { delete c.targets[grandma].basic; }), /level basic needs/],
  '[INV-21] level keys without a keys key': [changed((c) => { delete c.targets[grandma].keys; }), /level keys needs/],
  '[INV-30] a target on level credentials who is also an operator': [
    changed((c) => { c.operators[grandma] = { [uncle]: ['basic'] }; c.targets[uncle] = { basic: 'k' }; }), /cannot be an operator/],
};

for (const [name, [text, message]] of Object.entries(invalid)) {
  test(`[A02][INV-20] the gateway does not start and prints no secret: ${name}`, () => {
    assert.throws(() => parseConfig(text), (error) => {
      assert.match(error.message, message);
      assert.ok(!`${error.message} ${error.cause ?? ''}`.includes('S3CRET'), error.message);
      return true;
    });
  });
}
