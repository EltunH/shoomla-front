# DS0 brief: Dashboard (İdarə paneli) prototype logic map

Goal: write `wiki/prototype/Dashboard Logic.md` (and, only if it passes ~700 lines, split a second page
`wiki/prototype/Dashboard Cards Logic.md`), so the Dashboard slices never read prototype code again.

## Read first

1. `wiki/overview/Working Rules.md` section «Prototype logic map» (format rule) and the two model maps
   `wiki/prototype/Alerts Logic.md`, `wiki/prototype/Season Dialogs Logic.md` (structure: covered P:ranges head,
   numbered sections with `| element | P:line | value |` tables, «Live checks», «What the app gets from the backend»).
2. `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`: the owner's 05.11 version of the «Gəlir və xərc»
   card. The repo prototype holds the older 30.10 card; the map documents the 30.10 card's P:lines AND states that the
   05.11 change file replaces it (map its rules from the change file with `C:` line refs to that file).
3. Prototype `sources/agri FMS.dc.html` (never edit `sources/`): markup P:290-444 (`vDashboard`), computed values from
   P:8689 («dashboard computed»), owner signal KPIs P:14345-14360 (Audit v2 KPIs, attendance KPI card), bindings around
   P:16950-17100 («// dashboard», «// dashboard capex»), page head P:8657 and header button P:8672 («Hesabat»), the
   export view flag P:16620, role gates P:7858-7871 and the view guard P:8590-8594, nav item P:6987. Follow every
   binding the markup uses to its source line; grep for each `{{ name }}`.

## What the map must hold (each with P:line)

- Every card / block of the screen in order, every text verbatim (az; en where the prototype has it), every style
  value (size, colour, radius, gap, font), every show condition, the 1280 vs mobile layout differences (`M` flag).
- Every derived value with its formula and inputs, and its edge cases: empty orchard («Test Bağı», `yeni@`), 0,
  negative, «Bütün bağlar» (`teskilat@`), each role (Owner, Mühasib, Menecer, Aqronom, Operator, Viewer: which cards,
  which money is hidden, what a click does). Mark each figure «backend» (the app gets it from the API) or «display»
  (format only). The frontend never computes a business figure (project CLAUDE.md «Non-negotiables»).
- Every click target (card, KPI, row, «Hesabat» / export button) and its exact effect.
- The period / season / year selectors, their defaults and options.
- «Live checks»: run the prototype on the owner data and save the script as `scripts/parity/ds/ds0-dashboard-proto.mjs`
  (model: `scripts/parity/bf/bf0-alerts-proto.mjs`, helpers `scripts/parity/s3-au/au-lib.mjs`; read each script's
  «Usage» line before passing arguments). Run at 1280 and 390, as Owner (`sahib@`), Mühasib, Aqronom, Operator,
  Viewer, under «Bütün bağlar», and the empty orchard. Save outputs under `scripts/parity/ds/out/`. Cite measured values.
  Prototype server: `python -I -m http.server 8090 --bind 127.0.0.1 --directory sources` (start it in the background
  if port 8090 is free; leave it running). Owner data:
  `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
- «What the app gets from the backend»: for each backend figure, the backend route and field if one exists. Search the
  backend vault `sources/uploads/agri/` (`texniki-hesabat/03-modullar/`, `CONVENTIONS.md`) and the repo
  `docs/backend/` (`FINAL-2026-12.md`, `w9/BACKEND_REQUESTS.md`) and `docs/API_NEEDS.md` for `dashboard`. Where none
  exists, write «api-need (to file)» with the exact field; do not file AN numbers yourself.
- Links to the neighbour maps that already cover data the cards read (Finance *, Alerts, Field Work Attendance, Land,
  Shell), instead of repeating them.

## Rules

- No claim without evidence: every fact has its P:line, change-file line, measured value, or «not verified».
- Do not touch `src/`. Do not run `npm run dev` (use nothing that opens a browser window); headless Playwright only.
- Never kill processes by name. Use no heredoc / `python -c` / `node -e` / `sed -i` / `printf >>` / PowerShell
  Set-Content for writes: write files with the Write tool.
- Add the page to wiki `index.md` «Prototype logic maps» list.
- Commit only by pathspec: `git commit -F <msg file> -- <files>` (map page(s), `wiki/index.md`, `scripts/parity/ds/*`),
  message `docs(wiki): dashboard prototype logic map`, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Check `git diff --cached --name-only` first. Never stage
  `docs/process/PARITY_GATE.md` or EOL-only files. Do not push.
- Size: stop well before ~150 tool calls. If not finished, commit what is done and hand back the list of what remains.

## Hand back (short)

Commit hash; the page's sections with their row counts; a proposed cut into slices (DS1, DS2, ...: ~15-20 rows each,
by screen section); open questions for the owner (with the prototype fact, P:line, the choices and your default);
the list of backend figures with no route.
