# Inventory: registry - «Sistem girişi & Rollar» roles part: role × module matrix, role modal «Rol icazələri — {role}», «Yeni rol», «Rolu sil» (group RS, slice RS3b, audit AR-02 part 2)

Status: draft (2026-11-18: inventory + prototype live runs, group RS step 1; 2026-11-19: built on the «Tövsiyəm» lines,
see «Build»; gate pending)
Scope: group RS, slice RS3b: the «Rol – icazə matrisi» card of the tab `registryTab==='users'` for audit AR-02
(`docs/AUDIT_2026-11-03.md:170`) and AR-31 (`:292`): the matrix (columns, rows, marks, tooltips, legend), the column
pencils and the role modal (segment per module, used note, «Rolu sil» ask / confirm), «Yeni rol» (form, duplicates,
the new column) and the effects of a role's levels (nav, write gate, sign-in of a role without modules). The users
card, the user form and the kassa modal are slice RS3a (`docs/inventory/drafts/registry-users-rs3a.md`); the tab
frame (sub-nav, route, header, banner) is there too.
Size: 21 element rows.
Prototype: P:2721-2731 (matrix card markup), P:4145-4179 (role modal markup); logic P:6986-6999 (nav modules),
P:7580-7585 (write gate), P:7858 (`roleNamesAll`), P:7860-7869 (migrations, `_rolePermDefault`), P:7878 (`_permOf`),
P:8586-8587 (nav and write rule), P:10090-10120 (columns, matrix, modal, pick, delete), P:16331 (role options of the
user form), P:16344 (`sysrole` form), P:16591-16593 (role create), P:16730-16731 (sign-in with no module),
P:17140-17141 (flags). Every P:line above was re-read in `sources/agri FMS.dc.html` on 2026-11-18.
Map: `wiki/prototype/Registry Users Logic.md` §1 (`:21-40`), §5-§7 (`:144-189`), Live checks (`:191-217`).
Gate: docs/inventory/gates/registry-staff-settings-rs.md (one group gate for RS)
API: AN-12 (effective permissions, `GET /v1/roles`), backend `sources/uploads/agri/texniki-hesabat/03-modullar/3.02-users.md:34`,
`:51`, `:70`, `:76` (six static roles, matrix fixed in code, `GET /v1/roles` read-only) and the owner decision «Dəq 5 =
a: rol icazələrinin Sahib tərəfindən dəyişdirilməsi MVP-1-dən sonra» (`sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:803`,
`04-rollar-rbac.md:27`); proposed AN-new-RS3-8, AN-new-RS3-9 («Proposed API needs»).

Draft convention (as the RC step-1 drafts, `a6fdfad`): `built` only where the app already has the piece with a real
`path:line`; every other row is `api-need` (proposed AN), `coming-soon` (AN, owner rule Q17) or `deferred` (owner
answer), `n-a` with evidence; the column `plan` says what the slice does. The status of the editing rows (J-9 ..
J-19) follows RSQ-RS3b-1; they are written as `coming-soon` on its default.

## Live runs (2026-11-18)

Script `scripts/parity/s3-rs/rs3-proto.mjs [width] [part]` (parts users, roles, readonly, writer, scroll), owner data,
Sahib on Quba Bağı; outputs `scripts/parity/s3-rs/out/rs3-proto-{1280,390}-{part}.txt`.

### Prototype, observed (live)

- L-1 Card (`rs3-proto-1280-users.txt` U3, U6): head «Rol – icazə matrisi» 15px / 600 + legend «· görmür · ◐ baxır
  (yalnız oxu) · ✓ tam — Sahib xanaya klikləyib dəyişir; Sahib sütunu kilidlidir» + «Yeni rol» (90×31, 12px / 600
  #334155, white, border #e2e8f0, radius 9, padding 7px 13px). Table 982 wide at 1280 (390: min-width 520 inside a
  360 scroller, `rs3-proto-390-scroll.txt`).
