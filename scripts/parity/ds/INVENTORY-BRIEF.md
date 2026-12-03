# Brief: Dashboard group inventories (DS1 .. DS5)

Group DS (`task_plan.md` «Phase DS»), group run order (project `CLAUDE.md`): every inventory and its live prototype run
first, then one question file (the coordinator writes it from what you hand back), then the build.

## Your slices

Given in the prompt (each agent gets some of DS1 .. DS5). The cut and the map sections:

- DS1 shell, head and «İxrac» drawer, 3 hero cards, grids 1280 / 390, roles and view guard, empty state (map §1, §2,
  §10) → `docs/inventory/drafts/ds1-shell-hero.md`
- DS2 signal strip S0-S5, card / chip rule, clicks, norm period (map §3) → `ds2-signals.md`
- DS3 Borclar and the four year cards, bar segments, clicks (map §4, §5) → `ds3-debts-year-cards.md`
- DS4 «Gəlir və xərc» chart, the owner's 05.11 version (map §6, `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`)
  → `ds4-income-expense-chart.md`
- DS5 «Bu mövsüm yığım» and «Son əməliyyatlar», empty states (map §7, §8) → `ds5-harvest-recent.md`

## Read

1. `docs/process/INVENTORY.md` (format, «Behaviour table», row endings built / coming-soon / api-need / deferred / n-a).
   Model inventories: `docs/inventory/drafts/fx5a-error-mappings.md`, `bf2*` alerts drafts.
2. `wiki/prototype/Dashboard Logic.md` (the map; read the map, not prototype code; the live check stays). Its open
   questions Q1 .. Q5 are numbered Q659 .. Q663 (in that order): cite those numbers.
3. The app as it is: `/` today (find the route and what renders there under `src/app`), the shared components the
   cards can reuse (grep `src/shared`, `src/features/*/components` for KPI cards, money format, chart code), and the
   existing frontend API for `/v1/dashboard/*` if any (`src/features/*/api*`, `schemas.ts`).
4. The real backend code at `C:\Users\user\Desktop\Shoomla Backend` (Zami, `main` `cdf45683`): `dashboard.controller.ts`,
   `dashboard.service.ts`, DTOs, `openapi.json`. If `docs/process/REAL_BACKEND.md` exists and the backend answers on its
   port, call the dashboard routes as Owner and record the real answer shape per figure (owner rule 2026-12-03: data
   is checked through the real backend). If it is not up yet, write «real backend: not run (setup pending)» on the row.

## Each inventory

- Every element of its map sections as a row: element, P:line (from the map), prototype value measured live,
  backend source (route + field, real repo file:line) or «api-need (to file)», app today, row ending.
- Behaviour table for every interactive row: input / action → expected result → source line; cover empty, 0,
  negative, «Bütün bağlar» (`teskilat@`), empty orchard (`yeni@`), each role (Owner, Mühasib, Menecer, Aqronom,
  Operator, Viewer), 1280 and 390, click, keyboard (Tab / Enter), failed request.
- Live prototype run with a saved script `scripts/parity/ds/ds<n>-*-proto.mjs` (model `ds0-dashboard-proto.mjs`; read
  each script's «Usage» line before passing arguments); outputs in `scripts/parity/ds/out/`. Prototype server port
  8090 (already running; if not, `python -I -m http.server 8090 --bind 127.0.0.1 --directory sources` in the
  background). Owner data: `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
- A «Tests to write first» list (test names, the row each covers).
- New questions only where the map, prototype, backend vault and real backend code give no answer: context, prototype
  fact with P:line, choices, «Tövsiyəm», «Default». Do not number them; the coordinator does.
- Status line 3: `Status: draft (inventory 2026-12-03, group DS; not built)`.

## Rules

- Do not touch `src/`, `docs/process/PARITY_GATE.md`, the backend repo, `.env*`, `vite.config.*` (another agent works
  on the backend setup).
- No heredoc / `python -c` / `node -e` / `sed -i` / `printf >>` / PowerShell Set-Content writes: Write / Edit tools.
- Never kill processes by name. Headless Playwright only; never `npm run dev`.
- Commit by pathspec only: `git commit -F <msg file> -- <your files>` (`git diff --cached --name-only` first), message
  `docs(inventory): DS<n>[..DS<m>] dashboard inventories`, ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  Never `--no-verify`. Do not push.
- Stop well before ~150 tool calls; hand back what is done and what remains.

## Hand back (short)

Commit hash; per inventory: rows and endings (built-to-be / api-need / n-a counts); the unnumbered new questions in full;
the api-needs to file; anything in the map you found wrong (with the live measurement).
