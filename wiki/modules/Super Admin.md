---
type: module
updated: 2026-12-24
tags: [module, platform, super-admin]
---
# Super Admin (Platform Panel)

Lazy-loaded `/platform/*` route tree inside `shoomla-front` (`src/features/platform/`) with isolated platform auth, plus tenant-side suspended login card and support-session bar.
Architecture option `(a)` approved by owner on 2026-12-08. Backend contract: `docs/backend/DOC3-2026-12.md` (BR-161 .. BR-178). Prototype logic map: [[Super Admin Logic]].

## Backend sync (Phase BS, 2026-12-24)

Source: repo `docs/backend/sync-2026-12/a5.md`, `bs6-security.md`. Wins over older lines of this page where they differ.

- The panel works on the real backend. There is no platform refresh route (BR-178 open) and the app no longer calls it: every reload
  and every expired token (60 min) means a new sign-in.
- A support session lasts 30 min, +15 each, 120 at most, and outlives the platform token. After a reload only «+15» and
  «Bitir» are offered; to enter again, end it first.
- In a support session there is no «Mən» in the person lists: a named employee must be picked.
- «Çıxış» ends every session of that administrator and the open support session. No live script may press it.
- Changes of a silent support session are not in the customer's journal, only in the platform's.
- The list shows `trialDaysLeft`; the export answers JSON with `content` and `fileName`. On a repeated create `inviteLink` is null.
- Only the farm limit is enforced; an unpaid licence or an ended trial blocks nothing. A customer cannot be deleted.

## Architecture & Auth Isolation
- **Routes (`src/shared/config/routes.ts`, `src/app/router.tsx`):** `/platform/login`, `/platform`, `/platform/customers`, `/platform/customers/:orgId`, `/platform/licences`, `/platform/sessions`, `/platform/audit` — all lazy-loaded into `platform-*.js` (~16.4 KB gzip); tenant entry stays 63.7 KB gzip.
- **Isolated HTTP client (`src/features/platform/api/platformClient.ts`):** separate in-memory Zustand store (`usePlatformAuthStore`), no refresh call since 2026-12-24 (the route does not exist, BR-178): a reload or an expired token goes to the platform sign-in.
- **Org-entry safety:** `useSessionStore` tracks `isPlatformEntry: true` when entering a customer app via «Müştəri panelinə keç»; `sessionBridge.ts` refuses tenant cookie refresh on org-entry tokens so an expired support session can never silently rotate into a cached tenant user.

## Built Screens (SA1 .. SA6, commit `7605a56e`)
- **SA1 Shell & Live Session Banner (`PlatformLoginPage`, `RequirePlatformAuth`, `PlatformLayout`):** sticky dark header, 5-item nav (İcmal, Müştərilər, Lisenziya & tarif, Sessiyalar, Platforma auditi), amber live-session banner with 1s `MM:SS` countdown, «Müştəri panelinə keç», «+15 dəq» (120-min cap), «Sessiyanı bitir», auto-invalidation on expiry.
- **SA2 İcmal (`PlatformOverviewView`):** 6 non-revenue KPIs (Q723 c), «Diqqət tələb edir» alerts (RED/AMBER/BLUE, click -> customer profile), «Məhsul üzrə sahə» stacked bars, «Məhsul üzrə göstəricilər» table + Cəmi footer.
- **SA3 Müştərilər (`PlatformCustomersView`, `CreateOrganizationDialog`):** search (`q`, 2..100 chars), status chips (`Hamısı`, `Aktiv`, `Sınaq`, `Dondurulub`, `Diqqət / risk`) with counts, crop filter, 5 sorts, 10/page pagination, filtered CSV export, «Yeni müştəri» create modal with one-time invite link copy (Q727 c).
- **SA4 Müştəri profili (`PlatformCustomerProfileView`, `ProfileModals`):** header, inline alerts, 7 tabs (Xülasə, Bağlar, İstifadəçilər with «Linki yenilə», Aktivlik, Lisenziya + history, Qeydlər with idempotent `clientUuid`, Platforma tarixçəsi), and 4 modals (Enter session A/B, Licence with R-51 check, Status ACTIVE/TRIAL/SUSPENDED with reason >= 5, Edit contact).
- **SA5 Operations (`PlatformLicencesView`, `PlatformSessionsView`, `PlatformAuditView`):** 3 licence KPIs + expiry-sorted list + inline «Dəyiş» modal; live session card + session history (`LIVE`/`ENDED`/`EXPIRED`, `durationMinutes`); audit search + action/mode filter groups + 25/page + CSV export.
- **SA6 Tenant Integration (`LoginForm`, `AppLayout`):** 403 `3.1-suspended` red card with reason (BR-177, Q725 a); amber viewport border + bottom support bar (`Shoomla dəstək · {admin} · {mode} · bitir {HH:MM}`, «+15 dəq», «Sessiyanı bitir» returning to `/platform` without clearing platform cache, BR-162).