- L-2 Columns (U3): «MODUL, SAHIB, OPERATOR (BRIQADIR), AQRONOM, BAXIŞ, MÜHASIB, QA-ROL, QA-S BAXIŞ»; every column but
  Sahib has a pencil «Rolun icazələrini redaktə et» (R5b: Sahib none). Role th 11.5px / 600 #94a3b8, padding 12px 6px,
  centred, nowrap; cell 15px / 700, padding 12px 0, centred (U6c).
- L-3 Rows: the 12 modules İdarə paneli … Audit jurnalı (R2 list). Row 1 marks / tooltips (R1b): Sahib ✓ «Sahib ·
  İdarə paneli: tam» #16a34a; Operator · «… görmür» #cbd5e1; Aqronom ·; Baxış ◐ «… baxır (yalnız oxu)» #d97706; Mühasib
  ◐; QA-Rol ·; QA-S Baxış ◐.
- L-4 A cell click changes nothing (R1: `cfgRolePerms` unchanged): the legend's «xanaya klikləyib dəyişir» is stale.
- L-5 Role modal Aqronom (`rs3-proto-1280-roles.txt` R2; `-390-roles.txt`): «Rol icazələri — Aqronom», 880×673 at
  1280, 350×691 at 390, z 80, note «Seçim dərhal yadda saxlanır və auditə düşür. Baxır = yalnız oxu (yazı-blok tətbiqi
  mərhələlidir), Tam = əlavə/redaktə daxil.», 12 rows with «Görmür / Baxır / Tam» (buttons 11.5px / 700, the current
  one filled: Görmür #64748b, Baxır #d97706, Tam #16a34a, others white #64748b).
- L-6 Picks on Texnika (R3): Baxır → one audit «İstifadəçilər · icazə dəyişdi · Aqronom · Texnika: görmür → baxır
  (yalnız oxu)», toast «✓ Yadda saxlanıldı»; Tam → «baxır (yalnız oxu) → tam»; Tam again → no audit (the toast seen
  is the earlier one still on screen); Görmür → «tam → görmür». Escape and a click outside keep it open; × closes (R4).
- L-7 Per role (R5): Operator (briqadir) and Aqronom (base): no delete, no note; Baxış (base name, no user): «Rolu sil»;
  Mühasib and QA-S Baxış (custom, in use): note «Bu rolda istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin
  rolunu dəyişin).»; QA-Rol (custom, unused): «Rolu sil» (93×33, white, #dc2626, border #fecaca, 12.5px / 600).
- L-8 Delete (R6, R7): «Rolu sil» → ask row «««QA-Rol» rolu silinsin?» + «İmtina» + «Bəli, sil»; «İmtina» brings
  «Rolu sil» back; «Bəli, sil» → toast «✓ QA-Rol rolu silindi», audit «İstifadəçilər · silindi · rol: QA-Rol», modal
  closed, column gone. «Baxış» (R8, map fix: confirmed): «Rolu sil» shown, confirm toasts «✓ Baxış rolu silindi», the
  column STAYS and its Texnika override (set to Tam before) is gone (back to ◐ default).
- L-9 «Yeni rol» (R9 .. R13): form 420×266 at 1280 (350×260 at 390), «Rol adı *» ph «məs. Mühasib» (max 120), note
  «Qeyd birbaşa Reyestrə yazılır …»; gate «» / «a» / « a » grey, «ab» green; «aqronom», «SAHIB», «Operator-(briqadir)»,
  «mühasib» → toast «✓ «{typed}» adlı rol artıq var.», modal open; «QA Yeni Rol» → «✓ Yadda saxlanıldı», audit «Reyestr ·
  yaradıldı · — → rol: QA Yeni Rol (icazələr matrisdə tənzimlənir — default: heç nə görmür)», a new column of «·» only,
  and the role in the user form options before «Sahib».
- L-10 A user with that role (R14-R15) cannot sign in: stays on the login form, audit «Giriş · ⛔ giriş cəhdi · «QA
  Yeni Rol» rolunda heç bir modul icazəsi yoxdur» (the toast of P:16731 not seen on the login screen).
- L-11 Read-only Mühasib (`rs3-proto-1280-readonly.txt` O3-O4): the same 8 columns without pencils, no «Yeni rol».
  Non-Sahib Reyestr writer (`rs3-proto-1280-writer.txt` W3b): no pencils, no «Yeni rol».

### App today

Code read (2026-11-18): roles are a fixed enum `src/features/auth/schemas.ts:8-15`, labels
`src/shared/i18n/locales/az.json:122-129`, the module × role levels a fixed client matrix
`src/features/auth/permissions.ts:16-23` (UX only; MANAGER = OWNER per Q3, `MORNING_QUESTIONS.md:112-119`), modules
`src/shared/config/routes.ts:3-16` (the same 12 in the prototype order). No `GET /v1/roles` call (AN-12 open), no
matrix screen, no role editor. Backend: six static roles, no roles CRUD, the matrix is versioned code, `GET /v1/roles`
a read-only reference (3.02-users.md:34, :51, :70, :76); editing by the Sahib after MVP-1 (owner Dəq 5 = a,
OWNER-QERARLAR.md:803). AR-31 «answered by the sources»: nav follows the effective permissions of AN-12, the Sahib edits
the matrix (`docs/OWNER_QUESTIONS_2026-11-03.md:435`).

## Elements

| id   | element                                                                                                                                                                                                       | prototype                               | status      | ref                                                                                                                                                 | plan                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| J-1  | Card «Rol – icazə matrisi» (white, border #e2e8f0, radius 14), head 15px / 600 + legend 11.5px #94a3b8 with «◐» #d97706 and «✓» #16a34a (L-1)                                                                 | P:2721-2725                             | api-need    | AN-12                                                                                                                                               | build; legend text per RSQ-RS3b-2                                                     |
| J-2  | Table in `overflow-x:auto`, `min-width:520px`; header #f8fafc; «Modul» th 11.5px upper case padding 12px 20px; role th centred 12px 6px nowrap (L-1, L-2)                                                     | P:2727-2729                             | api-need    | AN-12                                                                                                                                               | build (390: scrolls inside the card)                                                  |
| J-3  | Columns = the roles in `roleNamesAll` order (Sahib, Operator (briqadir), Aqronom, Baxış, then custom); app: the six fixed roles                                                                               | P:7858, P:10096                         | built       | src/features/auth/schemas.ts:8                                                                                                                      | reuse the enum + labels `shell.roles` (az.json:122); order per RSQ-RS3b-3             |
| J-4  | Rows = the 12 nav modules in order, label 13px / 500 #334155                                                                                                                                                  | P:6986-6999, P:10099                    | built       | src/shared/config/routes.ts:3                                                                                                                       | reuse `MODULES` and the nav labels                                                    |
| J-5  | Cell mark 15px / 700: 2 «✓» #16a34a, 1 «◐» #d97706, 0 «·» #cbd5e1; tooltip «{role} · {module}: tam\|baxır (yalnız oxu)\|görmür» (L-3)                                                                         | P:10099-10103                           | api-need    | AN-12                                                                                                                                               | build: levels from `GET /v1/roles` (the client matrix `permissions.ts:16` until then) |
| J-6  | Levels: Sahib always 2; else the role's stored level over `_rolePermDefault` (prototype defaults and owner data differ from the app matrix, e.g. Operator, Aqronom)                                           | P:7864-7869, P:7878                     | api-need    | AN-12                                                                                                                                               | build: show the backend's matrix, never a client formula                              |
| J-7  | A cell click does nothing (the matrix is read-only; legend stale) (L-4)                                                                                                                                       | P:10094-10095                           | n-a         | the cells have no handler (P:2730), live R1                                                                                                         | none                                                                                  |
| J-8  | Who sees the card: every role that sees the tab; no pencils / «Yeni rol» for a non-Sahib (L-11)                                                                                                               | P:10096-10098, P:17140                  | api-need    | AN-12                                                                                                                                               | build: tab visibility per RS3a RSQ-RS3a-1                                             |
| J-9  | Column pencil «Rolun icazələrini redaktə et» (12px #64748b) on non-Sahib columns, Sahib signed in → role modal (L-2)                                                                                          | P:2728, P:10096                         | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1 (Q333, source answer: owner Dəq 5 a + Q17, shown disabled «tezliklə»)  |
| J-10 | Role modal frame: overlay .5 z 80, card radius 16 padding 24 max 520 (880 / 350 live), max-height 86vh scroll, title «Rol icazələri — {role}» 17px / 700, ×, note text; Escape / outside keep open (L-5, L-6) | P:4145-4152                             | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1                                                                        |
| J-11 | One row per module with the segment «Görmür / Baxır / Tam» (border #e2e8f0 radius 9; 7px 12px 11.5px / 700; current filled #64748b / #d97706 / #16a34a)                                                       | P:4153-4159, P:10106-10109              | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1                                                                        |
| J-12 | Pick: same value → nothing; else write the level, audit «İstifadəçilər · icazə dəyişdi · {role} · {module}: {old} → {new}», toast «Yadda saxlanıldı»; applies at once to nav, write buttons, write gate (L-6) | P:10113-10115, P:8586-8587, P:7580-7585 | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1                                                                        |
| J-13 | Used note for a custom role with a user: «Bu rolda istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).» 11.5px #94a3b8 (L-7)                                                           | P:4160-4162, P:10110-10111              | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1                                                                        |
| J-14 | «Rolu sil» (custom and unused; «Baxış» counts as custom): red outline, `trash-2` → ask row #fef2f2 / #fecaca «««{role}» rolu silinsin?» + «İmtina» + «Bəli, sil» #dc2626 (L-7, L-8)                           | P:4163-4175, P:10107-10108, P:10117     | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1                                                                        |
| J-15 | Confirm: removes the role and its levels, audit «İstifadəçilər · silindi · rol: {role}», toast «{role} rolu silindi», closes; «Baxış» keeps its column and loses its overrides (L-8)                          | P:10119-10120                           | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1                                                                        |
| J-16 | «Yeni rol» button (Sahib only), white, border #e2e8f0, radius 9, padding 7px 13px, 12px / 600 #334155, `plus` 13, margin-left auto (L-1)                                                                      | P:2726, P:10098                         | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1                                                                        |
| J-17 | Form «Yeni rol» 420 wide: «Rol adı *» ph «məs. Mühasib», gate ≥ 2 trimmed; create note (L-9)                                                                                                                  | P:16344, P:16424-16432                  | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1                                                                        |
| J-18 | Duplicate (normalised against every role name) → toast ««{name}» adlı rol artıq var.», modal stays (L-9)                                                                                                      | P:16591                                 | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1 (field error, Q215 pattern)                                            |
| J-19 | Create: the role with no module («default: heç nə görmür»), audit, toast «Yadda saxlanıldı», a new «·» column, offered in the user form (L-9)                                                                 | P:16592-16593, P:16331                  | coming-soon | AN-new-RS3-8                                                                                                                                        | per RSQ-RS3b-1                                                                        |
| J-20 | Sign-in of a user whose role sees no module: refused, toast «««{role}» roluna hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.», audit (L-10)                                                | P:16730-16731                           | n-a         | unreachable with the six fixed roles (each sees ≥ 1 module, `src/features/auth/permissions.ts:17-23`); AR-28 tracks it (`MORNING_QUESTIONS.md:638`) | none until roles are editable                                                         |
| J-21 | Role levels drive nav, landing, read-only banner and the write gate (rejected write toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»)                                                          | P:8586-8587, P:7580-7585, P:16727-16732 | built       | src/features/auth/permissions.ts:27                                                                                                                 | reuse `moduleAccess` / `canSee`; source becomes AN-12                                 |

## Behaviour table

Inputs on the prototype, Sahib, Quba Bağı unless named.

| row  | input / action                                                  | prototype result                                                                                      | P:line          |
| ---- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------- |
| B-1  | open the tab at 1280 / 390                                      | live: matrix 982 wide / 520 wide in a 360 scroller                                                    | P:2727          |
| B-2  | hover a cell                                                    | live R1b: tooltip «{role} · {module}: {word}»                                                         | P:10102         |
| B-3  | click a cell                                                    | live R1: nothing changes                                                                              | P:10094-10095   |
| B-4  | Sahib column                                                    | live R5b: no pencil, always ✓                                                                         | P:10096, P:7878 |
| B-5  | role modal pick another level                                   | live R3: one audit, toast «Yadda saxlanıldı»                                                          | P:10113-10115   |
| B-6  | role modal pick the same level again                            | live R3: no audit, no write                                                                           | P:10113         |
| B-7  | role modal Escape / outside / ×                                 | live R4: stays / stays / closes                                                                       | P:4147, P:4151  |
| B-8  | base role (Operator, Aqronom)                                   | live R5: no delete, no note                                                                           | P:10107         |
| B-9  | custom role in use (Mühasib, QA-S Baxış)                        | live R5: the used note, no delete                                                                     | P:10110-10111   |
| B-10 | «Rolu sil» → «İmtina»                                           | live R6b: back to «Rolu sil»                                                                          | P:10118         |
| B-11 | «Rolu sil» → «Bəli, sil» on an unused custom role               | live R7: role and column gone, toast, audit, modal closed                                             | P:10119-10120   |
| B-12 | delete «Baxış» (no user)                                        | live R8: toast «Baxış rolu silindi», column stays, overrides cleared                                  | P:7858, P:10119 |
| B-13 | «Yeni rol» name «» / «a» / « a » / «ab»                         | live R10: grey / grey / grey / green                                                                  | P:16430         |
| B-14 | «Yeni rol» «aqronom», «SAHIB», «Operator-(briqadir)», «mühasib» | live R11: duplicate toast with the typed text, modal open                                             | P:16591, P:7747 |
| B-15 | «Yeni rol» valid                                                | live R12-R13: new «·» column, in the user role options                                                | P:16592         |
| B-16 | sign in with a user of a module-less role                       | live R15: refused, audit                                                                              | P:16730-16731   |
| B-17 | Mühasib / non-Sahib writer                                      | live O3-O4, W3b: no pencils, no «Yeni rol»                                                            | P:10096-10098   |
| B-18 | double click a segment button                                   | code: the second click picks the same value → nothing (P:10113)                                       | P:10113         |
| B-19 | failed request (matrix read, pick, create, delete)              | n-a in the prototype (local data); app: the matrix read error state with retry; writes per RSQ-RS3b-1 | —               |
| B-20 | «Bütün bağlar»                                                  | live (RS3a allfarms): the matrix is the same (roles are organisation-wide)                            | P:10099         |

## Readers (what RS3b changes elsewhere; the builder live-checks each before commit)

App (the readers of the role levels; they change only when the source of the matrix changes from the client constant
to AN-12): `src/features/auth/permissions.ts:27-37` (`moduleAccess`, `canSee`, `landingModule`) read by
`src/app/layout/SidebarNav.tsx`, `src/app/layout/TopBar.tsx`, `src/features/auth/components/RequireModule.tsx`,
`src/pages/LoginPage.tsx`, `src/pages/ParcelPage.tsx`, `src/features/exports/components/ExportDrawer.tsx`,
`src/mocks/handlers/exports.ts`, `src/features/field-work/components/FieldWorkView.tsx`,
`src/features/finance/components/CostPriceView.tsx`, `src/features/land/components/{LandHeader,LandView,ParcelAttributes,ParcelDetailView}.tsx`,
`src/features/materials/components/ParcelRowMaterials.tsx`, `src/features/plantings/components/PlantingsView.tsx`;
per-feature write rules `src/features/{field-work,finance,land,materials,plantings,registry}/permissions.ts` (role
lists, not levels: an editable matrix would have to replace them with AN-12 permissions). The user form's role
options (RS3a I-27).

Prototype readers: nav `_navAllowed` and `_canWriteView` P:8586-8587; the write gate P:7580-7585; `canSeeMoney`
P:7871 (Maliyyə level > 0 sees money); sign-in landing and refusal P:16727-16732; the user form role options P:16331.

## Proposed API needs (to file in `docs/API_NEEDS.md` with the build; not filed by this draft)

- AN-12 (existing) `GET /v1/roles`: the six roles × 12 modules with the level 0 / 1 / 2 (the backend's static matrix,
  3.02-users.md:70) and the signed-in user's effective permissions; the matrix card reads it instead of the client
  constant.
- AN-new-RS3-8 Role editing (after MVP-1, owner Dəq 5 = a): custom roles CRUD (name unique after normalisation, a new
  role sees nothing), per role × module level write (audited), delete guard «role in use», the Sahib column locked;
  the per-feature write rules then come from these levels.
- AN-new-RS3-9 The role labels: the backend enum codes (OWNER …) with the Azerbaijani names the matrix shows (the app
  has them in `shell.roles`; a custom role would need its name from the API).

## Mock seed needs

- S-1 `GET /v1/roles` mock from `src/features/auth/permissions.ts:16-23` (the same levels the nav uses today).
- S-2 For the roles a user each (RS3a S-1) so the matrix columns are reachable with users.

## Open questions (for the group question file; default (a) unless stated)

- RSQ-RS3b-1 The role editor now or later. Prototype: column pencils, the role modal with live picks, «Yeni rol»,
  «Rolu sil» (live L-5 .. L-10). Owner Dəq 5 = a (2026-09-24 / 25): the Sahib changes role permissions only after
  MVP-1; MVP-1 has six fixed roles with code defaults, `GET /v1/roles` read-only, no roles CRUD
  (OWNER-QERARLAR.md:803; 3.02-users.md:34, :70, :76). AR-31 is answered «the Sahib edits the matrix; done when AN-12
  exists» (`docs/OWNER_QUESTIONS_2026-11-03.md:435`). Choices: a) a read-only matrix of the six roles from AN-12 now;
  the column pencils and «Yeni rol» shown disabled «tezliklə» (Q17) with AN-new-RS3-8; the role modal, used note,
  «Rolu sil» and the role form are built when AN-new-RS3-8 exists; b) the same read-only matrix with no editing
  controls at all until after MVP-1 (rows J-9 .. J-19 `deferred`, Dəq 5 a); c) build the editor on the mock now. Default
  a (Q17: a prototype element without a backend is shown disabled «tezliklə», not cut; c would build a client matrix
  the backend will not have in MVP-1).
  Source check 2026-11-18 (Q333): source answer a: `OWNER-QERARLAR.md:803` (Dəq 5 a, editing after MVP-1),
  3.02-users.md:121 («redaktə YOX», six roles from `/v1/roles`), 04-rollar-rbac.md:28, and Q17
  (`MORNING_QUESTIONS.md:251`: shown disabled «tezliklə»). Q334 and Q335 have no source.
