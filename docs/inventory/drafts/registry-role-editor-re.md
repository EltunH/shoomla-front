# Inventory: registry - role editor (group RE): module levels, extra permission toggles, «Yeni rol» / «Rolu sil», per-farm matrix and role assignment, effective permissions (owner Q458 b, Müzakirə 2026-11-19 1a .. 1f)

Status: RE group done (2026-11-20): RE1 .. RE5 built (`d8afd36`, `d920f66` + `8378ade`, `59d74e0`, `e4a667f`, `5fcd09e`), 92 rows;
waits for the BW group gate (repo `CLAUDE.md` group run order). Group run order (repo `CLAUDE.md`): one question file
for the group, then RE1 .. RE5 in order, one group gate.
Scope: the «Rol – icazə matrisi» card of Reyestr › «Sistem girişi & Rollar» (today read-only, RS3b) becomes the editor
the owner asked for: per farm, per role and module a level «Görmür / Baxır / Tam» plus «əlavə icazə» toggles, new and
deleted roles, the role of a user per farm, a new farm's defaults and «başqa bağdan köçür», and the app reading every
permission from the API instead of its hard-coded role lists.
Size: 5 slices, 92 behaviour rows (RE1 19, RE2 17, RE3 20, RE4 18, RE5 18).
Prototype: P:2721-2731 (matrix card), P:4145-4179 (role modal), P:7858 (`roleNamesAll`), P:7864-7869
(`_rolePermDefault`), P:7871 (`canSeeMoney`), P:7878 (`_permOf`), P:7578-7586 (write gate), P:8584-8588 (nav, write
rule), P:10090-10120 (columns, matrix, modal, pick, delete), P:16331 (role options of the user form), P:16343
(`sysuser` form), P:16344 (`sysrole` form), P:16424-16430 (form gate), P:16591-16593 (role create), P:16727-16732
(sign-in landing / refusal), P:14231 (export money gate), P:285-286 + P:16791 (read-only banner). Every P:line was
re-read in `sources/agri FMS.dc.html` on 2026-11-20.
Map: `wiki/prototype/Registry Users Logic.md` §1 (`:21-40`), §5 (`:144-156`), §6 (`:158-182`).
Built before: `docs/inventory/drafts/registry-roles-rs3b.md` (read-only matrix, pencils and «Yeni rol» disabled
«tezliklə», rows J-10 .. J-19 deferred on Dəq 5 a). The RS group gate file `docs/inventory/gates/registry-staff-settings-rs.md`
named there does not exist (checked 2026-11-20: `ls docs/inventory/gates`), so RS3b has no gate result yet.

Line numbers in `src/` were read on 2026-11-20 from the working tree while another agent was editing `src/` (the
`git status` of this session shows `src/features/field-work`, `src/features/finance` modified): grep again before
editing.

## Source decisions

- Owner Q458 b (`docs/questions/backend-w9.md:344-361`): «Yeni rol» and «Rolu sil» now, with per-farm editing. Reason
  verbatim: «bu vacib meseledir bu tam olmasa proyekti hec kese vere bilmerik axi o ozunden rol yaradib sile bilmese daha
  ne oldu?» (`:361`). This replaces Dəq 5 a (`OWNER-QERARLAR.md:803`, editing after MVP-1) on which RS3b deferred the
  editor; Q333 a is therefore superseded for J-9 .. J-19 of RS3b.
- Owner Q447 (`backend-w9.md:147`): «sahib her bagda isdediyi rola isdediyi icazeni vere biler … Her baginda rol ve
  icazeleri ferqli ola biler».
- Owner Q448 (`backend-w9.md:165`): points at the prototype role dialog (`docs/questions/image.png`) «burda isdenilen rola
  isdenilen icazeni vermek olur».
- Owner Q456 b (`:324`): the Operator does not change the day rate by default; the Sahib opens it per farm.
- Owner Q461 a (`:409`): the Operator cancels its farm's pending plan by default.
- Müzakirə 2026-11-19 (`backend-w9.md:413-425`), the owner chose all recommendations:
  - 1a: module level Görmür / Baxır / Tam as the prototype dialog + under each module «əlavə icazə» toggles: günlük
    haqqı dəyişə bilər (Z-13), pul məbləğlərini görür (R-63), silə bilər, maaşı dəyişə bilər (W8-26), planı ləğv edə
    bilər, PHI-ni bağlaya bilər, dövrü bağlaya bilər.
  - 1b: a user's role is set per farm (Menecer on one farm, Baxış on another).
  - 1c: the Sahib role is not edited and not deleted.
  - 1d: a role with users is not deleted: the count is shown, users are moved to another role first.
  - 1e: a new farm starts with the prototype's default permissions + «başqa bağdan köçür».
  - 1f: «Baxır» includes export; a role that does not see money gets no finance export (R-63).
  - Q448 note: the settings are inside Reyestr; the Menecer's default is the prototype's.
- Backend requests already filed for the backend developer: BR-10 role editor, BR-11 role per farm, BR-12 new farm
  default + copy, BR-13 caller's effective permissions, BR-09 export / R-63, BR-16 .. BR-18 defaults
  (`docs/backend/w9/BACKEND_REQUESTS.md:150-265`). BR-10 says «Endpoint names are the backend's choice; none is named in
  the sources» (`:187`).
- Repo rules: backend calculates (levels, defaults, user counts, effective permissions come from the API, never a
  frontend formula); every string az + en; RTL logical utilities; request buttons disabled + spinner + in-flight guard
  (owner 2026-11-09, `src/shared/lib/useInFlight.ts`); destructive actions confirmed (memory «confirm destructive
  actions»).

## Prototype facts (read from the source, P:line)

- Matrix card head «Rol – icazə matrisi», legend, «Yeni rol» shown only for the Sahib (`roleAddHas`, P:2725, P:10098,
  P:17140). Column per `roleNamesAll` (P:7858: «Sahib», «Operator (briqadir)», «Aqronom», «Baxış», then `userRoles`);
  every non-Sahib column has a pencil «Rolun icazələrini redaktə et» for the Sahib (P:2728, P:10096-10097).
- Cells are not controls: the comment P:10094-10095 «xana-klik dövrəsi PİS idi … NORMAL EDİT FORMASI: başlıqdakı qələm →
  rol modalı … Matris oxunuşdur».
- Role modal (P:4145-4179): overlay rgba(15,23,42,.5) z 80; card radius 16, padding 24, max-width 520, max-height 86vh
  scroll; title «Rol icazələri — {role}» 17px / 700; × 28×28; note 12px #64748b «Seçim dərhal yadda saxlanır və auditə
  düşür. **Baxır** = yalnız oxu (yazı-blok tətbiqi mərhələlidir), **Tam** = əlavə/redaktə daxil.»; one row per nav
  module with the segment «Görmür / Baxır / Tam» (border #e2e8f0 radius 9; buttons padding 7px 12px 11.5px / 700; the
  current one filled #64748b / #d97706 / #16a34a, white text; others white #64748b, P:10113).
- Pick (P:10114-10115): same value → return; else `cfgRolePerms[role][nav] = value`, audit «İstifadəçilər · icazə
  dəyişdi · {role} · {module}: {old word} → {new word}» (words «görmür», «baxır (yalnız oxu)», «tam», P:10093).
- Delete (P:10109-10120): `isCustom` = not Sahib / Operator (briqadir) / Aqronom (so «Baxış» counts as custom); `used`
  = some system user has the role; «Rolu sil» only when custom and unused; used → note «Bu rolda istifadəçi var — rol
  silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).» (P:4160-4162); «Rolu sil» → ask row «««{role}» rolu
  silinsin?» + «İmtina» + «Bəli, sil» (P:4170-4175); confirm: `if(used) return`, remove from `userRoles` and
  `cfgRolePerms`, audit «İstifadəçilər · silindi · rol: {role}», toast «{role} rolu silindi», close (P:10119-10120).
- «Yeni rol» form `sysrole` (P:16344): one field «Rol adı *» ph «məs. Mühasib»; gate trimmed ≥ 2 (P:16430); duplicate
  by `_nrmNm` (lower case, NFD without marks, ə→e, ı→i, only a-z0-9; P:7747) against `roleNamesAll` → toast
  «««{typed}» adlı rol artıq var.», form stays (P:16591); else `userRoles += {name}`, audit «Reyestr · yaradıldı · — →
  rol: {name} (icazələr matrisdə tənzimlənir — default: heç nə görmür)» (P:16592).
- Levels: `_permOf` (P:7878) Sahib 2, else the stored override, else `_rolePermDefault` (P:7864-7869): Operator
  emeliyyatlar / materiallar / goller 2, else 0; Aqronom aqronom 2, goller / xeberdarliqlar / fermalar / emeliyyatlar 1;
  Mühasib maliyye 2, dashboard / fermalar / materiallar / texnika / reyestr / xeberdarliqlar / audit 1; Baxış 1
  everywhere; any other (custom) role 0. No Menecer in `roleNamesAll` (P:7858); «Menecer» exists only in the legacy
  `roleNames` (P:7060).
- Money: `canSeeMoney` = Sahib or Maliyyə level > 0 (P:7871); readers e.g. P:10211 («gizli» stock value), P:14231
  (finance / maya / audit CSV not offered without money), P:14656 (Maliyyə alerts hidden).
- Effect of the levels: nav lists modules with level > 0 (P:8586), writes need level 2 (P:8587), a write in a level-1
  module is refused with «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (P:7578-7586), read-only banner when
  the view is not writable (P:285-286, `roBannerHas` P:16791). Sign-in lands on the first module with level > 0; none →
  refused «««{role}» roluna hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.» (P:16727-16732).
- Not in the prototype (so these rows have no prototype parity, only the owner's answer): per-farm matrices (the matrix
  is organisation-wide, `cfgRolePerms[role][nav]` has no farm key, P:10114; live F3), the «əlavə icazə» toggles (the
  modal has only the three-level segment, P:4153-4159), a per-farm role of a user (a user has one `role` and one
  `scope`, P:16343, P:16589), «başqa bağdan köçür», a user count in the used note (P:4161 has no number).

## Live runs (2026-11-20)

Script `scripts/parity/s3-re/re-proto.mjs [width] [part]` (parts modal, farm, effect, newrole; helpers from
`scripts/parity/s3-rs/rs-h.mjs`), owner data `agri-data-2026-11-03.json`, Sahib on Quba Bağı, every write in a
throw-away browser context. Outputs `scripts/parity/s3-re/out/re-proto-1280-{modal,farm,effect,newrole}.txt`,
`re-proto-390-{modal,newrole}.txt`. The RS3 run of 2026-11-18 (`scripts/parity/s3-rs/out/rs3-proto-{1280,390}-roles.txt`,
R1 .. R15) is reused where cited.

- L-1 (M1, M3) The Operator column and the Operator modal show exactly the owner's screenshot (`docs/questions/image.png`):
  Sahə işləri Tam, Materiallar & Anbar Baxır, Suvarma & Göllər Tam, the nine others Görmür.
- L-2 (M2) Modal 880×673 at 1280 (`200,114`), 350×703 at 390 (`20,99`), z 80, title «Rol icazələri — Operator
  (briqadir)», the note verbatim; focus stays on the page body on open (M4: `BODY`).
- L-3 (M5) Two clicks in one tick on «Baxır» (Texnika): one audit «… Operator (briqadir) · Texnika: görmür → baxır
  (yalnız oxu)»; the cell then ◐ with tooltip «Operator (briqadir) · Texnika: baxır (yalnız oxu)» (M6).
- L-4 (F1-F3b) Operator · Texnika → Tam on Quba Bağı; stored `cfgRolePerms['Operator (briqadir)'] = {dashboard:0,
materiallar:1, maliyye:0, texnika:2}`; on Şamaxı Bağı and on «Bütün bağlar» the cell and the modal show Tam too: the
  prototype matrix is organisation-wide.
