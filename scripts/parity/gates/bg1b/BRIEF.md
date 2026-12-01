# BG1b round 1 - checker brief (common part)

You are one checker of the round 1 parity gate BG1b (registry: people, parties, roles, settings) in the repo
`c:\Users\user\Desktop\Shoomla Front` (branch `feat/finance-17i`). The gate agent that started you assembles the
report; you check your own inventories only and write one section draft.

## Read first

- `docs/process/PARITY_GATE.md` (your brief: «What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables: backend calculates, frontend logic first 2026-11-30 with backend requests in
  `docs/backend/w9/BACKEND_REQUESTS.md` / `docs/backend/REQUESTS-2026-12.md`, every UI string in az + en, RTL logical
  utilities, «Bütün bağlar» is view only, demo logins).
- Format model: `docs/inventory/gates/bg1a-registry-catalogues.md` (round 1 sections: `Checked:`, `Result:`,
  «Holds (measured)», findings table `| id | severity | finding | prototype | app |`).
- Your inventories (in `docs/inventory/drafts/`), every row. Their prototype maps in `wiki/prototype/*Logic.md`.

## Environment (already running; never start, stop or kill a server or a process by name)

- App: http://localhost:5173 (`npx vite`, MSW mock). Demo logins in repo `CLAUDE.md`, password `demo1234`
  (sahib@, muhasib@, menecer@, aqronom@, operator@, baxis@, yeni@, sezon@, sezonbaxis@, teskilat@, bos@ + shoomla.az).
- Prototype: http://127.0.0.1:8090/agri%20FMS.dc.html with the owner data:
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Source: `sources/agri FMS.dc.html` (cite as P:line). Prototype role logins come from that data's users
  (e.g. `test@agroshefa.az` was used as Mühasib in BG1a; read the export to find the others).
- Helpers: `scripts/parity/proto.mjs` (`openApp`, `openProto`), `scripts/parity/s3-rc/rc1-h.mjs` (`openAs(browser,
  width, email)`, `tab`, `show`), examples in `scripts/parity/gates/bg1a/*.mjs` and the slice scripts the inventories
  cite (`scripts/parity/s3-*`). In the app, move between routes with `history.pushState` + `popstate` (see
  `scripts/parity/gates/bg1a/B-losses-app.mjs` `go`) so the in-page MSW state survives.
- Contract `api/openapi.json`, drift list `src/mocks/contractDrift.ts`, AN list `docs/API_NEEDS.md`, owner answers
  `MORNING_QUESTIONS.md`, `docs/questions/*.md` (group RS: `docs/questions/registry-staff-settings-rs.md`; also
  `open-2026-11-23.md`, `backend-w9.md`, `registry-parties.md`, `import-im.md`), `docs/OWNER_QUESTIONS_2026-11-03.md`.

## Browser rule (another gate runs on this machine)

- Launch the browser ONLY with `import { launchLocked } from './lock.mjs'; const browser = await launchLocked();`
  (scripts live in `scripts/parity/gates/bg1b/`), and `await browser.close()` in a `finally`. It holds a machine-wide
  lock for the BG1b checkers, so only one BG1b browser runs at a time; waiting for it is normal.
- One script run at a time, each run under 4 minutes (split a long check into several scripts); never
  `chromium.launch()` directly; run scripts in the foreground with a timeout (e.g. `timeout 280 node ...`).

## Rules

- Read only: edit no repo file. You may create only `scripts/parity/gates/bg1b/<PREFIX>-*.mjs`, their outputs in
  `scripts/parity/gates/bg1b/out/<PREFIX>-*.txt`, and your section draft
  `scripts/parity/gates/bg1b/out/section-<PREFIX>.md`. No git add / commit / stash / checkout.
- Write files with the Write tool, never heredoc / `python -c` / `sed -i`. Do not spawn subagents.
- No claim without evidence: every finding cites P:line (and the live prototype measurement where it is a UI fact) and
  file:line plus a live app measurement (`getBoundingClientRect` / computed style / text, saved in `out/`). Where you
  could not check, write «not verified».
- Walk EVERY row of your inventories (not only the new ones): `built` rows live at 1280 and 390 and in the code at the
  cited line; `coming-soon` / `api-need` rows must cite an AN that exists in `docs/API_NEEDS.md`; `deferred` rows must
  cite an owner answer that exists and says that. Completeness: open the prototype screens live and list every
  element, state and rule the inventory misses. Roles: every role the prototype shows the screen to, plus the app's
  «Bütün bağlar» (teskilat@, bos@) and partial-scope owners (yeni@, sezon@) where relevant. Edge set for every input
  and button, both sides: empty, 0, half-filled group, invalid value, hover, disabled, double click, Escape / outside
  click; request buttons busy (disabled + spinner, one request on a double click); destructive actions confirm.
- A later owner answer or decision wins over an older inventory row: then the stale row text is a `nit`
  («superseded row text»), not a bug, and the app is checked against the newer decision.
- Severities: `bug` (user-visible wrong behaviour against the prototype or an owner answer), `risk` (stale data,
  role / scope hazard, contract mismatch, unproven claim with a plausible failure), `nit` (doc row text, small px
  differences, accepted residuals), `q` (an owner question). Before writing a `q`, map it onto the existing answers
  above; one an answer already covers is not asked (it becomes a finding against that answer or is dropped; say
  which answer).

## Output

1. `scripts/parity/gates/bg1b/out/section-<PREFIX>.md`: for each of your inventories a section
   `## <inventory file name>` with `Checked:` (P:ranges, routes, widths, roles, scripts / out files),
   `Result: pass | fail` (pass only with no open bug / risk and no missing row), a «Holds (measured):» paragraph,
   the findings table with ids `<PREFIX>-1`, `<PREFIX>-2`, ... (the gate agent renumbers them), then
   «Owner questions» (each mapped) and «Not verified».
2. Your final message: counts by severity, Result per inventory, each bug / risk id with one line, the section path,
   and your wall time (`date` at start and end).