- RSQ-RS3b-2 Legend text. The legend says «Sahib xanaya klikləyib dəyişir; Sahib sütunu kilidlidir» but a cell click
  does nothing (P:2725, live L-4). Choices: a) «· görmür · ◐ baxır (yalnız oxu) · ✓ tam — Sahib sütunu kilidlidir» (the
  stale clause dropped); b) verbatim. Default a (the text must not promise a click that does nothing).
- RSQ-RS3b-3 Column order of the six roles. Prototype: Sahib, Operator (briqadir), Aqronom, Baxış, then custom (Mühasib
  …) (P:7858); it has no Menecer. App enum order: OWNER, ACCOUNTANT, MANAGER, AGRONOMIST, OPERATOR, VIEWER (schemas.ts:8).
  Choices: a) the prototype order with the two roles it lacks as base columns at the end: Sahib, Operator, Aqronom,
  Baxış, Mühasib, Menecer; b) Sahib, Menecer, Mühasib, Aqronom, Operator, Baxış (Menecer next to Sahib, Q3 «Menecer =
  Sahib»); c) the enum order. Default a (closest to the measured prototype, where Mühasib already stands after Baxış;
  the same order goes into the user form's role select, Sahib last there, RS3a RSQ-RS3a-10).

## Build (2026-11-19, commit d1747b9; gate pending, not pushed)

Built on the «Tövsiyəm» line of owner Q333 a (source answer: owner Dəq 5 a, `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:803`
«Kodda default-lar; Sahibin dəyişdirməsi MVP-1-dən sonra»; `sources/uploads/agri/texniki-hesabat/03-modullar/3.02-users.md:34`
«6 statik enum, roles-CRUD YOX», `:70` `GET /v1/roles` read-only and the Sahib's only, `:121` «mənbə `/v1/roles`;
redaktə YOX»; `sources/uploads/agri/texniki-hesabat/04-rollar-rbac.md:27-28` no permission tables, «matris redaktə
olunmur»; Q17 `MORNING_QUESTIONS.md:251` a prototype element without a backend is shown disabled «tezliklə»), Q334 a
(legend without the stale click clause) and Q335 a (columns Sahib, Operator, Aqronom, Baxış, Mühasib, Menecer; the
order is `src/features/registry/roleOrder.ts`, shared with the RS3a user form). The tab is the Sahib's only (RS3a
Q322 a), so the card is the Sahib's only too. The proposed AN-new-RS3-8 is AN-268; the `GET /v1/roles` shape is AN-267
(AN-12 stays the current user's effective permissions); AN-new-RS3-9 (role labels) is folded into AN-268, because only
a custom role needs its name from the API (the six fixed roles keep `shell.roles.*`).

Mock seed (S-1): `src/mocks/handlers/roles.ts` `GET /v1/roles` answers each role with a level per nav module from the
same `moduleAccess` the nav uses (`src/features/auth/permissions.ts:16-25`), so matrix and nav agree; 403 for every
other role. S-2 (a user per role) is RS3a's seed (Menecer, Mühasib, Operator, Aqronom, Baxış accounts in
`src/mocks/users.ts`); the matrix columns do not depend on it.

