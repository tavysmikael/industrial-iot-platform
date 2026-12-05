# Contributing

Open an issue describing a reproducible problem or bounded milestone. Branch
from current `main` using `feat/<issue>-name`, `fix/<issue>-name` or
`docs/<issue>-name`. Use small English Conventional Commits, truthful dates and
your configured identity. Never rewrite existing history or delete others' work.

Run the unit tests, formatting, schema checks, Compose validation and relevant
integration/build tests documented in the [runbook](docs/runbook.md). Install
pre-commit hooks. Add behavior-focused regression tests for changes to rules,
delivery or sequence semantics. Update ADRs when changing a technical decision.

Each PR describes the trigger/problem, resulting behavior, changes, executed
checks and material risks. Review your diff, scan for secrets, and merge only
after CI passes. Keep main stable. Do not upload `.env`, local firmware config,
tokens, private data, unreviewed logs or captures containing credentials.

Dependency updates keep exact pins and lockfiles. Re-run the Compose E2E after
runtime changes. Treat container and toolchain upgrades as tested changes, not
automatic production claims. Capture real UI screenshots only after running it.
