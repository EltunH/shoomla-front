# AG0 brief: Agronomy (Aqronomluq, `/agronomy`) prototype logic map

Goal: write `wiki/prototype/Agronomy Logic.md` (split second pages such as `wiki/prototype/Agronomy Dialogs Logic.md`
when one passes ~700 lines), so the Agronomy slices never read prototype code again. Group name «AG».

## Read first

1. `wiki/overview/Working Rules.md` section «Prototype logic map» (format rule) and the model maps
   `wiki/prototype/Audit Logic.md` (newest), `wiki/prototype/Alerts Logic.md` (structure: covered P:ranges head,
   numbered sections with `| element | P:line | value |` tables, «Live checks», «What the app gets from the backend»).
2. Prototype `sources/agri FMS.dc.html` (never edit `sources/`):
   - page markup P:2232-2311 (`vAqronom`, `agRows`, `agEmpty`, search `agQ*`, the list / cards, every button);
   - dialogs / drawers the page opens (grep `agDoneAsk`, `agNew`, `agTgt`, `agEval`, `agDetail`, `_agNo` and every `{{ ag… }}`
     binding of the markup; one hit is near P:3569);
   - logic P:11817-~11940 (block «A8 AQRONOMLUQ»: recommendation / task flow, observation feed, targets list
     `userAgTargets`, results `eval`, «təkrar lazımdır» repeat, «görülüb» close, doc numbers), and every handler the
     markup binds (grep each name to its source line; bindings from P:16867);
   - data: the seed of `agroTasks` / observations (grep the base seed), the `userAudit` rows the module writes (table
     with P:line), alerts / dashboard / field-work links that read agronomy data (grep `agroTasks`, `userAgroTasks`
     outside the block: field-work «differs from the recommendation» gate, AN-75), nav item P:6993, role gates
     (P:8583 «aqronom YALNIZ Aqronomluq görür», the role / permission tables P:7858-7871, P:8590-8594).
3. Backend vault `sources/uploads/agri/texniki-hesabat/03-modullar/3.11-agronomy.md` (and `3.11-agronomy-1b2d8973.md`),
   `CONVENTIONS.md`, `sources/uploads/agri/` OWNER-QERARLAR (grep agronomy / aqronom); repo `docs/backend/FINAL-2026-12.md`,
   `docs/API_NEEDS.md`, `docs/backend/w9/BACKEND_REQUESTS.md`, `wiki/` (grep `agronom`, `aqronom`, AN-75).
4. The real backend repo `C:\Users\user\Desktop\Shoomla Backend` (read only): `src/modules/agronomy/` (controllers,
   DTOs, services, constants, entities), `src/common/constant/routes.constant.ts`, role guards. Exact routes, query
   params, request / response fields, enums, role rules, status transitions, validation (422) rules.

## What the map must hold (each with P:line, backend file:line, or measured value)

- Every block of the screen in order, every text verbatim, every style value, every show condition, 1280 vs mobile.
- Every control: filters / search, buttons, each dialog / drawer field with default, options, validation, edge cases
  (empty, 0, invalid, decimal, same value twice, focus + Tab without typing, Escape / outside click, double click,
  failed request, no data, many rows), toasts verbatim («!» = error type, «✓» = success), what each write changes and
  which other screens read it.
- Each role (Owner `sahib@`, Mühasib, Menecer, Aqronom, Operator, Viewer `baxis@`, «Bütün bağlar» `teskilat@`, empty
  orchard `yeni@`): whether the nav item and page show, which controls.
- «Live checks»: run the prototype on the owner data, script `scripts/parity/ag/ag0-agronomy-proto.mjs` (models:
  `scripts/parity/lg/lg0-audit-proto.mjs`, helpers `scripts/parity/s3-au/au-lib.mjs`; read each script's «Usage» line
  before passing arguments), at 1280 and 390, per role above, including each dialog opened; outputs under
  `scripts/parity/ag/out/`. Prototype server: `http://127.0.0.1:8090`. Owner data:
  `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
- Real backend check (`docs/process/REAL_BACKEND.md`): API on `http://localhost:5000`. Log in through the API ONCE per
  role you need (login is throttled: never in a loop; reuse the token), call the agronomy routes (GET lists; at most a
  few writes on the demo orchard), save trimmed answers to `scripts/parity/ag/out/ag0-backend.txt`: status, fields, a
  sample row, 403s, a 422. Script `scripts/parity/ag/ag0-backend-probe.mjs` (model `scripts/parity/lg/lg0-backend-probe.mjs`).
- «What the app gets from the backend»: per element, the backend route / param / field, or «api-need (to file)» with
  the exact field (do not file AN / BR numbers yourself). Front-logic-first: a prototype feature the backend lacks stays;
  note it for backend document 2.

## Rules

- No claim without evidence. Do not touch `src/` (a builder is working there). No `npm run dev`; headless Playwright
  only. Never kill processes by name.
- Never use heredoc, `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content: write files only with the
  Write tool.
- Add the page(s) to wiki `index.md` «Prototype logic maps» list.
- Commit only by pathspec: `git commit -F <msg file> -- <files>` (map page(s), `wiki/index.md`, `scripts/parity/ag/*`),
  message `docs(wiki): agronomy prototype logic map`, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Check `git diff --cached --name-only` first and
  `git show --stat HEAD` after (the hook may pull in other staged files); never stage `docs/process/PARITY_GATE.md`,
  `task_plan.md`, anything under `src/`, or EOL-only files. Do not push.
- Size: stop well before ~150 tool calls. If not finished, commit what is done and hand back the list of what remains.

## Hand back (short)

Commit hash; the sections with row counts; a proposed cut into slices (AG1, AG2, ...: ~15-20 rows each); open owner
questions (prototype fact, P:line, choices, default); the backend gaps (prototype feature → missing route / field).