- L-5 (E1-E5) Operator · Texnika Tam, Sahə işləri Baxır, Maliyyə Baxır, then sign in as resad@ (Operator): nav «Sahə
  işləri, Materiallar & Anbar, Maliyyə, Suvarma & Göllər, Texnika»; lands on Sahə işləri; there and on Maliyyə the
  banner «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.»
  and no write buttons; Maliyyə shows «İxrac»; Materiallar has no «gizli» (money visible once Maliyyə > 0, P:7871).
- L-6 (N1-N4) «Yeni rol» form 420×266 at 1280, 350×260 at 390; texts «Yeni rol», «Rol adı *», note «Qeyd birbaşa
  Reyestrə yazılır və formada avtomatik seçili olur.», «Əlavə et», «Ləğv et»; input ph «məs. Mühasib» max 120; « »
  grey (not-allowed), « ab » green; 130 typed → 120 kept; Escape keeps the form.
- L-7 (N5-N7b) « QA RE Rol » double clicked «Əlavə et»: one role stored as «QA RE Rol» (trimmed), toast «Yadda
  saxlanıldı», form closed, audit «Reyestr · yaradıldı · — → rol: QA RE Rol (icazələr matrisdə tənzimlənir — default: heç
  nə görmür)»; new last column of 12 «·»; its modal all Görmür with «Rolu sil»; a pick audits «… QA RE Rol · Sahə işləri:
  görmür → baxır (yalnız oxu)».
- L-8 (N8-N12) A user created with «QA RE Rol» → its modal shows the used note, no «Rolu sil»; the user edited to
  «Baxış» (toast «QA RE İstifadəçi yeniləndi»; the edit audit does not name the role change) → «Rolu sil» back; two
  clicks in one tick on «Bəli, sil» → one audit «İstifadəçilər · silindi · rol: QA RE Rol», toast «QA RE Rol rolu
  silindi», modal closed, role and its overrides gone.
- L-9 (N13, RS3 R5b) No pencil on the Sahib column.
- Reused from RS3 (2026-11-18): R3 picks Baxır / Tam / Tam again (no audit) / Görmür; R4 Escape and outside click keep
  the modal open, × closes; R5 «Rolu sil» on Baxış and QA-Rol, used note on Mühasib and QA-S Baxış, nothing on Operator /
  Aqronom; R6 ask row and «İmtina»; R8 deleting «Baxış» keeps the column and clears its overrides; R11 duplicates
  «aqronom», «SAHIB», «Operator-(briqadir)», «mühasib» toast with the typed text, form stays; R13 the new role in the user
  form options before «Sahib»; R15 a user of a module-less role cannot sign in (audit seen, toast not).

## Backend today (code read 2026-11-20, clone `zami` head `82533ed`, and `api/openapi.json` OpenAPI 3.1.0)

- `GET /v1/roles` only, no write (`src/modules/users/controllers/role.controller.ts:19-31`), guarded by
  `@Requires(RegistrySubject.USERS, Action.READ)` (`:21`, owner only per the comment `:20`); summary «The six roles and
  their permission matrix, read-only», description «… Not editable in MVP-1.» (`:23-25`).
- `RoleService.list()` returns `RoleConverter.toDTOs(RBAC_MATRIX, RBAC_PENDING)`, comment «The matrix is fixed in code for
  MVP-1 … no query» (`role.service.ts:6-14`).
- `UserRole` enum of six codes, «no roles CRUD, no Permission/RolePermission tables» (`users/models/user/user-role.enum.ts:1-16`);
  `users.role` is that Postgres enum (`user.entity.ts:43-48`), also used by `audit_entries.actor_role` (enum comment
  `:6-7`). Farm scope is `users.allFarms` + `user_farm_scopes(userId, farmId)` rows without a role
  (`user-farm-scope.entity.ts:5-17`).
- Response shape `RoleResponseDTO {role: UserRole, permissions: [{subject: PermissionSubject, actions: Action[],
provisional: boolean}]}` (`role-response.dto.ts:9-36`); `Action` = read / create / update / void / export
  (`action.enum.ts:29-40`); `PermissionSubject` has 42 values (11 nav modules + registry tabs + settings / finance /
  field-work sub-subjects; openapi `components.schemas.PermissionSubject`). `NavModule` has 11 values, no irrigation
  («Suvarma & Göllər») (`nav-module.enum.ts:9-21`).
- Money is read from the matrix: `seesMoney(role)` = FINANCE has READ (`money-visibility.helper.ts:13-15`); also
  `seesSalaries`, `paysAhead`, `remembersPieceRates` from matrix cells (`:21-40`).
- `GET /v1/auth/me` → `MeResponseDTO` with one `role`, `allFarms`, `farmIds`, `periodLockDelegate` (openapi); no
  permissions. `POST /v1/users` `{clientUuid, name, email, role, scope}` and `PATCH /v1/users/{id}` `{updatedAt, name?,
role?, scope?}`: one role per user (openapi `CreateUserRequestDTO`, `UpdateUserRequestDTO`).
- Per-person grants already exist: `PUT /v1/users/{id}/period-lock-delegate` (Z-20 b) and the cash permissions
  (`/v1/users/{id}/cash-permission`, `/v1/employees/{id}/cash-permission`) (openapi paths).
- Matches the reports: `docs/backend/w9/cmp-core.md:31-33` rows 19-21, `recheck-2026-11-19.md:71-73`.

## Code paths today (file:line, what changes)

1. `src/features/registry/components/RoleMatrixCard.tsx:37-143`: read-only, six fixed columns (`:22`), pencils disabled
   in `ComingSoon` (`:66-78`), «Yeni rol» disabled (`:132-138`), comment on Dəq 5 a (`:30-36`). Becomes the editor: per
   farm (header farm), enabled pencils and «Yeni rol», a new `RolePermissionsDialog` (modal), a «Başqa bağdan köçür»
   action; columns from the API (custom roles included), not `COLUMNS`.
2. `src/features/registry/api/rolesApi.ts:8-28`: `GET /roles` with `role: roleSchema` (the six-code enum) and
   `modules: record(MODULES, level)`. Becomes `?farmId=` + role id / name / `system` flag / user count + toggles, and
   mutations (level, toggle, create, delete, copy) that invalidate `['roles', farmId]` and the caller's permissions.
3. `src/features/auth/schemas.ts:8-15` `roleSchema` is a closed enum used by 29 non-test files (`grep -rln "type
Role\b\|: Role\b\|Role\[\]" src`); a custom role cannot be a value of it. The current user's rights must stop being
   a function of the role code: `src/features/auth/permissions.ts:16-25` `MATRIX` (hard-coded), `moduleAccess` /
   `canSee` / `landingModule` (`:27-39`) are read by `SidebarNav.tsx:123`, `TopBar.tsx:70`, `RequireModule.tsx:10-11`,
   `LoginPage.tsx:31`, `ParcelPage.tsx:33`, `ExportDrawer.tsx:53`, `FieldWorkView.tsx:354`, `CostPriceView.tsx:140`,
   `LandHeader.tsx:78`, `LandView.tsx:27`, `ParcelAttributes.tsx:132`, `ParcelDetailView.tsx:390`,
   `ParcelRowMaterials.tsx:152`, `PlantingsView.tsx:472`, mocks `handlers/exports.ts:36`, `handlers/roles.ts:23`.
4. Per-feature role lists that become toggles or levels: `src/features/field-work/permissions.ts:4-28` (`canCancel :15`,
   `canResolvePhi :19`, `canSetWage :21`, `seesMoney :23`); `src/features/finance/permissions.ts:6-23` (`canLock :15`)
   and `PeriodLockDialog.tsx:60-65` (`lockManager`); `src/features/registry/permissions.ts:6-39` (`DELETERS :7`,
   `CATALOG_DELETERS :18`, `canWriteSettings :23-24`, `canWriteSalary :29-30`); `src/features/land/permissions.ts`,
   `materials/permissions.ts`, `plantings/permissions.ts` (not re-read line by line for this draft); `PlanDrawer.tsx:200`,
   `:766-768` (rate field and PIECE gated by `seesMoney`).
5. User form `src/features/registry/components/UserFormDialog.tsx:40-69`, `:140-170` (one role select from `ROLE_ORDER`,
   scope «Bütün bağlar» xor farms) and `usersApi.ts:13-46` (`role: roleSchema`, `allFarms`, `farms`): a role per farm
   (RE4). `UsersView.tsx:118` shows one role per row.
6. `src/features/registry/roleOrder.ts:8-15` stays the order of the six system roles; custom roles follow in creation
   order (the prototype appends `userRoles`, P:7858), Sahib last in the user form (P:16331).
7. Mock `src/mocks/handlers/roles.ts:15-28` (read only, owner only, levels from `moduleAccess`): grows a per-farm store
   with defaults, writes, custom roles, user counts, copy; `src/mocks/handlers/users.ts` gets per-farm roles; `/auth/me`
   mock gets effective permissions.
8. i18n `src/shared/i18n/locales/{az,en}.json` `registry.roles` (az line 138 block) and `shell.roles`; new keys for the
   modal note, toggles, used note with count, delete ask, copy dialog, «Bütün bağlar» note; `npm run i18n:check`.

Tests that flip (read 2026-11-20): `src/test/registryRolesRs3b.test.tsx:143` (B-20 «Bütün bağlar shows the same
matrix»), `:158-174` (pencils disabled), `:176-183` («Yeni rol» disabled), `:194-206` (levels = nav levels from
`moduleAccess`); `src/test/fieldWorkRoles.test.tsx` (role lists; not read line by line).

## Prototype default matrix for a new farm (1e)

The «prototype default» of 1e, as the app already holds it (`src/features/auth/permissions.ts:16-25`, columns in
`MODULES` order `routes.ts:3-16`), checked against `_rolePermDefault` (P:7864-7869) and the owner data (live M1):

| role     | dash | orch | plant | fieldW | mat | fin | agro | irrig | mach | reg | alerts | audit | source of differences                                     |
| -------- | ---- | ---- | ----- | ------ | --- | --- | ---- | ----- | ---- | --- | ------ | ----- | --------------------------------------------------------- |
| Operator | N    | N    | N     | F      | V   | N   | N    | F     | N    | N   | N      | N     | mat V: owner Q39 a (`MORNING_QUESTIONS.md:436`); P:7865 F |
| Aqronom  | N    | V    | N     | V      | N   | N   | F    | V     | N    | N   | V      | N     | = P:7866                                                  |
| Mühasib  | V    | V    | N     | N      | V   | F   | N    | N     | V    | V   | V      | V     | = P:7867                                                  |
| Baxış    | V    | V    | V     | V      | V   | V   | V    | V     | V    | V   | V      | V     | = P:7868                                                  |
| Menecer  | F    | F    | F     | F      | F   | F   | F    | F     | F    | F   | F      | F     | no prototype default (Q-RE-11); app Q3                    |
| custom   | N    | N    | N     | N      | N   | N   | N    | N     | N    | N   | N      | N     | P:7869, P:16592                                           |

Toggle defaults (proposed, from owner answers): Operator «günlük haqqı» off (Q456 b, BR-18), «planı ləğv» on (Q461 a,
BR-17), «PHI» off; Menecer «PHI» on (Q37 b, BR-16), «planı ləğv» on, «günlük haqqı» on (today `canSetWage` S M,
`field-work/permissions.ts:21`), «maaş» off (W8-26, `registry/permissions.ts:26-30`); Mühasib «maaş» on; «dövrü
bağlaya bilər» off for every non-Sahib role (`finance/permissions.ts:14-15`, the per-person delegate stays, Q-RE-9);
«pul məbləğlərini görür» on exactly where Maliyyə ≥ Baxır (P:7871; Q-RE-8); «silə bilər» as today's delete lists
(`registry/permissions.ts:7`, `:18`). The backend seeds these (BR-12); the app never computes them.

## RE1 - module levels in the role modal (19 rows)