## AGV check and gates (2026-12-10, supersedes the SA lines above where they differ)

The 2026-12-08 build (Antigravity) had no inventory or gate; Phase AGV audited it (`docs/audit/antigravity-2026-12-08.md`),
fixed it, and gated it per group: SA-A (shell, İcmal, Müştərilər, Lisenziya, Sessiyalar, audit, tenant side) round 1
fail, round 2 fail 1 risk, closed in `docs/inventory/gates/sa-a-group.closeout.md`; SA-B (profile + modals) round 1
pass (`sa-b-group.md`). Inventories `docs/inventory/drafts/sa-*.md` (Status: complete). What holds now:

- Search on customers and the journal from 1 character (BR-164 / BR-171 `q` 1 .. 100); both boxes 44 px.
- «Sessiyalar» history IS the journal (`GET /platform/audit?action=<every imp_*>&limit=50`, shared `PlatformAuditTable`);
  an expired session writes one `imp_expire` row «N dəq · vaxt doldu»; one minute rule `Math.max(1, Math.round(..))`
  (P:773, BR-163 / BR-184); rows written from the customer panel's bar read «· müştəri panelindən» / «N dəq · müştəri
  panelindən bitirildi» (diff `via: CUSTOMER_PANEL`, FMS P:7567 / P:7570, BR-162).
- Journal: prototype action words («İxrac», «Status», «Lisenziya»), action and mode as tone pills (shared `Badge`),
  search over customer, detail, reason and admin (P:1039), export with «Detal», 10 000-row refusal message (BR-165).
- Support bar in the customer app: a floating centred pill 14 px above the bottom, «A — auditli», never over content.
- Profile dialogs (entry, status, edit): 540 px, customer as a sub line, error above the footer, buttons at the end;
  status reason a one-line 44 px input; any changed form asks before closing, nothing closes while a request runs (Q717 a).
- Pager shows «0» on empty results; licence use rounded to a whole percent («55% dolu»).
- Licence: the plan / dates model above (SA4 licence modal, SA5 licences page) is to be REPLACED by payment records by
  bank transfer (owner Q733 .. Q739, DOC3 BR-170 rewritten `4b28ac7b`): the panel shows «ödənilib: … tarixinə qədər»,
  warning 7 days before, void with a reason, trial end date on the status dialog. Built in Phase LIC2 (next section).

## LIC2 licence by bank transfer (built 2026-12-10, closed 2026-12-11; supersedes the SA4 / SA5 licence lines above)

