---
type: module
updated: 2026-12-08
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

## Explicitly Excluded (Owner Decisions)
- Platform roles (Owner/Dəstək/Analitik), «Super adminlər» page, admin switcher, masked customer names (Z-30.1 a).
- MFA (Z-30.6 a).
- Licence prices, monthly revenue («Aylıq gəlir»), `mrr` sort, monthly preview (Q723 c).
- «DEMO müştərilər» toggle (prototype-only).
