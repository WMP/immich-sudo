// Messages name the field and the rule, never a value or an unknown name: either can be a secret [INV-20].
import { readFileSync } from 'node:fs';
import { isObject, isUuid } from './helpers.mjs';
import { KEY_TYPE, LEVELS } from './policy.mjs';

function check(condition, message) {
  if (!condition) throw new Error(`config: ${message}`);
}

function object(value, path, fields) {
  check(isObject(value), `${path} must be an object`);
  if (fields) check(Object.keys(value).every((name) => fields.includes(name)), `${path} has an unknown field`);
  return value;
}

function uuidEntries(value, path) {
  const entries = Object.entries(object(value, path));
  check(entries.every(([id]) => isUuid(id)), `${path}: every field name must be a lowercase UUID`);
  return entries;
}

function url(value, path) {
  check(typeof value === 'string' && URL.canParse(value), `${path} must be a URL`);
  const parsed = new URL(value);
  check(parsed.protocol === 'http:' || parsed.protocol === 'https:', `${path} must use http or https`);
  check(!parsed.username && !parsed.password && !value.includes('?') && !value.includes('#'),
    `${path} must not have credentials, a query or a fragment`);
  return parsed;
}

export function parseConfig(text) {
  let config;
  try {
    config = JSON.parse(text);
  } catch {
    // The parser message quotes the file, possibly a key.
    throw new Error('config: invalid JSON');
  }
  object(config, 'the file', ['publicOrigin', 'immichUrl', 'notifyKey', 'requireConsent', 'language', 'apprise', 'operators', 'targets']);

  const origin = url(config.publicOrigin, 'publicOrigin');
  check(config.publicOrigin === origin.origin, 'publicOrigin must be an origin only, without a path or a trailing slash');
  check(origin.protocol === 'https:' || origin.hostname === 'localhost', 'publicOrigin must use https (http only for localhost)');
  check(url(config.immichUrl, 'immichUrl').pathname === '/', 'immichUrl must not have a path');

  const keys = new Set();
  const key = (value, path) => {
    check(typeof value === 'string' && /^\S+$/.test(value), `${path} must be a non-empty string without spaces`);
    check(!keys.has(value), `${path} repeats another key; every key must be different`);
    keys.add(value);
  };
  key(config.notifyKey, 'notifyKey');

  if (!Object.hasOwn(config, 'requireConsent')) config.requireConsent = true;
  check(typeof config.requireConsent === 'boolean', 'requireConsent must be true or false');

  // Language of the notifications. It will name a translation file, so no path characters.
  if (!Object.hasOwn(config, 'language')) config.language = 'en';
  check(typeof config.language === 'string' && /^[a-z]{2,3}(_[A-Za-z]{2,4})?$/.test(config.language),
    'language must be a language code such as en or zh_Hant');

  const apprise = object(config.apprise, 'apprise', ['url', 'configId', 'username', 'password']);
  url(apprise.url, 'apprise.url');
  for (const name of ['configId', 'username', 'password']) {
    if (!Object.hasOwn(apprise, name)) apprise[name] = '';
    check(typeof apprise[name] === 'string', `apprise.${name} must be a string`);
  }

  for (const [target, entry] of uuidEntries(config.targets, 'targets')) {
    object(entry, `targets.${target}`, Object.values(KEY_TYPE));
    for (const [type, value] of Object.entries(entry)) key(value, `targets.${target}.${type}`);
  }

  const operators = uuidEntries(config.operators, 'operators');
  check(operators.length > 0, 'operators must have at least one operator');
  for (const [operator, roles] of operators) {
    for (const [target, levels] of uuidEntries(roles, `operators.${operator}`)) {
      const path = `operators.${operator}.${target}`;
      check(target !== operator, `${path}: operator and target must differ`);
      check(Array.isArray(levels) && levels.length > 0 && new Set(levels).size === levels.length
        && levels.every((level) => Object.keys(LEVELS).includes(level)), `${path} must be a list of different, known levels`);
      check(Object.hasOwn(config.targets, target), `${path}: the target is missing in targets`);
      for (const level of levels) {
        check(Object.hasOwn(config.targets[target], KEY_TYPE[level]),
          `${path}: level ${level} needs targets.${target}.${KEY_TYPE[level]}`);
      }
      // Taking over that account would also open the accounts it helps [INV-30].
      check(!levels.includes('credentials') || !Object.hasOwn(config.operators, target),
        `${path}: a target with level credentials cannot be an operator`);
    }
  }
  return freeze(config);
}

function freeze(value) {
  if (value !== null && typeof value === 'object') Object.values(value).forEach(freeze);
  return Object.freeze(value);
}

export const loadConfig = (path) => parseConfig(readFileSync(path, 'utf8'));