Sources: inventory `docs/inventory/drafts/lic2-licence-payments.md` (Status: complete; rows A-n / B-n / C-n, «Left
over»), gate `docs/inventory/gates/lic2-group.md` + `lic2-group.closeout.md`, `task_plan.md` «Phase LIC», commits
`5fa4019b` .. `5a4b5107`. Owner answers Q733 .. Q739 (`MORNING_QUESTIONS.md:4875-4968`), Q746 .. Q749 defaults a
(`docs/questions/lic2.md`), Q740 b and Q741 b answered 2026-12-11 (Q741 b: payment rows only in the platform
journal, the customer's `/audit` gets none; mock + test `q741bNoCustomerPaymentRows.test.ts`). Backend: DOC3 BR-166, BR-168 .. BR-174, BR-183.
The prototype has no payment records (DOC3 BR-170 «Prototype»): its lines give layout and alert / day wording only.

Built:

- **Payment records API + mock (LIC2a1):** record = `paidOn`, `amount`, `paidUntil` (admin picks, prefill previous + 1
  month), optional `reference`; void with a reason, never edit or delete. `licence { paidUntil, daysLeft, lastPaidOn }`;
  `daysLeft` counts to `paidUntil` (BR-170).
- **Profile «Lisenziya» tab (LIC2a2 / a3):** paid-until cells, payments list with a void action (confirm in the platform
  540 frame, 44 px buttons), «Ödəniş qeyd et» (`RecordPaymentDialog`) and «Limiti dəyiş» (farm limit dialog) wrapping as
  one group; the limit has a − / + stepper 44 x 44 from active farms to 99, typing kept (R-51). Head meta without plan.
- **«Lisenziya» page (LIC2b):** nav and title lose «tarif»; five KPIs «Bu ay daxil olan» (`receivedThisMonthAmount`),
  «Bağ istifadəsi» («N% dolu»), «7 gündə bitən» (`dueSoonCount`), «Gecikən» (`overdueCount`), «Limiti dolan»; list
  `sort=paidUntil` (null first, TRIAL by `trialUntil`), 25 a page; row «Ödənilib (tarixə qədər)» DD.MM.YYYY + «N gün» /
  «N gün keçib» (red < 0, amber 0 .. 7), ACTIVE without a record amber «Ödəniş qeydi yoxdur», TRIAL «Sınaq: date» (day
  count from `trialDaysLeft` since 2026-12-24, AN-389); row buttons «Ödəniş» / «Limit» 44 high; empty list «Hələ müştəri yoxdur.», no pager.
- **İcmal:** KPI «Bu ay daxil olan» at the prototype's «Aylıq gəlir» place (6th card).
- **Müştərilər:** sort «Ödəniş tarixi» (`sort=paidUntil`), column «Ödənilib / Bağ»; CSV (mock) in the list's sort,
  column «Ödənilib (tarixə qədər)», status words «Aktiv / Sınaq / Dondurulub», whole manat (BR-165).
- **Alerts (LIC2c1):** `PAYMENT_OVERDUE` red «Ödəniş gecikib», `PAYMENT_DUE` amber 0 .. 7 days «Ödəniş yaxınlaşır»,
  `NO_PAYMENT` amber (ACTIVE only) «Ödəniş qeydi yoxdur», `TRIAL_EXPIRED` / `TRIAL_EXPIRING` from `trialUntil` with the
  7-day window (was 30); `LICENCE_*` kinds removed. INACTIVE has no status condition (BR-172). Statistics count by kind.
  Overdue payment or expired trial changes no status (C-17).
- **Status dialog (LIC2c2):** «Sınaq» shows required «Sınaq bitir *» (`min` today), sent as `trialUntil` only with TRIAL;
  a TRIAL customer can extend only the date (TRIAL -> TRIAL, own words `EXTEND`, reason required).
- **Journals (LIC2c3):** platform `lic` detail «Ödəniş 250,50 ₼ · ödənilib: … → … · qəbz: …», void + «· səbəb: …»,
  limit «limit 5 → 6 · səbəb: …»; status row «Aktiv → Sınaq · sınaq: — → date». No payment row in the customer
  journal `/audit` or the profile «Aktivlik» (Q741 b, 2026-12-11; was built under the default a).

Builder decisions (inventory «Left over», closeout):

- A `lic` row is a payment / void by its `operation` (backend point 2), any other `lic` row by its diff; no «qəbz» part
  without a reference.
- Status dialog checks the date before the reason; on TRIAL the same date gives «Heç nə dəyişməyib.» before the
  past-date rule; a date left by switching status stays in the field but is not sent.
- Mock `trialUntil` 422 rule ids are the mock's own (`platform-trial-until`, `-status`, `-past`,
  `src/mocks/handlers/platform.ts:1123-1141`); the app maps `-past` to the past-date words, any other to «required».
- Gate r1 bug C-1 fixed: the platform mock's «today», alert days, month window and seed use the local calendar day.
- Customers list keeps the pager «0» on an empty result (prototype `sources/Super Admin.dc.html:929`, R2-1 n-a).

Plan fields removed: `licence.plan` / `startsOn` / `expiresOn`, `licencePlanSchema`, `LicencePlan`, `licencePlanLabel`,
`updateLicence`, the combined plan dialog, `platform.plan.*` and the plan / date locale keys, audit field labels
`plan / startsOn / expiresOn`, the mock's `org.licence` and `MockLicencePlan` (inventory «Left over», B-24).

Open nits kept (closeout): shared `Modal` lock frame of every PROTO_FRAME dialog (`ProfileModals.tsx:51`: 390 card 350
at x 20, fields 302 vs prototype 366 / 330; × 28 vs 44); B-6 İcmal grid backlog (2 columns of 494 at 1280, prototype 6 + 1
of 161); B-7 «CSV ixrac» 34 high. DOC3 points from the closeout (TRIAL CSV cell, void diff shape, rule ids) were applied
in the DOC3 revision of 2026-12-11 (`docs/backend/DOC3-review-2026-12-11.md` «Resolution» L-1 .. L-16).

## Explicitly Excluded (Owner Decisions)
- Platform roles (Owner/Dəstək/Analitik), «Super adminlər» page, admin switcher, masked customer names (Z-30.1 a).
- MFA (Z-30.6 a).
- Licence prices, monthly revenue («Aylıq gəlir»), `mrr` sort, monthly preview (Q723 c).
- «DEMO müştərilər» toggle (prototype-only).