| #      | input / action                                                      | expected result                                                                                                                                                                                                                                | source                                                                          | test (planned)     |
| ------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------ |
| RE1-1  | Sahib, header farm Quba Bağı, open Reyestr › Sistem girişi & Rollar | matrix of Quba Bağı (`GET /roles?farmId=`); head names the farm (Q-RE-1); every non-Sahib column has an enabled pencil «Rolun icazələrini redaktə et: {role}»; Sahib column none                                                               | P:2728, P:10096; live L-9; Müzakirə 1b, 1c                                      | `rolesRe1` RE1-1   |
| RE1-2  | click the Operator pencil                                           | modal «Rol icazələri — Operator» (app label), farm named (Q-RE-1), the note verbatim, 12 module rows in `MODULES` order, each segment filled at the API level (Görmür #64748b / Baxır #d97706 / Tam #16a34a, white text; others white #64748b) | P:4145-4159, P:10112-10113; live L-1, L-2 (= owner screenshot)                  | RE1-2              |
| RE1-3  | the modal at 1280 / 390                                             | radius 16, padding 24, max-height 86vh with its own scroll; about 880 wide at 1280 (prototype widening rule), 350 at 390; segments never wrap out of the row                                                                                   | P:4147-4148; live L-2 (880×673 / 350×703)                                       | live only          |
| RE1-4  | pick «Tam» on Texnika (was Görmür)                                  | one write request (level, farm, role, module); while it runs every segment of the modal is disabled and the clicked button shows a spinner; on 200 the segment shows Tam, toast «Yadda saxlanıldı», the matrix cell ✓ after the refetch        | P:10114-10115; live R3; owner 2026-11-09 busy rule                              | RE1-4              |
| RE1-5  | pick the level that is already set                                  | no request, no toast                                                                                                                                                                                                                           | P:10114 (`if(p===val) return`); live R3 «Tam again»                             | RE1-5              |
| RE1-6  | double click «Baxır»                                                | one request (in-flight guard)                                                                                                                                                                                                                  | live L-3 (one audit); `useInFlight.ts`                                          | RE1-6              |
| RE1-7  | pick on another row while a request runs                            | ignored (segments disabled); no second request                                                                                                                                                                                                 | busy rule; avoids two writes racing on one matrix                               | RE1-7              |
| RE1-8  | write answered 500 / network error                                  | segment stays at the server value; error toast from `errorMessageKey`; nothing else changes                                                                                                                                                    | `src/shared/api/errorMessage.ts`; n-a in the prototype (local data)             | RE1-8              |
| RE1-9  | write answered 409 stale (the matrix changed in another session)    | toast stale text; matrix and modal refetched, the other session's value shown                                                                                                                                                                  | backend 3.0.4 `updatedAt` pattern (openapi `UpdateUserRequestDTO`); AN-new-RE-1 | RE1-9              |
| RE1-10 | the audit after a pick                                              | backend audit row «İstifadəçilər · icazə dəyişdi · {role} · {module}: {old} → {new}» + the farm; the frontend writes no audit                                                                                                                  | P:10115; Müzakirə 1a; AN-new-RE-1                                               | mock unit          |
| RE1-11 | hover a cell after the pick                                         | tooltip «{role} · {module}: tam \| baxır (yalnız oxu) \| görmür»                                                                                                                                                                               | P:10103; live L-3 (M6)                                                          | RE1-11             |
| RE1-12 | ×                                                                   | closes; the matrix shows the saved levels                                                                                                                                                                                                      | P:4151, P:10106; live R4c, M6                                                   | RE1-12             |
| RE1-13 | Escape / click outside the card                                     | the modal stays open (prototype has no outside or Escape handler)                                                                                                                                                                              | P:4147-4148; live R4, R4b                                                       | RE1-13             |
| RE1-14 | Sahib column                                                        | no pencil; a write for the Sahib role is refused by the API (403), the mock does the same                                                                                                                                                      | P:10096; Müzakirə 1c                                                            | RE1-14 + mock unit |
| RE1-15 | a cell click                                                        | nothing (cells stay plain cells)                                                                                                                                                                                                               | P:10094-10095; live R1                                                          | kept RS3b test     |
| RE1-16 | keyboard: Tab into the modal, Space / Enter on a segment button     | each segment is a group of three `aria-pressed` buttons labelled «{module}: {level}»; Space / Enter picks as a click; focus moves into the modal on open (the prototype leaves it on the page, live M4)                                        | accessibility (never on the chopping block); live L-2 M4                        | RE1-16             |
| RE1-17 | header «Bütün bağlar»                                               | Q-RE-1 default a: no matrix; the note «Rol icazələrini dəyişmək üçün yuxarıda bağ seçin»; pencils, «Yeni rol» and «Başqa bağdan köçür» disabled                                                                                                | Q-RE-1; BW7 «Bütün bağlar is view only» (`finance/permissions.ts:25-40`)        | RE1-17             |
| RE1-18 | a non-Sahib opens the tab or calls the write                        | the tab is the Sahib's only (RS3a Q322 a); the API answers 403                                                                                                                                                                                 | RS3b J-8; `role.controller.ts:21`                                               | RE1-18 (mock 403)  |
| RE1-19 | `npm run i18n:check`                                                | az / en parity with the new keys                                                                                                                                                                                                               | repo `CLAUDE.md`                                                                | i18n check         |

### RE1 built (2026-11-20)

Rows RE1-1 .. RE1-19 built (`d8afd36`) on the «Tövsiyəm» of Q481 a and Q491 a (levels only), tests `src/test/contractRE1.test.tsx`
(17, seen red 17/17 on the code before, then green), live run `scripts/parity/s3-bw/re1-app.mjs`
(`out/re1-app-{1280,390}.txt`). API: AN-308 (read `GET /v1/roles?farmId=` with `updatedAt` per role row; write
`PUT /v1/roles/{role}/modules/{module}` `{farmId, level, updatedAt}` → the role's row; 409 `STALE_UPDATE` re-reads the
farm's matrix; OWNER 403); two `pending` drift entries (BR-10): `GET /v1/roles` query `farmId`, route
`PUT /v1/roles/{id}/modules/{id}`. Mock: `src/mocks/roles.ts` (per-farm store, seeded on first read with the app's levels
= the default table above, structured audit rows) and `src/mocks/handlers/roles.ts`. Bundle 918.6 KB: limit 918 -> 920 in
its own commit (`6a5dcfe`, Q500 b). Flipped (`registryRolesRs3b.test.tsx`): B-20 «Bütün bağlar shows the same matrix» ->
the note (Müzakirə 1b, Q481 a); the pencils enabled (Q458 b); the read now carries `?farmId=f1` and the J-6 fixture an
`updatedAt` (same intent).

Live (prototype owner data, Operator (briqadir); app sahib@, Quba Bağı): every module row, label, segment and segment
button equal in box, colours, font and padding at 1280 and 390 (12 rows × 6 measures), note text / font / colour equal,
overlay rgba(15,23,42,.5), card 880 wide at 1280 and 350 at 390, pencil 16×16 #64748b with the prototype title. One
PUT per pick with the declared keys, none for the same level, Escape / outside click keep the modal, × closes, the cell
✓ «Operator · Texnika: tam», «Bütün bağlar» note with no read, Şamaxı keeps its own `·`; no 4xx, no console error, no
overflow.

Deviations:

- RE1-D1 The farm is named under the modal title and after the card head (Q481 a; the prototype matrix is
  organisation-wide): the modal head is 9 px taller (note at card +80 vs +71 at 1280; card 678 vs 673).
- RE1-D2 The prototype's last module row (Audit jurnalı) is 49 high with a top line and pinned to the card bottom by the
  global sticky-footer rule `.agri-modal-card > :last-child` (P:39), meant for button strips; the app keeps it a plain
  45 px row like the others.
- RE1-D3 Focus moves into the modal on open (the × first; prototype leaves it on the page, live M4): RE1-16.
- RE1-D4 The title uses the app's role label «Operator» (prototype «Operator (briqadir)»), as the matrix column.
- RE1-D5 While a write runs every segment is disabled and the clicked one shows a spinner (owner rule 2026-11-09; the
  prototype writes locally). A 500 keeps the server value with the error toast; a 409 shows `common.errors.stale`.
- RE1-D6 The mock's role refusal is 403 `FORBIDDEN` (`guard()`, `src/mocks/session.ts:77`); the real backend answers
  `FORBIDDEN_SCOPE` (cmp-core #7). Not changed here; it matters for RE5.
- Not built in RE1: «Yeni rol» stays disabled «tezliklə» (RE3), toggles (RE2), «Başqa bağdan köçür» (RE4), the effect
  of a level on the signed-in users (RE5: the nav still reads `auth/permissions.ts` `MATRIX`).

## RE2 - «əlavə icazə» toggles under the modules (17 rows)

Not in the prototype (P:4153-4159 has only the segment): the frame follows the owner's 1a, the switch style the
prototype's 40×22 switch (#16a34a on / #cbd5e1 off) of the kassa modal (P:4411-4443, map `:128-130`).

| #      | input / action                                                                   | expected result                                                                                                                                                                                                                                                                                            | source                                                        | test (planned) |
| ------ | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------- |
| RE2-1  | open the Operator modal                                                          | under each module row the toggles the API lists for it (Q-RE-3 default: Sahə işləri «Günlük haqqı dəyişə bilər», «Planı ləğv edə bilər», «PHI-ni bağlaya bilər»; Maliyyə «Pul məbləğlərini görür», «Dövrü bağlaya bilər»; Reyestr «Maaşı dəyişə bilər»; «Silə bilər» under every module that has a delete) | Müzakirə 1a; Q-RE-3                                           | RE2-1          |
| RE2-2  | Operator on a new farm                                                           | «Günlük haqqı» off, «Planı ləğv» on, «PHI» off, «Pul məbləğlərini görür» off, «Dövrü bağlaya» off (the API's defaults)                                                                                                                                                                                     | Q456 b, Q461 a, Q37 b, R-63, P:7871; BR-12, BR-16 .. BR-18    | RE2-2          |
| RE2-3  | a toggle whose module is below Tam (e.g. «Silə bilər» under Materiallar = Baxır) | shown off and disabled with the hint «Tam səviyyəsində açılır» (Q-RE-4 default a)                                                                                                                                                                                                                          | prototype note «Tam = əlavə/redaktə daxil» P:4152; Q-RE-4     | RE2-3          |
| RE2-4  | «Pul məbləğlərini görür» on a role with Maliyyə Görmür                           | Q-RE-8 default a: enabled (role-wide, independent of the Maliyyə level)                                                                                                                                                                                                                                    | Müzakirə 1a (separate toggle) vs P:7871 (tied to Maliyyə)     | RE2-4          |
| RE2-5  | switch a toggle on                                                               | one write request; the switch disabled + spinner until the answer; toast «Yadda saxlanıldı»; backend audit «İstifadəçilər · icazə dəyişdi · {role} · {module} · {toggle}: verildi»                                                                                                                         | Müzakirə 1a; busy rule; AN-new-RE-1                           | RE2-5          |
| RE2-6  | switch it off                                                                    | same with «alındı»                                                                                                                                                                                                                                                                                         | as RE2-5                                                      | RE2-6          |
| RE2-7  | double click a switch                                                            | one request                                                                                                                                                                                                                                                                                                | `useInFlight.ts`                                              | RE2-7          |
| RE2-8  | write fails (500 / network)                                                      | the switch back at the server value, error toast                                                                                                                                                                                                                                                           | `errorMessage.ts`                                             | RE2-8          |
| RE2-9  | lower Sahə işləri from Tam to Baxır while «Planı ləğv» is on                     | the API's answer decides the toggles (Q-RE-4 default a: the backend turns the write toggles of that module off and says so); the modal shows them off + disabled                                                                                                                                           | Q-RE-4; backend calculates                                    | RE2-9          |
| RE2-10 | raise it back to Tam                                                             | the toggles show the API's values (default a: they stay off, the Sahib turns them on again)                                                                                                                                                                                                                | Q-RE-4                                                        | RE2-10         |
| RE2-11 | Sahib                                                                            | no modal (RE1-14), so no toggles; the Sahib has every right                                                                                                                                                                                                                                                | Müzakirə 1c                                                   | RE2-11         |
| RE2-12 | Baxış (Baxır everywhere)                                                         | write toggles disabled (RE2-3); «Pul məbləğlərini görür» on (Maliyyə ≥ Baxır default)                                                                                                                                                                                                                      | P:7868, P:7871                                                | RE2-12         |
| RE2-13 | 390 px                                                                           | toggles stack under the module label, each row ≥ 44 high, no sideways scroll in the modal                                                                                                                                                                                                                  | mobile rule; kassa switch rows min-height 44 (map `:128-130`) | live only      |
| RE2-14 | the matrix card after a toggle change                                            | the cells show levels only (✓ ◐ ·); a role with any toggle differing from the default shows no extra mark (Q-RE-3 note: toggles live in the modal)                                                                                                                                                         | P:10099-10103                                                 | RE2-14         |
| RE2-15 | keyboard / screen reader                                                         | each toggle a `switch` with its label and the module in the accessible name                                                                                                                                                                                                                                | accessibility                                                 | RE2-15         |
| RE2-16 | toggle keys the app does not know (backend adds one later)                       | not shown; no crash (the schema keeps unknown keys out of the UI, the contract test logs it)                                                                                                                                                                                                               | Zod contract, AN-0 codegen later                              | RE2-16         |
| RE2-17 | i18n                                                                             | toggle labels az + en; parity check                                                                                                                                                                                                                                                                        | repo `CLAUDE.md`                                              | i18n check     |

### RE2 built (2026-11-20)

Rows RE2-1 .. RE2-17 built on the «Tövsiyəm» of Q483 a, Q484 a, Q488 a, Q489 a (the role toggle; the person delegate
unchanged) and Q491 a (the Menecer's toggles), tests `src/test/contractRE2.test.tsx` (18, seen red 18/18 on the code
before, then green), live run `scripts/parity/s3-bw/re2-app.mjs` (`out/re2-app-{1280,390}.txt`). API: AN-309 (extends
AN-308): each role row carries `toggles: [{module, key, on, requiresFull}]`; `PUT /v1/roles/{role}/modules/{module}/toggles/{key}`
`{farmId, on, updatedAt}` → the role's row; the level write answers the row with the toggles the backend turned off below
Tam (RE2-9). One `pending` drift entry (BR-10): route `PUT /v1/roles/{id}/modules/{id}/toggles/{id}`. The app keeps a
string `key` and shows only the seven keys it has labels for (RE2-16). Mock: `TOGGLE_LAYOUT` (which module carries which
toggle, Q483 a; «Silə bilər» under land, plantings, materials, finance and Reyestr, the modules the app deletes in),
`DEFAULT_ON` (the «Toggle defaults» above, cut by the Tam rule), `roleToggleAudit`; a write toggle cannot go on below Tam
(422), a level below Tam turns the module's write toggles off and audits each. Flipped, same intent: the RE1 drift-list test
now lists the third role route; the RS3b J-6 fixture carries `toggles: []`.

Live (app sahib@, Quba Bağı, Operator; prototype owner data, «Kassa icazəsi» of Kamran Vəliyev): every one of the 11
toggle rows equals the prototype kassa switch row (P:4424) at 1280 and 390 in min-height 44, padding 8px 12px, border 1px
#e2e8f0, radius 10, background, 13px / 600 #334155; the switch 40×22, radius 11, #cbd5e1 off / #16a34a on, knob 18×18;
rows sit under their module row inside its width (796 wide at 1280, 286 at 390), no sideways scroll in the modal or the
page; the body scrolls to «Audit jurnalı». One PUT per switch with the declared keys; Sahə işləri Tam → Baxır answered
«Planı ləğv» and «Günlük haqqı» off + locked, back to Tam unlocked and off; the Operator column ✓ ◐ · unchanged after the
toggle; Baxış: ten locked, money on; no 4xx, no console error. RE1's live script re-run: identical except the card height
(678 → 774 at 1280, 696 → 774 at 390: the 86vh cap, the toggle rows make the body scroll).

Deviations:

- RE2-D1 No prototype for the toggles (P:4153-4159): the row and switch are the kassa row's (P:4424, P:9606), indented 16
  px under the module row; a locked row has cursor not-allowed, the switch the app's disabled opacity .6 and the hint
  «Tam səviyyəsində açılır» 11.5px #64748b under its label (row 48 high).
- RE2-D2 The role modal now reaches its 86vh cap and scrolls (prototype 673 high without toggles); RE1-D2 unchanged.
- RE2-D3 Switching a toggle off sends at once, no confirm (RE2-6), like a level pick down to «Görmür» (RE1); the kassa
  modal asks first (Q328 b) because a person leaves payer lists, here the role editor's note says every pick is saved and
  audited at once (P:4152).
- RE2-D4 The Mühasib's Reyestr is Baxır (P:7867), so its «Maaşı dəyişə bilər» and Reyestr «Silə bilər» start off
  (Q484 a), against the «Toggle defaults» line «Mühasib maaş on» and today's party / staff deletes: owner question Q575
  (built a). RE5 must settle it before the gates read the toggles. Changed to Q575 c (session lead, 2026-11-20,
  `8378ade`, tests Q575-1 .. Q575-5): the Reyestr «Maaşı dəyişə bilər» and «Silə bilər» leave the Tam rule like
  «Pul məbləğlərini görür» (`requiresFull` false), so the Mühasib's two start on with Reyestr Baxır and stay on when
  the level drops; for Baxış and the others they start off but can be switched on below Tam. RE2-12 now locks eight
  switches (the live re-run `out/re2-app-{1280,390}.txt` differs only in those two rows: enabled, 44 high, no hint).
- Not built in RE2: the effect of a toggle on a signed-in user (RE5: field work, finance, Reyestr and the deletes still
  read the role lists of code path 4).

## RE3 - «Yeni rol» and «Rolu sil» (20 rows)

| #      | input / action                                                          | expected result                                                                                                                                                                                                                                                                                  | source                                                            | test (planned)   |
| ------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- | ---------------- |
| RE3-1  | Sahib clicks «Yeni rol» (enabled)                                       | form «Yeni rol»: «Rol adı *» ph «məs. Mühasib», maxLength 120, «Əlavə et» + «Ləğv et»; 420 wide at 1280, 350 at 390; focus in the field; the prototype's generic note «Qeyd birbaşa Reyestrə yazılır …» is left out (conflict C-4)                                                               | P:2725, P:16344, P:4236-4244; live L-6                            | `rolesRe3` RE3-1 |
| RE3-2  | name «», «a», « », « a »                                                | «Əlavə et» disabled                                                                                                                                                                                                                                                                              | P:16430 (trimmed ≥ 2); live R10, L-6                              | RE3-2            |
| RE3-3  | name «ab», « ab »                                                       | «Əlavə et» enabled                                                                                                                                                                                                                                                                               | P:16430; live R10, L-6                                            | RE3-3            |
| RE3-4  | type 130 characters                                                     | 120 kept                                                                                                                                                                                                                                                                                         | P:4241 `maxLength`; live L-6 (N3)                                 | RE3-4            |
| RE3-5  | «aqronom», «SAHIB», «Operator-(briqadir)», «mühasib»                    | the API refuses the duplicate (409, folded compare against every role name incl. the six system labels in az); under the field «««{typed}» adlı rol artıq var.»; form stays, typed text kept                                                                                                     | P:16591, P:7747; live R11; RS3b plan «field error, Q215 pattern»  | RE3-5            |
| RE3-6  | valid « QA Rol », click «Əlavə et»                                      | one `POST` with the trimmed name; button disabled + spinner; on 201 toast «Yadda saxlanıldı», form closed, a new last column with «·» in all 12 modules on every farm (Q-RE-2 a), backend audit «Reyestr · yaradıldı · — → rol: QA Rol (icazələr matrisdə tənzimlənir — default: heç nə görmür)» | P:16592; live L-7                                                 | RE3-6            |
| RE3-7  | double click «Əlavə et» / Enter twice                                   | one role                                                                                                                                                                                                                                                                                         | live L-7 (one added); `useInFlight.ts`                            | RE3-7            |
| RE3-8  | create fails (500 / network)                                            | error callout in the form, typed name kept, button active again                                                                                                                                                                                                                                  | `errorMessage.ts`                                                 | RE3-8            |
| RE3-9  | Escape / outside click on the form                                      | the form stays (prototype)                                                                                                                                                                                                                                                                       | live L-6 (N4)                                                     | RE3-9            |
| RE3-10 | the new role in the user form                                           | offered in the role select after the system roles, «Sahib» last                                                                                                                                                                                                                                  | P:16331; live R13; `roleOrder.ts:8-15`                            | RE3-10           |
| RE3-11 | open the new role's modal                                               | all «Görmür», toggles off, «Rolu sil» shown (no user)                                                                                                                                                                                                                                            | P:7869, P:10109-10111; live L-7                                   | RE3-11           |
| RE3-12 | which roles show «Rolu sil»                                             | Q-RE-5 default c: custom roles only, when the API's user count is 0; never Sahib; the five system roles never                                                                                                                                                                                    | Müzakirə 1c, 1d; P:10109 (prototype also lets «Baxış» go); Q-RE-5 | RE3-12           |
| RE3-13 | a custom role with users                                                | no «Rolu sil»; note «Bu rolda {n} istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).» with the API count (all farms)                                                                                                                                                     | P:4160-4162; live L-8 (N9); Müzakirə 1d (count)                   | RE3-13           |
| RE3-14 | «Rolu sil»                                                              | the ask row «««{role}» rolu silinsin?» + «İmtina» + «Bəli, sil» (#dc2626) in the modal; nothing sent yet                                                                                                                                                                                         | P:4165-4175, P:10117; live R6                                     | RE3-14           |
| RE3-15 | «İmtina»                                                                | back to «Rolu sil»; nothing sent                                                                                                                                                                                                                                                                 | P:10118; live R6b                                                 | RE3-15           |
| RE3-16 | «Bəli, sil»                                                             | one `DELETE`; both buttons disabled + spinner; on success toast «{role} rolu silindi», modal closed, the column gone on every farm, the role gone from the user form; backend audit «İstifadəçilər · silindi · rol: {role}»                                                                      | P:10119-10120; live R7, L-8                                       | RE3-16           |
| RE3-17 | double click «Bəli, sil»                                                | one request                                                                                                                                                                                                                                                                                      | live L-8 (one audit); `useInFlight.ts`                            | RE3-17           |
| RE3-18 | «Bəli, sil» while another session gave the role a user                  | the API refuses (409 role in use, with the count); the ask row closes, the used note with the count shows, error toast                                                                                                                                                                           | P:10119 `if(used) return`; Müzakirə 1d; AN-new-RE-2               | RE3-18           |
| RE3-19 | move the role's only user to another role (user form), reopen the modal | «Rolu sil» back                                                                                                                                                                                                                                                                                  | live L-8 (N10-N11)                                                | RE3-19           |
| RE3-20 | i18n                                                                    | az + en for the form, the count note, the ask row, the toasts; parity check                                                                                                                                                                                                                      | repo `CLAUDE.md`                                                  | i18n check       |

### RE3 built (2026-11-20)

Rows RE3-1 .. RE3-20 built (`59d74e0`) on the «Tövsiyəm» of Q482 a (a created role is the organisation's, «·» on every
farm), Q485 c (only the Sahib's roles are deleted) and Q481 a («Yeni rol» disabled under «Bütün bağlar», RE1-17); new
owner question Q576 (built a: the catalogue note C-4 left out). Tests `src/test/contractRE3.test.tsx` (24, seen red 23/24
on the code before: RE3-12 «no delete on the system roles» held already; then green), live run
`scripts/parity/s3-bw/re3-app.mjs` (`out/re3-app-{1280,390}.txt`). API: AN-310: `GET /v1/custom-roles` →
`[{id, name, userCount}]`, `POST /v1/custom-roles` `{clientUuid, name}` (409 `DUPLICATE` after folding against the system
names in az / en, «Operator (briqadir)» and the organisation's roles), `DELETE /v1/custom-roles/{id}` → the row (422 rule
`role-in-use` with `details.userCount`); the matrix row's `role` and the user's `role` carry a created role's id. Three
`pending` drift entries (BR-10): routes `GET` / `POST /v1/custom-roles`, `DELETE /v1/custom-roles/{id}`. Mock:
`customRoles`, `addCustomRole`, `removeCustomRole`, `customRoleAudit` (`src/mocks/roles.ts`), the handlers in
`src/mocks/handlers/roles.ts`; the users mock accepts a created role's id (else 422 field `role`); `MockUser.role` widened
to `MockRoleId`, and `userFromRequest` answers null for a created-role account (`src/mocks/session.ts`), so its token is
401 and its sign-in 403 rule `role-no-module` (`handlers/auth.ts`) until RE4 / RE5. App: `NewRoleDialog` on the catalogue
frame (`CatalogFormModal` got `dismissible` and `createNote`), the card's columns = system roles + `GET /v1/custom-roles`
in creation order, the modal's footer «Rolu sil» or the used note with the count, the delete through `ConfirmDialog`,
`useRoleLabel` for the users table pill and the user form's options (system roles, created roles, «Sahib» last); every user
write re-reads the role counts (RE3-19). Bundle 921.9 KB: limit 920 -> 923 in its own commit (`c278d3b`, Q500 b).
Flipped (`registryRolesRs3b.test.tsx`): «Yeni rol» shown disabled «tezliklə» -> enabled, opens the form (owner Q458 b).

Live (prototype owner data, Sahib, Quba Bağı; app sahib@, Quba Bağı), at 1280 and 390: the «Yeni rol» head button, the
form's title, ×, label, input (placeholder, max 120, 352 / 302 wide, 44 high, 13.5px, radius 10, padding 11px 13px), and
«Əlavə et» grey / green and «Ləğv et» equal in box, colour, font and padding; the new column «QA RE ROL» of 12 «·» equal;
«Rolu sil» 93×33, 12.5px / 600 #dc2626, border #fecaca, radius 9, padding 8px 14px, icon 13, on a strip with a 1 px
#eef2f7 top line and 10 px above, 26 / 16 px from the card bottom, equal; the used note 11.5px #94a3b8 line-height 17.25
on the same strip. One POST per create with the keys `clientUuid`, `name` (trimmed), one DELETE on a double click, the
toasts «Yadda saxlanıldı» and «QA RE Rol rolu silindi», both dialogs closed, the column and the user form option gone;
Escape and an outside click keep the form; 130 typed → 120; no 4xx but the intended 409 of the duplicate (and the
browser's console line for it), no overflow. RE1's live script re-run: only the card head («Tezliklə» gone) and the last
two module rows 8 px higher (the Operator's Reyestr switches are 44 high since Q575 c); RE2's: only the tokens.

Fixed during the live run: «Rolu sil» was 12px (Button `sm`) → 12.5px (`text-compact`); the delete toast was lost at 390
(per-call mutation callbacks never ran: the refetch after the delete removed the role's row and unmounted the modal
first) → the modal awaits `mutateAsync` (re-run: toast at both widths).

Deviations:

- RE3-D1 The prototype's catalogue note under the form is left out (C-4, owner question Q576): the form is 238 high at
  1280 (prototype 266) and its buttons 28 px higher.
- RE3-D2 A duplicate shows under the field (12px #b91c1c, the frame's field error) and keeps the form; the prototype
  toasts the same text (P:16591). The row's plan (RS3b «field error, Q215 pattern»).
- RE3-D3 The delete is asked in a `ConfirmDialog` (title «««{role}» rolu silinsin?», text «Rol və onun bütün bağlardakı
  icazələri silinir.», «İmtina», «Bəli, sil» 14px buttons) over the role modal, not the prototype's ask row inside the
  modal (12.5px #b91c1c on #fef2f2, 12px buttons, P:4170-4175): the session lead's brief (owner rule: destructive actions
  always confirm in the dialog), C-5 settled that way.
- RE3-D4 The used note carries the API's count («Bu rolda {n} istifadəçi var — …», Müzakirə 1d; P:4161 has no number).
- RE3-D5 A failed create (500 / network) shows the error toast and keeps the form and the name, like every catalogue and
  user form, not a callout in the form as RE3-8 planned.
- RE3-D6 With a mouse the name field takes the focus on open (RE3-1; the prototype focuses nothing, live P «BUTTON»
  after the click); a touch screen keeps the card focused (owner Q96 b, as `TaraTypeForm`). The focused input shows the
  app's green focus border (#4ade80), as every app input.
- RE3-D7 The «Yeni rol» button is disabled under «Bütün bağlar» (RE1-17, Q481 a), though a role is the organisation's.
- RE3-D8 A user of a created role cannot sign in yet (mock 403 `role-no-module`, the login's generic refusal text; a
  signed-in account moved to such a role is signed out on its next request): RE4-14 / RE5 replace it with the
  prototype text and the levels (P:16727-16732). The prototype lets such a user in once a module is opened.
- Not built in RE3: a role per farm for a user and the users table per farm (RE4), the effect of a created role's levels
  on its users (RE5).

## RE4 - per-farm matrix, «başqa bağdan köçür», role of a user per farm (18 rows)

| #      | input / action                                                          | expected result                                                                                                                                                                                                                  | source                                                              | test (planned)   |
| ------ | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------- |
| RE4-1  | Operator · Texnika → Tam on Quba Bağı, switch the header to Şamaxı Bağı | the Şamaxı matrix keeps its own Operator · Texnika (·); back on Quba it is ✓                                                                                                                                                     | Müzakirə 1b, Q447; BR-10; prototype is organisation-wide (live L-4) | `rolesRe4` RE4-1 |
| RE4-2  | header «Bütün bağlar»                                                   | RE1-17 (Q-RE-1)                                                                                                                                                                                                                  | Q-RE-1                                                              | RE4-2            |
| RE4-3  | «Başqa bağdan köçür» (Sahib, a farm picked, ≥ 2 farms)                  | dialog: «Hansı bağdan?» select of the other active farms, text «{source} bağının bütün rol icazələri {target} bağına köçürülür; {target} bağındakı indiki icazələr əvəz olunur.», «Köçür» (destructive) + «Ləğv et»              | Müzakirə 1e; BR-12; memory «confirm destructive actions»            | RE4-3            |
| RE4-4  | only one farm in the organisation                                       | the action hidden                                                                                                                                                                                                                | nothing to copy from                                                | RE4-4            |
| RE4-5  | «Köçür»                                                                 | one request; busy; on success the matrix refetched (levels and toggles = the source farm's), toast «Yadda saxlanıldı», backend audit                                                                                             | BR-12; AN-new-RE-3                                                  | RE4-5            |
| RE4-6  | double click «Köçür»                                                    | one request                                                                                                                                                                                                                      | `useInFlight.ts`                                                    | RE4-6            |
| RE4-7  | copy fails                                                              | error toast, the target matrix unchanged (the API copies all or nothing)                                                                                                                                                         | AN-new-RE-3                                                         | RE4-7            |
| RE4-8  | a new farm created in Bağlar & Torpaq, then picked in the header        | its matrix = the default table above (backend seeded); custom roles present with «·»                                                                                                                                             | Müzakirə 1e; BR-12; P:7864-7869                                     | RE4-8            |
| RE4-9  | user form «Yeni istifadəçi»                                             | Q-RE-6 default a: «Bütün bağlar» ticked → one «Rol» select for every farm (also future ones); unticked → one row per picked farm with its own «Rol» select (required); «Əlavə et» enabled only when every picked farm has a role | Müzakirə 1b; BR-11; `UserFormDialog.tsx:40-69`, `:140-170`; Q331 a  | RE4-9            |
| RE4-10 | pick «Sahib» as the role                                                | the Sahib is organisation-wide: the farm rows collapse to «Bütün bağlar» (Q-RE-6)                                                                                                                                                | Müzakirə 1c; backend «owner always may» (openapi `MeResponseDTO`)   | RE4-10           |
| RE4-11 | edit a user: Quba «Menecer», Şamaxı «Baxış», save                       | one `PATCH` with the per-farm roles and `updatedAt`; toast «{name} yeniləndi»; the users table and every role's user count refetched                                                                                             | Müzakirə 1b; live L-8 (N10 toast)                                   | RE4-11           |
| RE4-12 | users table «Rol» column                                                | Q-RE-7 default a: the role on the header farm; under «Bütün bağlar» the per-farm list «Menecer · Quba Bağı, Baxış · Şamaxı Bağı» (one pill when all farms share a role)                                                          | Q-RE-7; `UsersView.tsx:118`                                         | RE4-12           |
| RE4-13 | used-note count of a role with users on two farms                       | the API's total; per-farm split in the note (Q-RE-7 note) only if the API sends it                                                                                                                                               | Müzakirə 1d                                                         | RE4-13           |
| RE4-14 | sign in, the user's roles see no module on any of its farms             | refused, text «««{role}» roluna hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.» (backend refusal, Q-RE-10)                                                                                                    | P:16730-16731; live R15 (audit seen)                                | RE4-14           |
| RE4-15 | sign in, the role sees modules on Quba only                             | Q-RE-10 default a: signed in; the header offers only the farms where the user sees something; lands on the first visible module of that farm                                                                                     | P:16727-16732 (first module); Q-RE-10                               | RE4-15           |
| RE4-16 | a multi-role user switches the header farm                              | nav, landing and write buttons follow the role on the new farm (RE5)                                                                                                                                                             | Müzakirə 1b                                                         | RE4-16           |
| RE4-17 | 390 px: matrix, copy dialog, per-farm role rows of the user form        | the matrix scrolls inside its card (min-width 520), dialogs full width, no page sideways scroll                                                                                                                                  | P:2727; RS3b B-1                                                    | live only        |
| RE4-18 | i18n                                                                    | az + en for the copy dialog, the per-farm rows, the farm note; parity                                                                                                                                                            | repo `CLAUDE.md`                                                    | i18n check       |

### RE4 built (2026-11-20)

Rows RE4-1 .. RE4-15, RE4-17, RE4-18 built (`e4a667f`) on the «Tövsiyəm» of Q481 a (copy disabled under «Bütün bağlar»), Q486 a
(the user form), Q487 a (the «Rol» column) and Q490 a (sign-in); new owner question Q577 (built a: a farm ticked later
starts at the first ticked farm's role, else at the role picked above). RE4-16 is RE5 (row text). Tests `src/test/contractRE4.test.tsx` (24, seen red
19/24 on the code before: RE4-1, RE4-4, RE4-8 held already (RE1 built the per-farm store and its seeding), the users
validation test passed only because the contract guard refused the undeclared `farmRoles` key, and row «RE3-toast»
held because RE3 already awaits; «RE3-toast» was then seen red on the per-call-callback version of «Rolu sil» (the
role list answering 400 ms after the matrix refetch drops the modal: the toast never comes) and green again on the
awaited code). Live run `scripts/parity/s3-bw/re4-app.mjs` (`out/re4-app-{1280,390}.txt`). API: AN-311 (`POST
/v1/roles/copy` `{sourceFarmId, farmId}` → the target matrix), AN-312 (`farmRoles: [{farmId, role}]` on the user
create / update bodies and the row, only while the farms' roles differ; `role` then the first farm's), AN-313 (login
403 rule `role-no-module` with `details.roles: [{role, name}]` only when no farm shows a module; `/me` lists only the
farms that show one, `role` may be a created role's id, `roleName` its name). Three `pending` drift entries: route
`POST /v1/roles/copy` (BR-12), body key `farmRoles` of `POST /v1/users` and `PATCH /v1/users/{id}` (BR-11). Mock:
`copyMatrix`, `roleCopyAudit`, `roleOn`, `rolesHeld`, `seesAModule`, `customRoleName` (`src/mocks/roles.ts`),
`MockUser.farmRoles`, the users handler's `farmRolesOf` / `rolesToStore`, the role count over farm roles; the session
gate replaced: `accountFromRequest` (any account, `/me`) and `userFromRequest` (system roles, the data endpoints);
`guard` answers a created role 403 (was 401) until RE5. Shared type: `CurrentUser.role` is a string (system code or a
created role's id) with an optional `roleName`; `isSystemRole`, `hasRole`, `roleLabelOf` in `features/auth`; every
per-feature permission helper takes a string and gives an unknown role nothing (`hasRole`), the three «every role but
…» checks became named lists with the same result for the six roles (`field-work` `readsStaff`, `seesMoney`;
`materials` `seesMoney`); `moduleAccess` answers `none` for a created role; the three `shell.roles.{role}` labels
(TopBar, the planting wizard's stamp, the login refusal) read `roleLabelOf`. Bundle 924.1 KB: limit 923 -> 926 in its
own commit (`fc847e3`, Q500 b). Flipped: `registryUsersRs3a.test.tsx` «a valid create» (the new Şamaxı-only Aqronom
shows «—» in the «Rol» column on the Quba header and «Aqronom» on Şamaxı; Q487 a, Müzakirə 1b); `contractBW8d4.test.tsx`
D4-8 and D4-12 (a Quba-only user's edit picks «Quba Bağı — rol» instead of the hidden «Rol»; D4-12's body stays the
openapi keys because Şamaxı starts at Quba's role, Q486 a, Q577 a); the RE1 and RE2 drift-list tests list the fourth
role route `POST /v1/roles/copy` (same intent); RE3 «a user of a custom role is refused at sign-in» still sees the 403,
but `/me` now answers the account with `roleName` and a data endpoint 403 (was `/me` 401; Q490 a, AN-313).

After `e4a667f`: `npm run test` 186 files / 2945 tests green, `npm run e2e` 42 / 42 on the first run.

Live (app sahib@, `npx vite`; no prototype counterpart for RE4, its matrix is organisation-wide and a user has one
role, live L-4, P:16343), at 1280 and 390: Operator · Texnika Tam on Şamaxı leaves Quba at «·»; «Başqa bağdan köçür»
equal to «Yeni rol» in height, font 12px / 600 #334155, border #e2e8f0, radius 9, padding 7px 13px, before it in the
head (RE3's head measure of «Yeni rol» unchanged at both widths); the dialog on the confirm frame (880 / 350 wide,
radius 16), «Hansı bağdan? *», options «— bağ seçin —», «Şamaxı Bağı», «Köçür» grey and disabled until a pick, then
#dc2626, the text naming both farms, no overflow; a double click sent one `POST /v1/roles/copy`
`{"sourceFarmId":"f2","farmId":"f1"}`, the toast «Yadda saxlanıldı», the dialog closed, Quba's Operator · Texnika ✓.
The user form: the farm role select equal to the «Rol» select (812 / 302 wide, 42 high, 13.5px, radius 10, padding
11px 13px), its label 12.5px / 600 #334155, «Əlavə et» disabled until each farm has a role; the create body
`{name, role: MANAGER, scope: {allFarms: false, farmIds: [f1, f2]}, farmRoles: [...], email, clientUuid}`; the edit
opened with MANAGER / VIEWER and sent one PATCH with `updatedAt` and the farm roles, toast «QA RE4 Nəfər yeniləndi».
The «Rol» column: Quba «Menecer» / Rəşad «Operator», Şamaxı «Baxış» / Rəşad «—», «Bütün bağlar» two pills «Menecer ·
Quba Bağı», «Baxış · Şamaxı Bağı» (the role pill's 11.5px / 600 #15803d on #f0fdf4, padding 2px 10px), Leyla one pill;
the copy button disabled under «Bütün bağlar». The Operator's four modules set to «Görmür» on Quba, then operator@
refused with «««Operator» roluna hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.» in the green toast,
no callout, still on /login. No 4xx but the intended 403 of that login, no console error, no page overflow. RE1 / RE2 /
RE3 live scripts re-run: only the card head text gains «Başqa bağdan köçür» and the tokens / ids differ.

Deviations:

- RE4-D1 The copy is confirmed on the app's confirm frame (owner rule: destructive actions confirm) with the source
  select inside; the select starts empty, «Köçür» (red, destructive) is disabled and the text shows only after a pick.
  A failed copy keeps the dialog and the pick with the error toast (RE4-7).
- RE4-D2 The user form hides the top «Rol» while «Bütün bağlar» is off; each ticked farm gets «{farm} — rol» (required)
  under the farm checkboxes; a farm ticked later starts at the first ticked farm's role, else the role picked above
  (Q577 a); «Sahib» picked for a farm
  ticks «Bütün bağlar» back and locks it while the role is Sahib (RE4-10).
- RE4-D3 `farmRoles` is sent only when the roles differ (one role on the picked farms keeps today's openapi body), and
  `role` is then the first farm's. Until RE5 the session acts with that `role` on every farm (mock `guard`, the app's
  nav): RE4-16 / RE5.
- RE4-D4 A user who does not work on the header farm shows «—» in the «Rol» column, a single-role user too (Rəşad on
  Şamaxı): Q487 a names the role on the header farm.
- RE4-D5 RE4-15 builds the sign-in and the header farms; the landing on the first visible module of a farm stays the
  app's role table until RE5-6. A created role that sees a module passes the backend (mock) sign-in, but the app has no
  levels for it yet and refuses it itself with the same prototype text (AR-28 path, now with `roleName`); its data
  calls answer 403. RE5-1 replaces both.
- RE4-D6 The backend refusal shows the prototype's green toast like AR-28 (P:16731, P:7538), not the login callout.
- RE4-D7 Roles are joined as «QA Rol», «Baxış» inside the one text when a user's farm roles all see nothing.

## RE5 - the app reads the caller's effective permissions (18 rows)

Without this slice every edit of RE1 .. RE4 changes nothing a user sees: today the nav and every write gate read the
hard-coded `MATRIX` and role lists (code paths 3, 4).

| #      | input / action                                                           | expected result                                                                                                                                                                       | source                                                             | test (planned)   |
| ------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------- |
| RE5-1  | sign in as any role                                                      | the session carries the caller's levels and toggles per farm from the API (`/me` or a caller endpoint); `MATRIX` and the role lists are gone                                          | BR-13; AN-12; `auth/permissions.ts:16-25`                          | `permsRe5` RE5-1 |
| RE5-2  | Operator · Texnika Tam on Quba (by the Sahib), Operator signs in on Quba | nav has Texnika                                                                                                                                                                       | P:8586; live L-5 (E2)                                              | RE5-2            |
| RE5-3  | Operator · Sahə işləri Baxır                                             | Sahə işləri in the nav, banner `shell.readOnlyRole` «Bu modulda rolunuz yalnız baxışdır — …», no plan / complete / cancel buttons                                                     | P:285-286, P:8587, P:16791; live L-5 (E3)                          | RE5-3            |
| RE5-4  | a module set to Görmür, the user opens its URL                           | `RequireModule` sends the user to the landing module                                                                                                                                  | `RequireModule.tsx:10-11`; P:8586                                  | RE5-4            |
| RE5-5  | «Bütün bağlar» in the header for a user with different roles per farm    | Q-RE-9 default a: a module is in the nav when it is visible on at least one covered farm; writes are off under «Bütün bağlar» anyway (BW7)                                            | Q-RE-9; `finance/permissions.ts:25-40`                             | RE5-5            |
| RE5-6  | landing after sign-in                                                    | the Sahib: İdarə paneli; others: the first module visible on the landing farm                                                                                                         | P:16727-16732; `auth/permissions.ts:35-39`                         | RE5-6            |
| RE5-7  | «Pul məbləğlərini görür» off for the Operator                            | amounts hidden everywhere they are today for a non-money role (field-work rates, material prices and stock value, finance); no finance / maya / audit export offered                  | P:7871, P:10211, P:14231; Müzakirə 1f; R-63; `ExportDrawer.tsx:53` | RE5-7            |
| RE5-8  | same toggle on for the Operator on Quba                                  | the Operator sees amounts on Quba, not on Şamaxı                                                                                                                                      | Müzakirə 1a, 1b                                                    | RE5-8            |
| RE5-9  | «Baxır» on a module with an export                                       | the export of that module offered (Baxır includes export)                                                                                                                             | Müzakirə 1f; BR-09                                                 | RE5-9            |
| RE5-10 | «Günlük haqqı dəyişə bilər» on for the Operator on a farm                | the plan drawer rate field is editable for the Operator on that farm (today gated by `seesMoney`, `PlanDrawer.tsx:200`, `:766-768`)                                                   | Q456 b; Z-13; BR-18                                                | RE5-10           |
| RE5-11 | «Planı ləğv edə bilər» off for the Operator                              | no cancel on pending lines (`field-work/permissions.ts:15`)                                                                                                                           | Q461 a (default on); BR-17                                         | RE5-11           |
| RE5-12 | «PHI-ni bağlaya bilər» on for a role                                     | «Partiya həll edildi» / «Geri al» shown (`field-work/permissions.ts:19`)                                                                                                              | Q37 b; BR-16                                                       | RE5-12           |
| RE5-13 | «Maaşı dəyişə bilər» on for the Menecer                                  | salary amount, pay day and monthly move editable in İşçilər (`registry/permissions.ts:29-30`)                                                                                         | W8-26                                                              | RE5-13           |
| RE5-14 | «Dövrü bağlaya bilər» on for the Mühasib                                 | the period lock forward action shown (`PeriodLockDialog.tsx:60-65`); opening a closed period stays the Sahib's                                                                        | Müzakirə 1a; Q-RE-9 (delegate); map `:134-135`                     | RE5-14           |
| RE5-15 | «Silə bilər» off on Reyestr for the Mühasib                              | no delete in the parties / categories / staff lists (`registry/permissions.ts:7`, `:36-38`)                                                                                           | Müzakirə 1a                                                        | RE5-15           |
| RE5-16 | Tənzimləmələr writes                                                     | follow the role's Reyestr level and the API (Q448 note); default per Q-RE-11                                                                                                          | Q448; AN-271; `registry/permissions.ts:20-24`                      | RE5-16           |
| RE5-17 | the Sahib changes a level while the Operator is signed in                | Q-RE-12 default a: the Operator's app reads the permissions again on the next page load, farm switch or window focus; a write the API refuses (403) shows the error and re-reads them | Q-RE-12; prototype applies at once in one browser (P:8586)         | RE5-17           |
| RE5-18 | every test and mock that used `moduleAccess` / role lists                | mocks answer effective permissions from the per-farm store; tests seed permissions, not role codes                                                                                    | code paths 3, 4, 7                                                 | suite            |

### RE5 built (2026-11-20)

Rows RE5-1 .. RE5-18 built (`5fcd09e`; bundle limit 926 -> 929 in its own commit `50961ab`, 926.7 KB, Q500 b) on the
«Tövsiyəm» of Q481 a, Q482 a, Q488 a, Q489 a, Q490 a, Q491 a, Q492 a and Q575 c; new owner questions Q578 (built a:
Tənzimləmələr stay the Sahib's), Q579 (built a: a raised level widens the role lists) and Q580 (not built: the four
non-Reyestr «Silə bilər» toggles). Tests `src/test/contractRE5.test.tsx` (25, seen red 21/25 on the code before: the four
that held are today's rights, RE5-5's Quba side, the Menecer farm of the per-farm user, RE5-7 and the Q575 c Mühasib
row; RE5-6 was seen red with a 401 account, then moved to `baxis@` without a second red run), the six-role parity test
`src/test/permsParityRe5.test.tsx` (12: nav, landing and every right of the six system roles on Quba equal those
printed from the code at `37e31bc` before the change; the new `canSetRate` and `canLockForward` excluded), live run
`scripts/parity/s3-bw/re5-app.mjs` (`out/re5-app-{1280,390}.txt`). After `5fcd09e`: `npm run test` 188 files / 2982
tests green, `npm run e2e` 42 / 42 on the first run.

API: AN-314 (`/me` `permissions: [{farmId, role, modules, toggles}]`, pending BR-13); AN-313's refusal code is now
`FORBIDDEN_SCOPE`. No new request drift (a response key). App: `features/auth/permissions.ts` holds `accessOf` (the header
farm's entry, every farm's under «Bütün bağlar», the Sahib's every right, the role's defaults while `/me` sends no
`permissions`), `levelIn` / `canSee` (a module shows when one covered farm shows it, RE5-5), `allows` (a read on one
covered farm, a write on every one), `allowsOn`, `allowsToggle`, `isOwner`, `landingModule(access)`; `useAccess`,
`RequireModule` (moved from auth: it reads the header farm), `landingAccessOf`, `useRereadOnFarmSwitch` in farm-scope; every
per-feature helper takes the access instead of the role code; `MATRIX` became `DEFAULT_LEVELS` and the mock's toggle
layout / defaults moved to the app (`TOGGLES`, `DEFAULT_TOGGLES`), both used only as the new-farm seed, the fallback and
the default the role lists were written for. Mock: `guard` is async and takes the farm of the request (the query, the
body, else the record's farm found by its id in the mock store), decides with the same `allowsOn` / `toggleOn` as the app,
under «Bütün bağlar» lets a read cover only the farms that allow it (`userFromRequest` then answers the account with
those farms and its role on the request's farm) and a write only when every farm allows it; options `toggle`, `money`,
`module`, `farmId`; `toggleOnRequest`, `seesMoney` by «Pul məbləğlərini görür»; `/me` `permissions` (`permissionOf`,
`accessOn`); the toggles gate the cancel, the PHI resolve, the plan rate (422 `3.6.4-rate`), the salary (403
`3.10.5-pending-salary`), the lock forward (next to the person grant) and the Reyestr deletes of parties, categories and
staff; every mock 403 is `FORBIDDEN_SCOPE` and `FORBIDDEN` left the app's error codes (cmp-core #7; the login form reads
the deactivated rule on `FORBIDDEN_SCOPE`, cmp-core #8). `/me` is read again after any 403 (query and mutation caches), on
a header farm switch and on a return to the window (Q492 a). Flipped, same intent unless named: `contractBW8d4` D4-1
(`/me` keys + `permissions`); `contractRE4` RE4-15 (the created role now lands on Sahə işləri and reads its field work;
the role matrix stays 403; intent changed by RE5-6, Q490 a); `registryRolesRs3b` (`moduleAccess` -> `defaultLevel`);
`fieldWorkRoles` / `finance` (a served or asserted 403 code `FORBIDDEN` -> `FORBIDDEN_SCOPE`, cmp-core #7); RE3 comment.

Live (app, `npx vite`; prototype owner data, `scripts/parity/s3-re/out/re-proto-{1280,390}-effect.txt`, re-run today):
the prototype's effect run in the app (Operator · Texnika Tam, Sahə işləri Baxır, Maliyyə Baxır on Quba, the Operator
signs in): nav «Sahə işləri, Materiallar & Anbar, Maliyyə, Suvarma & Göllər, Texnika» = E2, lands on Sahə işləri = E2b,
Sahə işləri the banner verbatim and no write button = E3 / E3b, Maliyyə «İxrac» = E4; see the deviations for E4's banner
and E5's money. The created role (Bağlar & Torpaq Baxır, Materiallar Tam, set up and given to Nigar through the UI) lands
on /orchards with exactly those two modules, the banner on Bağlar & Torpaq and «Alış», «Sayım» on Materiallar on Quba,
none under «Bütün bağlar». The per-farm user (Tural: Quba Menecer, Şamaxı Baxış, through the user form) sees the twelve
modules on both farms; on Quba no banner and the writers' buttons, on Şamaxı the banner on Bağlar & Torpaq, Əkmələr, Sahə
işləri, Materiallar and Reyestr and no write button. Every seed user's nav, landing and controls per header farm are in
the outputs; every seed user and both setups: no 4xx, no console error, no page overflow at 1280 and 390. RE1 .. RE4 live
scripts re-run: RE1 identical, RE2 / RE3 only tokens and ids; RE4 the user form's «Rol» select 6 .. 8 px lower (412 ->
418 / 420 at 1280 over two re-runs, 406 -> 413 at 390: measured while the dialog opens, it moves run to run) and the
copy's toast still on screen at the create; the committed outputs are kept.

Deviations:

- RE5-D1 `MATRIX` and the role lists are not gone (RE5-1 row text): they stay as the backend's rules at the default
  levels (the Mühasib writes parties with Reyestr «Baxır», the Menecer writes no finance record but wages, the Sahib's own
  actions), the levels and toggles narrow or widen them (Q579). AN-314 asks the backend for the resolved rights per action
  so the app can drop them.
- RE5-D2 Created roles: a level adds the reads / writes the system roles hold at that level by default; the reads other
  screens make of a module the role does not see (the pickers: a list a role without the module reads) pass too; the
  Sahib's own endpoints (roles, users, settings, season close, catalogue delete) never.
- RE5-D3 Only the Reyestr «Silə bilər» gates deletes (parties, categories, staff); the catalogue deletes stay the
  Sahib's; the four other «Silə bilər» toggles change nothing yet (Q580).
- RE5-D4 RE5-16: Tənzimləmələr writes stay the Sahib's (no toggle opens them, Q578 a), against the row's «follow the
  Reyestr level».
- RE5-D5 Money follows «Pul məbləğlərini görür» (Q488 a): the prototype's Operator with Maliyyə «Baxır» sees money (E5,
  P:7871), the app's does not until the toggle is on.
- RE5-D6 The app's Maliyyə has no read-only banner for a «Baxır» role (pre-existing, every view role today); the
  prototype shows it (E4). Closed 2026-12-02 (BG6 G-19): `FinanceView.tsx` shows `common.readOnlyRole` to a role
  with no finance write (`bw7-all-farms-finance.md` A-26).
- RE5-D7 RE5-5's draft cites «Q-RE-9 default a»; Q-RE-9 is the lock delegate (Q489). The rule built is the row's text
  (a module in the nav when one covered farm shows it; writes off under «Bütün bağlar»). A per-farm user cannot pick
  «Bütün bağlar» (`farmRoles` only with picked farms, Q486 a), so the case is an all-farms role whose levels differ per
  farm.
- RE5-D8 After a sign-out and a sign-in in the same tab the app returns to the last page (RequireAuth `from`), not the
  landing module (the per-farm user landed on /materials in the live run; pre-existing).
- RE5-D9 A write the mock cannot place on a farm (no farm in the query or body and no record with a farm) needs every
  farm of the user (least privilege); a per-farm user's write on such an organisation-wide record (e.g. a unit) is
  refused unless every farm allows it.

## Live check plan

- Prototype: done for the rows that have a prototype (live L-1 .. L-9 and RS3 R1 .. R15). Rows with no prototype (all of
  RE2, RE4-1 .. RE4-13, RE5-5, RE5-7 .. RE5-17) have no parity check: they are checked against the owner's answers only.
- App (`npx vite`, never `npm run dev`) at 1280 and 390 per slice, with a saved script under `scripts/parity/s3-re/`
  (`re-app.mjs`, new): Sahib on Quba / Şamaxı / «Bütün bağlar», then sign in as operator@ / menecer@ / muhasib@ on each
  farm after the Sahib's changes (RE5). Network: one request per pick / toggle / create / delete / copy.
- Real backend: not possible until BR-10 .. BR-13 exist (`role.controller.ts` has no write today). The mock follows this
  draft and is re-checked when the backend publishes its contract.

## Proposed API needs (to file in `docs/API_NEEDS.md` with the build; not filed by this draft)

Covered by backend requests already filed: BR-10 (editable per-farm matrix, custom roles, levels + toggles, Sahib
locked, delete guard with count), BR-11 (role per farm), BR-12 (new-farm defaults, copy), BR-13 (caller's effective
permissions per farm), BR-09 (Baxır includes export, R-63 finance export), BR-16 .. BR-18 (defaults). They replace
AN-268 (editing after MVP-1), widen AN-267 (read shape) and AN-12, and settle AN-271 (settings per farm). New text for
what the BRs do not spell out:

- AN-new-RE-1 Matrix read / write per farm: `GET` for one farm → per role `{id, name, system: bool, userCount}` × the 12
  nav modules the app has (with «Suvarma & Göllər»; backend `NavModule` has 11, `nav-module.enum.ts:9-21`) → `level:
NONE | VIEW | FULL` + `toggles: {key: bool}` with the keys, labels-free, and which module each belongs to; a write per
  cell (level or toggle) with a concurrency token (409 stale, as 3.0.4); the backend writes the audit row with the farm;
  a write for OWNER refused. The three-level summary comes from the API (AN-267, Q356): the frontend does not derive it
  from the 42 subjects × actions (`role-response.dto.ts`).
- AN-new-RE-2 Custom roles: create with the name unique after folding against every role name including the six system
  labels (az), 409 with the existing name; delete refused 409 «role in use» with `userCount` (and per farm if
  available); the role id replaces the `UserRole` enum value in `CreateUserRequestDTO.role`, `UpdateUserRequestDTO.role`,
  `MeResponseDTO.role` and the audit `actor_role` (enum comment `user-role.enum.ts:6-7`). Which roles are deletable per
  Q-RE-5.
- AN-new-RE-3 Copy a farm's matrix to another farm: one request, all or nothing, audited, levels and toggles.
- AN-new-RE-4 Users with a role per farm (BR-11): the user row and the create / update bodies carry `[{farmId, roleId}]`
  or «all farms + one role»; the Sahib organisation-wide only; the users list returns the per-farm roles with names.
- AN-new-RE-5 Effective permissions of the caller (BR-13) carry the per-farm levels and toggles plus a version /
  `updatedAt` so the app knows when to re-read (Q-RE-12); a 403 answer names the missing right.
- AN-new-RE-6 Sign-in refusal for a user whose roles see no module on any farm (P:16730-16731): a specific code and rule
  so the login screen can show the text (today the backend has no such rule; not verified beyond the absence of a role
  matrix write).

## Mock seed needs

- S-1 Per-farm matrix store seeded from the default table above for every mock farm (Quba, Şamaxı, «Test Bağı», «Sezon
  Bağı», «Böyük Bağ»), one custom role with a user (count note) and one without (delete).
- S-2 Mock users with per-farm roles (e.g. a Menecer on Quba who is Baxış on Şamaxı) for RE4-12 .. RE4-16.
- S-3 `/auth/me` mock returns effective permissions computed from the store (the mock plays the backend).

## Open questions (Q-RE-n; for the group question file `docs/questions/registry-role-editor-re.md`, in Azerbaijani there)

- **Q-RE-1 - «Bütün bağlar» in the matrix card.** Matrices are per farm (1b, BR-10); the prototype has one matrix for all
  (P:10114, live L-4). Choices: a) under «Bütün bağlar» a note «Rol icazələrini dəyişmək üçün yuxarıda bağ seçin», no
  matrix, editor actions disabled; the modal title / card head name the picked farm; b) the matrices of every farm one
  under another, read-only; c) an own farm select inside the card, independent of the header. Tövsiyəm: a (same rule as
  BW7: under «Bütün bağlar» nothing is written; one farm at a time avoids editing the wrong farm).
- **Q-RE-2 - custom role: organisation-wide name, per-farm levels.** Prototype `userRoles` is one list (P:7858). Choices:
  a) a role is created once for the organisation and appears on every farm with «Görmür» everywhere; deleted for all
  farms; b) a role exists only on the farm where it was created. Tövsiyəm: a (one name list for the user form; the
  owner's 1b assigns a role per farm, which needs the same role on several farms).
- **Q-RE-3 - which module carries which toggle.** 1a lists seven toggles «hər modulun altında», without the module.
  Choices: a) Sahə işləri: günlük haqqı, planı ləğv, PHI; Maliyyə: pul məbləğləri, dövrü bağlamaq; Reyestr (İşçilər):
  maaş; «silə bilər» under every module that has a delete; b) all seven in one block «Əlavə icazələr» under the module
  list. Tövsiyəm: a (each next to the module whose screen it changes; the app's PHI resolve sits in field work (`field-work/permissions.ts:18`; prototype P:15306 `dPhiCan`,
  the field-work detail, Sahib only), salary in Reyestr İşçilər, the period lock in finance).
- **Q-RE-4 - a toggle when the module is below Tam.** Choices: a) disabled and off, the backend turns a module's write
  toggles off when its level drops below Tam; b) independent of the level (a Baxır module with «silə bilər» on);
  c) hidden below Tam. Tövsiyəm: a (the prototype note «Tam = əlavə/redaktə daxil», P:4152; a delete without write is a
  contradiction; disabled rather than hidden shows the Sahib what exists).
- **Q-RE-5 - which roles can be deleted.** Owner 1c protects the Sahib; the prototype also protects Operator and Aqronom
  and lets «Baxış» be deleted (only its overrides go, live R8); the backend keys business rules on role codes (Operator
  wage always PAYABLE R-21 `field-work/permissions.ts:20`, BR-19 PIECE refusal, R-63 money). Choices: a) any role but
  Sahib when no user has it; b) as the prototype (Sahib, Operator, Aqronom protected); c) only roles the Sahib created;
  the five system roles stay (their levels and toggles still editable). Tövsiyəm: c [Subyektiv] (deleting «Operator»
  would leave the briqadir rules without a role; nothing in the owner's answers asks for it).
- **Q-RE-6 - the user form with a role per farm.** Choices: a) «Bütün bağlar» → one role for every farm (also future
  farms); else a row per picked farm with its own role; Sahib only organisation-wide; b) always one row per farm, no
  «Bütün bağlar» shortcut. Tövsiyəm: a (keeps today's form for the common case, Q325 a / Q331 a stay).
- **Q-RE-7 - users table «Rol» column.** Choices: a) the role on the header farm; under «Bütün bağlar» «Menecer · Quba
  Bağı, Baxış · Şamaxı Bağı» (one pill when equal); b) always the full per-farm list. Tövsiyəm: a.
