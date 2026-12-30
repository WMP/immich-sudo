import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { Refused } from '../src/policy.mjs';
import { createSessions } from '../src/sessions.mjs';

const MIN = 60_000;
const grandma = '22222222-2222-4222-8222-222222222222';
const stranger = '66666666-6666-4666-8666-666666666666';
const helper = { id: '11111111-1111-4111-8111-111111111111', name: 'Helper', email: 'helper@example.com' };
const admin = { id: '77777777-7777-4777-8777-777777777777', name: 'Admin', email: 'admin@example.com' };
const reason = 'Cleaning up duplicate photos';
const ask = { target: grandma, level: 'basic', reason, minutes: 30 };

let config;
let sessions;
let clock;

beforeEach((t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000_000 });
  clock = t.mock.timers;
  config = {
    operators: {
      [helper.id]: { [grandma]: ['basic', 'delete', 'credentials', 'keys'] },
      [admin.id]: { [stranger]: ['basic'] },
    },
  };
  sessions = createSessions(config);
});

const request = (change) => sessions.request(sessions.login(helper), { ...ask, ...change });
const opened = (change) => {
  const made = request(change);
  sessions.open(made.session);
  return made;
};
const approve = async () => {};

test('[A07][INV-5] the helper logs in, asks for grandma and works until the end time', () => {
  const login = sessions.login(helper);
  assert.deepEqual({ ...sessions.getLogin(login) }, helper);
  const { token, session } = sessions.request(login, { ...ask, reason: `  ${reason}  ` });
  assert.equal(session.status, 'pending');
  assert.equal(session.reason, reason);
  assert.equal(sessions.get(token), session);
  assert.equal(sessions.getActive(token), undefined, 'not before the session is opened');
  sessions.open(session);
  assert.equal(sessions.getActive(token), session);
  assert.equal(session.endsAt, Date.now() + 30 * MIN);
  assert.equal(session.latestEnd, Date.now() + 240 * MIN);
});

test('[A04][INV-7] tokens are long, random and never reused between login and session', () => {
  const login = sessions.login(helper);
  const { token, session } = sessions.request(login, ask);
  assert.match(login, /^[A-Za-z0-9_-]{43}$/);
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(token, login);
  assert.notEqual(token, session.id);
  assert.equal(sessions.get(login), undefined);
  assert.equal(sessions.getLogin(token), undefined);
});

test('[A01][INV-5] somebody without a sudo role cannot log in', () => {
  for (const operator of [{ id: stranger }, { id: '__proto__' }, { id: 'constructor' }, { id: [helper.id] }, {}, undefined]) {
    assert.throws(() => sessions.login(operator), Refused);
  }
});

test('[A07] a login is valid for 10 minutes', () => {
  const login = sessions.login(helper);
  clock.tick(10 * MIN - 1);
  assert.ok(sessions.getLogin(login));
  clock.tick(1);
  assert.equal(sessions.getLogin(login), undefined);
  assert.throws(() => sessions.request(login, ask), Refused);
  assert.throws(() => sessions.request('guessed', ask), Refused);
});

test('[A07] a late timer does not keep a login alive', (t) => {
  const login = sessions.login(helper);
  const later = Date.now() + 10 * MIN;
  t.mock.method(Date, 'now', () => later);
  assert.equal(sessions.getLogin(login), undefined);
});

test('[A07][INV-7] one login starts only one session', () => {
  const login = sessions.login(helper);
  sessions.request(login, ask);
  assert.equal(sessions.getLogin(login), undefined);
  assert.throws(() => sessions.request(login, ask), Refused);
});

