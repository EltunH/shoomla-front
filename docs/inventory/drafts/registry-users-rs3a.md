# Inventory: registry - «Sistem girişi & Rollar» users part: users table, user form, deactivation, «İşçi qeydi» link, «Kassa icazəsi» cell + modal with the period-lock delegation, «Sistem» sub-nav head (group RS, slice RS3a, audit AR-02 part 2)

Status: draft (2026-11-18: inventory + prototype live runs, group RS step 1; 2026-11-19: built, see «Build»; gate pending)
Scope: group RS (registry part 2: İşçilər, Günəmuzd kateqoriyaları, Sistem girişi & Rollar, Tənzimləmələr), slice RS3a:
the users half of the tab `registryTab==='users'` for audit AR-02 (`docs/AUDIT_2026-11-03.md:170`): the «Sistem» group
head and item in the sidebar sub-nav / phone «Bölmə» select, the tab header, the info banner, the «İstifadəçilər» card
(table, cells, footer), the user form (create / edit), the deactivate switch and its sign-in effect, the «İşçi qeydi»
bridge to the İşçilər tab, the «Kassa icazəsi» summary button and modal with the per-farm «Pul verir» / «Pul qəbul
edir» toggles and the «Dövr kilidini idarə edir» delegation. The role matrix, the role modal and «Yeni rol» are slice
RS3b (`docs/inventory/drafts/registry-roles-rs3b.md`). The kassa modal is shared with the İşçilər tab's «Kassa
icazəsi» column (slice RS1): it is inventoried here once; RS1 rows say «kassa: RS3a».
Size: 32 element rows (above the ~15-20 target). Proposed split for the build: RS3a-1 users list + form + switch +
link (I-1 .. I-15, I-25 .. I-32, 23 rows) and RS3a-2 kassa cell + modal + delegation (I-16 .. I-24, 9 rows, built
together with the RS1 staff column that opens the same modal).
Prototype: P:2706-2711 (banner), P:2712-2720 (users card, table, footer), P:4411-4443 (kassa modal); logic P:7051-7056
(base accounts), P:7853-7858 (`currentUserName`, `allSysUsers`, `roleNamesAll`), P:7881-7890 (`_isSahibName`,
`canLock`, `kassaCan`, `currentUserRole`), P:8345-8347 (`statusBadge`), P:9594-9614 (kassa summary, toggles,
delegation), P:10070-10089 (user rows, switch, edit, link), P:16331-16332 (role / scope options), P:16343 (form),
P:16478-16480 (edit save), P:16585-16590 (create save), P:16629 (header «+»), P:16719-16734 (sign-in checks),
P:16755-16758 (title, subtitle, primary label), P:8613-8614 (sub-nav), P:2680, P:7136-7139 (phone select). Readers
P:11338-11342, P:15407-15416 (person options), P:16116 (`canLock`), P:7871 (`canSeeMoney`). Every P:line above was
re-read in `sources/agri FMS.dc.html` on 2026-11-18.
Map: `wiki/prototype/Registry Users Logic.md` §1-§4, §7 (`:21-142`, `:184-189`), Live checks (`:191-217`); frame
`wiki/prototype/Registry Logic.md` §2, §3, §7. Map fixes found live are marked «map fix».
Gate: docs/inventory/gates/registry-staff-settings-rs.md (one group gate for RS, repo `CLAUDE.md` «Group run order»)
API: AN-12 (effective permissions), AN-91 / AN-116 (cash flags on person options), AN-107 (period-lock delegates),
AN-207 (registry catalogue write rule, the pattern); backend `sources/uploads/agri/texniki-hesabat/03-modullar/3.02-users.md`
(10 endpoints, `:59-72`) and `04-rollar-rbac.md` §4.5.2 (`:193-206`); proposed AN-new-RS3-1 .. AN-new-RS3-7
(«Proposed API needs», not filed in `docs/API_NEEDS.md` yet).

Draft convention (as the RC step-1 drafts, `a6fdfad`): `built` only where the app already has the piece with a real
`path:line` (a shared part the slice reuses unchanged); every other row is `api-need` with the proposed AN it needs,
`n-a` with its evidence; the column `plan` says what the slice does (build / reuse / extend). The guard reads the
first five columns only; refs are re-read after the build.

## Live runs (2026-11-18)

Script `scripts/parity/s3-rs/rs3-proto.mjs [width] [part]` (helpers `scripts/parity/s3-rs/rs-h.mjs` over
`scripts/parity/s3-rc/rc1-h.mjs`), prototype served from `sources/` on 8090, owner data `agri-data-2026-11-03.json`,
Sahib (`sahib@agroshefa.az`) on Quba Bağı unless named, a throw-away browser context per part. Parts used here: users,
userform, switch, link, kassa, readonly, writer, allfarms, scroll. Outputs `scripts/parity/s3-rs/out/rs3-proto-{1280,390}-{part}.txt`.

### Prototype, observed (live)

- L-1 Header (`rs3-proto-1280-users.txt` U1): title «Sistem girişi & Rollar», subtitle «Reyestr · Sistem», header
  buttons only «Yeni istifadəçi»; no search bar, no list card, no phone cards (U1c `[false,0]`, also at 390).
- L-2 Banner verbatim as P:2709 (U1b): «Proqrama girənlər və görə bildikləri — … «İşçi qeydi» sütunu körpüdür: login
  sahibi eyni zamanda İşçilər tabında qeyddirsə «qeydə bax» keçidi çıxır, deyilsə «—».» It names «+ Yeni qeyd» and
  «MVP-də parolsuz demo, real parol backend-də (R-21)».
- L-3 Users card (U2, U4): head «İstifadəçilər» 15px / 600, padding 15px 20px, border-bottom #f1f5f9; table 982 wide at
  1280; columns «AD · ROL · BAĞ ƏHATƏSI · STATUS · KASSA ICAZƏSI · İŞÇI QEYDI · ''»; th 11px / 600 #94a3b8 upper case,
  padding 10px 20px (first) / 10px 12px; rows 55 high, td padding 11px 20px / 11px 12px. 10 rows: base Elçin Şəfa
  (Sahib, Bütün bağlar), Rəşad Hüseynov (Operator (briqadir), Quba Bağı), Zaur Əliyev (Aqronom, Bütün bağlar), then the
  owner's 7 created accounts (Test Testov Mühasib, Kamran Vəliyev Operator, QA-İstifadəçi, QA-S Mühasib Aysel, QA-S
  Aqronom Orxan, QA-S Operator Vüsal, QA-S Baxış Nigar).
- L-4 Cells (U5 .. U5g): avatar 30×30 radius 50% #f0fdf4 / #15803d 11px / 700 («EŞ», «Q» for «QA-İstifadəçi»); name
  13px / 600 #0f172a; e-mail 11px #94a3b8 (base names from the fixed map); note 11px #b45309 `max-width:260px`; role
  pill 11.5px / 600 #15803d on #f0fdf4, radius 999, padding 2px 10px; base status badge «aktiv» 11.5px / 600 #15803d on
  #dcfce7, padding 3px 10px; kassa button 12.5px / 600, padding 6px 0, min-height 32, underline, #94a3b8 for «İcazə
  yoxdur», #15803d otherwise; footer 11.5px #94a3b8 line 17.8px, padding 11px 20px, verbatim P:2719.
- L-5 A note longer than 45 characters is cut: «Bu çox uzun qeyddir, qırx beş simvoldan uzund…» (U7).
- L-6 Base rows: badge «aktiv», no switch, no pencil; created rows: switch 40×22 #16a34a «Aktivdir — söndürsən girişi
  bağlanar (hesab silinmir)» + pencil «Redaktə et» (U2).