- **Q-RE-8 - «pul məbləğlərini görür» and the Maliyyə level.** Prototype: money = Maliyyə ≥ Baxır (P:7871); owner 1a: a
  separate toggle. Choices: a) a separate role-wide toggle per farm, default on exactly where Maliyyə ≥ Baxır; Maliyyə
  Görmür + money on = amounts in other modules (e.g. the Operator sees wage amounts, BR-20) without the finance module;
  b) the toggle only refines Maliyyə ≥ Baxır (money needs Maliyyə). Tövsiyəm: a (the owner made it a toggle; BR-20 asks
  for an Operator who sees a driver's pay without finance).
- **Q-RE-9 - «dövrü bağlaya bilər» and the per-person delegate.** The person delegate exists (kassa modal
  «Dövr kilidini idarə edir», P:4411-4443, map `:134-141`; backend `PUT /v1/users/{id}/period-lock-delegate`). Choices:
  a) keep both: the role toggle (default off) for every user of the role on that farm, the person delegate for one
  person; both move the lock forward only, opening stays the Sahib's; b) only the role toggle, the person switch goes;
  c) only the person delegate, no role toggle. Tövsiyəm: a (the delegate is built and in the backend; the owner added the
  toggle).
- **Q-RE-10 - sign-in when the role sees nothing on some or all farms.** Choices: a) nothing on every farm → refused with
  the prototype text (P:16731); something on some farms → signed in, only those farms in the header; b) refused as soon
  as one farm is empty. Tövsiyəm: a.
