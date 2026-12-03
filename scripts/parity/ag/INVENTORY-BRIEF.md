# Brief: Agronomy group inventories (AG1 .. AG6)

Group AG (Agronomy, `/agronomy`), group run order (project `CLAUDE.md`): every inventory and its live prototype run
first, then one question file, then the build.

## Your slices

Given in the prompt. The cut (from the map's hand-back) and the map sections of `wiki/prototype/Agronomy Logic.md`:

- AG1 route, nav, role gates, read-only banner, head («Açıq: N», «N gecikmiş», «+ Tövsiyə yaz»), empty state, footer,
  list fetch per orchard (map §1, §2, §5 empty) → `docs/inventory/drafts/ag1-agronomy-shell.md`
- AG2 cards: chips, meta line, structured lines, late line, text, order, closed line, linked work / fact / result
  display (map §3, §4, §5 card) → `ag2-agronomy-cards.md`
- AG3 search and the observation feed (map §5 search, §10) → `ag3-agronomy-search-feed.md`
- AG4 «Yeni tövsiyə» modal fields: Bağ, Kvartal, Sort list, Hədəf with «Başqa», preparation rows with dose prefill and
  safety line, Üsul, due date, priority, note (map §6) → `ag4-agronomy-new-fields.md`
- AG5 modal validation, save, toast, journal rows, new target; the «Tövsiyə görülüb?» modal (map §6 save, §7)
  → `ag5-agronomy-save-done.md`
- AG6 «İş qeydinə çevir» and the evaluation buttons «Təsirli oldu» / «Təkrar lazımdır» (map §8, §9)
  → `ag6-agronomy-worklog-eval.md`

## Read

1. `docs/process/INVENTORY.md` (format, «Behaviour table», row endings built / coming-soon / api-need / deferred / n-a).
   Model inventories: `docs/inventory/drafts/lg1-audit-shell.md`, `lg4-audit-detail-export.md`.
2. `wiki/prototype/Agronomy Logic.md` (the map; read the map, not prototype code; the live check stays). Its «Open
   questions» Q1 .. Q8 go into the group question file later: cite them by the map's number, do not re-ask them.
3. The app as it is: what `/agronomy` renders today (`src/app` routes, `ModulePlaceholder`), the module permission in
   `src/features/auth` / `src/shared/config`, shared pieces other modules use (grep `src/shared/ui`,
   `src/features/*/components`: cards, search input, `Modal` / `Drawer`, selects, date inputs, the field-work drawer that
   «İş qeydinə çevir» opens, `src/features/fieldwork` recommendation links AN-75).
4. The real backend: code `C:\Users\user\Desktop\Shoomla Backend\src\modules\agronomy\` and the probe output
   `scripts/parity/ag/out/ag0-backend.txt` (already measured: do not log in again unless a row needs a call the probe did
   not make; then log in ONCE per role via the API on :5000, the API throttles login).

## Each inventory

- Every element of its map sections as a row: element, P:line (from the map), prototype value measured live, backend
  source (route / field, backend file:line) or «api-need (to file)», app today, row ending. Every part of a prototype
  line (sub text, date, type, unit) is its own row.
- Behaviour table for every interactive row: input / action → expected result → source line; cover empty, 0, invalid,
  decimal, same value again, focus + Tab, Escape / outside click, double click, failed request (403 / 409 / 422 / 500),
  no data, many rows, each role (Owner, Mühasib, Menecer, Aqronom, Operator, Viewer), «Bütün bağlar» (`teskilat@`),
  empty orchard (`yeni@`), 1280 and 390.
- Live prototype run with a saved script `scripts/parity/ag/ag<n>-*-proto.mjs` (model `ag0-agronomy-proto.mjs`; read
  its «Usage» line first); outputs in `scripts/parity/ag/out/`. Prototype server on port 8090 is running. Owner data:
  `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
- A «Tests to write first» list (test names, the row each covers), and the MSW mock the build needs (AG1 holds the
  shared `/v1/agro-tasks` mock spec following the real backend's routes, fields, enums, roles, 403 / 409 / 422; the
  prototype fields the backend lacks are mock-only extensions marked api-need; rows derived from the mock's own records,
  never a fixed demo list).
- New questions only where the map, prototype, backend vault and real backend code give no answer: context, prototype
  fact with P:line, choices, «Tövsiyəm», «Default». Do not number them.
- Status line: `Status: draft (inventory 2026-12-03, group AG; not built)`.

## Rules

- Do not touch `src/` (a builder works there), `docs/process/PARITY_GATE.md`, `task_plan.md`, the backend repo.
- Never use heredoc, `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content: write files only with the
  Write / Edit tools.
- Never kill processes by name. Headless Playwright only; never `npm run dev`; do not use app ports 5173 / 5180.
- Commit ONLY the inventory `.md` files, by pathspec: `git commit -F <msg file> -- <inventory files>`
  (`git diff --cached --name-only` first, `git show --stat HEAD` after), message
  `docs(inventory): AG<n>..AG<m> agronomy inventories`, ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  Leave your `scripts/parity/ag/*.mjs` and `out/` files uncommitted (a `scripts/` file makes the hook run the bundle
  check against another agent's unfinished `src/`); the orchestrator commits them later. Never `--no-verify`. Do not push.
- Stop well before ~150 tool calls; hand back what is done and what remains.

## Hand back (short)

Commit hash; per inventory: rows and endings; the unnumbered new questions in full; the api-needs to file (prototype
feature → missing route / field); anything in the map you found wrong (with the live measurement).
