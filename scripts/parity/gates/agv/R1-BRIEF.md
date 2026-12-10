# AGV parity gate, round 1 - checker brief

You are a round 1 checker of a parity gate in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Your brief is `docs/process/PARITY_GATE.md` («What the gate agent does», «Report»): read it first,
then the repo `CLAUDE.md` non-negotiables and `docs/process/INVENTORY.md`. You get only the group, its inventories and
routes; no summary of what was built. Judge from the prototype, the owner answers, the code and live measurement.

GROUP is given in the prompt:

- OC: inventory `docs/inventory/drafts/oc-owner-answers.md`. Report `docs/inventory/gates/oc-owner-answers.md`. Routes:
  `/` (dashboard chart), `/finance` (Gəlir tab head, income drawer PHI refusal, salary dialog), `/registry` (roles,
  «Yeni rol»). Prototype `sources/agri FMS.dc.html` at `http://127.0.0.1:8090/agri%20FMS.dc.html` (with
  `scripts/parity/proto.mjs`; read its usage lines first). Owner data `SHOOMLA_OWNER_DATA` =
  `C:/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json`. The
  inventory also covers DOC3 corrections (`docs/backend/DOC3-2026-12.md`) against `sources/Super Admin.dc.html`.
- SA-A: inventories `docs/inventory/drafts/sa-shell.md`, `sa-overview.md`, `sa-customers.md`, `sa-licences.md`,
  `sa-sessions.md`, `sa-audit.md`, `sa-tenant.md`. Report `docs/inventory/gates/sa-a-group.md`. Routes `/platform/login`,
  `/platform`, `/platform/customers`, `/platform/licences`, `/platform/sessions`, `/platform/audit`, the tenant app at
  `/` entered from a support session, and the tenant `/login` with a suspended organisation.
- SA-B: inventories `docs/inventory/drafts/sa-profile.md`, `sa-profile-modals.md`. Report
  `docs/inventory/gates/sa-b-group.md`. Route `/platform/customers/:id` (every tab and modal).

For SA: prototype `sources/Super Admin.dc.html` at `http://127.0.0.1:8090/Super%20Admin.dc.html` (tenant parts
`sources/agri FMS.dc.html` P:123-129, P:7549-7571); app sign-in `admin@shoomla.az` / `demo1234` (mock); owner answers
`docs/questions/sa.md` (Q723 c, Q724 a, Q725 a, Q726 a, Q727 c, Z-30.1 a, Z-30.6 a), `MORNING_QUESTIONS.md` Q731 a,
Q732 a; backend contract `docs/backend/DOC3-2026-12.md`. Compare element by element at 1280 x 900 and 390 x 844 on
both sides (new page per width; computed styles / `getBoundingClientRect`, not by eye). Earlier live scripts you may
reuse or extend: `scripts/parity/agv/sa/` (read their usage first).

Servers are running: app `http://localhost:5173` (MSW mock), prototype `http://127.0.0.1:8090`. Do not start or stop
them; never kill processes by name. Another checker may run in parallel on another group: keep your browser contexts to
yourself and close them in `finally`.

Rules: read only, except your report and your scripts under `scripts/parity/gates/agv/<group>/` (their `out/` is not
committed). No `src/` or test edits, no commit. Shell: no heredoc, no `python -c`, no `node -e`, no `sed -i`, no
`echo >>`; scripts are written with Write and run with `node <file>`. Every finding with P:line and app file:line or a
measurement; «not verified» where you could not check. Walk every row, run the PARITY_GATE point 5 edge set on every
input and button (empty, 0, invalid, the same value again, Escape / outside click with typed input, double click,
failed request where the mock allows, no data, many pages) and the owner's dialog rule (Q717 a: a changed form asks
before closing; nothing closes while a request runs; Escape inside an open list closes only the list). Rows marked
`deferred` must cite an owner answer that says that; nits the inventory keeps open with a reason are still reported.

Report format: `docs/inventory/gates/oa-group.md` (head with Date / Checked / Result, findings table
`| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not verified»). `Result: pass` only if no
bug or risk is open and every missing inventory row is listed. Keep under ~140 tool calls; if the group is too big,
finish whole inventories and say which were not walked. Final message: Result, counts per severity, each bug / risk in
one line, wall time.
