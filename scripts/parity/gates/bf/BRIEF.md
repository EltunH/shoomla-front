# BF group gate, round 1 - checker brief (common part)

You are one checker of the round 1 parity gate of group BF in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Group BF = BF1 materials catalogue import / export, BF2a..d «Xəbərdarlıqlar» `/alerts` + the
header bell, BF3 Q631 a (credit tara purchase without supplier, supplier written later). You check your own
inventories only and write one section draft; the builder concatenates the sections verbatim into
`docs/inventory/gates/bf-group.md`.

## Read first

- `docs/process/PARITY_GATE.md` (your brief: «What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables: backend calculates, frontend logic first 2026-11-30 with backend requests in
  `docs/backend/w9/BACKEND_REQUESTS.md`, every UI string in az + en, RTL logical utilities, «Bütün bağlar» is view only,
  demo logins, request buttons busy, destructive actions confirm).
- Format model: `docs/inventory/gates/bg5-materials-tara.md` (round 1 sections: `Checked:`, `Result:`,
  «Holds (measured)», findings table `| id | severity | finding | prototype | app |`).
- Your inventories (in `docs/inventory/drafts/`), every row. Prototype map: `wiki/prototype/Alerts Logic.md` (BF2),
  the materials / tara / finance maps in `wiki/prototype/*Logic.md` (BF1, BF3).
- Owner answers: `docs/questions/bf.md` (Q632 .. Q640), `MORNING_QUESTIONS.md`, `docs/questions/open-2026-11-23.md`
  (Q611, Q620 .. Q631 and older), `docs/OWNER_QUESTIONS_2026-11-03.md`. Read the owner's answer file for every Q a row
  cites, not only MORNING_QUESTIONS.md (a blank «Cavab:» means the «Default» / «Tövsiyəm» stands).

## Environment (already running; never start, stop or kill a server or a process by name)

- App: http://localhost:5173 (`npx vite`, MSW mock). Demo logins in repo `CLAUDE.md`, password `demo1234`
  (sahib@, muhasib@, menecer@, aqronom@, operator@, baxis@, yeni@, sezon@, sezonbaxis@, teskilat@, bos@ + shoomla.az).
- Prototype: http://127.0.0.1:8090/agri%20FMS.dc.html with the owner data:
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Source: `sources/agri FMS.dc.html` (cite as P:line).
- Helpers: `scripts/parity/proto.mjs` (`openProto`), `scripts/parity/gates/bg5/lib.mjs` (`open`, `go`, `pickFarm`,
  `show`, `wait`, `toastAfter`, `overflow`), `scripts/parity/gates/ff/wrap.mjs` (`WRAP`, `logOf`: request log).
  The builder's own live scripts (read their «Usage» line before passing arguments):
  `scripts/parity/bf/bf0*-alerts-proto.mjs`, `bf1-materials-import-{app,proto}.mjs`, `bf2-alerts-app.mjs`,
  `bf3-capex-noparty-proto.mjs`, `bf3-tara-credit-app.mjs`; their outputs in `scripts/parity/bf/out/`. You may run
  them, but your evidence is your own run. In the app, move between routes with `go` (history.pushState + popstate) so
  the in-page MSW state survives.
- Contract `api/openapi.json`, drift list `src/mocks/contractDrift.ts`, AN list `docs/API_NEEDS.md`, backend requests
  `docs/backend/w9/BACKEND_REQUESTS.md` (BR-90 .. BR-98 are this group's).

## Browser rule (other checkers run on this machine at the same time)

- Launch the browser ONLY with `import { launch } from '../bg5/lock.mjs'; const browser = await launch();` (your
  scripts live in `scripts/parity/gates/bf/`) and `await browser.close()` in a `finally`. The lock lets one browser
  run at a time; waiting for it is normal.
- One script run at a time, each run under 4 minutes (split a long check); never `chromium.launch()` directly; run in
  the foreground with a timeout (`timeout 280 node ...`).

## Rules

- Read only: edit no repo file. You may create only `scripts/parity/gates/bf/<PREFIX>-*.mjs`, their outputs in
  `scripts/parity/gates/bf/out/<PREFIX>-*.txt`, and your section draft `scripts/parity/gates/bf/out/section-<PREFIX>.md`.
  No git add / commit / stash / checkout.
- Write files with the Write tool, never heredoc / `python -c` / `node -e` / `sed -i`. Do not spawn subagents.
- No claim without evidence: every finding cites P:line (plus the live prototype measurement where it is a UI fact) and
  file:line plus a live app measurement (`getBoundingClientRect` / computed style / text / request log, saved in
  `out/`). Where you could not check, write «not verified».
- Walk EVERY row of your inventories: `built` rows live at 1280 and 390 and in the code at the cited line;
  `coming-soon` / `api-need` rows must cite an AN that exists in `docs/API_NEEDS.md`; `deferred` rows must cite an
  owner answer that exists and says that. Completeness: open the prototype screens live and list every element, state
  and rule the inventory misses. Roles: every role the prototype shows the screen to, plus «Bütün bağlar» (teskilat@,
  bos@) and partial-scope / empty owners (yeni@, sezon@) where relevant. Edge set for every input and button, both
  sides: empty, 0, invalid value, same value again, hover, disabled, double click, Escape / outside click, failed
  request; request buttons busy (disabled + spinner, one request on a double click); destructive actions confirm;
  toasts («!» in a prototype toast = error kind, «✓» = success).
- Mock rule: the MSW mock stands in for the backend; a figure the app shows must come from the read, never from a
  frontend formula. A value the backend does not give shows «—».
- A later owner answer wins over an older inventory row: then the stale row text is a `nit` («superseded row text»),
  and the app is checked against the newer decision.
- Severities: `bug` (user-visible wrong behaviour against the prototype or an owner answer), `risk` (stale data, role /
  scope hazard, contract mismatch, unproven claim with a plausible failure), `nit` (doc row text, small px
  differences, accepted residuals), `q` (an owner question). Before writing a `q`, map it onto the existing answers;
  one an answer already covers is not asked.
- Size: finish well before ~150 tool calls. If you run out, write the section with what you checked and list the
  rest under «Not verified».

## Output

1. `scripts/parity/gates/bf/out/section-<PREFIX>.md`: for each of your inventories a section `## <inventory file name>`
   with `Checked:` (P:ranges, routes, widths, roles, scripts / out files), `Result: pass | fail` (pass only with no
   open bug / risk and no missing row), a «Holds (measured):» paragraph, the findings table with ids `<PREFIX>-1`,
   `<PREFIX>-2`, ..., then «Owner questions» (each mapped) and «Not verified».
2. Your final message: counts by severity, Result per inventory, each bug / risk id with one line, the section path,
   and your wall time (`date` at start and end).