const badRequests = {
  '[INV-6] a person without a role for the helper': { target: stranger },
  '[INV-6] the own account': { target: helper.id },
  '[INV-6] a __proto__ target': { target: '__proto__' },
  '[INV-6] a constructor target': { target: 'constructor' },
  '[INV-6] a target that is not text': { target: [grandma] },
  '[INV-6] an unknown level': { level: 'admin' },
  '[INV-6] a level named like an object method': { level: 'toString' },
  '[INV-7] no reason': { reason: undefined },
  '[INV-7] a reason of spaces': { reason: ' '.repeat(20) },
  '[INV-7] a short reason': { reason: 'too short' },
  '[INV-7] a long reason': { reason: 'a'.repeat(201) },
  '[A05] a reason with a new line': { reason: 'help with photos\nfake log line' },
  '[A05] a reason with a line separator': { reason: 'help with photos\u2028fake log line' },
  '[A06] 45 minutes': { minutes: 45 },
  '[A06] minutes as text': { minutes: '30' },
  '[A06] 240 minutes on level keys': { level: 'keys', minutes: 240 },
  '[A06] 120 minutes on level credentials': { level: 'credentials', minutes: 120 },
};

for (const [name, change] of Object.entries(badRequests)) {
  test(`[A01] a request is refused and the login stays usable: ${name}`, () => {
    const login = sessions.login(helper);
    assert.throws(() => sessions.request(login, { ...ask, ...change }), Refused);
    assert.ok(sessions.request(login, ask).session);
  });
}

test('[A01] a request without any choice is refused', () => {
  assert.throws(() => sessions.request(sessions.login(helper)), Refused);
});

test('[A01][INV-6] one helper cannot use the role of another', () => {
  const login = sessions.login(admin);
  assert.throws(() => sessions.request(login, ask), Refused);
});

test('[A06][INV-38] a request that nobody approves expires after 10 minutes', () => {
  const { token, session } = request();
  clock.tick(10 * MIN);
  assert.equal(session.status, 'ended');
  assert.equal(session.endedBecause, 'expired');
  assert.equal(sessions.get(token), undefined);
  assert.throws(() => sessions.open(session), Refused);
});

test('[A01][INV-8] a session cannot be opened twice, after its end or when it was never requested', () => {
  const { token, session } = opened();
  clock.tick(MIN);
  assert.throws(() => sessions.open(session), Refused);
  assert.equal(session.endsAt, Date.now() + 29 * MIN);
  sessions.end(session, 'revoked');
  assert.throws(() => sessions.open(session), Refused);
  assert.throws(() => sessions.open({ status: 'pending', minutes: 30, level: 'basic' }), Refused);
  assert.equal(sessions.getActive(token), undefined);
});

test('[A01][INV-8] at the end time the session ends and open responses are aborted', () => {
  const { token, session } = opened();
  let abortedAt;
  session.signal.addEventListener('abort', () => { abortedAt = Date.now(); });
  const { endsAt } = session;
  clock.tick(30 * MIN - 1);
  assert.equal(sessions.getActive(token), session);
  clock.tick(1);
  assert.equal(abortedAt, endsAt);
  assert.equal(sessions.getActive(token), undefined);
  assert.equal(session.status, 'ended');
});

test('[A01][INV-8] a late timer does not keep a session alive', (t) => {
  const { token, session } = opened();
  t.mock.method(Date, 'now', () => session.endsAt);
  assert.equal(sessions.getActive(token), undefined);
  assert.ok(session.signal.aborted);
});

test('[A01][INV-23] a helper has only one level at a time for the same person', () => {
  const first = opened({ level: 'delete' });
  config.operators[helper.id][stranger] = ['basic'];
  config.operators[admin.id][grandma] = ['basic'];
  const otherPerson = opened({ target: stranger });
  const otherHelper = sessions.request(sessions.login(admin), ask);
  sessions.open(otherHelper.session);
  const second = request({ level: 'keys' });
  assert.equal(sessions.getActive(first.token), first.session, 'a request alone changes nothing');
  sessions.open(second.session);
  assert.equal(sessions.getActive(first.token), undefined);
  assert.equal(first.session.endedBecause, 'replaced');
  assert.ok(first.session.signal.aborted);
  assert.equal(sessions.getActive(second.token), second.session);
  assert.ok(sessions.getActive(otherPerson.token), 'the session for another person stays');
  assert.ok(sessions.getActive(otherHelper.token), 'the session of another helper stays');
});