- **Q-RE-11 - the Menecer's default.** The Q448 note says «Menecerin default-u prototipdəki kimi», but the prototype has
  no Menecer role (P:7858; only the legacy list P:7060). Today the app shows the Menecer every module (owner Q3,
  `auth/permissions.ts:18`), the backend gives Maliyyə and Aqronomluq read only (`cmp-core.md:32` row 20), and settings
  are the Sahib's (BW4, Q340 b). Choices: a) the app's Q3 levels (Tam everywhere) with toggles as in the default table
  (PHI on, salary off, period close off) and Tənzimləmələr writes off until the Sahib opens them; b) the backend's
  current rights; c) the owner writes the Menecer column. Tövsiyəm: a (Q3 is the owner's answer; Q448 «prototip kimi»
  has nothing to point at for the Menecer).
- **Q-RE-12 - how fast a change reaches a signed-in user.** Prototype: at once (one browser, P:8586). Choices: a) on the
  next page load, farm switch or window focus, and after any 403; b) a push channel (websocket) to every session.
  Tövsiyəm: a (no push channel exists in the backend; a 403 always re-reads).

## Conflicts found

- C-1 Q458 b and Müzakirə 1a .. 1f supersede Dəq 5 a / Q333 a, on which RS3b built the card and the mock
  (`RoleMatrixCard.tsx:30-36`, `handlers/roles.ts:8-12`) and on which `docs/API_NEEDS.md` AN-268 says «after MVP-1».
  The backend still says «Not editable in MVP-1» (`role.controller.ts:23-25`, `role.service.ts:6-9`).
