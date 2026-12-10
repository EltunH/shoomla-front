# LIC2 inventory brief (read the prototype, the app and DOC3; write inventories and behaviour tables only)

Repo `c:\Users\user\Desktop\Shoomla Front`. Phase LIC (`task_plan.md` «Phase LIC»): the Super Admin licence moves from
a plan with start / end dates (Q723 c, built in Phase SA / AGV) to bank-transfer payment records and a paid-until date
(owner Q733 1a 2a 3a 4a, Q734 a, Q735 a, Q736 b, Q737 a, Q738 a, Q739 a; open with defaults Q740 b, Q741 a:
`MORNING_QUESTIONS.md:4875-4995`). The backend asks are written: `docs/backend/DOC3-2026-12.md` BR-168 (TRIAL +
`trialUntil`), BR-169 (farm limit + reason, its own write), BR-170 (payments: record / void / list, `licence: {paidUntil,
daysLeft, lastPaidOn}`), BR-171 (list sort `paidUntil`, row `licence`), BR-172 (alerts: PAYMENT_OVERDUE / PAYMENT_DUE /
NO_PAYMENT / TRIAL_EXPIRED / TRIAL_EXPIRING), BR-173 / BR-183 (statistics: `farmUseBp`, `dueSoonCount`, `overdueCount`,
`receivedThisMonthAmount`), BR-174 (profile `licence`, `trialUntil`), BR-166 (platform journal `lic`). Your job: the
inventories and behaviour tables a builder will build from. You do not edit code, tests or any file other than those
named below and scripts under `scripts/parity/lic/` (their `out/` stays uncommitted). Do not commit.

## Read first

`CLAUDE.md` (Definition of done 0-5), `docs/process/INVENTORY.md` (format, statuses, «Behaviour table»), the DOC3 items
above, `MORNING_QUESTIONS.md:4875-4995` (the owner's words), the existing SA inventories that hold the rows Phase LIC
replaces or deferred (`docs/inventory/drafts/sa-licences.md`, `sa-profile.md`, `sa-profile-modals.md`,
`sa-overview.md`, `sa-customers.md`; grep `Q733`, `Q723 c`, `deferred`), and the app code:
`src/features/platform/` (components `PlatformLicencesView.tsx`, `PlatformCustomerProfileView.tsx`, `ProfileModals.tsx`,
`PlatformOverviewView.tsx`, `PlatformCustomersView.tsx`; `lib/`, `api/`), mocks `src/mocks/platform.ts` and
`src/mocks/handlers/platform*.ts`, locale keys `platform.*`.

Prototype: `sources/Super Admin.dc.html` (P:n = its line), served at `http://127.0.0.1:8090/Super%20Admin.dc.html` (the
server runs). It has NO payment records: its lines give layout positions only (DOC3 BR-170 «Prototype»). App:
`http://localhost:5173`, platform sign-in `/platform/login` as `admin@shoomla.az` / `demo1234` (mock). Use Playwright
(`@playwright/test` chromium) from saved scripts, one new page per width (1280 x 900, 390 x 844); close the browser in
`finally`. Never start / stop servers, never kill processes by name. Shell: no heredoc, no `python -c` / `node -e`, write
scripts with Write and run them with `node <file>`. Another agent is building a different slice in `src/` (registry
users) at the same time: read-only for you.

## Output

One file `docs/inventory/drafts/lic2-licence-payments.md` (header `Status: draft`, `Prototype: P:<ranges>`, `Gate:
docs/inventory/gates/lic2-group.md`), split into three slice sections a builder can build one after another, each
about 15-25 rows:

- LIC2a: data + profile «Lisenziya» tab: API / Zod for `licence`, payments list read, record payment dialog (fields of
  Q734 a: paidOn, amount ₼ with qəpik, paidUntil prefilled previous paidUntil + 1 month or today + 1 month, optional
  reference; validation of BR-170), void with reason (Q735 a: confirm, reason 5 .. 500, voided row stays marked), the
  farm limit dialog on its own (BR-169, reason; what is left of today's licence dialog), the tab's rows (paid-until,
  days left, last paid, history from the payments list and the `lic` journal rows), the profile head / meta line
  (PR-6b), the mock store and handlers with every BR-170 rule and error.
- LIC2b: «Lisenziya & tarif» page (rows by `paidUntil`, columns, KPIs `farmUseBp` as a whole percent where the
  prototype prints one (gate R2-3: P:996, P:604-605), `dueSoonCount`, `overdueCount`, `receivedThisMonthAmount`),
  İcmal KPI (Q740 b), customers list sort `paidUntil` and its column / row text, plan texts removed everywhere.
- LIC2c: alerts (payment kinds, NO_PAYMENT, trial kinds; profile alert box, İcmal «Diqqət tələb edir», list health),
  status dialog TRIAL with required `trialUntil` (Q737 a, BR-168 rules), the customer's own audit journal rows for a
  payment record / void (Q741 a: words in `src/features/audit/labels.ts`, mock journal), platform journal `lic` detail.

Per slice: `## Rows` (`| id | element | source (P:line / Q-n / BR-n) | status | ref |`, status `open` for anything to
build, `built` only with a checked `file:line` that already does it, `n-a` / `deferred` with the owner answer that
removes it: every plan / monthly-price row is `n-a (Q733)`) and `## Behaviour table` (`| # | input / action | expected
| source |`): empty, 0, invalid, decimal amount, same value again, focus + Tab, Escape / outside click (Q717 a close rule),
double click (one request), failed request (422 per field, 409 void twice, 500), no data, many pages, 390 layout. Every
expected text in Azerbaijani as the app will show it, every money / date format the app already uses for the same kind
of value (cite the helper). Cite the live prototype state you opened for each layout row (json key of your run output).
Where the owner's answers leave a real gap, write it at the end under «Questions» with your recommended default (next
free Q number: grep `Q7[4-9][0-9]` in `MORNING_QUESTIONS.md` and `docs/questions/`); do not write into
`MORNING_QUESTIONS.md` yourself.

Also list, in a section «Old rows to update», every row of the existing SA inventories that LIC2 makes stale (id, file,
new status once LIC2 is built).

## Report back (short)

File written, row counts per slice, questions found, anything you could not verify live.
