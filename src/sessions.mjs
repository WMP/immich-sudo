// Logins and sudo sessions, in memory only: a restart ends everything.
import { randomBytes, randomUUID } from 'node:crypto';
import { LEVELS, Refused } from './policy.mjs';

const MINUTE = 60_000;
const DURATIONS = [30, 60, 120, 240];

const newToken = () => randomBytes(32).toString('base64url');

export function createSessions(config) {
  const logins = new Map(); // token -> { operator, expires }
  const tokens = new Map(); // token -> session
  const states = new Map(); // session -> what the holder of the session must not change

  const mayUse = (operator, target, level) => Object.hasOwn(config.operators, operator)
    && Object.hasOwn(config.operators[operator], target)
    && config.operators[operator][target].includes(level);

  function getLogin(token) {
    const login = logins.get(token);
    return login && Date.now() < login.expires ? login.operator : undefined;
  }

  function end(session, why) {
    const state = states.get(session);
    if (!state) return;
    clearTimeout(state.timer);
    states.delete(session);
    tokens.delete(state.token);
    session.status = 'ended';
    session.endedBecause = why;
    state.abort.abort();
  }

  // The clock decides, not the timer: a late timer must not keep a session alive [INV-8].
  function live(session) {
    if (Date.now() >= states.get(session)?.deadline) end(session, 'expired');
    return states.get(session);
  }

  function schedule(session, deadline) {
    const state = states.get(session);
    clearTimeout(state.timer);
    state.deadline = deadline;
    state.timer = setTimeout(() => end(session, 'expired'), deadline - Date.now());
    state.timer.unref();
  }

  const get = (token) => {
    const session = tokens.get(token);
    return session && live(session) ? session : undefined;
  };

  return {
    login(operator) {
      const { id, name, email } = operator ?? {};
      if (typeof id !== 'string' || !Object.hasOwn(config.operators, id)) throw new Refused('this account has no sudo role');
      const token = newToken();
      logins.set(token, { operator: Object.freeze({ id, name, email }), expires: Date.now() + 10 * MINUTE });
      setTimeout(() => logins.delete(token), 10 * MINUTE).unref();
      return token;
    },

    getLogin,
    get,
    end,

    getActive(token) {
      const session = get(token);
      return session?.status === 'active' ? session : undefined;
    },

    // Synchronous, so one login cannot start two sessions [INV-7].
    request(loginToken, { target, level, reason, minutes } = {}) {
      const operator = getLogin(loginToken);
      if (!operator) throw new Refused('log in again');
      if (typeof target !== 'string' || !mayUse(operator.id, target, level)) throw new Refused('no role for this person and level');
      const text = typeof reason === 'string' ? reason.trim() : '';
      // Line breaks could forge lines in the log or in messages.
      if (text.length < 10 || text.length > 200 || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(text)) {
        throw new Refused('the reason must have 10 to 200 characters on one line');
      }
      if (!DURATIONS.includes(minutes) || minutes > LEVELS[level].maxMinutes) throw new Refused('this duration is not allowed');
      logins.delete(loginToken);

      const token = newToken();
      const abort = new AbortController();
      const session = { id: randomUUID(), operator, target, level, reason: text, minutes, signal: abort.signal, status: 'pending' };
      for (const name of ['id', 'operator', 'target', 'level', 'reason', 'minutes', 'signal']) {
        Object.defineProperty(session, name, { writable: false, configurable: false });
      }
      tokens.set(token, session);
      states.set(session, { token, abort });
      schedule(session, Date.now() + 10 * MINUTE);
      return { token, session };
    },

    open(session) {
      const state = live(session);
      if (!state || session.status !== 'pending') throw new Refused('this request cannot be opened');
      // One level at a time for the same person [INV-23].
      for (const other of states.keys()) {
        if (other.status === 'active' && other.operator.id === session.operator.id && other.target === session.target) end(other, 'replaced');
      }
      const now = Date.now();
      state.latestEnd = now + LEVELS[session.level].maxMinutes * MINUTE;
      session.status = 'active';
      session.endsAt = now + session.minutes * MINUTE;
      session.latestEnd = state.latestEnd;
      schedule(session, session.endsAt);
    },

    async extend(session, confirm) {
      const state = live(session);
      if (!state || session.status !== 'active') throw new Refused('the session is not active');
      if (state.extending) throw new Refused('an extension is already in progress');
      if (!mayUse(session.operator.id, session.target, session.level)) throw new Refused('no role for this person and level');
      const newEnd = Math.min(state.deadline + 30 * MINUTE, state.latestEnd);
      if (newEnd <= state.deadline) throw new Refused('the session is at its time limit');
      state.extending = true;
      try {
        await confirm(newEnd);
      } finally {
        state.extending = false;
      }
      if (!live(session)) throw new Refused('the session ended before the extension');
      session.endsAt = newEnd;
      schedule(session, newEnd);
    },
  };
}
