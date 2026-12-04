# Brief: Machinery group inventories (TX1 .. TX8)

Group TX (Machinery / Texnika, the placeholder route today), group run order (project `CLAUDE.md`): every inventory and
its live prototype run first, then one question file, then the build.

## Your slices

Given in the prompt. The cut (from the map's hand-back), maps `wiki/prototype/Machinery Logic.md` (M) and
`wiki/prototype/Machinery Fuel Logic.md` (F):

- TX1 page and tabs, nav, role gates, read-only banner, head, machine list rows, empty states, list fetch per orchard
  (M §1, §4, §5, §10) → `docs/inventory/drafts/tx1-machinery-shell.md`
- TX2 opened card, KPIs, Xərclər / Dəyər / Baxım tabs, per-machine figures (M §3, §6) → `tx2-machinery-card.md`
- TX3 «İş tarixçəsi» (M §6 history; api-need: no `machineId` filter on work entries) → `tx3-machinery-history.md`
- TX4 add / edit modal and types (M §7) → `tx4-machinery-form.md`
- TX5 service modal and delete confirm (M §8, §9) → `tx5-machinery-service-delete.md`
- TX6 fuel tab layout: tanks, kənar debts, journal, detail (F §3, §12, §13) → `tx6-fuel-layout.md`
- TX7 tank create / edit / delete and purchase (F §4 .. §8) → `tx7-fuel-tank-purchase.md`
- TX8 issue, count, return (F §9 .. §11, §2 FIFO) → `tx8-fuel-issue-count-return.md`

## Read

1. `docs/process/INVENTORY.md` (format, «Behaviour table», row endings built / coming-soon / api-need / deferred / n-a).
   Model inventories: `docs/inventory/drafts/ag1-agronomy-shell.md`, `ag4-agronomy-new-fields.md`.
2. The two maps (read the maps, not prototype code; the live check stays). The map hand-back proposed owner questions
   TX-Q1 .. TX-Q13 (listed in the prompt): carry each into the inventory row it affects, judged by the rules below.
3. The app as it is: the placeholder route (`src/app/router.tsx`), the module permission (`src/features/auth`,
   `src/shared/config`), shared pieces (grep `src/shared/ui`, `src/features/*/components`: tabs, cards, `Modal` / `Drawer`,
   selects, date inputs, the registry party picker with «+ Yeni tərəf», `Callout` tone `readOnly`), the warehouse
   «Texnika & Aqreqat» mirror, the expense drawer «Texnika» link, field-work completion motor-hours, the alerts
   `demoAlerts` Texnika rows (Q17), D-7 fuel tolerance setting.
4. The real backend: code `C:\Users\user\Desktop\Shoomla Backend\src\modules\machinery\` and the probe output
   `scripts/parity/tx/out/tx0-backend.txt` (already measured: do not log in again unless a row needs a call the probe
   did not make; then ONCE per role via the API on :5000, throttled). `api/openapi.json` `/v1/machines*`.

## Question rules (owner, project CLAUDE.md and memory)

- If the backend vault or the real backend code answers a question, do not ask: follow it.
- Frontend logic first: a sound prototype feature the backend lacks stays and gets a BR (backend document 2); never hide
  it or reshape it to today's backend. A loss (itki) always needs a reason.
- «Bütün bağlar» is view only (OQ-2 c). Destructive actions go through a confirm dialog. Request buttons busy + in-flight.
- Ask only where map, prototype, vault and backend code leave a real choice. Each new question: context, prototype fact
  with P:line, choices, «Tövsiyəm», «Default». Do not number them.

## Each inventory

- Every element of its map sections as a row: element, P:line (from the map), prototype value measured live, backend
  source (route / field, backend file:line) or «api-need (to file)», app today, row ending. Every part of a prototype
  line (sub text, date, type, unit) is its own row.
- Behaviour table for every interactive row: input / action → expected result → source line; cover empty, 0, invalid,
  decimal, same value again, focus + Tab, Escape / outside click, double click, failed request (403 / 409 / 422 / 500),
  no data, many rows, each role (Owner, Mühasib, Menecer, Aqronom, Operator, Viewer), «Bütün bağlar» (`teskilat@`),
  empty orchard (`yeni@`), 1280 and 390.
- Live prototype run with a saved script `scripts/parity/tx/tx<n>-*-proto.mjs` (model `tx0-machinery-proto.mjs`; read
  its «Usage» line first); outputs in `scripts/parity/tx/out/`. Prototype server on 8090 is running. Owner data:
  `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Browser only via `scripts/parity/gates/bg5/lock.mjs` `launch`, closed in `finally`, `timeout 280 node ...`.
- A «Tests to write first» list (test names, the row each covers), and the MSW mock the build needs (TX1 holds the shared
  `/v1/machines*` mock spec, TX6 the fuel mock spec, following the real backend's routes, fields, enums, roles, 403 /
  409 / 422; prototype fields the backend lacks are mock-only extensions marked api-need; rows derived from the mock's
  own records, never a fixed demo list; writes append audit rows through `src/mocks/journal.ts`).
- Status line: `Status: draft (inventory 2026-12-04, group TX; not built)`.

## Rules

- Do not touch `src/`, `docs/process/PARITY_GATE.md`, `task_plan.md`, `progress.md`, `MORNING_QUESTIONS.md`, the backend repo.
- Never heredoc (not even an empty one), no `python -`, no `<<<`, no `python -c`, no `node -e`, no `sed -i`, no
  `printf >>`, no PowerShell Set-Content, nothing that reads stdin: write files only with the Write / Edit tools.
- Never kill processes by name; never start or stop servers. Headless Playwright only.
- Commit ONLY the inventory `.md` files, by pathspec: `git commit -F <msg file> -- <inventory files>`
  (`git diff --cached --name-only` first, `git show --stat HEAD` after), message
  `docs(inventory): TX<n>..TX<m> machinery inventories`, ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  Leave your `scripts/parity/tx/*.mjs` and `out/` files uncommitted; the orchestrator commits them. Never `--no-verify`.
  Do not push.
- Stop well before ~150 tool calls; hand back what is done and what remains.

## Hand back (short)

Commit hash; per inventory: rows and endings; the unnumbered new questions in full (with the TX-Q they came from); the
api-needs to file (prototype feature → missing route / field); anything in the map you found wrong (with the live
measurement).
