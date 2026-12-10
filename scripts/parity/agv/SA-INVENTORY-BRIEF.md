# AGV4-SA inventory brief (read the prototype and the app, write inventories only)

Repo `c:\Users\user\Desktop\Shoomla Front`. Phase SA (Super Admin) was built without an inventory or behaviour table.
You write them now, from the prototype source and live runs, so the fix builder and the parity gate have a complete
list. You do not edit code, tests, or any file except the inventory files named below and scripts you save under
`scripts/parity/agv/sa/` (their `out/` stays uncommitted). Do not commit.

Read first: `CLAUDE.md`, `docs/process/INVENTORY.md` (format and statuses; rows need P:line and a valid ref),
`docs/questions/sa.md` (owner answers Q723 c, Q724 a, Q725 a, Q726 a, Q727 c; Z-30.1 a / Z-30.6 a exclusions cited
there), `docs/backend/DOC3-2026-12.md` (BR-161 .. BR-178), `docs/audit/parts/agv-sa.md` (an audit from source: use its
coverage list as a start, but verify every row yourself; it was not live), `MORNING_QUESTIONS.md` Q731, Q732 (end of
file: defaults a).

Prototype: `sources/Super Admin.dc.html` (P:n = its line), served by
`python -I -m http.server 8090 --bind 127.0.0.1 --directory sources` at `http://127.0.0.1:8090/Super%20Admin.dc.html`
(the orchestrator starts it; check it answers). Tenant parts: `sources/agri FMS.dc.html` P:123-129 (frozen sign-in
card), P:7549-7571 (support bar). App: `http://localhost:5173` (orchestrator runs `npx vite`; never `npm run dev`),
platform sign-in `/platform/login` as `admin@shoomla.az` / `demo1234` (mock). Use Playwright from the repo
(`@playwright/test` `chromium`), one new page per width (1280 x 900 and 390 x 844); close your browser in `finally`.
Never kill processes by name.

Shell: no heredoc, no `python -c`, no `node -e`, no `sed -i`, no `echo >>`; write scripts with Write, run them with
`node <file>`.

## Your part

PART is given in the prompt: either
- A: shell (header, sign-out, live banner + countdown + extend + end, nav with counts, mobile nav, sign-in page),
  İcmal (overview), Müştərilər (list, filters, chips, sort, pager, export, create), Lisenziya & tarif, Sessiyalar,
  Platforma auditi, tenant frozen card and support bar; files `docs/inventory/drafts/sa-shell.md`,
  `sa-overview.md`, `sa-customers.md`, `sa-licences.md`, `sa-sessions.md`, `sa-audit.md`, `sa-tenant.md`.
- B: customer profile (head, buttons, alerts, 7 tabs) and its modals (entry, licence, status, edit contact, invite
  link renew); files `docs/inventory/drafts/sa-profile.md`, `sa-profile-modals.md`.

## Each inventory

- Header: `Status: draft`, `Prototype: P:<ranges>`, `Gate: docs/inventory/gates/<same name>.md`.
- One row per element (text, button, link, column, chip, badge, field, validation, empty / error text, toast, rule,
  state, phone layout): `| id | element | prototype (P:line) | status | ref |`. Status per INVENTORY.md: `built` with
  the app `file:line` (check the line exists and shows it), else leave status `open` in a separate column «gap» with
  the audit id (SA-n) or a new id (SI-n) and one line what differs. Owner-excluded elements: `deferred` with the
  owner answer id. Prototype-only tooling (demo toggle, admin switcher): `n-a` with the reason.
- Behaviour table for every interactive row: `| # | input / action | prototype result (P:line, confirmed live y/n) |
  app result today (live) | same? |` covering empty, too short, invalid, the same value again, Escape / outside click
  with typed input, double click, failed request (app: use the mock's error paths where they exist), no data, many
  pages, and the 390 px layout.
- Measure at 1280 and 390 on both sides with `getBoundingClientRect` / computed style for the elements whose layout
  differs; save the script and cite its out file.

## Done when

Every prototype element of your part has a row; every interactive row a behaviour table; the gaps list at the end of
each file (id, severity bug / risk / nit, prototype vs app, evidence). Final message: files written, row counts, the
gaps by severity with new ones (not in agv-sa.md) marked NEW, and what you could not check live. Keep under ~140 tool
calls; if the part is too big, finish whole screens and hand back the list of screens left.
