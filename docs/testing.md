# Testing

Automated tests are part of each change. A change without its tests is not complete.

## Test business logic in context

- Each test starts from a real situation: who the operator is, who the target is, the state of the session, and the state of Immich.
  Example: "an operator with the role for user A tries to open user B".
- Name the test after the business rule, not after a function.
- Test through the HTTP interface of the gateway. Check what the user gets, **what reached Immich** and what the log contains.
- Until stage 2 adds the HTTP server, test the exported functions of `src/` instead.
- Do not test private functions, copy the implementation into the test, or mock the gateway's own modules.
  Replace only the edges: Immich (a small fake HTTP server) and the clock.
- Do not write tests that only raise coverage. If a line has no business reason, delete the line.

## Negative tests are mandatory

- Each allowed operation has at least one test for a refusal: no role, wrong target, expired session, wrong origin or invalid body.
- Each invariant has at least one test that tries to break it. Put the invariant number in the test name, for example `[INV-9]`.
- A refusal test also proves that **no request reached Immich**. A 403 status alone is not sufficient.
- Test failures of the environment too: Immich is down, sends an unexpected answer, has another version, or the HTML has changed.
- Test bypass attempts: path encoding, letter case, trailing slash, duplicate JSON keys, extra query parameters and extra headers.

## Coverage

- Minimum 90% for lines, branches and functions. The test command fails below this limit.
- Use the Node test runner with `--experimental-test-coverage` and the `--test-coverage-lines`, `--test-coverage-branches`
  and `--test-coverage-functions` limits. Do not add a coverage library.
- Do not exclude product files or add ignore comments to reach the limit.
- Coverage is a lower limit, not proof. The allowlist, roles, expiry and blocked operations need a test for each rule.
- Coverage does not include the browser script. Playwright tests must cover its behavior: bar, title, timer, "Return", navigation and failed injection.

## Test environment

- End-to-end tests use a separate Immich v4.0.0 instance with an empty database. Create synthetic data in the test.
- Never use real user data or a production instance.
- Never skip, weaken or delete a failing test to get a green result.
