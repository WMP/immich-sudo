# Workflow

- Smallest amount of code. Node standard library, no runtime dependencies, one service.
- Do not deploy without explicit approval from the owner.
- Everything in the repository is in English, except the translation files. Text for users is translated into all Immich languages: [i18n.md](i18n.md).
- The repository is public. Never commit real domains, user IDs, names or keys.

## Security gates before release

1. Run 3 rounds of `/security-review` and 3 rounds of `/code-review`.
2. After each round, fix the confirmed findings and rerun all tests.
3. The last round of each must have no open important finding.
4. The checks in [owasp.md](owasp.md) must pass in each round.
