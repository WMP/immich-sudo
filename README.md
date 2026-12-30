# immich-sudo

**A concept, not a product. Development is stopped.** Not affiliated with Immich. Do not use this code to protect real accounts.

The idea: a trusted family member helps a less technical person in Immich by working in their account **for a limited time**. The person gets
a notification and can end the access. The helper always sees that this is not their own account.

![Film: grandma misses three sledge photos in her album, calls her grandson, he uses sudo on her account for 30 minutes, she gets a notification, he adds the photos, and she invites him for cake](film/immich-sudo-concept.webp)

The film takes 72 seconds and has no sound ([download in full quality](film/immich-sudo-concept.mp4?raw=true)). The Immich screens are real (v4.0.0). The `sudo` button, the time dialog, the
green look and the notification are drawn for the film. They do not exist.

## Why it is stopped

The owner started this as an add-on and did not check first what Immich plugins can do. They cannot do this: in v4.0.0, a plugin is a WebAssembly step in
a workflow that reacts to asset events. It cannot add pages, roles, sign-in or access rules. The other way is a gateway in front of Immich. This
repository has its first part, but a separate gateway is a lot of security code for something that fits better in Immich itself.

So the work is published as input for a discussion with the Immich team.

## What the idea adds to plain impersonation

Impersonation was requested before: [#10543](https://github.com/immich-app/immich/discussions/10543),
[#27010](https://github.com/immich-app/immich/discussions/27010). This concept is narrower:

| Rule | Reason |
|---|---|
| Only named pairs of helper and account | An admin gets no general right to other people's photos |
| 30 minutes by default, with a limit | Access does not stay open |
| Notification at the start, with a way to end the access | The person knows and decides |
| A clear look, a name and a timer on every page | The helper does not confuse the accounts |
| No permanent deletion, passwords or API keys by default | A mistake can be undone |
| A log with the helper, the account and the reason | Later it is clear who did what |

## What is here

| Part | State |
|---|---|
| [Plan](docs/plan.md) and [invariants](docs/invariants) | Design of the gateway. Three decisions are still open, see audit 2 |
| [Facts about Immich v4.0.0](docs/immich-v4.0.0.md) | Checked on a test instance |
| [Audit 1](docs/security-audit-1.md), [audit 2](docs/security-audit-2.md), [accepted risks](docs/accepted-risks.md) | Done by AI, not by a security specialist |
| `src/`, `test/` | Access rules, sessions and configuration, with tests (`npm test`). **There is no server, so nothing can be started** |
| Sign-in, proxy, notifications, look, Kubernetes files | Not written |

## How AI was used

- An AI agent (Claude Code) wrote all code, tests, documents, the film and this README. No line of code was written by hand.
- The owner gave the goal and the rules: security first, limits of access, levels, notifications, tests with negative cases, separate audits.
  The owner decided about the risks and stopped the project.
- One AI session planned and reviewed the work, a second agent wrote most of the code, and a separate session did audit 2.
- Claims about Immich were checked in its source or on a test instance with synthetic data.
- **No review of the code by a person is recorded in this repository.** Treat the code as an illustration.

This code is not offered as a pull request. Immich [does not accept](https://github.com/immich-app/immich/blob/main/CONTRIBUTING.md#use-of-generative-ai) generated code.
