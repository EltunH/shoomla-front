# Shoomla frontend - project instructions

Orchard / planting farm-management SPA (MVP: bag/ekin only). Full brief: `SHOOMLA_FRONTEND_PROMPT.md` (wins on
conflicts). Team rules: `CONTRIBUTING.md`. Architecture: `docs/ARCHITECTURE.md`.

## Commands

| Task                   | Command                                                         | Notes                                                                                                                                                                                                                                               |
| ---------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Install                | `npm install`                                                   | Node >= 22.12                                                                                                                                                                                                                                       |
| Dev server             | `npm run dev`                                                   | http://localhost:5180 on the real local backend (owner Q753, 2026-12-24); start the API and the database first: `docs/process/REAL_BACKEND.md`; opens Chrome (`--open`)                                                                             |
| Dev server, demo data  | `npm run dev:mock`                                              | http://localhost:5173, MSW mock backend (`.env.development`), no backend needed; opens Chrome                                                                                                                                                       |
| Dev server (Claude)    | `npx vite` / `npx vite --mode backend --port 5180 --strictPort` | the same two servers, no browser tab: Claude and its agents never run `npm run dev` (owner 2026-11-16, RAM)                                                                                                                                         |
| Typecheck              | `npm run typecheck`                                             | tsrs, app + node tsconfigs; `typecheck:tsc` = TypeScript 6 cross-check                                                                                                                                                                              |
| Lint                   | `npm run lint`                                                  | Oxlint + tsrs-lint, zero warnings, boundaries (ESLint removed, T9 2026-11-11)                                                                                                                                                                       |
| Unit/integration tests | `npm run test`                                                  | Vitest + RTL + MSW (node)                                                                                                                                                                                                                           |
| i18n key parity        | `npm run i18n:check`                                            | az is the source locale                                                                                                                                                                                                                             |
| Build                  | `npm run build`                                                 | output `dist/`                                                                                                                                                                                                                                      |
| Fast gate              | `npm run verify:fast`                                           | typecheck + lint + toolchain:check + i18n + guards + build + bundle:check (pre-commit)                                                                                                                                                              |
| Full gate              | `npm run verify`                                                | verify:fast + all tests (pre-push hook with e2e, ADR 0008)                                                                                                                                                                                          |
| Real backend (local)   | `npx vite --mode backend --port 5180 --strictPort`              | API on :5000 + DB on :5433 first; start / stop / reset / seed users / known failures: `docs/process/REAL_BACKEND.md`                                                                                                                                |
| E2E                    | `npm run e2e`                                                   | Playwright on the dev server; first run: `npx playwright install chromium`                                                                                                                                                                          |
| E2E, real backend      | `npm run e2e:backend`                                           | chains across modules, roles, sessions, platform on the API of :5000; other app port by `SHOOMLA_APP`                                                                                                                                               |
| Docker / public link   | `docker build -t shoomla-front .`                               | `docs/process/DEPLOY.md`: image, Coolify, Cloudflare tunnel. When the owner asks for a tunnel link: always the built app (container on 8080), never the dev server; check it with `scripts/tunnel-check.mjs`, then send the link (owner 2026-12-22) |

Demo logins (mock only): `sahib@` (Owner), `muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@`, `yeni@` (Owner of the
empty orchard «Test Bağı»), `sezon@` (Owner of «Sezon Bağı» 38 kvartals and «Böyük Bağ» 43 parsels, land list paging), `sezonbaxis@` (Viewer of the same two), `teskilat@` (Owner with «Bütün bağlar» over the same two), `bos@` (Owner with «Bütün bağlar» over the empty «Test Bağı») + `shoomla.az`,
password `demo1234`. The session survives a reload through the (mock) httpOnly refresh cookie (ADR 0004).

## Sources of truth (read-only, never edit)

Owner 2026-10-29: a read-only text copy of the design export lives in `sources/` (prototype html, `Super Admin.dc.html` + `support.js`, and
every `.md` / `.csv` of `wiki`, `hesabat`, `uploads`, `import-sablonlar`; no images), so cloud sessions can read it.
Any path below or in older docs written as `C:\Users\user\Desktop\Layihə analizi və hesabat\X` (or `...\X`) is
`sources/X` in the repo. Never edit `sources/`; when the owner updates the export, re-copy it the same way (local
machine only). Serve the prototype for parity checks from `sources/` (`python -I -m http.server 8090 --bind
127.0.0.1 --directory sources`).