- C-2 Per farm vs the prototype: the prototype matrix is organisation-wide (live L-4) and a user has one role (P:16343).
  The owner's 1b overrides; rows RE4-* and RE5-5 / RE5-8 have no prototype parity.
- C-3 Menecer default (Q-RE-11): Q448 note «prototipdəki kimi» vs no Menecer in the prototype vs BW4 «settings Sahib
  only» built 2026-11-19 (`registry/permissions.ts:20-24`, `e750c82`).
- C-4 The «Yeni rol» form shows the generic catalogue note «Qeyd birbaşa Reyestrə yazılır və formada avtomatik seçili
  olur.» (live L-6); there is no form to preselect a role in. The draft leaves it out (RE3-1); if the gate counts it as a
  cut, it is a question.
- C-5 Delete confirm: the prototype's two-step ask row inside the modal (P:4170-4175) is kept as the confirm; the memory
  rule «confirm destructive actions» asks for `ConfirmDialog`. The ask row is a confirmation step with the same texts, so
  the draft keeps the prototype form; the builder records it.
- C-6 Prototype «Baxış» counts as a custom role (P:10109) and its delete only clears overrides (live R8); Q-RE-5 c
  removes that path.
- C-7 The backend's `UserRole` enum is used by the users table, `/me`, user create / update and the audit
  `actor_role` (`user-role.enum.ts:6-7`); custom roles need a role table and a migration there (AN-new-RE-2). The app's
  `roleSchema` enum has the same reach (29 files).