test('[INV-37] ending a session is immediate and can be repeated safely', () => {
  const { token, session } = opened();
  let aborts = 0;
  session.signal.addEventListener('abort', () => { aborts += 1; });
  sessions.end(session, 'revoked');
  sessions.end(session, 'returned');
  sessions.end({}, 'forged');
  assert.equal(session.endedBecause, 'revoked');
  assert.equal(aborts, 1);
  assert.equal(sessions.get(token), undefined);
});

test('[A01][INV-7] whoever holds the session cannot change who, whom, what or why', () => {
  const { session } = opened();
  for (const [name, value] of Object.entries({
    id: 'x', operator: admin, target: stranger, level: 'delete', reason: 'other', minutes: 240, signal: null,
  })) {
    assert.throws(() => { session[name] = value; }, TypeError, name);
    assert.throws(() => Object.defineProperty(session, name, { value }), TypeError, name);
    assert.throws(() => { delete session[name]; }, TypeError, name);
  }
  assert.throws(() => { session.operator.email = 'other@example.com'; }, TypeError);
});

test('[INV-7] a changed end time on the object does not make the session longer', async () => {
  const { token, session } = opened();
  session.endsAt += 999 * MIN;
  session.latestEnd += 999 * MIN;
  clock.tick(30 * MIN);
  assert.equal(sessions.getActive(token), undefined);
});

test('[INV-7][A06] the helper extends by 30 minutes up to the limit of the level and not further', async () => {
  const { token, session } = opened({ level: 'keys' });
  const start = Date.now();
  const asked = [];
  await sessions.extend(session, async (end) => { asked.push(end); });
  assert.deepEqual(asked, [start + 60 * MIN]);
  assert.equal(session.endsAt, start + 60 * MIN);
  await assert.rejects(sessions.extend(session, approve), Refused);
  clock.tick(60 * MIN - 1);
  assert.equal(sessions.getActive(token), session);
  clock.tick(1);
  assert.equal(sessions.getActive(token), undefined);
});

test('[INV-7] the last extension is cut at the maximum total time', async () => {
  const { session } = opened({ level: 'delete', minutes: 60 });
  const start = Date.now();
  await sessions.extend(session, approve);
  await sessions.extend(session, approve);
  assert.equal(session.endsAt, start + 120 * MIN);
  await assert.rejects(sessions.extend(session, approve), /time limit/);
});

test('[INV-7] two extensions at the same time add only 30 minutes', async () => {
  const { session } = opened();
  const start = Date.now();
  let release;
  const first = sessions.extend(session, () => new Promise((resolve) => { release = resolve; }));
  await assert.rejects(sessions.extend(session, approve), /already in progress/);
  release();
  await first;
  assert.equal(session.endsAt, start + 60 * MIN);
});

test('[INV-8] an approval that arrives after the end time does not revive the session', async () => {
  const { token, session } = opened();
  await assert.rejects(sessions.extend(session, async () => { clock.tick(30 * MIN); }), Refused);
  assert.equal(sessions.getActive(token), undefined);
  assert.equal(session.status, 'ended');
});

test('[INV-37] an approval that arrives after a revocation does not revive the session', async () => {
  const { token, session } = opened();
  await assert.rejects(sessions.extend(session, async () => sessions.end(session, 'revoked')), Refused);
  assert.equal(sessions.getActive(token), undefined);
  assert.equal(session.endedBecause, 'revoked');
});

test('[A10][INV-26] when the notification fails, the end time stays and a later extension works', async () => {
  const { session } = opened();
  const end = session.endsAt;
  await assert.rejects(sessions.extend(session, async () => { throw new Error('Apprise is down'); }), /Apprise is down/);
  assert.equal(session.endsAt, end);
  await sessions.extend(session, approve);
  assert.equal(session.endsAt, end + 30 * MIN);
});

test('[A01][INV-6] no extension without a session that is active and a role that still exists', async () => {
  const pending = request();
  await assert.rejects(sessions.extend(pending.session, approve), /not active/);
  await assert.rejects(sessions.extend({ status: 'active' }, approve), /not active/);
  const { session } = opened();
  config.operators[helper.id][grandma] = ['delete'];
  await assert.rejects(sessions.extend(session, () => assert.fail('the target must not be asked')), /no role/);
});