| row  | status                                   | ref                                                                                                                                         |
| ---- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| J-1  | built (Q334 a)                           | `RoleMatrixCard.tsx`: card radius 14, head 15 / 600 padding 15px 20px gap 10 wrap, legend 11.5 #94a3b8 with ◐ #d97706 / ✓ #16a34a           |
| J-2  | built                                    | `Table` `min-w-[520px]` in the card's scroller; header #f8fafc; «Modul» 11.5 / 600 upper case 12px 20px; role th 12px 6px centred           |
| J-3  | built (Q335 a, AN-267)                   | columns = the roles `GET /v1/roles` sends, Sahib first, then `ROLE_ORDER`; labels `shell.roles.*`                                           |
| J-4  | built                                    | rows = `MODULES` (the 12 nav modules) with `shell.nav.*`, a row header 13 / 500 #334155, padding 11px 20px                                  |
| J-5  | built (AN-267)                           | ✓ / ◐ / · 15 / 700 centred padding 12px 0, colours as the prototype; tooltip «{role} · {module}: tam \| baxır (yalnız oxu) \| görmür»       |
| J-6  | built (AN-12, AN-267; Q356)              | `rolesApi.ts`: an exhaustive record per role (a missing module is a contract error); no frontend formula                                    |
| J-7  | n-a                                      | cells are plain cells, no handler (P:10094-10095)                                                                                           |
| J-8  | built (Q322 a)                           | the tab and `GET /v1/roles` are the Sahib's only (3.02-users.md:57, :70); others never reach the card, the API answers 403                  |
| J-9  | coming-soon (AN-268, Q333 a)             | a pencil 12 px #64748b after each non-Sahib label, disabled in `ComingSoon` («Tezliklə»), aria-label «Rolun icazələrini redaktə et: {role}» |
| J-10 | deferred (owner Dəq 5 a; Q333 a; AN-268) | role modal: after MVP-1 (OWNER-QERARLAR.md:803)                                                                                             |
| J-11 | deferred (owner Dəq 5 a; Q333 a; AN-268) | the module segments                                                                                                                         |
| J-12 | deferred (owner Dəq 5 a; Q333 a; AN-268) | pick and its effect on nav / write gates                                                                                                    |
| J-13 | deferred (owner Dəq 5 a; Q333 a; AN-268) | used note (custom roles only)                                                                                                               |
| J-14 | deferred (owner Dəq 5 a; Q333 a; AN-268) | «Rolu sil» and its ask row (no custom roles, 3.02-users.md:34)                                                                              |
| J-15 | deferred (owner Dəq 5 a; Q333 a; AN-268) | delete confirm                                                                                                                              |
| J-16 | coming-soon (AN-268, Q333 a)             | «Yeni rol» `Button` secondary sm (12 / 600, 7px 13px, radius 9, `plus` 13) at the head's end, disabled in `ComingSoon`                      |
| J-17 | deferred (owner Dəq 5 a; Q333 a; AN-268) | role form                                                                                                                                   |
| J-18 | deferred (owner Dəq 5 a; Q333 a; AN-268) | duplicate name                                                                                                                              |
| J-19 | deferred (owner Dəq 5 a; Q333 a; AN-268) | create and the new column                                                                                                                   |
| J-20 | n-a                                      | unchanged: unreachable with the six fixed roles                                                                                             |
| J-21 | built (reuse; AN-12)                     | `moduleAccess` / `canSee` unchanged; the matrix reads the same levels through the mock                                                      |