- C-8 Money: the backend reads money visibility from the FINANCE cell (`money-visibility.helper.ts:13-15`), the
  prototype from Maliyyə > 0 (P:7871), the owner wants a toggle (1a): Q-RE-8.
- C-9 Irrigation: the app and the prototype have 12 modules with «Suvarma & Göllər»; the backend 11 (`NavModule`). A
  per-module level for irrigation needs the backend (AN-new-RE-1, AN-267).

## Not verified live

- The sign-in refusal toast for a module-less role (P:16731): the audit was seen, the toast not (RS3 R15).
- A pick's effect on a user signed in at the same time in another browser (the prototype has one browser; the live run
  signed out and in, L-5).
- The prototype's Escape / outside behaviour of the «Yeni rol» form at 390 (only 1280 checked for outside click in RS3;
  Escape checked at both, L-6).
- Everything on the app side (nothing built) and on the real backend (no write endpoint exists).

## Gate BG1b round 1 fixes (behaviour rows, 2026-12-01)

| row                     | input / action                                                                                                                                                                                        | expected (source)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | P:line                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| RE-G28 (gate BG1b G-28) | Sahib: Operator · Maliyyə «Baxır» on Quba; operator@ opens Maliyyə and its tabs                                                                                                                       | the screen opens read-only with no refusal: `GET /v1/seasons`, `/v1/fin-categories`, `/v1/parties` of Quba pass the mock (route rule, or a Maliyyə read on that farm: `guardFinanceRead`, RE5 / Q579 a); before the raise and on Şamaxı still 403 `FORBIDDEN_SCOPE`. Test `bg1bFixR1` «G-28»; live `fix-r1/out/finance-op-fix-*.txt`, gate rerun `fix-r1/out/D-app-effects2-*.txt` (F1 no 4xx)                                                                                                                                                                                                                                                                                                                                                                 | P:8586, P:7871               |
| RE-G29 (gate BG1b G-29) | the same Operator (money off, its default) opens «İxrac» on Məsrəf and on Ziyan; baxis@ (money on) on Məsrəf                                                                                          | the money files («Maliyyə qeydləri», «Maya dəyəri cədvəli», «Maya izahatı», «Audit jurnalı») are not offered: `seesMoney` = «Pul məbləğlərini görür» (`allowsToggle … finance.SEE_MONEY`) in FinanceView and WriteOffsView; baxis@ keeps them. The finance amounts on the page are not in this fix (Q488 a names no screen list). Test `bg1bFixR1` «G-28 / G-29»; live `fix-r1/out/finance-op-fix-*.txt`                                                                                                                                                                                                                                                                                                                                                       | P:14231 `_exM`               |
| RE-G30 (gate BG1b G-30) | sezon@ / yeni@ (Sahib of part of the orchards, `farmIds` not empty) against teskilat@ / sahib@ on the role matrix                                                                                     | n-a in the prototype (one organisation-wide matrix). App (BE role.service.ts:298-306, mock `orgOf(…, true)` 403 rule 4.4; the BG1a G-3 pattern): no «Yeni rol», no «Rolu sil», and on the organisation's rows (FX3a backend shape) no pencil; the per-farm level picks and «Başqa bağdan köçür» stay (they need only the farms held). teskilat@ / sahib@ keep «Yeni rol» and «Rolu sil». Test `bg1bFixR1` «G-30», `fx3aRoleEditorContract` FX3a-14, FX3a-19; live `fix-r1/out/roles-scope-fix-*.txt`                                                                                                                                                                                                                                                           | n-a                          |
| RE-G31 (gate BG1b G-31) | Sahib switches off on Quba: Menecer «Bağlar & Torpaq / Əkmələr & Mövsümlər / Materiallar & Anbar: Silə bilər», Mühasib «Maliyyə: Silə bilər»; the role opens its screens; the mock is called directly | owner Q580 a («hər modulun silmələrinə bağlansın»): the kvartal «Sil» (delete and archive), the planting «Sil» and a loss's void, the tara type trash and a purchase void, every Maliyyə × (event / sale cancel, payment, cash operation and count, opening balance, Ziyan) are gone; the mock answers 403 `FORBIDDEN_SCOPE` on each (`deleteRefusal`, read without the archive mark so an archived farm's settlement cancels keep going, 6a). On (the default where the write was) nothing changes. Test `bg1bFixR1` «G-31» (mock per module, helpers), `permsParityRe5`, `fx3bP1Fixes`; live `fix-r1/out/delete-toggles-fix-*.txt` (before «Sil» / 4 / 7 / 5, after none; Ziyan had no × in the seed before either, not verified with a deletable Ziyan row) | n-a (P:4153-4159 no toggles) |

## Gate BG1b round 2 (behaviour row, 2026-12-02)

| row                     | input / action                                                                                                             | expected (source)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | P:line                |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| RE-G58 (gate BG1b G-58) | Operator raised to Maliyyə «Baxır» on Quba, «Pul məbləğlərini görür» off; it opens Gəlir, Məsrəf, Kassa, Maya; exports CSV | no owner answer for «Maliyyə ≥ Baxır with money off» (Q488 a names field work, materials, exports): filed Q611 (default a = amounts «—» on the Maliyyə tabs, not built: 146 money fields, 192 type errors in 37 files when made nullable, measured 2026-12-02 and reverted). Until the answer the tabs show amounts by the Maliyyə level as the prototype (P:7871 `canSeeMoney` = Maliyyə > 0), and the Q488 Built line says so. Exports follow the toggle: no money file (403 on `fin`), Ziyan and Anbar CSV without their «₼» column, the Mühasib keeps it. Test `bg1bFixR1` «G-58 CSV» (a check of the mock as built, green from the start) | P:7871, P:14231-14236 |