- Design export: `C:\Users\user\Desktop\Layihə analizi və hesabat\` - canonical prototype `agri FMS.dc.html`
  (spec, not source code). Its own `CLAUDE.md` is about the prototype and does not apply here.
- Product wiki: `...\Layihə analizi və hesabat\wiki\` (business rules, `Backend Handoff.md`, Regression Checklist).
- Backend vault: `...\Layihə analizi və hesabat\uploads\agri\` (`CONVENTIONS.md`, `texniki-hesabat\03-modullar\`).
- Gap report: `...\Layihə analizi və hesabat\hesabat\Backend vault analizi - *.md`.
- Prototype extracts already made for this repo: `docs/design/TOKENS.md`, `PATTERNS.md`, `REGISTRY_SPEC.md`.
- Frontend wiki (Obsidian vault, maintained by Claude): `wiki/` in this repo (moved in 2026-10-29 with its history;
  open `wiki/` as the vault in Obsidian; schema in its `CLAUDE.md`). The old folder
  `C:\Users\user\Documents\Obsidian\Shoomla Front Obsidian\` is retired.

## Non-negotiables

- The backend calculates everything (balances, totals, rules R-01..R-36). The frontend only formats. A missing
  value goes to `docs/API_NEEDS.md`, never into a frontend formula.
- Frontend logic first (owner 2026-11-30): a sound frontend feature or rule that the backend lacks (archive reason,
  «beh» on a credit purchase, tara deposit) stays in the frontend; write what the backend must add or change in
  `docs/backend/w9/BACKEND_REQUESTS.md`. Never hide it, make it «tezliklə» or reshape it to fit today's backend. A
  loss (itki) always needs a reason.
- API shapes live in each feature's `schemas.ts` (Zod) until `openapi.json` is available; then codegen replaces them.
- Every UI string in both `az.json` and `en.json`; run `npm run i18n:check`.
- RTL-ready (owner 2026-11-04, Arabic market later): logical Tailwind utilities only (`ms/me`, `ps/pe`, `start-/end-`,
  `border-s/e`, `rounded-s/e`, `text-start/end`); a physical one only behind `rtl:` / `ltr:`. `npm run guards`
  (`scripts/check-rtl.mjs`) fails otherwise. `<html dir>` follows `i18n.dir()`; details in `src/app/styles.css` (`--flip`).
- Conventional Commits. The husky pre-commit hook runs `verify:fast` and the staged test files on every commit that
  stages code; the pre-push hook runs the full `npm run verify` and `npm run e2e` when a push carries code (owner
  2026-11-10, ADR 0008; was the full verify in the pre-commit hook, 2026-11-03). Never bypass a hook (`--no-verify`). A phase is done only
  after a full local `npm run verify` and `npm run e2e` (the pre-push hook of the slice's push). `bundle-budget.json`
  limits are raised only in their own commit.
- **Slice run order** (owner 2026-11-11, after B11d1 took 3 h 17 min; replaces «e2e before every gate round» of 2026-11-08): (1) no manual `npm run verify` before a commit: the hooks run it (pre-commit `verify:fast` + staged tests, pre-push the full `verify` + `e2e`); run only the slice's own test files by hand; (2) one push per slice: build, round 1 fixes and closeout are commits, pushed once at the end (the pre-push hook is the full verify + e2e of the slice), then the wiki ingest as a docs-only push; `npm run e2e` by hand once, before gate round 1; (3) while a gate agent runs, do the work that does not touch `src/`: wiki ingest draft, `progress.md`, the next slice's inventory draft and prototype live run; (4) the round 2 brief names only the round 1 fixes and the controls that read the changed data or helper (PARITY_GATE «Round limit» 2).

- **Group run order** (owner 2026-11-14, a trial on B14d + B15a .. B15d; the owner chose it after a session's time was measured: one gate round is about 20 min, the slice's own tests seconds to minutes): (1) inventories and the prototype live runs of every slice of the group first; (2) then ONE question file for the owner, `docs/questions/<group>.md`: each question with its context, the prototype fact with P:line, the choices, the default and an empty «Cavab:» line; the builder waits for the answers here and nowhere else; (3) then the slices are built one after another without waiting for approval between them; per slice the behaviour table, tests seen red first, the own live run at 1280 / 390 and its commit stay as they are; (4) ONE parity gate for the whole group at the end (every inventory of the group in one brief, still at most two rounds, then the closeout), one `npm run e2e` by hand before its round 1, one push, one wiki ingest, one report to the owner; (5) the builder measures the wall time of the gate rounds and reports it; if the group gate needs more than two rounds, the next group goes back to a gate per slice. A question that only appears while building is filed in `MORNING_QUESTIONS.md` with its default, as before.
- **Token budget** (owner 2026-12-10, after 31 % of the weekly limit went in one evening; overrides the gate and
  agent rules above where they differ): (1) gate round 2 only when round 1 found a bug or risk, and then
  `worker-medium`; a round 1 with nits only goes straight to the closeout (fix + test); (2) every agent brief caps the
  agent at ~60 tool calls: split the work smaller, an agent near the cap commits what is green and hands back the rest;
  (3) builders run as `worker-medium`; `worker-deep` only for money, auth or permission logic; (4) agents never read a
  full vitest / e2e / hook output into context: write it whole to a file and read only the summary and failure lines
  (`grep -E "Test Files|Tests |FAIL|failed|Error"`); (5) one gate per slice group (group run order), never per slice.
- **Context at about 50 %** (owner 2026-11-14): do not stop mid-step. Bring the work to the nearest clean point (no half-made fix, no uncommitted code, no gate left running or unanswered), then sync everything (commits, push, `progress.md` «RESUME HERE», wiki «Resume here») and give the owner the next session's prompt in the fixed form. The builder has no exact gauge of the context: it judges at every slice boundary and stops early when in doubt.

## Definition of done for a phase (owner 2026-11-03, after `docs/AUDIT_2026-11-03.md`)

The audit found 241 differences, 226 of them already in the prototype the code was built from: features cut silently
or as «tezliklə» without an owner answer, prototype lines misread, «matches» written to the wiki unchecked. Rules alone
had not stopped it, so a phase is done only when all of this holds:

0. **Behaviour table and tests first** (owner 2026-11-04, `docs/process/INVENTORY.md` «Behaviour table»): small
   slices (one screen section, ~15-20 rows); every interactive row gets an input → prototype result table from the
   prototype source line, confirmed live; tests from that table seen red before the code; the builder's own live run
   of the table with `scripts/parity/` before the gate, and a green `npm run e2e` before round 1 (`verify` does not run it; on
   2026-11-08 three e2e specs had gone stale unseen for a day after seed and text changes). Never fix a gate finding without its red/green test and a
   re-run of that control's table.
   0b. **Logic maps first** (owner 2026-11-05 / 2026-11-06): a screen is built only from its map
   `wiki/prototype/<Area> Logic.md`; every map of the remaining screens is written before any further slice
   (`task_plan.md` Phase M). A slice never re-reads prototype code; the live check stays.
1. **Inventory first** (`docs/process/INVENTORY.md`): before code, one inventory per screen, built from the live
   prototype with the owner's data (`scripts/parity/proto.mjs`, `SHOOMLA_OWNER_DATA`), every element with its P:line.
2. **No silent cut**: each row ends `built` / `coming-soon` (AN-n) / `api-need` (AN-n) / `deferred` (owner Q-n) /
   `n-a`. Leaving a prototype feature out on your own call is not allowed: ask the owner first. A new `<ComingSoon`
   needs an AN-n / Q-n comment (`npm run guards`).
3. **Parity gate** (`docs/process/PARITY_GATE.md`): a fresh agent, without your summary, checks the inventory and the
   app live at 1280 / 390 and writes `docs/inventory/gates/<name>.md`; the inventory is `complete` only with
   `Result: pass`. `npm run guards` fails otherwise, and with it `verify` and the commit. Owner 2026-11-04: at most
   two rounds (full pass, then re-check); after round 2 the builder closes what is left with fix + test in
   `<name>.closeout.md` (`Result: closed`). Run the edge set yourself before round 1. Drafts of the next phase go in
   `docs/inventory/drafts/`. Owner 2026-11-05 («6 raund gate lazım deyil»): inside those two rounds every bug must
   be found and fixed; round 1 finds, round 2 confirms. Before round 1 inventory every prototype element of the range,
   and after each fix re-check every control that reads the changed data (A3-PLL round 2 bugs came from that).
   Prototype, code, design and data are all in the repo and `SHOOMLA_OWNER_DATA`: no error is excused by missing input.
4. **No claim without evidence**: never write or say what the prototype has or lacks («no demo lots», «parity
   equal») without having opened it in that state; cite P:line and the measurement, or write «not verified».
5. **States reachable**: when the app cannot reach a prototype state (no lots, no sales, «Bütün bağlar»), extend the
   MSW seed so it can, then compare.

## Cloud sessions (claude.ai/code)

The owner's user-level rules (`~/.claude/CLAUDE.md`) and Claude's memory files exist only on the local PC. In a cloud
session read `wiki/overview/Working Rules.md` first and follow it as those rules: reply in Azerbaijani, no emoji,
confidence tags, act-or-ask, verify before claiming. Work on the session branch, push it and open a PR to `main`.
Start with `npm ci`. Prototype icons (unpkg.com) and `npx playwright install chromium` need the environment network
set to Custom with those hosts; without it, skip parity / e2e and say so.

## Planning files

`task_plan.md` (phases), `progress.md` (results, "RESUME HERE"), `findings.md` (decisions), `MORNING_QUESTIONS.md`
(open questions for the owner).

Wiki ingest is part of every finished phase (same session, right after the commit): module page, Module Status, API
Needs, `log.md`, and the «Resume here» section of the wiki `index.md`. A session started with only the wiki path
begins at that section.

Remote (owner 2026-10-29, private on GitHub `EltunH`): `origin` = `https://github.com/EltunH/shoomla-front`. Code and
wiki (`wiki/`) live in one repo so a cloud session (claude.ai/code) can work with the local machine off. After every
phase: commit the code, then the wiki ingest as its own commit, and `git push`. Never force-push. The old wiki repo
`shoomla-front-wiki` is no longer written to.