- L-7 Kassa summaries (U9, U8b): Elçin Şəfa «Sahib — hər yerdə» (#15803d), most «İcazə yoxdur», QA-S Mühasib Aysel
  (scope QA-SEZON, one farm) «verir, qəbul edir»; Test Testov (scope «Bütün bağlar» = 7 farms) after «Pul verir» on
  Quba Bağı and the lock delegation: «Quba: verir · dövr kilidi» (farm label without « Bağı», prefix only with more than
  one farm).
- L-8 Form «Yeni istifadəçi» (`rs3-proto-1280-userform.txt` F1; `-390-userform.txt`): card 880×623 at 1280, 350×617 at
  390, z 80; fields «Ad Soyad *» (ph «məs. Kamran Vəliyev», maxLength 120, 812×44), «E-poçt (giriş açarı) *» (ph «məs.
  kamran@agroshefa.az»), «Rol *» select «Operator (briqadir), Aqronom, Baxış, Mühasib, QA-Rol, QA-S Baxış, Sahib»
  (first preselected, Sahib last), «Bağ əhatəsi *» select «Bütün bağlar, Quba Bağı, Şamaxı Bağı, Test, QA-Bağ, qa-bağ,
  QA-SEZON, QA-SEZON-2», «Qeyd (istəyə bağlı)» textarea (ph «sərbəst qeyd», 812×85); note «Qeyd birbaşa Reyestrə yazılır
  və formada avtomatik seçili olur.»; «Əlavə et» 91×39, «Ləğv et». Focus stays on the page button «Yeni istifadəçi»
  (F1b). Escape and a click outside keep it open (F2).
- L-9 Gate (F3): name «» / «Q» / « Q » or e-mail «q» → #cbd5e1 `not-allowed`; «QA» + «qa» → #16a34a.
- L-10 E-mail on create (F4): «qamap», «@x.az» → error toast «! E-poçt düzgün deyil — giriş açarıdır, məs.
  ad@agroshefa.az», modal stays; «a@» and «ab@c» are SAVED (only the «@» position is checked); « SAHIB@agroshefa.az »,
  «Test@AgroShefa.az», «gunel@agroshefa.az» (legacy, not an account), «kamran@agroshefa.az» → toast «✓ Bu e-poçt və ya
  ad artıq var — dublikat yaradılmadı.» with the success glyph, modal stays.
- L-11 Name on create (F5): «Zaur Əliyev», «zaur eliyev», «ELÇİN ŞƏFA», «Rəşad-Hüseynov» → the same duplicate toast.
- L-12 Valid create with untouched selects (F6): toast «Yadda saxlanıldı», audit «Reyestr · yaradıldı · — →
  istifadəçi: QA Map İstifadəçi (qamap@agroshefa.az) · rol · » (empty role and scope in the audit), stored role
  «Operator (briqadir)», scope «Bütün bağlar». With role Aqronom and scope Şamaxı Bağı picked: «… · rol Aqronom ·
  Şamaxı Bağı» (F6c). Double click on «Əlavə et» writes one account (F7).
- L-13 Edit (F8 .. F12): «Redaktə — istifadəçi» 880×663 (350×695 at 390), fields prefilled, the amber «Köhnə qeydlər
  dəyişdirilmir …» note, buttons «Yadda saxla», «Ləğv et», no «Sil»; e-mail «qamap-yox» → «! E-poçt düzgün deyil.»
  (shorter text), stays open; e-mail changed to «Test@agroshefa.az» → SAVED: two accounts with test@agroshefa.az
  (map fix: confirmed, the edit has no clash check); rename to «Zaur Əliyev» → SAVED, two «Zaur Əliyev» rows; save
  unchanged → «✓ Kamran Vəliyev yeniləndi», audit «Reyestr · redaktə edildi · istifadəçi: kamran@agroshefa.az → Kamran
  Vəliyev» (the old e-mail always on the left).
- L-14 Switch (`rs3-proto-1280-switch.txt`): Kamran off → toast «✓ Kamran Vəliyev deaktiv edildi — girişi bağlandı»,
  audit «İstifadəçilər · deaktiv edildi · Kamran Vəliyev (kamran@agroshefa.az)», switch #cbd5e1, title «Hesab deaktivdir
  — giriş bağlıdır; klik → aktivləşdir», key `sysusers|kamran@agroshefa.az`, row NOT dimmed (opacity 1); on → «✓ Kamran
  Vəliyev aktivləşdirildi», key removed. No confirm. Double click → 2 audits, both toasts, ends active.
- L-15 Sign-in of the deactivated account (S5): stays on the login form, audit «Giriş · ⛔ giriş cəhdi · deaktiv hesab
  — giriş bloklanıb»; the P:16722 toast «Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə saxlayın.» was not seen
  on the login screen (neither the z 130 stack nor the page text, 250 ms after the click): not verified.
- L-16 «İşçi qeydi» (`rs3-proto-1280-link.txt`): a new account «Elnur Məmmədov» (the name of an İşçilər person) shows
  «qeydə bax» 12.5px / 600 #0369a1 underline offset 3px pointer; click → title «İşçilər» and the staff detail «Elnur
  Məmmədov» (Vəzifə Suvarma operatoru … Balans «−1 600 ₼ — veriləcək», «Sil», «Redaktə et»), 880×454 z 80. The kassa
  summary of that account stays «İcazə yoxdur» although the staff person of the same name is a separate kassa key set.
- L-17 Kassa (`rs3-proto-1280-kassa.txt`, `-390-kassa.txt`): Sahib row → toast «✓ Sahib həmişə icazəlidir —
  dəyişdirilmir.», no modal. Kamran (scope Quba Bağı): overlay rgba(15,23,42,.42) z 65, card radius 16 880×448 at 1280
  (350×588 at 390), shadow `0 24px 70px rgba(15,23,42,.28)`; texts «Kassa icazəsi», «Kamran Vəliyev», the lead text, farm
  box «Quba Bağı» with «Pul verir» / «Pul qəbul edir» (387×44 each at 1280), the system-user note, the amber box «Dövr
  kilidini idarə edir» + note, «Bağla» (#0f172a, 74×44). Toggles: «✓ Kamran Vəliyev — Quba Bağı: pul vermə icazəsi
  verildi» / «… pul qəbulu icazəsi verildi» / «… pul vermə icazəsi alındı», audit «İstifadəçilər · kassa icazəsi
  verildi|alındı · Kamran Vəliyev · Quba Bağı · pul verir|pul qəbul edir», keys `kperm|out|Kamran Vəliyev|f1`; lock →
  «✓ Kamran Vəliyev — dövr kilidi həvaləsi verildi», audit «İstifadəçilər · dövr kilidi həvalə edildi · Kamran Vəliyev».
  Double click on a toggle → 2 audits, ends unchanged. Escape and outside click keep it open; «Bağla» closes; summary
  «qəbul edir · dövr kilidi». Staff Elnur (from İşçilər): 880×341, one farm «Quba Bağı», note «Bu şəxs işçidir (sistem
  istifadəçisi deyil) — bağlararası köçürmədə pul göndərən kimi seçilmir.», no lock box. Test Testov (scope Bütün
  bağlar): 7 farm boxes, 880×810 (U8).
- L-18 Read-only Mühasib (`rs3-proto-{1280,390}-readonly.txt`): read-only banner «Bu modulda rolunuz yalnız baxışdır —
  yazı düymələri gizlədilib. …», the same 10 rows with badges only (no switch, no pencil), no «Yeni istifadəçi», kassa
  click → «! Kassa icazəsini yalnız Sahib dəyişə bilər.».
- L-19 Non-Sahib writer (`rs3-proto-1280-writer.txt`): «QA-Rol» given Reyestr «Tam» in the role modal, a user «QA
  Yazar» with that role signs in: rows with badges only, no pencils, no matrix pencils / «Yeni rol»; «Yeni istifadəçi»
  is shown and its click toasts «! İstifadəçi idarəetməsi yalnız Sahibə açıqdır.»; kassa click toasts the same as L-18.
- L-20 «Bütün bağlar» (`rs3-proto-1280-allfarms.txt`): the same rows, kassa summaries, primary button and banner as
  on Quba Bağı (no all-farms banner: the tab is not per orchard); Kamran's kassa modal still lists his scope farm only.
- L-21 390 (`rs3-proto-390-users.txt`, `-390-scroll.txt`): no cards; the users TABLE itself scrolls sideways (table
  client 360 / scroll 826, `overflow-x:auto`), the page does not (390 / 390); modals 350 wide.

### App today

Code read (2026-11-18), no app run for this slice (the lead runs the app check): the Registry has the party and
catalogue tabs only. Sub-nav `src/app/layout/SidebarNav.tsx:30-58` (heads «Tərəflər» `:34`, «Kataloq» `:45`), tab lists
`src/shared/config/routes.ts:37-54` (`PARTY_TABS`, `CATALOG_TABS`), phone select
`src/features/registry/components/RegistrySectionSelect.tsx:23-32`, `src/pages/RegistryPage.tsx:22-23` redirects any
other segment to customers. Roles: a fixed six-value enum `src/features/auth/schemas.ts:8-15` (OWNER, ACCOUNTANT,
MANAGER, AGRONOMIST, OPERATOR, VIEWER), labels `src/shared/i18n/locales/az.json:122-129` (Sahib, Mühasib, Menecer,
Aqronom, Operator, Baxış), a fixed module matrix `src/features/auth/permissions.ts:16-23`; the signed-in user
`src/features/auth/hooks/useCurrentUser.ts:5` from `/auth/me` (`src/mocks/handlers/auth.ts:38`), demo accounts
`src/mocks/fixtures.ts:36` (repo `CLAUDE.md` «Demo logins»); the mock login (`src/mocks/handlers/auth.ts:13-24`) knows
no deactivated state. No users list, no user form, no role editor. Cash flags exist only on staff:
`canPayOut` / `canReceive` on `GET /v1/employees` (`src/features/field-work/schemas.ts:82`, `:87`; AN-91, AN-116),
seeded per employee (`src/mocks/fieldWork.ts:143-203`). Period lock: `src/features/finance/components/PeriodLockDialog.tsx:55-56`
reads `financePermissions(role).canLock`, which is `role === 'OWNER'` (`src/features/finance/permissions.ts:14`); no
delegates. The party switch confirms a deactivation and restores in one click (`src/features/registry/components/PartyActiveSwitch.tsx:12`, `:49`).

## Elements

| id   | element                                                                                                                                                                                                                                                                                           | prototype                                 | status   | ref                                                                                                | plan                                                                                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | Sidebar sub-nav head «Sistem» (10px / 700 #94a3b8 upper case) and item «Sistem girişi & Rollar» after the «İşçilər» / «Kataloq» groups (`_rgH` order); «Tənzimləmələr» item: RS4                                                                                                                  | P:8613-8614                               | built    | src/app/layout/SidebarNav.tsx:34                                                                   | extend: a «Sistem» head + item (Q198 a: listed once built)                                                                                                                 |
| I-2  | Phone «Bölmə» option «Sistem girişi & Rollar» in `registryTabs` order (after Maliyyə kateqoriyaları)                                                                                                                                                                                              | P:2680, P:7136-7139                       | built    | src/features/registry/components/RegistrySectionSelect.tsx:23                                      | extend (Q199 a order)                                                                                                                                                      |
| I-3  | Route `/registry/users`; the tab is reachable for the roles of RSQ-RS3a-1                                                                                                                                                                                                                         | P:7136-7139, P:8586                       | built    | src/pages/RegistryPage.tsx:22                                                                      | extend: a users segment renders the users view; others redirect (Q322, source answer: Sahib only, 3.02-users.md:57, :119)                                                  |
| I-4  | Header: title «Sistem girişi & Rollar», subtitle «Reyestr · Sistem», primary «Yeni istifadəçi»; no search, no list card (L-1)                                                                                                                                                                     | P:16755-16758, P:17101                    | api-need | AN-new-RS3-1                                                                                       | build: users view header (reuse the PartiesView header frame)                                                                                                              |
| I-5  | Info banner, icon `info`, verbatim text (L-2) incl. «+ Yeni qeyd» and the «parolsuz demo» sentence                                                                                                                                                                                                | P:2706-2711                               | api-need | AN-new-RS3-1                                                                                       | build: text per RSQ-RS3a-8                                                                                                                                                 |
| I-6  | Users card «İstifadəçilər» (15px / 600, padding 15px 20px) with the table: 7 columns, th 11px / 600 #94a3b8 upper case 10px 20px / 10px 12px, header row #f8fafc, td 11px 20px / 11px 12px (L-3)                                                                                                  | P:2712-2716                               | api-need | AN-new-RS3-1                                                                                       | build                                                                                                                                                                      |
| I-7  | Rows: every account of the organisation; prototype base 3 first then created in order, no sort, no search (owner data 10 rows)                                                                                                                                                                    | P:7051-7056, P:7857, P:10073              | api-need | AN-new-RS3-1                                                                                       | build: `GET /v1/users` order; paging per the backend (20/100)                                                                                                              |
| I-8  | Ad cell: avatar initials of the first two words 30×30 #f0fdf4 / #15803d 11px / 700; name 13px / 600; e-mail 11px #94a3b8; note 11px #b45309 max 260px, cut to 45 + «…» (L-4, L-5)                                                                                                                 | P:2717, P:10076-10079                     | api-need | AN-new-RS3-1                                                                                       | build (`note` is not a backend field: AN-new-RS3-1)                                                                                                                        |
| I-9  | Rol pill 11.5px / 600 #15803d on #f0fdf4, radius 999, padding 2px 10px; label from the role                                                                                                                                                                                                       | P:10089                                   | built    | src/shared/i18n/locales/az.json:122                                                                | reuse the role labels `shell.roles.*`; build the pill                                                                                                                      |
| I-10 | Bağ əhatəsi: «Bütün bağlar» or the farm label(s) 13px #475569                                                                                                                                                                                                                                     | P:2717                                    | api-need | AN-new-RS3-1                                                                                       | build: label(s) from `allFarms` / farm ids (RSQ-RS3a-4; Q325, source answer: 3.02-users.md:93)                                                                             |
| I-11 | Status: Sahib on a created row → switch; else badge «aktiv» #dcfce7 / #15803d or «deaktiv» #f1f5f9 / #475569; base rows always badge (L-4, L-6)                                                                                                                                                   | P:10080-10085, P:8345-8347                | api-need | AN-new-RS3-3                                                                                       | build: badge for the backend status (RSQ-RS3a-2; Q323 changed to b, source 3.02-users.md:102, :67-69, :123), switch per RSQ-RS3a-3 (Q324, source answer: 3.02-users.md:77) |
| I-12 | Deactivate switch 40×22: titles, toasts «{name} deaktiv edildi — girişi bağlandı» / «{name} aktivləşdirildi», audit; no confirm; row not dimmed; double click = 2 toggles (L-14)                                                                                                                  | P:10080-10084                             | api-need | AN-new-RS3-3                                                                                       | build: confirm the deactivation (owner rule, as PartyActiveSwitch.tsx:49), one request in flight                                                                           |
| I-13 | A deactivated account cannot sign in (audit «⛔ giriş cəhdi · deaktiv hesab»), drops out of the person options (L-15)                                                                                                                                                                             | P:16722, P:11339, P:15410                 | api-need | AN-new-RS3-3                                                                                       | extend the mock login (401 with a deactivated code) and the person options                                                                                                 |
| I-14 | Pencil «Redaktə et» 32×32 only for Sahib on created rows; opens «Redaktə — istifadəçi»                                                                                                                                                                                                            | P:10078, P:10086                          | api-need | AN-new-RS3-2                                                                                       | build (rows per RSQ-RS3a-3; Q324, source answer)                                                                                                                           |
| I-15 | No delete of an account anywhere (no `delFn`, edit has no «Sil», L-13)                                                                                                                                                                                                                            | P:10072, P:10086                          | n-a      | not a control: absent in the prototype (live F8) and in the backend (3.02-users.md:80 «Silmə YOX») | none                                                                                                                                                                       |
| I-16 | «Kassa icazəsi» cell: summary text («Sahib — hər yerdə», «{farm}: verir, qəbul edir · …», «dövr kilidi», «İcazə yoxdur») as a text button, colours #94a3b8 / #15803d, title «Kassa icazəsi — kim pul verə / qəbul edə bilər» (L-7)                                                                | P:9596-9602                               | api-need | AN-new-RS3-5                                                                                       | build: text from the per-farm flags of the backend                                                                                                                         |
| I-17 | Kassa click: Sahib row → «Sahib həmişə icazəlidir — dəyişdirilmir.»; signed-in role not Sahib → error toast «Kassa icazəsini yalnız Sahib dəyişə bilər.»; else the modal (L-17, L-18)                                                                                                             | P:9600                                    | api-need | AN-new-RS3-5                                                                                       | build: for a non-Sahib the cell is plain text (RSQ-RS3a-6)                                                                                                                 |
| I-18 | Kassa modal frame: overlay .42 z 65, card radius 16 padding 22 max 440 (880 / 350 live), head tile `wallet`, «Kassa icazəsi» + name, lead text; Escape / outside keep open; «Bağla» #0f172a 44 high closes (L-17)                                                                                 | P:4411-4420, P:4440-4442, P:9603          | api-need | AN-new-RS3-5                                                                                       | build (shared Modal; Escape / outside per the RC1 residual I-29)                                                                                                           |
| I-19 | One box per farm of the person (user: scope farms, «Bütün bağlar» = every farm; staff: own farm) with «Pul verir» / «Pul qəbul edir» buttons 44 high and a 40×22 switch each (L-17)                                                                                                               | P:9594-9595, P:9609-9610, P:4421-4430     | api-need | AN-new-RS3-5                                                                                       | build                                                                                                                                                                      |
| I-20 | Toggle: flips one flag; toast «{n} — {farm}: pul vermə\|pul qəbulu icazəsi verildi\|alındı»; audit; double click = 2 writes (L-17)                                                                                                                                                                | P:9604-9605                               | api-need | AN-new-RS3-5                                                                                       | build: one request in flight; removal confirmed per RSQ-RS3a-7                                                                                                             |
| I-21 | Note under the farms: system user «Bağlararası köçürmədə pul göndərən kimi yalnız sistem istifadəçiləri seçilir — …» / staff «Bu şəxs işçidir (sistem istifadəçisi deyil) — …»                                                                                                                    | P:9611, P:4431                            | api-need | AN-new-RS3-5                                                                                       | build                                                                                                                                                                      |
| I-22 | Amber box (system users only): «Dövr kilidini idarə edir» toggle + note «Yalnız irəli çəkə bilər …»; toast «{n} — dövr kilidi həvaləsi verildi\|alındı», audit (L-17)                                                                                                                             | P:9608, P:9612-9613, P:4432-4438          | api-need | AN-107                                                                                             | build + extend PeriodLockDialog for delegates (RSQ-RS3a-9; Q330: rule R-54 `sources/wiki/Backend Handoff.md:304`, backend today Sahib only, 3.16-cross-cutting.md:167)     |
| I-23 | Effect of the flags: a person without the flag is not offered as payer / receiver of that farm (Sahib always); the transfer sender is a system user                                                                                                                                               | P:7888-7889, P:11338-11342, P:15407-15416 | api-need | AN-91                                                                                              | extend the person options (users join the employees, AN-new-RS3-5)                                                                                                         |
| I-24 | Footer text verbatim (L-4) incl. «Rollar hazırda görünüş səviyyəsindədir — … backend mərhələsində qurulacaq (R-21)»                                                                                                                                                                               | P:2719                                    | api-need | AN-new-RS3-1                                                                                       | build: text per RSQ-RS3a-8                                                                                                                                                 |
| I-25 | «İşçi qeydi»: «qeydə bax» link (12.5px / 600 #0369a1, underline offset 3) when an İşçilər person has the same full name → İşçilər tab + that person's detail; else «—» 12.5px #64748b (L-16)                                                                                                      | P:10074, P:10087                          | api-need | AN-new-RS3-4                                                                                       | build: link by the backend's employee id (RSQ-RS3a-5); target RS1 detail                                                                                                   |
| I-26 | Primary «Yeni istifadəçi»: non-Sahib writer → error toast «İstifadəçi idarəetməsi yalnız Sahibə açıqdır.» (L-19); Reyestr «Baxır» → hidden (L-18)                                                                                                                                                 | P:16629, P:16791                          | api-need | AN-new-RS3-2                                                                                       | build: shown to the Sahib only (RSQ-RS3a-1; Q322, source answer)                                                                                                           |
| I-27 | Form «Yeni istifadəçi»: Ad Soyad * (max 120), E-poçt (giriş açarı) *, Rol * (roles, Sahib last, first preselected), Bağ əhatəsi * («Bütün bağlar» + farms), Qeyd (istəyə bağlı) textarea, create note (L-8)                                                                                       | P:16343, P:16331-16332, P:4236-4256       | api-need | AN-new-RS3-2                                                                                       | build: the RC1 form frame (CatalogFormModal); role / scope per RSQ-RS3a-4, -RS3a-10 (Q325, Q331 source answers: 3.02-users.md:92-93, 04-rollar-rbac.md:197)                |
| I-28 | Save gate: name trimmed ≥ 2, e-mail ≥ 2, selects always pass (L-9)                                                                                                                                                                                                                                | P:16424-16432                             | api-need | AN-new-RS3-2                                                                                       | build                                                                                                                                                                      |
| I-29 | Create: «@» at index ≥ 1 else toast «E-poçt düzgün deyil — giriş açarıdır, məs. ad@agroshefa.az»; e-mail (lower case, incl. legacy gunel@ / tural@) or normalised name taken → «Bu e-poçt və ya ad artıq var — dublikat yaradılmadı.»; modal stays (L-10, L-11)                                   | P:16585-16588                             | api-need | AN-new-RS3-2                                                                                       | build: per RSQ-RS3a-11 (format, uniqueness, field error; Q332: a taken e-mail gets a generic text, 3.02-users.md:91)                                                       |
| I-30 | Create write: role default Operator, scope default Bütün bağlar; audit «— → istifadəçi: {name} ({email}) · rol {role} · {scope}»; toast «Yadda saxlanıldı»; double click one write (L-12)                                                                                                         | P:16589                                   | api-need | AN-new-RS3-2                                                                                       | build: one request in flight, invite per RSQ-RS3a-2                                                                                                                        |
| I-31 | Edit: title «Redaktə — istifadəçi», prefill, amber edit note, no «Sil»; «@» check toast «E-poçt düzgün deyil.»; NO duplicate check (two test@agroshefa.az, two «Zaur Əliyev» live); the off key moves with the e-mail; audit «istifadəçi: {old e-mail} → {name}»; toast «{name} yeniləndi» (L-13) | P:16478-16480, P:10086                    | api-need | AN-new-RS3-2                                                                                       | build: the same checks as create (RSQ-RS3a-11); e-mail change per AN-new-RS3-2 (Q332: the backend PATCH takes no e-mail, 3.02-users.md:64)                                 |
| I-32 | Escape and an outside click keep the form open                                                                                                                                                                                                                                                    | P:4228                                    | built    | src/features/registry/components/CatalogFormModal.tsx:1                                            | reuse the RC1 form frame (Escape / outside: RC1 I-29 residual)                                                                                                             |

## Behaviour table

Inputs on the prototype, Sahib, Quba Bağı unless named. «live» = the runs above (out file part code); «code» = read
from the P:line only.

| row  | input / action                                                            | prototype result                                                                                                                                                          | P:line               |
| ---- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| B-1  | open the tab (1280 / 390)                                                 | live: header, banner, users card, matrix card; no search, no cards; 390: the table scrolls inside itself                                                                  | P:2706-2732, P:17101 |
| B-2  | «Bütün bağlar» on the tab                                                 | live (allfarms B1-B3): same rows and buttons, no all-farms banner; kassa farms follow the scope, not the header farm                                                      | P:9594, P:9403       |
| B-3  | many accounts                                                             | code: no paging, no sort, no search (`allSysUsers.map`)                                                                                                                   | P:10073              |
| B-4  | no created accounts (fresh tenant)                                        | code: the three base rows only                                                                                                                                            | P:7051-7056          |
| B-5  | a note of 70 characters                                                   | live U7: cut at 45 + «…»                                                                                                                                                  | P:10077              |
| B-6  | form name «» / «Q» / « Q » / «QA» with e-mail «qa»                        | live F3: grey / grey / grey / green                                                                                                                                       | P:16430              |
| B-7  | e-mail «qamap», «@x.az»                                                   | live F4: error toast, modal stays, nothing written                                                                                                                        | P:16586              |
| B-8  | e-mail «a@», «ab@c»                                                       | live F4: saved as accounts                                                                                                                                                | P:16586              |
| B-9  | e-mail « SAHIB@agroshefa.az », «Test@AgroShefa.az», «kamran@agroshefa.az» | live F4: «Bu e-poçt və ya ad artıq var …» (success glyph), modal stays                                                                                                    | P:16587-16588        |
| B-10 | e-mail «gunel@agroshefa.az» (legacy demo, no account)                     | live F4: refused as a duplicate                                                                                                                                           | P:16587              |
| B-11 | name «zaur eliyev», «ELÇİN ŞƏFA», «Rəşad-Hüseynov»                        | live F5: refused as duplicates (`_nrmNm`)                                                                                                                                 | P:16588, P:7747      |
| B-12 | valid create, selects untouched                                           | live F6: written with Operator / Bütün bağlar; audit «· rol · »                                                                                                           | P:16589              |
| B-13 | valid create, role and scope picked                                       | live F6b-c: audit «· rol Aqronom · Şamaxı Bağı»                                                                                                                           | P:16589              |
| B-14 | double click «Əlavə et»                                                   | live F7: one account                                                                                                                                                      | P:16435              |
| B-15 | focus on open / Tab                                                       | live F1b: focus stays on «Yeni istifadəçi» (the page button); Tab walks the page behind (RC1 frame)                                                                       | P:4226-4264          |
| B-16 | Escape / outside click on the form                                        | live F2: stays open                                                                                                                                                       | P:4228               |
| B-17 | edit e-mail «qamap-yox»                                                   | live F9: «E-poçt düzgün deyil.», stays open                                                                                                                               | P:16478              |
| B-18 | edit e-mail to another account's («Test@agroshefa.az»)                    | live F10: saved, two accounts share it                                                                                                                                    | P:16478-16480        |
| B-19 | edit name to another account's name                                       | live F11: saved, two rows «Zaur Əliyev»                                                                                                                                   | P:16480              |
| B-20 | edit save unchanged                                                       | live F12: «{name} yeniləndi», audit with the old e-mail                                                                                                                   | P:16480              |
| B-21 | switch off / on                                                           | live S2-S3: toasts, audit, key; no confirm; row not dimmed                                                                                                                | P:10081-10084        |
| B-22 | switch double click                                                       | live S4: two writes, back to active                                                                                                                                       | P:10081              |
| B-23 | sign in with a deactivated account                                        | live S5: refused, audit row; toast not seen on the login screen                                                                                                           | P:16722              |
| B-24 | Sahib's own row (base)                                                    | live U2: badge «aktiv», no switch: the Sahib cannot deactivate himself                                                                                                    | P:10075, P:10080     |
| B-25 | «qeydə bax» click                                                         | live K3: İşçilər tab + the person's detail modal                                                                                                                          | P:10087              |
| B-26 | an account named like a staff person                                      | live K2b: the kassa summary of the account is separate from the staff person's                                                                                            | P:9596-9597          |
| B-27 | kassa on the Sahib row                                                    | live A1: toast, no modal                                                                                                                                                  | P:9600               |
| B-28 | kassa toggles «Pul verir» → «Pul qəbul edir» → «Pul verir»                | live A3: three writes, toasts «verildi», «verildi», «alındı»                                                                                                              | P:9604-9605          |
| B-29 | kassa toggle double click                                                 | live A5: two writes, ends unchanged                                                                                                                                       | P:9604               |
| B-30 | lock delegation on                                                        | live A4: toast, audit; summary «… · dövr kilidi»                                                                                                                          | P:9612-9613          |
| B-31 | kassa modal Escape / outside / «Bağla»                                    | live A6-A7: stays / stays / closes                                                                                                                                        | P:4413, P:9603       |
| B-32 | kassa for a staff person                                                  | live A8: one farm, staff note, no lock box                                                                                                                                | P:9595, P:9611       |
| B-33 | kassa for a person with scope «Bütün bağlar»                              | live U8: a box per farm (7); summary prefix «Quba: …»                                                                                                                     | P:9594, P:9597       |
| B-34 | Mühasib (Reyestr baxır)                                                   | live O1-O5: banner, badges only, no «Yeni istifadəçi», kassa toast                                                                                                        | P:7580-7585, P:16791 |
| B-35 | non-Sahib Reyestr writer                                                  | live W3-W5: no switch / pencil, «Yeni istifadəçi» toasts, kassa toasts                                                                                                    | P:16629, P:9600      |
| B-36 | Operator / Aqronom (Reyestr görmür)                                       | code: no Registry nav (frame RC1 roles live)                                                                                                                              | P:8586               |
| B-37 | failed request (list, save, switch, toggle)                               | n-a in the prototype (local data); app: error state with retry for the list, error toast and the control back for writes, buttons re-enabled (owner request-buttons rule) | —                    |

## Readers (what RS3a changes elsewhere; the builder live-checks each before commit)

App:

- Session and nav: `src/features/auth/hooks/useCurrentUser.ts:5`, `src/features/auth/permissions.ts:16-37`
  (`moduleAccess`, `canSee`, `landingModule`) read by `src/app/layout/SidebarNav.tsx`, `src/app/layout/TopBar.tsx:23`
  (role label), `src/features/auth/components/RequireModule.tsx`, `src/pages/LoginPage.tsx`, `src/pages/ParcelPage.tsx`,
  `src/features/exports/components/ExportDrawer.tsx`, `src/features/field-work/components/FieldWorkView.tsx`,
  `src/features/finance/components/CostPriceView.tsx`, `src/features/land/components/{LandHeader,LandView,ParcelAttributes,ParcelDetailView}.tsx`,
  `src/features/materials/components/ParcelRowMaterials.tsx`, `src/features/plantings/components/PlantingsView.tsx`.
  A role / scope change of the signed-in user changes these at once (backend: principal read per request,
  3.02-users.md:79): the `/auth/me` query must be refetched after a self-edit.
- Feature write rules by role: `src/features/{field-work,finance,land,materials,plantings,registry}/permissions.ts`
  (unchanged by RS3a while the roles stay fixed, RS3b).
- Sign-in: `src/mocks/handlers/auth.ts:13-24` (a deactivated account must be refused), `src/mocks/fixtures.ts:36`.
- Cash flags (I-19 .. I-23): payer / receiver options filter on `canPayOut` / `canReceive` in
  `src/features/finance/components/CapexDrawer.tsx:127`, `ExpenseDrawer.tsx:301`, `IncomeDrawer.tsx:289`,
  `SalaryDialog.tsx:344`, `StorageLotForm.tsx:583`, `src/features/materials/components/PurchaseDrawer.tsx:264`,
  `TaraMoneyBlock.tsx:200`; the cash transfer sender `src/features/finance/components/CashOperationDrawer.tsx:137`;
  server refusals R-53 in `src/mocks/handlers/{finance,materials,tara}.ts`. A toggle in the modal must change these
  options (query invalidation of `fieldWorkKeys.catalogue(farmId,'employees')`).
- Lock delegation (I-22): `src/features/finance/components/PeriodLockDialog.tsx:55-56`,
  `src/features/finance/permissions.ts:14` (`canLock` = OWNER), `src/mocks/handlers/farmSettings.ts` (lock PUT, Sahib
  only).
- «İşçi qeydi» target: the İşçilər tab and its detail (slice RS1).

Prototype readers: sign-in P:16719-16734 (deactivated, unknown e-mail, role without modules); `currentUserName` /
`currentUserRole` P:7853-7856, P:7890 (the signed-in name by e-mail: an e-mail change of a signed-in user loses the
match, map §3); person options P:11338-11342, P:15407-15416 (deactivated accounts out, scope per farm, `kassaCan`);
`canLock` P:7886 → period lock P:16116; lock notice P:7887, P:14657.

## Proposed API needs (to file in `docs/API_NEEDS.md` with the build; not filed by this draft)

- AN-new-RS3-1 Users list for the tab: the backend's `GET /v1/users` (3.02-users.md:61, Sahib only) with per row `id,
name, email, role, allFarms, farmIds` (scope labels), `status` (aktiv · deaktiv · kilidli · dəvət gözləyir, derived
  3.02-users.md:102), `employeeId|null` (AN-new-RS3-4) and the kassa flags (AN-new-RS3-5); `note` (the prototype's
  «Qeyd») is not a backend field (3.02-users.md:30-41): a new field or the owner drops it.
- AN-new-RS3-2 Create / edit: `POST /v1/users` (invite e-mail, 3.02-users.md:62) and `PATCH /v1/users/{id}` (name,
  role, scope; 3.02-users.md:64); the prototype also edits the e-mail (the login key): not in the PATCH, a new need or
  read-only on edit; 422 on format, a generic 422 / 409 on a taken e-mail (no leak, 3.02-users.md:91) on create and
  edit; name uniqueness per RSQ-RS3a-11 (not a backend rule today); audit rows (3.02-users.md:78).
- AN-new-RS3-3 Status: `POST /v1/users/{id}/deactivate` / `activate` (3.02-users.md:65-66), 409 `LAST_OWNER`; the
  sign-in refusal code of a deactivated account (3.01) for the login message; deactivated accounts leave the person
  options (3.02-users.md:81).
- AN-new-RS3-4 User ↔ employee link: `employeeId` on the user row (backend rule, not a client name match) for «qeydə
  bax» (P:10074).
- AN-new-RS3-5 Cash permissions per person (system user or employee) × farm × direction: read on the users list, the
  employees list and the person options (extends AN-91, AN-116 to system users); write `PUT
/v1/cash-permissions/{personType}/{personId}` `{farmId, direction, allowed}` (name inferred), Sahib only, audited;
  the Sahib is always allowed; the transfer sender is a system user.
- AN-107 (existing) Period-lock delegates: read / write the `lockManager` flag per system user (Sahib only), the
  delegate may only move the lock forward (R-54), a delegate's change notifies the Sahib.
- AN-new-RS3-6 Pending-invite actions the backend has but the prototype lacks: unlock (`/unlock`), reset link
  (`/reset-password`), resend invite (`/resend-invite`) (3.02-users.md:67-69): only if RSQ-RS3a-2 b (Q323 now
  recommends b: the backend UX flow lists them in the detail, 3.02-users.md:123, 04-rollar-rbac.md:204, :207).
- AN-new-RS3-7 Audit rows of these actions («İstifadəçilər · deaktiv edildi …», «kassa icazəsi verildi …», «dövr
  kilidi həvalə edildi …») are written by the backend (AN-229 pattern).
- AN-12 (existing) effective permissions of the signed-in user (who sees the tab, who writes).

## Mock seed needs (every prototype state reachable)

- S-1 Accounts: one per role (OWNER, ACCOUNTANT, MANAGER, AGRONOMIST, OPERATOR, VIEWER), one deactivated, one with a
  pending invite, one locked (if RSQ-RS3a-2 a), one with two farms in scope, one «Bütün bağlar», one with a 60-letter
  note, one linked to an employee (`employeeId`).
- S-2 Kassa flags: a user with «Pul verir» on one farm only, one with both on two farms, a lock delegate; employees as
  today (`src/mocks/fieldWork.ts:143-203`).
- S-3 Sign-in: a deactivated demo account refused by the mock login.
- S-4 Roles reading: Mühasib (`muhasib@`), Menecer (`menecer@`), Baxış (`baxis@`) for the visibility rule.

## Open questions (for the group question file; default (a) unless stated)

- RSQ-RS3a-1 Who sees the tab. Prototype: every role with Reyestr ≥ «Baxır» sees the users list and matrix read-only
  (Mühasib live L-18; a non-Sahib Reyestr writer sees it but every write toasts, L-19); only the Sahib writes. Backend:
  every users endpoint is Sahib only, other roles get 403 (3.02-users.md:57-70; 04-rollar-rbac.md:47, :91). App: MANAGER
  and ACCOUNTANT / VIEWER have the Registry (`src/features/auth/permissions.ts:17-23`); Q3: MANAGER mirrors OWNER but
  feature writes follow backend RBAC. Choices: a) the tab only for the Sahib (not in the sub-nav or select for others,
  the URL redirects); b) the prototype: Registry readers see a read-only list (a backend read for them is a new need);
  c) Sahib and Menecer. Default a (backend RBAC; Q3 says writes follow the backend).
  Source check 2026-11-18 (Q322): source answer a (3.02-users.md:57, :119 «Tab yalnız Sahibə görünür»).
- RSQ-RS3a-2 Invite flow and statuses. Prototype: «Əlavə et» creates a passwordless demo account, status aktiv /
  deaktiv (P:16589, banner L-2). Backend: `POST /v1/users` sends an invite link (72 h), status aktiv · deaktiv · kilidli
  · dəvət gözləyir, plus unlock / reset link / resend invite (3.02-users.md:61-69, :84, :102; 04-rollar-rbac.md:197-206).
  Choices: a) prototype controls; the status badge shows the backend's four values; the create button stays «Əlavə et»
  and the toast says the invite was sent; unlock / reset / resend later (AN-new-RS3-6); b) a) plus the three backend
  actions in the edit modal now; c) prototype exactly (two statuses, no invite wording). Default a (prototype controls,
  backend data shown as it is; the three extra actions are not in the prototype).
  Source check 2026-11-18 (Q323): CHANGED to b, default b. The backend UX flow puts reset link, activate / deactivate
  and unlock in the detail (3.02-users.md:123; 04-rollar-rbac.md:204, :207), endpoints :67-69. The invite expires in 72
  h (:84), accounts are never deleted (:80) and the e-mail is globally unique (:33): without «resend invite» an
  expired invitee can never get in.
- RSQ-RS3a-3 Which rows the Sahib may switch / edit. Prototype: the three base accounts (incl. the Sahib) never get a
  switch or pencil (P:10075, L-6). Backend: every account is a user row; only the last active Sahib is protected (409
  `LAST_OWNER`, 3.02-users.md:77). Choices: a) every account except the signed-in user's own row; the last-Sahib 409
  shows as an error toast; b) as the prototype: the seed accounts locked (there are no seed accounts in a real tenant).
  Default a.
  Source check 2026-11-18 (Q324): source answer a (3.02-users.md:77, 409 `LAST_OWNER`; no seed accounts in the backend).
- RSQ-RS3a-4 Scope «Bağ əhatəsi». Prototype: one select, «Bütün bağlar» or one farm (P:16332). Backend: `allFarms` or
  ≥ 1 farm, several allowed (3.02-users.md:40-49, :93). Choices: a) «Bütün bağlar» or several farms (chips, like the
  prototype's multi field P:4244); the cell lists the farm names joined « · »; b) one farm as the prototype. Default a
  (a manager of two orchards is a real case the backend already supports).
  Source check 2026-11-18 (Q325): source answer a (3.02-users.md:93; 04-rollar-rbac.md:165 multi-select).
- RSQ-RS3a-5 «İşçi qeydi» link. Prototype: a text match of the account name with an İşçilər full name (P:10074, live
  K2). Choices: a) the backend links the account to an employee (`employeeId`) and the app shows «qeydə bax» only then;
  b) the client matches names. Default a (owner rule: the backend computes; a name match links two different people
  of the same name).
- RSQ-RS3a-6 Kassa cell for a non-Sahib reader. Prototype: the button stays and its click toasts «Kassa icazəsini
  yalnız Sahib dəyişə bilər.» (L-18, L-19). Choices: a) plain text for anyone but the Sahib (no dead button); b) as the
  prototype. Default a (only relevant if RSQ-RS3a-1 b or c).
- RSQ-RS3a-7 Confirm on a kassa toggle. Prototype: one click flips the permission, no confirm (P:9604). Owner rule
  (memory «Confirm destructive actions»): deactivate is confirmed, restoring is one click (`PartyActiveSwitch.tsx:12`).
  Choices: a) no confirm on either direction (a reversible setting, each change audited); b) confirm only when a
  permission is taken away («{n} — {farm}: pul vermə icazəsi alınsın?»), granting is one click; c) confirm both.
  Default b (the same rule as deactivation: taking a permission away removes the person from payer lists at once).
- RSQ-RS3a-8 Banner and footer texts. The banner says «+ Yeni qeyd» (the button is «Yeni istifadəçi») and «MVP-də
  parolsuz demo, real parol backend-də (R-21)»; the footer says «Rollar hazırda görünüş səviyyəsindədir — həqiqi giriş
  nəzarəti … backend mərhələsində qurulacaq (R-21)» (P:2709, P:2719). In the app the backend is real. Choices: a) keep
  the bridge sentences, change «+ Yeni qeyd» to «Yeni istifadəçi» and replace the two demo sentences with the real
  flow («Yeni istifadəçiyə e-poçtla dəvət gedir; parolu özü təyin edir.» wording for the owner to confirm); b)
  verbatim. Default a (same pattern as Q243 for the tasks banner; demo text would mislead in production).
- RSQ-RS3a-9 Period-lock delegation. Prototype: the toggle in the kassa modal; a delegate may move the lock forward
  only, the Sahib gets a notice (P:9612-9613, P:16116, P:14657). App: only the Sahib locks
  (`src/features/finance/permissions.ts:14`). Choices: a) build the toggle and the delegate's forward-only lock in
  PeriodLockDialog in this group (AN-107 mocked); b) the toggle shown «tezliklə» (Q17) until AN-107; c) a later
  finance slice. Default a (the prototype feature exists; AN-107 is already filed).
  Source check 2026-11-18 (Q330): the rule is in `sources/wiki/Backend Handoff.md:304` (R-54: Sahib assigns, forward
  only, notice to the Sahib); the backend code locks for the Sahib only (3.16-cross-cutting.md:167), hence AN-107. The
  timing stays an open choice; a kept.
- RSQ-RS3a-10 Role select. Prototype: custom roles listed, «Sahib» last, the first option preselected, so «Operator
  (briqadir)» is written when untouched (P:16331, live F6). Backend: six fixed roles; «rol seçilmədən submit deaktiv»
  (04-rollar-rbac.md:197). Choices: a) the six app roles (Sahib last), no preselection, the save gate needs a role; b)
  the prototype preselection. Default a (backend rule; a silent default role is a security risk). Depends on RS3b
  RSQ-RS3b-1 (fixed roles now).
  Source check 2026-11-18 (Q331): source answer a (04-rollar-rbac.md:197; 3.02-users.md:92).
- RSQ-RS3a-11 Duplicate and format rules. Prototype: create checks only the «@» position («a@», «ab@c» saved) and
  refuses a taken e-mail or a normalised taken name with a success-styled toast, modal open; edit checks nothing (two
  accounts with one e-mail, live F10). Backend: format + global unique lower(email) (3.02-users.md:33, :91), no name
  rule. Choices: a) a real e-mail format check in the form; e-mail and normalised name unique on create AND edit; a
  clash is a field error under the field, modal open (Q215 a pattern); b) e-mail unique only, names may repeat; c) as
  the prototype. Default a (person pickers show names only: two equal names cannot be told apart; RC duplicate pattern).
  Source check 2026-11-18 (Q332): a kept with two source fixes: a taken e-mail gets a generic text that does not reveal
  the account (3.02-users.md:91, the e-mail is unique across organisations); the e-mail is not editable (the PATCH takes
  name, role, scope only, 3.02-users.md:64), so «unique on edit» applies to the name. Name uniqueness is not a backend
  rule (API need if a).

## Build (2026-11-19, commits 90ab49c step 1 kassa, 99c3182 budget, 3ea9e16 step 2 users; gate pending, not pushed)

Built in two steps (Q300 a split: the kassa modal belongs to RS-A because the İşçilər list opens it; the users half
to RS-B), on the «Tövsiyəm» line of owner Q322 a (the tab for the Sahib only, source answer `3.02-users.md:57`,
`:119`), Q323 b (four derived statuses `:102`, the invite `:62`, `:84`, unlock / reset link / resend invite in the edit
`:67-69`, `:123`), Q324 a (every row but the signed-in user's own; last active Sahib 409 `LAST_OWNER` `:77`), Q325 a
(«Bütün bağlar» or several orchards `:93`), Q326 a (the backend links the employee), Q327 a, Q328 b (taking a
permission away is confirmed, also the lock delegation), Q329 a (texts in Q352), Q330 a (lock delegation now, R-54
`sources/wiki/Backend Handoff.md:304`), Q331 a (six roles, none preselected, `04-rollar-rbac.md:197`), Q332 a with its
two source fixes (a taken e-mail answers a generic text `:91`; the e-mail is not editable `:64`; the name unique on
create and edit, AN-263), Q335 a (role order Operator, Aqronom, Baxış, Mühasib, Menecer, Sahib). Kassa rule R-53
(`Backend Handoff.md:302`: person × orchard × direction, default none, the Sahib always, only the Sahib changes it);
six fixed roles and no role editor (owner Dəq 5 a, `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:803`); the
users endpoints are the Sahib's only (`3.02-users.md:59-70`); the kassa itself is the orchard (`3.09-accounts.md:24`,
no separate account table). The proposed AN-new-RS3-1 .. 7 are AN-259 .. AN-266 in `docs/API_NEEDS.md` (5 → AN-259
the kassa write; 1 → AN-260 the row; note → AN-261; 4 → AN-262; name rule → AN-263; 2, 3, 6 → AN-264 writes and
account actions; picker join → AN-265; 7 → AN-266 audit; AN-107 extended).

Mock seed (S-1 .. S-4): the demo logins keep their roles and scopes; three accounts are added that cannot sign in:
«Elşən Quliyev» (Operator, Quba Bağı, locked for ten minutes after the reset, linked to the staff person emp-f1-1,
a 63-letter note, «Pul verir» on Quba), «Səbuhi Nəsirov» (Menecer, Quba Bağı · Şamaxı Bağı, deactivated), «Aysel
Quliyeva» (Mühasib, «Bütün bağlar», invite pending); «Leyla Məmmədova» (muhasib@) pays and takes in on Quba. The
organisation is a mock id (`src/mocks/users.ts` `orgId`): sahib@ sees the nine accounts of f1 / f2.

| row  | status                         | ref                                                                                                                                   |
| ---- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | built (Q322 a)                 | `src/app/layout/SidebarNav.tsx:77` «Sistem» head + item for the Sahib only; `src/shared/config/routes.ts` `SYSTEM_TABS`               |
| I-2  | built (Q322 a)                 | `RegistrySectionSelect.tsx`: last option, Sahib only                                                                                  |
| I-3  | built (Q322 a)                 | `src/pages/RegistryPage.tsx:24`; another role's URL goes to the customers; `GET /v1/users` 403 for them                               |
| I-4  | built                          | `UsersView.tsx` header: title, «Reyestr · Sistem», «Yeni istifadəçi»; no search, no list frame                                        |
| I-5  | built (Q329 a)                 | the İşçilər note box; «Yeni istifadəçi» for «+ Yeni qeyd», the demo sentence replaced by the invite flow (wording Q352)               |
| I-6  | built                          | card head 15 / 600 15px 20px; th 11 / 600 10px 20px / 10px 12px; td 11px 20px / 11px 12px; row 55 high (live)                         |
| I-7  | built (AN-260)                 | `usersApi.ts` `useUsersQuery` (all pages, 20 / 100); rows in the backend order                                                        |
| I-8  | built (AN-261 note)            | avatar initials, name, e-mail, note cut at 45 + «…» (max 260)                                                                         |
| I-9  | built                          | role pill with `shell.roles.*`                                                                                                        |
| I-10 | built (Q325 a)                 | «Bütün bağlar» or the scope orchards joined « · »                                                                                     |
| I-11 | built (Q323 b, Q324 a)         | `UserStatusCell.tsx`: own row the badge; other rows the switch, plus «kilidli» / «dəvət gözləyir» beside it                           |
| I-12 | built (owner confirm rule)     | off asks «{name} deaktiv edilsin?», on one click; prototype toasts and titles; row not dimmed; one request at a time                  |
| I-13 | built; pickers api-need AN-265 | mock login / refresh refuse a deactivated, locked or invited account (generic 401, 3.01 `:51`, `:90`); sessions revoked               |
| I-14 | built (Q324 a)                 | pencil on every row but the signed-in user's own                                                                                      |
| I-15 | n-a                            | no delete anywhere (`3.02-users.md:80`); the edit has no «Sil»                                                                        |
| I-16 | built                          | `kassaText.ts` `kassaSummary` (users and staff): «Sahib — hər yerdə», «Quba: …» with more than one orchard, «dövr kilidi»             |
| I-17 | built (Q327 a)                 | Sahib row toast; staff cell plain text for anyone but the Sahib and in «Bütün bağlar»; the users tab is the Sahib's only              |
| I-18 | built                          | `KassaPermissionDialog.tsx`: wallet tile, title + name, lead, overlay .42, 880 from 960 px, «Bağla»                                   |
| I-19 | built                          | a box per orchard: a staff person's own, a user's scope orchards (all for «Bütün bağlar»)                                             |
| I-20 | built (Q328 b)                 | grant one click, take away asks; toasts as the prototype; one request at a time; `PUT /v1/cash-permissions` (AN-259)                  |
| I-21 | built                          | staff / system-user note                                                                                                              |
| I-22 | built (Q330 a); notice AN-107  | `UserKassaCell.tsx` lock box (grant one click, take away asks); `PeriodLockDialog.tsx:60`, `:78` delegate forward only; mock 403 R-54 |
| I-23 | built staff; users AN-265      | a staff flag change reaches every picker (`canPayOut` / `canReceive`, field work and finance queries refreshed); users not in pickers |
| I-24 | built (Q329 a)                 | footer: the first sentence replaced (wording Q352), the kassa and lock sentences verbatim                                             |
| I-25 | built (Q326 a, AN-262)         | «qeydə bax» from the backend's `employee` → orchard selected, `/registry/staff?open={id}` opens the detail (`CatalogView.tsx:41`)     |
| I-26 | built (Q322 a)                 | primary for the Sahib (the only one on the tab)                                                                                       |
| I-27 | built (Q325 a, Q331 a, Q335 a) | `UserFormDialog.tsx`: Ad Soyad (120), E-poçt, Rol «— seçin —» + six roles Sahib last, «Bütün bağlar» or orchard boxes, Qeyd (Q353)    |
| I-28 | built                          | gate: name trimmed ≥ 2, e-mail ≥ 2 on a create, a role, a scope                                                                       |
| I-29 | built (Q332 a, AN-263)         | real e-mail format (field error, nothing sent); taken e-mail generic field error; taken folded name field error                       |
| I-30 | built (Q323 b)                 | one POST; toast «{name} əlavə edildi — dəvət linki {email} ünvanına göndərildi»; the row «dəvət gözləyir»                             |
| I-31 | built (Q332 a, Q323 b)         | e-mail read-only; name unique; «{name} yeniləndi»; «Reset linki göndər» / «Kilidi aç» (+ until) / «Dəvəti yenidən göndər»             |
| I-32 | built                          | catalogue form frame (Escape / outside close: RC1 I-29 residual)                                                                      |

Counts: 31 built (I-13, I-22, I-23 with an open backend part), 1 n-a. Also built: the phone staff card shows the kassa
summary at its top end as the prototype's `bal` (P:10067-10068, `catalogTabs.ts` `cardAside`), so the Sahib opens the
modal on a phone; the RS1a card had it as line text.

Tests: `src/test/registryKassaRs3a.test.tsx` 13 (step 1; seen red with a stub summary and before the cell button:
«Unable to find … role "button" and name "Kassa icazəsi — kim pul verə / qəbul edə bilər"», «expected '' to be
'verir'», the mock rules «[MSW] … without a matching request handler»; the card test red with `cardAside` off),
`src/test/registryUsersRs3a.test.tsx` 40 (step 2; seen red against a stub: 37 failed, «Unable to find role="table"
and name "İstifadəçilər"» ×29, «Cannot set properties of undefined (setting 'lockManager')», «expected [ 422,
undefined ] to deeply equal [ 422, 'R-53-farm' ]», «fetch failed»; the three non-Sahib redirect tests passed already as
guards). Stale nav assertions updated for the «Sistem» item: RC1 .. RC7, RS1a, RS2a tests. Full unit suite 2108 /
2108, `npm run e2e` 42 / 42 at `3ea9e16`. Live
`scripts/parity/s3-rs/rs3a-kassa-app.mjs` and `rs3a-users-app.mjs` at 1280 / 390 (`out/rs3a-*-app-{1280,390}.txt`).

Differences left (live, app vs prototype): Escape and an outside click close the form and the kassa modal (RC1 I-29
residual, owner OQ-18 / OQ-24); the modal overlay z 60 and no card shadow (shared frame); the form opens with focus on
the close button (frame); double clicks write once (owner request-button rule; prototype twice); the deactivation asks
first (owner rule); the role label «Operator» (app roles; the prototype's custom roles are n-a under six fixed roles,
Q331 / Q333); new accounts show «dəvət gözləyir» (Q323 b); the e-mail is read-only on edit and names are unique
(Q332 a); scope by boxes, not one select (Q325 a); the phone staff card's kassa button keeps the cell style
(12.5 / 600, green or grey) where the prototype `bal` is 14 / 700 #0f172a; the demo accounts differ from the owner
data (mock seed).

## Not verified live

- The sign-in refusal toast text of a deactivated account (P:16722): the audit row was seen, the toast was not seen on
  the login screen (L-15). App: the generic 401 text of 3.01 (`:90`); the app login screen with a deactivated account
  was not driven live (API tests only).
- The lock delegate's dialog in Finance (no read-only notice, a later day saves, a pull back blocked): unit test only.
- A staff kassa change reaching a finance drawer's payer list: API-level test only (the pickers already read the
  flags).
- A signed-in user whose own e-mail is changed (map §3: the session keeps going but `currentUserName` no longer finds
  the account): not driven.
- A person with two farms in scope through a farm label (only «Bütün bağlar» = 7 farms and one-farm scopes seen).
- The kassa effect on the payer lists of the finance forms (code P:11338-11342, P:15407-15416 only).
- The lock delegate's own forward-only lock in the period-lock dialog (finance map, not driven here).
- Phone 390: the switch / pencil inside the sideways-scrolling table were not clicked (only measured).

## Gate BG1b round 1 fixes (behaviour rows, 2026-12-01)

| row                    | input / action                                                                                           | expected (source)                                                                                                                                                                                                                                                                                                                                                                                                                                   | P:line      |
| ---------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| I-G18 (gate BG1b G-18) | the users card footer                                                                                    | «Rol icazələri hər bağda ayrıca seçilir; giriş nəzarətini backend icra edir.» + the kassa / lock sentences unchanged (Q352 a, Q329 a; the role editor is built, Q458 b). Test `registryUsersRs3a` «banner and footer»; live `fix-r1/out/settings-fix-*.txt`                                                                                                                                                                                         | P:2719      |
| I-G19 (gate BG1b G-19) | «Yeni istifadəçi»: open; name + e-mail only; tick Quba; pick its role; save; tick «Bütün bağlar» instead | prototype starts at «Bütün bağlar» (P:16332); app (owner Q354 b, blank «Cavab:» = Tövsiyəm, `open-2026-11-23.md:10`): nothing ticked, no role select; «Əlavə et» grey until an orchard and its role; Quba + Baxış → one POST `scope {allFarms:false, farmIds:[f1]}`, row «Baxış · Quba Bağı · dəvət gözləyir»; «Bütün bağlar» ticked by hand gives the one «Rol» select, empty (Q331 a). Test `bg1bFixR1` «G-19»; live `fix-r1/out/users-fix-*.txt` | P:16332     |
| I-G20 (gate BG1b G-20) | the users table at 1280 and 390                                                                          | prototype has no column (P:2712-2717); app (owner Q355 b; vault 3.02-users.md:39, :120): «Son giriş» after «Status» at ≥ 768, `lastLoginAt` as «dd.mm.yyyy hh:mm», «—» when never signed in; hidden at 390 («telefonda sütun yox»). The backend sends `lastLoginAt` (openapi `UserResponseDTO`); the mock now writes it at sign-in and seeds Sahib / Mühasib. Test `bg1bFixR1` «G-20», `registryUsersRs3a` «columns», «cells»                       | P:2712-2717 |
| I-G21 (gate BG1b G-21) | «Dövr kilidini idarə edir» on for Səbuhi Nəsirov (deactivated)                                           | the mock 422 `3.2.5-inactive` → toast «Deaktiv şəxsə dövr kilidi həvaləsi verilmir.» (no «yenidən cəhd edin»), the switch stays off; any other error keeps the generic text. Test `bg1bFixR1` «G-21»; live `fix-r1/out/users-fix-*.txt`                                                                                                                                                                                                             | P:9612-9613 |
