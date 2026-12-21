# scripts/parity

Playwright live-run scripts: they open the prototype and the app, act on them and write what they measure.

Kept on `main` (owner 2026-12-07):

- `proto.mjs`: shared helpers (`openProto` with the owner data, `openApp`, `chromium`). Every new live run imports it.
- `smoke.mjs`, `a3-sys.mjs`: small checks built on `proto.mjs`.
- `backend/`: real-backend helpers (`seed-users.mjs`, `smoke.mjs`), see `docs/process/REAL_BACKEND.md`.

New slice / gate scripts still go in `scripts/parity/<group>/`. Their outputs go in an `out/` folder next to them;
`out/` is in `.gitignore` and is never committed.

## Archive

Every older script and output (5887 files up to group OA, 2026-12-07) lives on the branch
`archive/parity-2026-12-07`. Gate reports, inventories, wiki pages and code comments that cite
`scripts/parity/<group>/...` point there. Read one file without switching branches:

```
git show archive/parity-2026-12-07:scripts/parity/<group>/<file>
```

List a group: `git ls-tree -r --name-only archive/parity-2026-12-07 scripts/parity/<group>`.

Second archive (owner 2026-12-21): every script and brief from groups OB, LIC, AGV, UPR, CR, LT, LT5 and the gate
rounds after 2026-12-07 (162 files) lives on `archive/parity-2026-12-21`, read the same way:
`git show archive/parity-2026-12-21:scripts/parity/lt/BUILD-BRIEF.md`.
