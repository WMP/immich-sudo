# OWASP checks

References: OWASP Top 10:2025, OWASP API Security Top 10:2023, OWASP ASVS 5.0.0. The goal is ASVS level 2 for the chapters that apply.

## Automated checks

| Check | When | Fails on |
|---|---|---|
| Tests tagged with the OWASP number, for example `[A01]` | Every change | Any failure |
| OWASP ZAP baseline scan (passive) of the login, consent and sudo pages | Every change | Medium or high finding |
| OWASP ZAP active scan, without login and inside a `basic` session | Before each security gate | Medium or high finding |
| Image, dependency and secret scan | Every change | High or critical finding |

- Run ZAP only against the local test instance with an empty database. Never against production or the owner's environment.
- Record a false positive in the ZAP rules file with a reason. Do not disable a rule without one.
- ZAP does not find errors in roles, levels or consent. The negative tests cover those.
- Before release, record the ASVS result: requirement, applies or not, evidence (test name or document).

## OWASP Top 10:2025

| Risk | Rule | Required tests |
|---|---|---|
| A01 Broken Access Control | INV-3, 6, 9-12, 23-25, 37, 38, 40 | Each operation on each wrong level, wrong target, revoked role, after revocation |
| A02 Security Misconfiguration | INV-2, 15, 16, 21 | Each invalid configuration stops the start, security headers on each response |
| A03 Software Supply Chain Failures | No runtime dependencies, images pinned by digest | Image and secret scan |
| A04 Cryptographic Failures | INV-13, 20, 35 | Cookie flags, token length, only the token hash in memory |
| A05 Injection | INV-4, 19, 24 | HTML in names and reasons, encoded paths, duplicate JSON keys, line breaks in the log |
| A06 Insecure Design | Plan, audits, [accepted risks](accepted-risks.md) | Limits, consent, 24-hour block |
| A07 Authentication Failures | INV-5, 7, 13, 29 | Guessing limit, session fixation, login CSRF, second use of a login |
| A08 Software or Data Integrity Failures | INV-17, 24 | Changed HTML, wrong Immich version |
| A09 Security Logging and Alerting Failures | INV-22, 26, 33 | Complete log fields, no secrets, refused actions are logged |
| A10 Mishandling of Exceptional Conditions | INV-2, 8, 26 | Immich or Apprise down, timeouts, broken answers: always a refusal |

## OWASP API Security Top 10:2023, additional points

| Risk | Rule |
|---|---|
| API3 Broken Object Property Level Authorization | INV-24 (request fields), INV-39 (response fields) |
| API4 Unrestricted Resource Consumption | Limits for body size, connections, logins and consent requests |
| API6 Unrestricted Access to Sensitive Business Flows | INV-26, 38 |
| API7 Server Side Request Forgery | The gateway connects only to the configured Immich and Apprise addresses and follows no redirects |
| API9 Improper Inventory Management | INV-3: the allowlist is the inventory |
| API10 Unsafe Consumption of APIs | INV-2: check each answer of Immich and Apprise |
