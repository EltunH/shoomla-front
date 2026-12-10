---
type: module
updated: 2026-12-10
tags: [module, platform, super-admin]
---
# Super Admin (Platform Panel)

Lazy-loaded `/platform/*` route tree inside `shoomla-front` (`src/features/platform/`) with isolated platform auth, plus tenant-side suspended login card and support-session bar.
Architecture option `(a)` approved by owner on 2026-12-08. Backend contract: `docs/backend/DOC3-2026-12.md` (BR-161 .. BR-178). Prototype logic map: [[Super Admin Logic]].

## Architecture & Auth Isolation
- **Routes (`src/shared/config/routes.ts`, `src/app/router.tsx`):** `/platform/login`, `/platform`, `/platform/customers`, `/platform/customers/:orgId`, `/platform/licences`, `/platform/sessions`, `/platform/audit` — all lazy-loaded into `platform-*.js` (~16.4 KB gzip); tenant entry stays 63.7 KB gzip.
- **Isolated HTTP client (`src/features/platform/api/platformClient.ts`):** separate in-memory Zustand store (`usePlatformAuthStore`), separate `/v1/platform/auth/refresh` cookie flow (BR-178), deduplicated `restorePlatformSession()`, and `platformSignedOutMarker` so failed logout network calls cannot revive a session.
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
  warning 7 days before, void with a reason, trial end date on the status dialog. Phase LIC2 builds it; until then
  every licence-dialog nit is `deferred (Q733)`.

## Explicitly Excluded (Owner Decisions)
- Platform roles (Owner/Dəstək/Analitik), «Super adminlər» page, admin switcher, masked customer names (Z-30.1 a).
- MFA (Z-30.6 a).
- Licence prices, monthly revenue («Aylıq gəlir»), `mrr` sort, monthly preview (Q723 c).
- «DEMO müştərilər» toggle (prototype-only).
