---
type: prototype-map
updated: 2026-12-08
tags: [prototype, platform, super-admin]
---
# Super Admin Logic

Prototype logic map for Phase SA (Super Admin platform panel + tenant-side integration).
Sources: `sources/Super Admin.dc.html` (`P:n`), `sources/agri FMS.dc.html` (`FMS P:n`), `docs/backend/DOC3-2026-12.md`
(BR-161 .. BR-178), owner answers 2026-12-07 (`docs/questions/sa.md`: Q723 c, Q724 a, Q725 a, Q726 a, Q727 c) and
2026-12-08 architecture decision (`SA1 a`: `/platform/*` lazy-loaded route tree in `shoomla-front` with isolated
platform auth).

Excluded by owner decisions (not built):
- Platform roles (Owner / Dəstək / Analitik), «Super adminlər» page, admin switcher, masked customer names (Z-30.1 a).
- MFA (Z-30.6 a).
- Licence prices, monthly revenue («Aylıq gəlir»), `mrr` sort, monthly preview (Q723 c).
- «DEMO müştərilər» toggle (prototype-only tooling).

## 1. Layout, Header, Live Session Banner & Nav (`P:13-79`, `P:840-860`, `P:1012-1018`)
- Header (`P:22-37`): sticky dark top bar (`bg-ink` / `#0f172a`), `S` green tile, «Shoomla · Platforma» / «Super admin paneli», sign-out button.
- Live session amber banner (`P:39-54`): shown whenever `GET /v1/platform/session` (BR-161) returns a live session.
  - Text: «Aktiv sessiya: {orgName} · {mode} · {admin} · qalan {MM:SS}» (1s countdown).
  - Actions: «Müştəri panelinə keç» (enters tenant app with org-entry token), «+15 dəq» (extends up to 120-min cap), «Sessiyanı bitir».
- Sidebar (`232px` desktop, horizontal scroll bar mobile) with 5 nav items (`P:852-859`):
  1. «İcmal» (`/platform`)
  2. «Müştərilər» (`/platform/customers`, also active on `/platform/customers/:orgId`, count = total orgs)
  3. «Lisenziya & tarif» (`/platform/licences`)
  4. «Sessiyalar» (`/platform/sessions`, badge «1 aktiv» when a session is live)
  5. «Platforma auditi» (`/platform/audit`, count = total audit rows)

## 2. Views
- **İcmal (`P:81-159`, BR-172, BR-173):** 6 KPIs (Müştərilər `aktiv · sınaq · dondurulub`, Ümumi sahə, Əkilmiş, Yığım, Satış, Lisenziya `active / limit`), «Diqqət tələb edir» top 8 alerts (RED/AMBER/BLUE, click → customer profile), «Məhsul üzrə sahə» bars (planted vs unplanted), «Məhsul üzrə göstəricilər» table + Cəmi footer.
- **Müştərilər (`P:161-200`, BR-171, BR-165, BR-176):** search (`q`), status chips (`Hamısı`, `Aktiv`, `Sınaq`, `Dondurulub`, `Diqqət / risk`), crop filter, sort (`Sahə ↓`, `Satış ↓`, `Son aktivlik`, `Bitmə tarixi`, `Ad (A–Z)`), 10/page, CSV export, plus «Yeni müştəri» create modal with `phone` / `region` and one-time invite link copy (Q727 c).
- **Profil (`P:202-328`, BR-174, BR-175, BR-176):** header (name, status pill, owner · region · email · phone, edit contact button, «Profilə daxil ol» / «Sessiya aktivdir», «Lisenziya», «Dondur / Aktivləşdir / Sınaq», inline alerts) + 7 tabs: Xülasə, Bağlar, İstifadəçilər (with «Linki yenilə» Q727 c), Aktivlik (last 40 tenant audit rows), Lisenziya (+ history), Qeydlər (internal notes, min 3 chars), Platforma tarixçəsi.
- **Lisenziya & tarif (`P:330-348`, BR-170):** 3 KPIs (Bağ istifadəsi, 30 gündə bitən, Limiti dolan) + customer licences list sorted by expiry ascending with progress bar and «Dəyiş» button.
- **Sessiyalar (`P:350-373`, BR-161, BR-163):** live session card + history table (`LIVE` / `ENDED` / `EXPIRED`, `durationMinutes`).
- **Platforma auditi (`P:404-432`, BR-164, BR-165, BR-166):** search (`q`), action filter (`all`, `Sessiyalar`, `Yalnız səssiz (B)`, `Səssiz dəyişikliklər`, `Lisenziya`, `Status`, `Daxili qeyd`, `Panelə giriş`, `İxrac`, `Müştəri yaradılıb`, `Dəvət linki`), 25/page, CSV export.

## 3. Modals (`P:437-507`, `P:749-800`)
- **«Profilə daxil ol»:** Mode A (Auditli, reason ≥ 10 chars required) vs Mode B (Səssiz, no reason); 30-min session; blocked if another session is active.
- **«Lisenziya və tarif»:** plan (`START` / `STANDARD` / `PRO`), `farmLimit` (≥ active farms R-51), `startsOn` / `expiresOn` (`expiresOn >= startsOn`), `reason` (≥ 5 chars).
- **«Status dəyiş» (Dondur / Aktivləşdir / Sınaq, Q724 a, BR-168):** target status (`ACTIVE` / `TRIAL` / `SUSPENDED`), `reason` (≥ 5 chars).
- **«Yeni müştəri» (Q727 c, BR-176):** `name`, `owner.name`, `owner.email`, optional `phone` / `region`; shows one-time invite link with copy button after 201.
- **«Müştəri məlumatını redaktə et» (Q727 c, BR-176):** `name`, `phone`, `region` (`PATCH /v1/platform/organizations/{orgId}`).

## 4. Tenant-side (`FMS P:77-84`, `FMS P:123-129`, `FMS P:7549-7571`, `FMS P:8386-8391`, BR-162, BR-177)
- **Frozen sign-in card:** on 403 `3.1-suspended`, red card «Hesabınız dondurulub» + «Panelə giriş üçün lisenziya tələb olunur... Məlumatlarınız silinmir.» + `Səbəb: {reason}` when present.
- **Support-session banner:** when tenant app runs on an org-entry token (`GET /v1/auth/me` returns `platformSession`), amber viewport border + bottom bar `Shoomla dəstək · {admin} · {mode} · bitir {HH:MM}`, «+15 dəq», «Sessiyanı bitir» (returns to `/platform`).