Counts: 8 built, 2 coming-soon, 9 deferred, 2 n-a (21).

Behaviour rows: B-1 built (live 982 at 1280; 390: the table 621 wide in a 360 scroller, the page 390); B-2 built
(tooltips); B-3 built as n-a (a click changes nothing, live); B-4 built (no pencil, ✓ from the backend); B-5 .. B-16
deferred with J-10 .. J-19 (the entry points are disabled); B-17 n-a (the tab is the Sahib's only, Q322 a; the API 403
is tested); B-18 n-a (no segment); B-19 built (the read error with a retry); B-20 built (the same matrix with «Bütün
bağlar»).

Tests: `src/test/registryRolesRs3b.test.tsx` 10, seen red before the code (10 failed: «Unable to find role="table" and
name "Rol – icazə matrisi"» ×7, «Unable to find role="heading" and name "Rol – icazə matrisi"» ×1, the two mock-rule
tests «TypeError: fetch failed … [MSW] … without a matching request handler»). Live
`scripts/parity/s3-rs/rs3b-roles-app.mjs` at 1280 (parts matrix, allfarms) and 390 (matrix):
`out/rs3b-roles-app-{1280,390}.txt`.

Differences left (live, app vs prototype): the columns are the six app roles (Menecer added, no custom roles, Q335 a,
Q333 a) and the levels are the app's nav levels (AN-267, Q356), not the owner data's `cfgRolePerms`; the legend clause
dropped (Q334 a); the pencils and «Yeni rol» are disabled «tezliklə» (grey text #94a3b8 for «Yeni rol», no hover) where
the prototype opens the editor (Q333 a); the header row 39 high (prototype 41); the az upper case «SAHİB» (the users
table does the same); the Operator label «Operator» (app role name); no sticky header on a phone (prototype has none;
the backend UX note asks for one, Q357).

## Not verified live

- The sign-in refusal toast for a module-less role (P:16731): the audit row was seen, the toast not (login screen).
- The effect of a pick on the signed-in non-Sahib user's nav and write gate at once (code P:8586-8587, P:7580-7585;
  the writer run signed in after the change).
- A role named with only spaces or a 120+ character name (gate and maxLength from code P:4241, P:16430).
- The one-time migrations QS-022 / Operator Maliyyə (P:7860-7863, P:7876-7877): silent, already applied in the owner
  data; not observable as UI.
