# Workflow

- Smallest amount of code. Node standard library, no runtime dependencies, one service.
- Helpers:
  - Keep every shared helper in one place: `src/helpers.mjs` for the server, one file in `public/` for the browser. Never copy a helper.
  - Before you write one, search this repository, the Node or browser standard library, and Immich v4.0.0 (`web/src/lib/utils`, `packages/sdk`).
    Prefer the Immich version, so that the behavior is the same. Name its source file in a comment.
    Immich is AGPL-3.0, and copied code keeps that license.
  - When an existing helper almost fits, add a parameter to it instead of a new helper.
- When something stays unfinished or uncertain and needs knowledge from outside (for example a translation), open a GitHub issue with the label
  `help wanted` in the same change. Do not leave it only in a comment or a document.
- Do not deploy without explicit approval from the owner.
- Everything in the repository is in English, except the translation files. Text for users is translated into all Immich languages: [i18n.md](i18n.md).
- The repository is public. Never commit real domains, user IDs, names or keys.

## Security gates before release

1. Run 3 rounds of `/security-review` and 3 rounds of `/code-review`.
2. After each round, fix the confirmed findings and rerun all tests.
3. The last round of each must have no open important finding.
4. The checks in [owasp.md](owasp.md) must pass in each round.
