# Backend requests from the owner (w9, 2026-11-19)

For: the backend developer of `Zami`, branch `w9` (head `15faf63`). From: the frontend repo (`shoomla-front`, branch
`feat/finance-17i`), written for the owner, who sends it (Q443 a).

This is every change the owner asks the backend to make. It collects the owner's answers of 2026-11-19
(`docs/questions/backend-w9.md`, Q441 .. Q461 and the section «Müzakirə 2026-11-19») and the rows of the five conflict
reports in `docs/backend/w9/` (213 rows) whose verdict is «the backend changes», after the re-check against the owner
sections §46, §48 .. §52 (`docs/backend/w9/recheck-2026-11-19.md`).

Ground rules:

- **Owner decisions are final.** Each item names its decision: Q-n / OQ-n (frontend question files), Z-n / Y-n
  (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md` / `SUALLAR-2026-11-04.md`), § (`OWNER-QERARLAR-2.md`).
- **The frontend computes nothing.** Every figure, total and preview comes from the backend; the frontend only sends
  data and shows the answer (owner, Q455 note, `backend-w9.md:307`). Where a figure is missing, the request is for the
  backend to send it, never for the frontend to add it up.
- **The frontend adopts the backend contract** (Q441 a): it generates its types from `openapi.json`, sends
  `clientUuid`, sends only declared keys and adopts the backend's field names, enums, envelope and error codes. Those
  differences are frontend work and are not listed here. Rows where only the frontend changes, or nothing changes, are
  left out.
- **Owner confirmation (Q452):** the §49 decisions the backend cites are the owner's: Z-04 a, Z-07 b, Z-18, Z-20 b,
  Z-29 b (`backend-w9.md:427-428`). «D14» is the backend's own plan id, not an owner decision (`backend-w9.md:221`).

How to read the references:

- `cmp-*.md:N`, `recheck-2026-11-19.md:N`, `README.md:N` are files in `docs/backend/w9/` of the frontend repo;
  `backend-w9.md:N` is `docs/questions/backend-w9.md`. «row N» / «F n» / «M n» is the row id in that report.
- «Q455-n» in the index is item n of the owner's list Q455 (`backend-w9.md:277-296`).
- Backend paths (`parcel.service.ts:318-359`, `rbac-matrix.ts:235`, ...) are copied as the reports wrote them; they
  were read on head `15faf63` and not re-checked for this document.
- Vault references (`3.03-land.md:66`, `OWNER-QERARLAR-2.md:268`, `Backend Handoff.md:537`, ...) are the backend vault
  and the design wiki as copied into the frontend repo under `sources/`.
- Endpoint and field names appear only where a source names them. A path written as «frontend path» is the one the
  frontend mock uses today; the backend may choose its own name for it.

## 1. Security and auth

### BR-01 Rotate the committed secrets (priority: security)

Backend commit `15faf63` («addd env files») adds `.env` and `.env.develop` with JWT secrets, database passwords, the
SMTP key and the super admin password. Rotate every one of these secrets, remove both files from git and put them back
in `.gitignore`. The repo is private, but the values stay in the git history, so removing the files is not enough:
the secrets must change. The frontend did not read the values.

- Owner decision: Q445 a.
- Source: `backend-w9.md:86-96`; `README.md:48-51`.

### BR-02 Refresh token in an httpOnly cookie

Today login and refresh return `{accessToken, refreshToken, expiresIn}` in the body, refresh and logout require
`refreshToken` in the body, and CORS has no credentials («no cookie is set»). Requested: the refresh token travels only
as an httpOnly cookie (Set-Cookie on login and refresh, cleared on logout); refresh and logout take no body; CORS
answers `Access-Control-Allow-Credentials: true` with the exact origin; the cookie flow gets CSRF protection (AN-194).
The frontend already sends login, refresh and logout with `credentials: 'include'`. Without this change the browser
rejects the credentialed answer, so nobody can sign in against the real backend.

- Owner decision: Q444 a (AN-1, owner 2026-10-27).
- Source: `cmp-core.md:13` row 1; `session-response.dto.ts:7-16`, `refresh-token-request.dto.ts:11-16`,
  `auth.controller.ts:57,74`, `src/common/helper/cors.helper.ts:11,18`; vault `3.01-auth.md:59` (storage left open).

### BR-03 Password-set page: confirm the contract

The frontend builds the `/parol-teyin-et?token=` page that the invite and the reset mails link to (Q457 a). Please
confirm the contract it will call: `POST /v1/auth/reset-password {token, password}` sets the password for both an
invite and a reset, and the mail link stays `${APP_PUBLIC_URL}/parol-teyin-et?token=`. Report any change before the
frontend slice ships. No backend change is expected.

- Owner decision: Q457 a.
- Source: `cmp-core.md:22` row 10; `account-mail.service.ts:49`, `auth.controller.ts:92-104`; vault
  `3.01-auth.md:47`.

### BR-04 Deactivated account: specific refusal after a correct password

Today an inactive or locked account is refused before the password check with the generic 401
(`auth.service.ts:82`; a suspended organisation the same, `:75`). The owner wants the sign-in screen to say that the
account is deactivated once the password is correct (AN-279). Requested: check the password first, then the account
state, and answer 403 with the existing code `FORBIDDEN_SCOPE` and a rule (the frontend reads rule `3.1-deactivated`).
AN-279 asks for no new error code.

- Owner decision: OQ-7 a (`docs/OWNER_QUESTIONS_2026-11-03.md:270-284`).
- Source: `cmp-core.md:20` row 8; `recheck-2026-11-19.md:118`; vault `3.01-auth.md:51` (the current generic 401).

## 2. Cross-cutting

No envelope or error-code change is requested: the frontend adopts the `{data, meta}` / `{error}` envelope, the K-10
code registry, the 422 `details` array and the strict whitelist (`cmp-core.md:16-19` rows 4-7).

### BR-05 `farmId=all` on every read

Today 95 GET routes require `farmId` as a uuid and only 10 accept `farmId=all` (alerts ×2, dashboard ×5,
`farm-settings/initial-investment`, `finance/salaries/pending`, `finance/payroll-today`). The owner wants «Bütün
bağlar» (all orchards of the caller, view only) in every module. Requested: accept the backend's own `farmId=all`
(`FarmOrAllQueryDTO`, guard `farm-scope.guard.ts:51-58`) on every list and read, scoped to the caller's farms. Rows of
an all-farms answer carry `farmId`, and `farmName` where the screen shows it (stock, batches, tara, machines); every
total across farms is a backend figure. The frontend will send `all` instead of leaving `farmId` out. Named gaps: work
entries (F1), attendance days (F25), finance cash / balances / events / maya (finance row 1), materials stock /
batches / disposals / tara (M16; owner Q47 b overrides the vault LINT `3.07-materials.md:142`), the machines mirror
(F36, AN-176), catalogues and parties (registry row 4, AN-5), damage-journal rows without `farmId` (AN-192).

- Owner decision: Q446 a; OQ-2 c, Q47 b.
- Source: `cmp-core.md:14` row 2 (`src/common/models/farm-page-query.dto.ts:9-13`,
  `src/common/models/farm-or-all-query.dto.ts:10-19`); `cmp-finance.md:48` row 1; `cmp-fieldwork.md:41` F1, `:65`
  F25, `:76` F36, `:97` M16; `cmp-registry.md:38` row 4; `cmp-finance.md:134` (AN-192); `recheck-2026-11-19.md:121`.

### BR-06 Per-farm terminology in the farm settings

The spec gives each farm its own terms for the land levels (kvartal / parsel, seksiya / blok); the backend has no
terminology field anywhere. Requested: add the L2 and L3 terms (the frontend reads them as `terminologyL2`,
`terminologyL3`) to the farm settings read and PATCH, and use the farm's term in server texts that name a kvartal
(AN-191, AN-193; for the kvartal export see BR-09).

- Owner decision: Q455 item 2; Q128, Q132 b.
- Source: `cmp-core.md:15` row 3; `cmp-land.md:26` row 6, `:84` (AN-191, AN-193); vault
  `3.16-cross-cutting.md:27`, `:29`, `:42`, `3.03-land.md:69`.

### BR-07 Farm settings: wizard defaults from the spec

The spec's `farm_settings` has `cfg_start_point` and `cfg_row_space`; the backend read and PATCH lack them (AN-23).
Add both. The other settings the frontend reads (tara and lot warning days, below-norm window, who / when of the
salary start) stay open API needs; details: see `cmp-core.md` row 16 (AN-269, AN-270, AN-271).

- Owner decision: none beyond the vault spec (the backend is behind `3.16-cross-cutting.md:27`).
- Source: `cmp-core.md:28` row 16, `:82` (AN-23); `cmp-land.md:84` (AN-23).

### BR-08 Calculation previews for every form

The owner's rule: the backend calculates every figure a form shows before save (overdraft, remainder, head count,
wage split, stock shortfall, dose, busy machine, fuel balance, PHI / REI / season gates, amounts). None of the
previews exists. Until they exist the frontend shows «—» in place of the figure, keeps the form usable and lets the
backend compute on save (Müzakirə). Previews the frontend calls today (frontend paths):

- Owner rule 2026-11-30 («frontend logic first»): the sale preview returns, per «qayıtmır» tara line, `residualValueQepik` (the batch's residual
  value that goes to maya, Z-07 b); the line shows «—» until then (Q464).
- Finance: `/payments/preview`, `/cash-operations/preview`, `/cash-counts/preview`, `/finance/events/preview`,
  `/finance/sales/preview`, `/finance/salaries/preview`, `/finance/storage-lots/preview`,
  `/finance/write-offs/preview`, `/finance/maya/forecast/preview` (AN-96, AN-122, AN-126).
- Period lock: `/farm-settings/lock-date/preview` (part of AN-107; open items before save).
- Field work: `POST /work-entries/preview`, `POST /work-entries/{id}/complete-preview` (AN-52, AN-57, AN-61, AN-65,
  AN-66, AN-70, AN-71). Today only `GET /v1/work-entries/norma` and the after-create `dayOver` / `reiWarnings` exist.
- Materials and tara: `/purchases/preview`, `/stocktakes/preview`, `/stock-transfers/preview`,
  `/tara/receipts/preview`, `/tara/counts/preview`, `/tara/types/preview`, `/materials/catalog/preview` (AN-81, AN-85,
  AN-86, AN-90, AN-233).
- Land and plantings: `POST /parcels/preview` (AN-15), planting preview (AN-26), the season close checks before save
  `GET /seasons/{id}/close-checks` (AN-140; the backend's four checks stay as they are).

- Owner decision: Q455 item 4 and the owner's note «all calculations in the backend» (`backend-w9.md:307`), Müzakirə
  (`backend-w9.md:430-431`); AN-96.
- Source: `cmp-finance.md:85` row 38; `cmp-core.md:27` row 15; `cmp-fieldwork.md:56` F16, `:106` M25;
  `cmp-land.md:25` row 5, `:84` (AN-26); `recheck-2026-11-19.md:85` (land row 25).

### BR-09 Exports, «Baxır» includes export, R-63

Today the backend exports only `/v1/parcels/export`, `/v1/tenure/lease-register/export` and
`/v1/attendance-days/export` (CSV). Requested:

- Finance exports (frontend `type=fin|maya|mayaiz|ziyan|audit`). The vault names `POST /v1/finance/export`
  (`3.08-finance.md:71`), the frontend calls `GET /exports?type=...`: agree one path (AN-115).
- R-63: a role that does not see money gets no finance export (no `R-63` in `BE/src` today).
- The «Baxır» (view) level of a module includes its export (Müzakirə 1f).
- Stock CSV `GET /v1/exports?type=anbar` (`3.07-materials.md:155`, AN-89); the field-work journal export «fw»
  (AN-144); the monthly tabel as a sheet (AN-164; the attendance CSV has daily records, not the sheet); the parties
  export (AN-199).
- Kvartal export: the header uses the farm's term (BR-06) and the cell the label «1-ci kvartal», not the bare
  `position` (`parcel-export-csv.helper.ts:12-14`, `:46`).

- Owner decision: Q455 item 7 (R-63, Y-14, `DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:278`); Müzakirə 1f; Q132 b.
- Source: `cmp-finance.md:86` row 39; `cmp-core.md:40` row 28; `cmp-fieldwork.md:75` F35, `:115` M34;
  `cmp-land.md:50` row 30; `cmp-registry.md:113` (AN-199); `recheck-2026-11-19.md:206` (Y-12).

## 3. Roles and permissions

### BR-10 Role editor: per farm, editable, custom roles

Today `GET /v1/roles` is owner only, one static matrix for the whole organisation, with no write. The owner wants the
full editor now (Reyestr › Sistem və rollar):

- Each farm has its own role matrix; the Sahib edits it.
- Roles can be created and deleted (Q458 b).
- Per role and module a level: Görmür / Baxır / Tam (none / view / full), as in the prototype window (Müzakirə 1a).
- Under each module, extra toggles: may change the day rate (Z-13), sees money amounts (R-63), may delete, may change
  salary (W8-26), may cancel a plan, may resolve a PHI, may close the period (Müzakirə 1a).
- The Sahib role cannot be changed or deleted (1c).
- A role that has users cannot be deleted: the refusal gives the user count, and the users are moved to another role
  first (1d).
- The API returns and accepts the level and the toggles; the frontend will not derive a level from the backend's 42
  subjects × actions (AN-267, Q356).

Endpoint names are the backend's choice; none is named in the sources.

- Owner decision: Q447, Q448, Q458 b, Müzakirə 1a, 1c, 1d; Z-13 / Z-24 (`SUALLAR-2026-11-04.md:169`, `:280`) with
  «hamısı indi» (`SUALLAR-2026-11-04.md:387`), which replace Dəq 5 a (`OWNER-QERARLAR.md:803`).
- Source: `cmp-core.md:31` row 19 (`role.controller.ts:21`), `:32` row 20; `recheck-2026-11-19.md:71-72`,
  `:128-135`; `backend-w9.md:344-361`, `:413-425`.

### BR-11 A user's role is set per farm

Today a user has one role and a scope `{allFarms, farmIds}`. Requested: the role is set per farm (for example Menecer
on one farm and Baxış on another).

- Owner decision: Müzakirə 1b.
- Source: `cmp-core.md:24` row 12; `backend-w9.md:420`.

### BR-12 New farm: default matrix and «copy from another farm»

A new farm starts with the prototype's default matrix, and the Sahib can copy the matrix of another farm. The
defaults the owner named are BR-14 .. BR-20; the Menecer's default for writing the farm settings is the prototype's
(Q448 note). The Mühasib and Menecer defaults beyond that (backend: Mühasib reads Plantings and Field work with export;
Menecer reads Finance and Agronomy only) are not fixed in these sources; details: see `backend-w9.md:131-147`.

- Owner decision: Müzakirə 1e, Q448 (`backend-w9.md:423`, `:425`).
- Source: `backend-w9.md:413-425`; `cmp-core.md:32` row 20.

### BR-13 The caller's effective permissions from the API

`/me` carries only `role`, and `/v1/roles` is owner only, so a non-owner cannot learn what it may do and the frontend
copies the matrix by hand. Requested: the caller's effective permissions per farm (levels and toggles of BR-10), on
`/me` or a caller endpoint (AN-12, AN-207, AN-250, AN-258).

- Owner decision: Q455 item 5; Z-13.
- Source: `cmp-core.md:33` row 21; `recheck-2026-11-19.md:73`.

### BR-14 Default: Aqronom reads land and field work

Z-24 default list: the Aqronom views Bağlar & Torpaq and Sahə işləri (no money), sees the PHI / dose / below-norm
alerts; on Göllər the Operator has full rights and the Aqronom views. Today AGRONOMIST has `LAND` NONE (only
`PARCEL_LIST` READ), `FIELD_WORK` NONE and `ALERTS` NONE (`rbac-matrix.ts:235`, `:245`, `:261`); land reads answer 403
(`land/parcels.spec.ts:593`, `:962`). Also open the catalogue reads the field-work view and its pickers need (today
RBAC_PENDING, `rbac-matrix.ts:241-248`). Employees and the Reyestr tabs stay closed for the Aqronom (backend right).

- Owner decision: Z-24 (`OWNER-QERARLAR-2.md:316`; list `DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:206`).
- Source: `cmp-core.md:32` row 20; `cmp-land.md:48` row 28; `cmp-fieldwork.md:62` F22; `cmp-registry.md:63` row 29;
  `recheck-2026-11-19.md:72`, `:79`, `:87`, `:94`.
- Contradiction (group BF, 2026-12-02): `api/openapi.json:31661` still says «the agronomist and the operator are 403» on
  `GET /v1/alerts`, while `rbac-matrix.ts` gives AGRONOMIST `ALERTS` read (`docs/backend/FINAL-2026-12.md:842`). The app
  expects the Aqronom to read `/v1/alerts` and `/summary` without FINANCE rows (prototype P:7866, P:14656; BR-91); please
  fix the openapi text, or tell us if the 403 is the rule.

### BR-15 Default: attendance reads

Baxış reads attendance (the days and the monthly tabel); the Aqronom reads them; the Operator reads the tabel without
`earned` (AN-186, AN-187). Today VIEWER has `ATTENDANCE_DAYS` and `ATTENDANCE` NONE (`rbac-matrix.ts:328-329`),
OPERATOR `ATTENDANCE` NONE (`:289`), AGRONOMIST both NONE (`:246-247`), listed as RBAC_PENDING (`:388-397`).

- Owner decision: Z-23 b (`SUALLAR-2026-11-04.md:268`, `OWNER-QERARLAR-2.md:315`), Z-24; Q121 a.
- Source: `cmp-fieldwork.md:63` F23; `recheck-2026-11-19.md:95`.

### BR-16 Default: the Menecer resolves a PHI harvest

Sahib and Menecer resolve a PHI harvest. Today `PHI_RESOLUTION` is NONE for MANAGER (`rbac-matrix.ts:121`, `:207`;
test `work-entries-phi.spec.ts:207-209`).

- Owner decision: Q37 b; Q455 item 9.
- Source: `cmp-fieldwork.md:60` F20.

### BR-17 Default: the Operator cancels its farm's pending plan

Default: the Operator may cancel a PENDING plan of its own farm; the fuel / 409 rules stay as they are; the Sahib can
close the toggle «may cancel a plan» per farm (BR-10). Today cancel needs FIELD_WORK `VOID`, which the Operator lacks
(`work-entry.controller.ts:117`, `:123`; `rbac-matrix.ts:288`; test `work-entries-cancel.spec.ts:115-120`).

- Owner decision: Q461 a.
- Source: `cmp-fieldwork.md:61` F21; `recheck-2026-11-19.md:93`; `backend-w9.md:395-409`.

### BR-18 Default: the Operator does not change the day rate

Default off, as the backend has it today (422 `3.6.4-rate`, `create-work-plan-request.dto.ts:74-85`). Keep it as the
default and make it the per-farm toggle «may change the day rate» of BR-10, so the Sahib can open it on a farm.

- Owner decision: Q456 b; Z-13 (`SUALLAR-2026-11-04.md:162-169`).
- Source: `cmp-fieldwork.md:70` F30; `recheck-2026-11-19.md:96`; `backend-w9.md:309-324`.

### BR-19 Default: the Operator does not plan piece pay

The Operator cannot plan «İşə görə» (PIECE). Today the backend accepts a PIECE plan from the Operator without rates
and applies the remembered rates (`create-work-plan-request.dto.ts:258`). Refuse PIECE from the Operator by default.

- Owner decision: Q24 (`MORNING_QUESTIONS.md:322-331`).
- Source: `cmp-fieldwork.md:69` F29.

### BR-20 The Operator sees the driver pay amount

The Operator sees the driver's pay amount (not the rate) on a completed line. Today `driverWage?` is left out for a
role without the finance read (`work-entry-response.dto.ts:341-346`). The pay mode and the finance document number
stay AN-64.

- Owner decision: Q27 b (`MORNING_QUESTIONS.md:349-355`).
- Source: `cmp-fieldwork.md:68` F28.

## 4. Catalogue and registry

### BR-21 Units: one list for the whole organisation

Today units are seeded and listed per farm (`registry-seed.constant.ts:18-40`). The owner wants one unit list for all
farms. Product categories stay per farm.

- Owner decision: Z-19 b (`OWNER-QERARLAR-2.md:311`, `SUALLAR-2026-11-04.md:222-227`); Q455 item 6.
- Source: `cmp-registry.md:38` row 4; `recheck-2026-11-19.md:75`, `:141-142`.

### BR-22 Records keep the name they were written with (no `includeDeleted`)

The frontend stops sending `includeDeleted`. Requested instead: every record that names a catalogue row returns the
name the row had when the record was written (R-25, R-55), so a deleted or renamed row still reads right in old
records. Switched-off (not deleted) rows stay in the lists (Q276 b); the backend already lists them unless
`active=true`. The work-line task name is BR-43. For the other records (for example product and variety names on old
plantings): details: see `cmp-land.md` row 3 and `cmp-registry.md` row 3.

- Owner decision: Q450 a; Q276 b.
- Source: `cmp-registry.md:37` row 3; `cmp-land.md:23` row 3; `cmp-fieldwork.md:46` F6; vault
  `3.10-registry.md:73`, `:75`; `Backend Handoff.md:306` (R-55).

### BR-23 Keep: the name key and the «oxşar ad var» warning

No change. Keep the unique key that folds only İ/I/ı (`1790264641000-FoldCatalogueNames.ts:28`) and the `?similarTo=`
warning (`1790385700000-CatalogueSimilarKey.ts:28`): «Kələm» and «Kelem» are two names, a similar name is a warning,
not a block. The same holds for imports (registry row 16) and tara types (no `similarReason`, M8).

- Owner decision: Q451 b; Z-18 (`SUALLAR-2026-11-04.md:213-220`, `OWNER-QERARLAR-2.md:310`).
- Source: `cmp-registry.md:42` row 8, `:50` row 16; `recheck-2026-11-19.md:76-77`, `:101`.

### BR-24 Keep: system rows in English with `systemKey`

No change. Base rows stay stored in English and the UI shows them through its own az / en map keyed by `systemKey`
(D16). Please keep the keys stable: the frontend's labels depend on them.

- Owner decision: Q449 a.
- Source: `cmp-registry.md:40` row 6; `unit-response.dto.ts:10-13`, `registry-seed.constant.ts:19,128,197`; vault
  `3.10-registry.md:155`.

### BR-25 Delete impact (B3) for every catalogue row and party

No delete-impact read exists for any catalogue or for parties. B3: an open balance blocks; zero balance with history
warns; a row never used is deleted freely. Requested: a read per catalogue row and per party that returns the linked
record count and the balance / stock that decide block or warning (frontend path
`GET /v1/{catalogue}/{id}/delete-impact`, shape `{linkedCount, blocked?, stock?, balance?}`). For a day-labour
(worker) category, apply the B3 open-balance block, or state that the wage balance is not kept per category. The unit
delete keeps «warn, never block» and needs only the count (AN-204, AN-205).

- Owner decision: Q455 item 8; B3 (`OWNER-QERARLAR.md:482`).
- Source: `cmp-registry.md:43` row 9, `:44` row 10, `:67` row 33; vault `3.10-registry.md:157`.

### BR-26 The duplicate answer carries the existing row

422 `3.10.5-unique` comes with no details, so the forms cannot offer the existing party or category. Add
`details.existing {id, name, active[, type]}` (AN-206, AN-212, AN-278).

- Owner decision: Q422 a, Q319 a.
- Source: `cmp-registry.md:41` row 7 (`unit.service.ts:246-249`, `party.service.ts:224-227`,
  `fin-category.service.ts:209-212`, `employee.service.ts:656-659`, `worker-category.service.ts:273-276`).

### BR-27 Landowner import

`partyType` takes only SUPPLIER or CUSTOMER (`import-request.dto.ts:24-26`). Accept LANDOWNER with the landowner
fields.

- Owner decision: Q165 b.
- Source: `cmp-registry.md:48` row 14.

### BR-28 Customer import: «Növ» goes to `legalForm`

The customer «Növ» column (Fiziki / Hüquqi) maps to `legalForm`; other values are refused. Today «Növ» is stored in
`category` for both templates with no check (`party-import.service.ts:48,77`; `party.repo.ts:109`;
`import.controller.ts:40`).

- Owner decision: Q167 a.
- Source: `cmp-registry.md:49` row 15.

### BR-29 Hand norm per farm and the task-type figures

The spec puts the orchard's hand norm (`userTaskNorm`) before the median (R-27) and marks it «Hələ yoxdur». Today the
norm is the median only (`field-work.constant.ts:136-144`) and the stored below-norm record has no source
(`below-norm.type.ts:6-12`). Add the per-farm hand norm on task types, use it first in the below-norm check and store
which source applied (MANUAL / MEDIAN), with the heads and totals; send the median and the counts on the task-type row
(AN-225, AN-226, AN-227).

- Owner rule 2026-11-30 («frontend logic first»): a per-farm hand-norm write, e.g. `PUT /v1/task-types/{id}/norm {farmId, normMilli | null}`, read back on
  the task-type row; the below-norm check uses MANUAL before MEDIAN. The frontend keeps the norm input live (Q494).
- Owner decision: none beyond the vault spec (`3.10-registry.md:146`, `:157`; the re-check cites `:148`, `:161`).
- Source: `cmp-registry.md:56` row 22; `cmp-fieldwork.md:57` F17; `recheck-2026-11-19.md:120`.

### BR-30 Registry row figures

Send the figures the registry rows show; the frontend does not count them: counts, `varietyNames`, `farmName` and
balance on catalogue rows (registry row 5), the party summary and source (AN-3), the stock on the material catalogue
row (AN-235).

- Owner decision: Q455 note (all calculations in the backend).
- Source: `cmp-registry.md:39` row 5, `:112` (AN-3), `:121` (AN-235).

### BR-31 FERTIGATION task type locked

Add FERTIGATION to `LOCKED_SYSTEM_KEYS` (task types have HARVEST only, `registry.constant.ts:53-56`). The row also
allows dropping the rule on the frontend; the owner's answer stands.

- Owner decision: Q239 a.
- Source: `cmp-registry.md:57` row 23.
- Status (2026-11-20): on hold, owner question Q493 (`MORNING_QUESTIONS.md`): the re-check `docs/inventory/drafts/A4-open-2026-11-19.md` recommends Q239 c (the switch stays real, no backend change): this request would be withdrawn. Do not build until Q493 is answered.

### BR-32 One name space for staff and day-labour categories

A category name equal to a live person's full name is refused, and the other way round (AN-247, AN-255). Today each
table checks only its own unique index (`worker-category.service.ts:31,80-83`; `employee.service.ts:656-659`).

- Owner decision: Q304 a, Q318 a.
- Source: `cmp-registry.md:60` row 26.

### BR-33 Product category rename

The owner's Q223 a renames a product category. The backend and the vault allow GET and POST only
(`product-category.controller.ts:30,47`; vault `3.10-registry.md:63`). Add the rename, or the owner withdraws Q223 a.

- Owner decision: Q223 a.
- Source: `cmp-registry.md:52` row 18.
- Status (2026-11-20): on hold, owner question Q493 (`MORNING_QUESTIONS.md`): the re-check `docs/inventory/drafts/A4-open-2026-11-19.md` recommends Q222 b + Q223 b: rename AND delete, per farm. Do not build until Q493 is answered.

### BR-34 Varieties: name across products, free-text ripening, colour

- A name taken under another product is saved with the suffix «({product})» and returned with `renamedFrom`
  (Q232 a). Today the same name is accepted as typed (unique per org, farm, product, name, `variety.service.ts:24`).
- Ripening and keeping as free text (Q234 a). Today `ripening` is an enum and `storageMonthsMin/Max` are integers.
- Variety colour (frontend path `PUT /varieties/{id}/color`, AN-222, AN-40): no endpoint.

The rows allow a frontend alternative for the first two (a suffix before POST, the enum in the form); the owner's
answers stand unless the owner withdraws them.

- Owner decision: Q232 a, Q234 a.
- Source: `cmp-registry.md:53` row 19, `:54` row 20; `cmp-land.md:84` (AN-40).
- Status (2026-11-20): on hold, owner question Q493 (`MORNING_QUESTIONS.md`): the re-check `docs/inventory/drafts/A4-open-2026-11-19.md` recommends Q232 b (no suffix) and Q234 b (season + two whole months, the backend's current shape): only the colour part would stay. Do not build until Q493 is answered.

## 5. Land

### BR-35 PRIORITY (data loss): a kvartal with records is archived, never deleted

Today `DELETE` on a parcel soft-deletes it and **cascades its plantings and their losses** (`impact.removeAllOn`,
`parcel.service.ts:318-359`, line 339); only a pending fuel-issued work row blocks (422 `3.3.5-fuel`). This loses
data. Owner §46: a kvartal with records (work, harvest, expense) is not deleted, only archived; one without records
is deleted as before. The links the report names are plantings, work, material and finance. Requested: refuse the
delete of a linked parcel (409 or 422) with the counts per link kind, so the frontend offers «archive» instead; give
those counts on a read before the delete as well (frontend path `GET /parcels/{id}/links`, AN-17). The vault spec
still describes the cascade (`3.03-land.md:66`, `:68`).

- Owner decision: §46 (`OWNER-QERARLAR-2.md:268`); Q455 item 1.
- Source: `cmp-land.md:34` row 14; `recheck-2026-11-19.md:82`; `DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:287`;
  `backend-w9.md:277-280`.

### BR-36 PRIORITY (data loss): a planting with records is archived, never deleted

Today a planting `DELETE` has no work-entry or harvest guard (`planting.service.ts:273-279`). Owner §46: a planting
with records is not deleted, only archived. Add the guard, the check read the frontend calls (frontend path
`GET /plantings/{id}/delete-check`, AN-39) and an archive for such a planting.

- Owner decision: §46 (`OWNER-QERARLAR-2.md:268`); Q455 item 1; OQ-14 a.
- Source: `cmp-land.md:41` row 21; `recheck-2026-11-19.md:83`; vault `3.05-plantings.md:52`, `:142`, `:144`.

### BR-37 Archive: reason required, who and when kept

`UpdateParcelRequestDTO` has `status` but no reason, so `archiveReason` is a 422 and the app cannot archive at all;
who / when / why are not stored (`parcel.service.ts:286`). Requested: a reason (≥ 3 letters) is required on archive
(`archiveReason`), and the parcel read returns when, by whom and why it was archived (frontend schema
`archivedAt/By/Reason`).

- Owner decision: Q459 a.
- Source: `cmp-land.md:33` row 13; `recheck-2026-11-19.md:81`; `wiki/prototype/Land Tenure Archive Logic.md:81-87`.

### BR-38 Pai (share lease): fee and pay schedule

Today SHARE_LEASE refuses a fee and a schedule (422, rule `3.4.4-1`) and the lease register shows no fee for it.
Accept the fee and the pay schedule on SHARE_LEASE and show them in the register (AN-129).

- Owner decision: OQ-8 a (`docs/OWNER_QUESTIONS_2026-11-03.md:293-315`); Q455 item 9.
- Source: `cmp-land.md:32` row 12; `recheck-2026-11-19.md:119`; vault S4:53 (the current rule, as cited in the row).

### BR-39 Land reads and figures not built

- Parcel list `status=ACTIVE|ARCHIVED` filter (AN-16); today the list mixes both and `status` is a 422.
- `rowLengthCm` on the parcel (AN-138).
- Live trees: `liveTreeCount` and `isBelowCapacity` on the parcel list and card, `liveTreeCount` on the farm and
  groups (AN-13, AN-274; owner Q394 b). The backend has the SQL (`farm_planting_trees`) but sends only capacity.
- Farm KPI: `liveTreeCount`, `orchardCount`, `ownedPercent`, `leasedPercent` (AN-158).
- Reads the frontend calls with no route (frontend paths): `/farms/rollup` and `/parcels/groups` (AN-22, AN-177),
  `/parcels/variety-finder` and `/parcels/{id}/row-list` (AN-19), `/parcels/{id}/rows/{n}` (AN-188),
  `/parcels/{id}/timeline` (AN-183).
- Harvest windows per variety, «ready N / M» and the out-of-window count (AN-141); the «yığım bitdi» marks exist.
- Other open land needs: AN-24, AN-27, AN-28, AN-29, AN-30, AN-34, AN-35, AN-41, AN-42, AN-127, AN-132, AN-134,
  AN-153, AN-180, AN-181, AN-190; details: see `cmp-land.md:84`.

- Owner decision: Q394 b (live trees); the rest are prototype features under the Q455 rule (the backend computes).
- Source: `cmp-land.md:21` row 1, `:22` row 2, `:24` row 4, `:25` row 5, `:44` row 24, `:49` row 29, `:84`.

### BR-40 Row group length left empty: derive it

An empty row-group length means «auto»: the spec derives it as trees per row × tree gap. Today
`ParcelRowGroupDTO.lengthCm` is required (`@IsInt @Min(1)`, `create-parcel-request.dto.ts:46-50`), so a group with
only trees per row typed is a 422. Accept `lengthCm: null` and derive it on the server (AN-21); the frontend may not
compute it.

- Owner decision: none beyond the vault spec (`3.03-land.md:61`) and the Q455 rule.
- Source: `cmp-land.md:28` row 8.

### BR-41 Wizard step 4 (trellis) and the «Sahədə işlək» stock state

The wizard's step 4 sends `trellis` on `POST /parcels`; the backend has no `trellis` («step 4 comes later»,
`create-parcel-request.dto.ts:65`), so it is a 422 when sent (AN-128). The material state «Sahədə işlək» (IN_FIELD),
the field return / write-off and the field-material reads come with the same flow on the backend
(`stock-state.enum.ts:1-5`; AN-87, AN-182, AN-189; frontend paths `GET /materials/field`,
`GET /parcels/{id}/field-records`, `/parcels/{id}/rows/{n}/materials`, `/parcels/{id}/field-materials`). Build the
trellis step and the IN_FIELD state.

- Owner decision: none beyond the vault spec (`3.03-land.md:67`, `:111`; `3.07-materials.md:16`, `:31`, which place
  IN_FIELD with the trellis flow); «hamısı indi» (`SUALLAR-2026-11-04.md:387`).
- Source: `cmp-land.md:29` row 9; `cmp-fieldwork.md:112` M31; `cmp-finance.md:87` row 40.

### BR-42 Void a wrong loss with a reason

`DELETE /v1/plantings/{id}/losses/{lossId}` accepts no reason. The prototype asks for one when a wrong loss is
cancelled (AN-38). Add a required reason (the frontend will send `farmId` in the query as the backend wants).

- Owner decision: none named; prototype feature (AN-38).
- Source: `cmp-land.md:39` row 19.

## 6. Field work

### BR-43 Work line keeps the task name it was written with

The work entry stores only `taskTypeId` (`work-entry.entity.ts:45`); there is no task-name column. Add a task name
snapshot on the plan and import write and return it on every work-line read (the frontend reads `taskName`), so a
renamed or deleted task type still reads right in the journal (AN-238).

- Owner decision: Q455 item 3; Q249 a; Q450 a.
- Source: `cmp-fieldwork.md:54` F14; vault `3.10-registry.md:73` (R-25).

### BR-44 Journal filters

The journal list accepts `from, to, parcelId, taskTypeId, group, status, belowNorm, doseDeviation`. Add: keep the
pending lines regardless of the date filter (`keepPending`, AN-50), the PHI-only filter (`phi`, AN-72) and a
several-parcel filter (`parcelIds`, AN-150). The journal order stays the backend's (no change).

- Owner decision: none named; prototype features (AN-50, AN-72, AN-150).
- Source: `cmp-fieldwork.md:42` F2; `recheck-2026-11-19.md:90` (F3 order: backend right).

### BR-45 Fertigation stays in field work: hours, lake, fertiliser

Fertigation stays in Sahə işləri, and on it hours, lake and fertiliser are required. Today the plan body has no
`fertigation` key and the completion has no `water` (both a 422), and there is no `PUT .../water` or lake options read
the Operator can use. Requested: the fertigation flag on a plan line (AN-142, AN-143); on completing a fertigation
line the water fact `{lakeId, hoursMilli}` (AN-68) with the fertiliser; the lake options read for the Operator
(AN-69). The plain «Suvarma» task leaves Sahə işləri (BR-46). The frontend sends the water fact inside the
completion (`POST /v1/work-entries/{id}/complete` with `water {lakeId, hoursMilli}`, required on a fertigation
line, 422 with a rule code when missing); the completion and the water fact are one commit. `PUT …/water` stays for
the Sahib / Menecer correction only (owner Q30 b; Q538 re-decided 2026-11-30).

- Owner decision: Z-25 b (`OWNER-QERARLAR-2.md:317`; `DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:213`); Q455 item 12.
- Source: `cmp-fieldwork.md:51` F11, `:55` F15, `:71` F31; `recheck-2026-11-19.md:91-92`, `:97`.

### BR-46 «Suvarma & Göllər» as its own module

Irrigation is its own module, kept by the hour, with no wage; Sahə işləri has no «Suvarma» task type. Göllər: the
Operator has full rights, the Aqronom views (BR-14). Build the module on the backend (the irrigation water fact and
the lake reads it needs).

- Owner decision: Z-25 b (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:213`, `SUALLAR-2026-11-04.md:284-294`); Y-01
  (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:265`); Q455 item 12.
- Source: `recheck-2026-11-19.md:92`, `:97`, `:161-167`, `:200`.

### BR-47 Attendance and the monthly tabel

- Attendance day list: a `status` filter (days waiting for the Sahib, `status=PENDING`; AN-60). Today only `from` and
  `to` are accepted. The all-farms view is BR-05.
- Monthly tabel: the «came vs worked» join with the attendance days and the idle / over gaps per day are backend
  figures; today the read has worked days only, with no join (AN-60).
- A driver of a completed line's machine is «at work» that day on the tabel, counted once per line (AN-275). Today the
  tabel has no driver and a DAILY / HOURLY driver is refused as an attendee.

- Owner decision: Q395 a (driver days; default, `leftovers-lf.md:8-9`); the rest are prototype features (AN-60).
- Source: `cmp-fieldwork.md:65` F25, `:66` F26, `:67` F27 (`work-completion.service.ts:175-180`).

### BR-48 Work-line fields still missing

The frontend maps what the backend has and joins names from catalogues it already reads. Still missing on the list
row or detail: the crew and the line total on the list row (AN-58), `crewText` (AN-190), created by / completed by and
the finance records (AN-162), `fullSize` (AN-54), the fuel `value` (FIFO value, null for the Operator, AN-67), the
wage document number and piece amounts per line (AN-145). Other open field-work needs (AN-146 decimal head count and
the rest): details: see `cmp-fieldwork.md:155`.

- Owner decision: none named beyond the Q455 rule (values are backend figures).
- Source: `cmp-fieldwork.md:53` F13, `:73` F33, `:155`.

### BR-49 Journal import of old records

The frontend built the «köhnə qeyd» journal import (`POST /imports/work-entries {farmId, dryRun, rows}`, AN-201);
the backend imports only parties, employees, opening balances and opening stock. Add it, all or nothing like the other
imports.

- Owner decision: Q160 b (all or nothing).
- Source: `cmp-fieldwork.md:74` F34.

## 7. Materials and tara

### BR-50 Tara deposit, booked to the kassa

When tara is shipped to a party, a deposit amount is written; a return cannot take back more than the open deposit.
The owner adds: the deposit is real money and posts to the kassa (taken from or paid back to the buyer). The backend
has no deposit. Requested: a deposit amount on ship and return, the open deposit per party, the over-return refusal,
and the kassa entry.

- Owner decision: Q460 a; Müzakirə (`backend-w9.md:433`); Q543 (2026-11-30): the deposit stays in the frontend, the
  backend must accept it.
- What to add: `CreateTaraPartyMoveRequestDTO` (ship and return) takes `depositQepik` (integer > 0, optional) and
  `depositPersonId` (the person who takes / pays the cash, one with the kassa permission); the move and its kassa
  entry are written in one commit (ship: cash in, return: cash out, journal text «Tara depoziti — {TA-id} · {party}»);
  a return over the party's open deposit, or a kassa that cannot pay it, is refused with 422 and a rule code; the
  open deposit per party is readable. Today the frontend sends both keys and the backend refuses the whole move with
  422 (`contractDrift.ts:715-717`).
- Source: `cmp-fieldwork.md:86` M5; `recheck-2026-11-19.md:99`; `Backend Handoff.md:537`, `:539`.

### BR-51 Tara «onlarda qaldı» goes to Gəlir

Tara that stays with the party («qaldı») is booked as income, the party balance and the income record in one commit.
The backend kind enum notes it as not built (`tara-move-kind.enum.ts:2-4`). Add the kind.

- Owner decision: Q455 item 10; vault `3.07-materials.md:248`.
- Source: `cmp-fieldwork.md:85` M4; `recheck-2026-11-19.md:98`; `Backend Handoff.md:539`, `:549`.

### BR-52 Tara age and the «qayıtmır» signal

Per party, FIFO by batch: how many days the oldest open tara has been out, and an amber «qayıtmır» signal after the
farm's `cfgTaraDays` (default 30). Today balances are flat and the batches are value batches per farm, with no party
age and no setting.

- Owner decision: Q455 item 10; vault `3.07-materials.md:248`.
- Source: `cmp-fieldwork.md:87` M6; `recheck-2026-11-19.md:100`; `Backend Handoff.md:538`, `:541`.

### BR-53 Sale and tara in one document

The spec says «satış + tara bir sənəddə»: the tara lines of a sale are written with the sale. Today tara leaves by a
separate `POST /v1/tara-moves/sales`. Accept the tara lines with the sale.

- Owner decision: Q455 item 10; Q453 b; vault `3.07-materials.md:248`.
- Source: `cmp-fieldwork.md:91` M10; `cmp-finance.md:61` row 14, `:62` row 15; `recheck-2026-11-19.md:102`, `:105`.

### BR-54 Keep: no automatic «Qablaşdırma» expense for tara

No change. Tara that leaves with a sale writes no expense record; its value reaches maya by depreciation / residual
value (`tara-move.controller.ts:92-104`, `ShareTaraToMaya.ts:4-15`), and a tara loss or count shortfall is valued at
the residual (M11). The «Qablaşdırma» category stays for hand-written expenses (carton, labels); only the automatic
tara expense is gone, and the frontend removes its own.

- Owner decision: Q453 b; Z-07 b (`SUALLAR-2026-11-04.md:80-96`, `OWNER-QERARLAR-2.md:299`); Müzakirə
  (`backend-w9.md:427-428`).
- Source: `cmp-finance.md:62` row 15; `cmp-fieldwork.md:91` M10, `:92` M11; `recheck-2026-11-19.md:102-103`.

### BR-55 Tara reads and figures

Reads the frontend needs that the backend lacks (AN-90): the totals of the balance screen (`inFarmMilli`,
`outsideMilli`, `partyCount`; the frontend groups the flat rows but does not add them up); the places of a type; the
inter-farm net per farm pair with the return link (`returnMilli`, «Qaytar»); the receipt detail; journal text search
`q` and the party / type names; the counts on the tara type row (`inFarmMilli`, `outMilli`, `hasReceipts`).

- Owner rule 2026-11-30 («frontend logic first»): `GET /v1/tara-moves` accepts `q`, matching the party name, the tara type name and the note (Q546).
- Owner decision: Q455 note (all calculations in the backend).
- Source: `cmp-fieldwork.md:82` M1, `:88` M7, `:89` M8, `:95` M14, `:96` M15.

### BR-56 Materials figures and fields

- `hasBatches` on the stock row, so a never-received material is not listed (AN-276; owner Q399 a).
- The stock summary cards, value strip and unpriced counts (AN-78, AN-172).
- On batches: `place` (AN-277), the effective price after a late price, `lockedBy` (AN-88).
- On disposals: `origin`, `parcelName` and the unit price (AN-166).
- On the material catalogue: `category` (AN-79), `level`, the stock (AN-230, AN-235).
- On the stock line (`StockLineResponseDTO`): the material's own `category: 'INVENTORY' | 'AGROCHEMICAL' |
'SEEDLING'` (AGROCHEMICAL = `isPreparation`, SEEDLING = a `seedlingProductId`, else INVENTORY), so every role that
  reads the stock can filter by the «İnventar · Gübrə-dərman · Ting» cards without the catalogue read. Today the
  Operator reads the stock but not the catalogue (403), so its cards filter nothing (owner Q585 b, 2026-11-30). The
  frontend reads it (OA6, 2026-11-30); without it the catalogue join decides.
- One name for the retro flag: the purchase answer says `retro`, the tara move says `isRetro`.
- Other open materials needs: details: see `cmp-fieldwork.md:156`.

- Owner decision: Q399 a (stock list); the rest under the Q455 rule.
- Source: `cmp-fieldwork.md:99` M18, `:100` M19, `:102` M21, `:103` M22, `:104` M23, `:109` M28, `:113` M32, `:156`.

### BR-57 Stock transfer between farms (R-34)

The frontend built the transfer (TR-, requested by / handed over by, FIFO lines, the debt between farms; frontend path
`POST /stock-transfers`); the backend has no path and the batch source has no TRANSFER (AN-86). The vault marks it as
not built yet; build it.

- Owner decision: none beyond the vault spec (R-34, `3.07-materials.md:95-100`, `:148`, `:167`); «hamısı indi».
- Source: `cmp-fieldwork.md:111` M30.

## 8. Finance

### BR-58 Change the date of a money record

There is no endpoint that changes the business date of a money record (FC1). The vault says the old and the new date
are both checked in one `assertOpen` when it comes; R-52 covers a date change. Add it (AN-108).

- Owner decision: Q455 item 7.
- Source: `cmp-finance.md:60` row 13; vault `3.08-finance.md:190`; `Backend Handoff.md:232`.

### BR-59 Own-harvest storage lot (N8), close and reopen

The backend has purchase lots only (`LotSource.PURCHASE`) and no close / reopen. Z-04 a is about the sale season of
old produce, not lots; the own-harvest lot is in the spec. Requested: own-harvest lots, close and reopen (Sahib), the
remainder to Ziyan, and the expense `lotLinks` (AN-111).

- Owner decision: Q455 item 11; vault `3.08-finance.md:180`, `:186` (N8, R-40 .. R-45).
- Source: `cmp-finance.md:67` row 20; `recheck-2026-11-19.md:107`.
- Reopen answer (FF gate G-7, 2026-12-02): `writeOffRemoved` is true only when a live remainder row was removed. A
  remainder row the user already cancelled with the × (`POST /v1/finance/damage-entries/{id}/cancel`) is out of the
  journal, so the reopen answers false and the app says only «{docNo} yenidən açıldı» (prototype P:13888,
  P:12461-12464 `zyGone`; mock `src/mocks/handlers/finance.ts:7589-7594`).

### BR-60 Expense lines: object group and links

An expense line may carry an object group (AN-120, AN-170), links to shipments (N5 `gsLinks`, AN-112) and links to
lots (N8 `lotLinks`, AN-111). The backend has none of them (a 422 when sent).

- Owner decision: none beyond the vault spec (`3.08-finance.md:179`, `:180`).
- Source: `cmp-finance.md:57` row 10.

### BR-61 Shipments: list, figures and links

The backend has the card, close, reopen and reminder (Y-09). Still missing: the shipment list and its figures, and on
the card the N5 links, the tara lines and the lot lines (AN-112, AN-171).

- Owner decision: Y-09 (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:273`); vault `3.08-finance.md:179` (N5).
- Source: `cmp-finance.md:68` row 21; `recheck-2026-11-19.md:122`.

### BR-62 Summaries, «Bu gün» and kassa totals

The frontend may not add up money. Requested from the backend: «Bu gün» (`/balances/today`, AN-103), the balances
summary with aging and filters (AN-104), the finance and capex summaries (AN-94), inter-farm balances (AN-102), the
kassa total across farms (AN-117) and `hasOpening` per farm (AN-106).

- Owner rule 2026-11-30 («frontend logic first»): TRANSFER accepts `debt: boolean`; when true, an inter-farm receivable / payable is written in the same
  commit and is readable per farm pair (AN-102; owner Q51 a, Q554).
- Owner decision: Q455 note (all calculations in the backend).
- Source: `cmp-finance.md:49` row 2, `:63` row 16.

### BR-63 Finance lists: filters and names

The frontend sends only declared filters; it asks for the missing ones: events `q`, `group`, `state`, joined names,
the derived `paymentState` and `remaining` (AN-93), detail names (AN-95), cashbook `kind`, summary and void ids
(AN-105), cash-operation void id and counterparty (AN-119), sales list filters (AN-121), the receipt link (AN-169).

- Owner rule 2026-11-30 («frontend logic first»): `GET /v1/accounts/cashbook` accepts `kind` and returns the per-kind counts (AN-105, Q551); events carry
  `paymentState` (PAID / OWED / PARTIAL / SETTLED / RETRO / VOID) and `remainingQepik` with a filter (AN-93, Q558);
  `GET /v1/finance/events` accepts `q`, `channel`, `sort` and a category by name across farms (AN-93, AN-121, Q559).
- Owner decision: none named; the rows keep these as open API needs.
- Source: `cmp-finance.md:50` row 3, `:58` row 11, `:110-131`.

### BR-64 Maya: overview, filters, carry

- Maya overview farm × fruit (AN-123); explain filters by type, search and category, and grouping (AN-114, AN-124;
  vault `3.08-finance.md:64` `tip?, search?`); the archived-season list (AN-173).
- Deferred and carried-in cost per variety (AN-135): the Y-04 carry (R-07g) is not built
  (`AddNoHarvestDamage.ts:131`).
- Income summary farm totals (AN-100).

- Owner decision: Y-04 (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:268`); the rest under the Q455 rule.
- Source: `cmp-finance.md:81` row 34, `:83` row 36; `cmp-land.md:47` row 27; `recheck-2026-11-19.md:202`.

### BR-65 Other income («Xidmət / Digər gəlir»)

Events accept only `EXPENSE` and `CAPEX`; there is no other-income write (AN-97).

- Owner decision: none beyond the vault spec (`3.08-finance.md:87` «Digər mədaxil»).
- Source: `cmp-finance.md:84` row 37.

### BR-66 Ziyan: value later, MATERIAL category

The backend's damage entries are ahead of the frontend (season without harvest, tara losses). Still missing: setting
the value later (AN-110) and the manual category MATERIAL.

- Owner rule 2026-11-30 («frontend logic first»): the damage list accepts `q`; the summary returns the totals the cards and month rows show (AN-306, Q569).
- Owner decision: none named; the row keeps them as open API needs.
- Source: `cmp-finance.md:66` row 19.

### BR-67 Sale: beh and the shipment reminder at create

The sale write has no beh (advance, AN-99) and no shipment reminder at create; both are a 422 when sent.

- Owner rule 2026-11-30 («frontend logic first»): on the sale create `advance {amount, receivedById}` (a cash-in in the same commit, the rest stays a
  receivable) and `shipReminderDays`, as BR-73 for the purchase (Q563).
- Owner decision: none named; the row keeps them as open API needs.
- Source: `cmp-finance.md:61` row 14.

### BR-68 Cash count void

The frontend voids a count through `/cash-operations/{id}/cancel` with op `COUNT`; the backend has no void for counts.
Add `POST /v1/cash-counts/{id}/void {farmId, reason (≥ 3)}` (who / when kept, the kassa difference reversed in the
same commit); the frontend keeps the × on a count (Q552, 2026-11-30).

- Owner decision: none named.
- Source: `cmp-finance.md:56` row 9.

### BR-69 Monthly salary drafts (Y-02)

After a month ends a salary draft is prepared and a person confirms it; the start month is set once; `hiredOn` counts;
an unconfirmed salary does not reach the balance. Not built in the backend (no citation found).

- Owner decision: Y-02 (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:266`); «hamısı indi» (`SUALLAR-2026-11-04.md:387`).
- Source: `recheck-2026-11-19.md:50`, `:201`.

### BR-70 Keep: the salary cost date

No change. Salary is the cost of the worked month (the month's last day; today for a running month), with the early
month allowed with a reason.

- Owner decision: Q454 b; Z-02 a, Z-03 b (`SUALLAR-2026-11-04.md:41-55`).
- Source: `cmp-finance.md:71` row 24; `recheck-2026-11-19.md:108`; `salary-month.helper.ts:12`.

### BR-73 Beh on a credit («nisyə») material purchase

A credit purchase may carry a beh: part of the price is paid in cash at once, the rest stays as debt to the supplier
and is paid later. The frontend sends it in the purchase (`advance {amount, paidById}`, AN-83); the backend's
`CreatePurchaseRequestDTO` has no `advance` and refuses the whole purchase with 422. The owner keeps the beh in the
purchase form (Q548, 2026-11-30: «nisyə alışda da beh ola bilir … Backend bunu düzəltməlidir»).

- What to add: `advance {amount (qepik, > 0, < the purchase total), paidById}` on `CreatePurchaseRequestDTO` for
  `paymentMethod: CREDIT`; in one commit the purchase, a cash-out payment `ÖD` against it from the payer's kassa
  (R-53 kassa permission, R-01 overdraft refusal with its 422 code) and the supplier debt of the rest; the answer
  carries `advance {amount, paidById, docNo}`; the purchase preview takes `advanceAmount` and returns the remaining
  debt (BR-08).
- Owner decision: Q548 (2026-11-30). Was listed under «Rows not turned into requests» («the frontend hides the
  field»); that line is withdrawn.
- Source: AN-83 (`docs/API_NEEDS.md:97`); `PurchaseDrawer.tsx:104-110`; `cmp-fieldwork.md` M24.

### BR-74 System unit «dəst»

The prototype's material units are nine system rows; the backend seeds eight (`registry-seed.constant.ts:18-27`).
Seed a ninth system unit «dəst» (`systemKey: SET`, short name «dəst»), read-only like the others. The frontend shows
it by the key in az and en (OA9, 2026-11-30).

- Owner decision: rule of 2026-11-30 (Q496 re-decided).

### BR-75 Variety changed on this farm

A system variety whose ripening or storage months were changed on a farm shows «bağ üzrə dəyişdirilib» (Q229 a). The
backend keeps no base copy, so the frontend cannot tell. Add `overridesBase: boolean` on the variety row (or return
the base `ripening` / `storageMonths*` of a system variety).

- Owner decision: Q229 a; rule of 2026-11-30 (Q499 re-decided).

### BR-76 Party import: the prototype's row rules

The party import validates each row as the prototype does: name 2 .. 120 characters, the phone format, and a name that
exists under another party type is a row-level error (XƏTA, Z-17 b), not «skipped». Also (gate BG1b G-50): a name an
earlier line of the file holds is a row error «faylda təkrar ad», not skipped REPEATED (P:9487, Q610 default a); the
customer «Növ» refusal carries a stable code (AN-289) so the app shows it in its own words (P:9491).

- Owner decision: Z-17 b; rule of 2026-11-30 (Q542 re-decided); Q610 (open, default a).

### BR-77 Tara purchase: typed total and no money record

The tara «Alış» form takes a typed total («Cəm məbləğ»), and with the money toggle off or for the Menecer it writes no
money record (owner Q3). The backend wants `unitPrice ≥ 1` and always writes a CAPEX event. Accept `totalQepik` instead
of `unitPrice`, and `noMoneyRecord: true` (no CAPEX event, no kassa entry) (AN-301).

- Owner decision: Q3; rule of 2026-11-30 (Q544 re-decided).

### BR-78 Crew wage payment by category

The frontend pays a brigade by category (`PaymentDialog.tsx:52`, `:178`); the backend pays named wage events. Rows of
`/balances/wages` carry `categoryId`; a payment accepts `{categoryId, amount}` and the backend allocates it to the open
wage events oldest first, in one commit.

- Owner decision: rule of 2026-11-30 (Q556 re-decided); was under «Rows not turned into requests».

### BR-79 Split expense: the backend sums the lines

On a split expense the total comes from its lines. Make `amount` optional when lines are given (the backend sums them),
and give the expense preview (BR-08) the total, so the form shows it without a typed «Cəmi» (AN-303).

- Owner decision: rule of 2026-11-30 (Q561 re-decided).

### BR-80 Registry request items filed only in drafts

These were proposed in `docs/inventory/drafts/` and never filed:

- AN-284: «+ Yeni vahid» in the same write: `POST /v1/task-types` and `POST /v1/materials/catalog` accept a new unit
  inline (Q247 a, Q495).
- AN-286: party search from one letter: `GET /v1/parties?q=` accepts 1 character (today `minLength 2`) (Q508).
- AN-287: party note and address longer than 200 characters (owner rule 19.10, REGISTRY_SPEC 2.7) (Q509).
- AN-288: `partyName` as written on the opening balance rows (`OpeningBalanceResponseDTO` has only `partyId`; the app
  joins the farm's parties meanwhile, owner Q514 a) (gate BG1b G-52).
- AN-289: a stable `code` and field key on each import row error of the 422 `IM-rows` (parties, stock), next to the
  English `message`, so the app shows its own words (e.g. the customer «Növ») (gate BG1b G-52, G-50).

- Owner decision: rule of 2026-11-30.

## 9. Other

### BR-71 Users list fields

The users list needs the farm names, the per-farm cash summary, the user note (AN-261) and the link between a user and
an employee (AN-262) (AN-260).

- Owner rule 2026-11-30 («frontend logic first»): `POST` / `PATCH /v1/users` accept `note` (≤ 500 chars) and return it on the list and the detail; the
  frontend sends it (AN-261, Q353 a, Q519). The frontend sends it trimmed when it has text and `note: null` on a
  `PATCH` that empties a stored note, so `null` must clear it (OA11, 2026-11-30).
- Owner decision: none named; the row keeps them as open API needs.
- Source: `cmp-core.md:23` row 11, `:84-85`.

### BR-72 Global search

There is no global search read (AN-25).

- Owner decision: none named.
- Source: `cmp-core.md:82`.

### BR-90 Alerts: «Görüldü» per user

The «Xəbərdarlıqlar» rows have «Görüldü» / «Geri qaytar» and a «Görüldü olanlar» view (P:14765-14784). The owner chose a
per-user mark (Q632 a): one person's «seen» never hides a row from another. Please add a stable `seenKey` on each alert
row (the kind, the farm and its target, no figures, so «gecikib 31 gün» and «32 gün» are one key, P:14767), a `seen`
query on `GET /v1/alerts` and `/summary` (`false` default: the unseen rows and counts; `true`: the seen ones), and
`PUT /v1/alerts/seen {farmId, key, seen}` for the caller (frontend path). A mark whose alert is gone is dropped, so a
cause that comes back later is unseen again (P:14771).

- Owner decision: Q632 a (`docs/questions/bf.md`); was Z-12 «later» (`OWNER-QERARLAR-2.md:304`), rule of 2026-11-30.

### BR-91 Alerts: no FINANCE row without money read

A role without «Pul məbləğlərini görür» gets no alert of the FINANCE category at all, in the list and in every count of
`/summary` (P:14656: the prototype drops the whole row, not only its amount), and no money figure on the other rows
(the fuel loss value, P:14731; Q611 a).

- Owner decision: prototype rule (P:14656); Q611 a for the amounts.

### BR-92 Alerts: the farm's own below-norm window

`belowNormDays` absent: each farm counts its below-norm rows over its own `belowNormWindowDays` (BR-07), so «Bütün
bağlar» reads every farm by its own setting; today the default 7 applies. The Sahib sets the window from the alerts
screen or Tənzimləmələr (one key, P:10022, P:14764); the others see it.

- Owner decision: Q635 a.

### BR-93 Alerts: today's wage pay day

The prototype alert «BU GÜN işçi ödəniş günüdür ({names})» / «bu gün ödəniləcək: {sum} · {n} kateqoriya/briqada»
(P:14664, from today's wage rows P:9255-9265) has no code. Please add `wage_payday_today` (FINANCE, AMBER) with
`businessDate`, `count` (categories / brigades), `amountOpen` and the payee names (AN-326 `names`); the figures already
exist on `GET /v1/finance/payroll-today` (vault `3.13-alerts.md:208`).

- Owner decision: rule of 2026-11-30 (a prototype feature the backend lacks stays).

### BR-94 Alerts: storage lots

Three prototype alerts on own-harvest lots have no code (P:14716-14721): `lot_open_long` (open longer than the lot's
warning days: `ageDays`, `thresholdDays`, product, remainder `leftGram`, `place`), `lot_maya_incomplete` (costs on the
lot, no production cost yet: `amountOpen`), `lot_ready_to_close` (remainder 0, the lot still open). All FINANCE, AMBER,
with `lotId` and the lot's `docNo`.

- Owner decision: rule of 2026-11-30; lots BR-59.

### BR-95 Alerts: tara held too long

The prototype alert «{party} — tara {N} gündür kənarda» (P:14739-14750) has no code. Please add `tara_out_long` (STOCK,
AMBER) per party holding the farm's tara longer than `taraWarnDays`: `partyId`, `ageDays` of the oldest batch and the
lines «{qty} {type}» (AN-326 `names`); the age already exists on the tara balance (BR-52).

- Owner decision: rule of 2026-11-30; BR-52.

### BR-96 Materials catalogue import

`POST /v1/imports/materials` `{farmId, csv, dryRun}`, the party import's shape (`ImportResultDTO`, 422 `IM-format` /
`IM-rows`), the catalogue writers of one farm (403 `FORBIDDEN_SCOPE` otherwise). The template header is the owner's
file `Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi` (`sources/import-sablonlar/4-materiallar.csv`). Every row
is checked first, all broken rows under 422 `IM-rows` with their `column`: a name of 2 .. 120 characters (the form's),
a name an earlier line holds, a number cell («2,5» = 2.5) that is not a number or below 0, PHI whole days 0 .. 3650,
«Vahid» an active unit by its name or short (case and İ / I / ı folded; a system unit also by its az texts; empty =
the piece unit), «Doza vahidi» one of ml/100L, g/100L (q/100L), L/ha, kq/ha (kg/ha) or the enum key. The 422 also lists
`skipped` (the lines a held name skips), so a refused file still shows them unchanged. A name the farm holds (a base row
by its stored name or its shown az label) is skipped `EXISTS` and never filled; a write is all or nothing. PHI or a dose
above 0 makes a preparation; a dose without its unit is ML_PER_100L; 0 is no value. Mock:
`src/mocks/handlers/materialsCatalog.ts` `planMaterialImport`.

The «Bağ» column (FX5d, owner Q651 a, Q658 a): the import also accepts the «Bütün bağlar» export's last column (BR-97,
Q645 a), so that file imports back into one farm. When the header is the template + `Bağ`, each line's «Bağ» cell is
read as a farm name of the caller's organisation (case and İ / I / ı folded, the name key): the picked `farmId` or an
empty cell = the line is checked and written as above; another farm = the line is skipped unchecked with a new reason
`OTHER_FARM` in `skipped` (`{line, name, reason: 'OTHER_FARM'}`, in the 200 answer and in the 422's `skipped`); a name
no farm of the organisation has = a row error on `column: 'Bağ'` (all or nothing). Without the column the template is
read as today. `ImportResultDTO.skipped[].reason` gains `OTHER_FARM` (AN-333). The same for BR-99, BR-101 and BR-103.
Mock: `src/mocks/handlers/parties.ts` `farmScopedRecords`, used by the four catalogue planners. The backend reads the
names against the organisation's farms; the mock reads them against the caller's farms (`userFromRequest(request)?.farms`
in the four import routes), which is the same for every demo writer (the Sahib and the Menecer hold all farms): a writer
scoped to some farms of a multi-farm organisation is not reachable on the mock (gate FX5 G-10).

Audit (P:9562, as the party import AN-198): a write (`dryRun: false`) adds one audit line: the caller, module
«Reyestr», action `import`, the diff «{label} — CSV/paste: {created} yeni · {skipped} dəyişiksiz» where {label} is the
catalogue's name as the prototype writes it (`_impCfg[tab].lbl`, P:9413-9416), here «Materiallar». The prototype's
diff also counts «yeniləndi», «baza-keçildi» and «xəta»; under Q160 b a write fills nothing, takes a base row as held
and has no error row, so those are always 0 and left out (the frontend's proposal). A dry run and a refused write
(422) add none. The same line for BR-99, BR-101 and BR-103 with their label. The mock writes no audit (no audit route).

- Owner decision: Q250 a, Q160 b, Q542 b, Q637 a, Q640 a, Q651 a, Q658 a (`MORNING_QUESTIONS.md`,
  `docs/questions/bf.md`, `docs/questions/bf1x.md`, `docs/questions/fx5.md`).

### BR-97 Materials catalogue export

`GET /v1/materials/catalog/export?farmId=` answers `{fileName, content, rowCount}` like the party export (AN-199):
`agri-reyestr-materials-{YYYY-MM-DD}.csv`, BOM, every cell quoted, «;», CRLF; the import header + «Mənbə» («baza» /
«əlavə») + «Status» («aktiv» / «deaktiv»); values > 0 only; a base row only its name (the az label the screen shows)
and unit; formula-like cells guarded (AN-195). `farmId=all` («Bütün bağlar») gives each farm's own rows with a last
column «Bağ» (the farm's name), as BR-100, BR-102 and BR-104 (Q645 a; was «every farm of the caller, a name once»).
Every reader of the catalogue.

Audit (P:14321, as the party export AN-199): every answered export adds one audit line: the caller, module «Reyestr»,
action `ixrac`, the diff «— → {fileName} ({rowCount} sətir) — {label}», {label} the catalogue's prototype name
(P:9413-9416), here «Materiallar». The same line for BR-100, BR-102 and BR-104 with their label. The mock writes no
audit.

- Owner decision: Q250 a, Q131 b, Q640 a, Q645 a.

### BR-98 A credit record without a party: its debt, then its party once

A credit tara purchase may be written without a supplier (Q593 a, BR-77). Its Sərmayə record is in no party's FIFO, so
its whole debt stays on it: state OWED, `remaining` = the amount (the prototype and the old mock showed it «ödənilib»,
closed by nobody). Please add `PATCH /v1/finance/events/{id}/party` `{farmId, updatedAt, partyId}` and `partyFix:
boolean` on `GET /v1/finance/events/{id}`: true for a confirmed, typed-in OWED expense / capex with no party that no
live payment names (a salary names its employee: never). The write needs finance write (Sahib, Mühasib), the record's
farm (another farm 404), its `updatedAt` (409 `STALE_UPDATE`), the rule (422 `party-fix` once a party is set), its date
outside the lock (423 R-52), a live, active customer or supplier of the farm (422 `3.10.5-fk` on `partyId`); an archived
farm takes it (a settlement write, decision 6a). It answers the detail; from then on the record is an ordinary debt of
the party (its balance, FIFO, «Ödə», alerts). Mock: `src/mocks/handlers/finance.ts` (`takesParty`, the PATCH route, the
party-less state in `expenseRows`).

- Owner decision: Q631 a, Q639 a (`docs/questions/open-2026-11-23.md`, `docs/questions/bf.md`).

### BR-99 Worker categories catalogue import

`POST /v1/imports/worker-categories` `{farmId, csv, dryRun}`, the shape of BR-96 (`ImportResultDTO`, 422 `IM-format` /
`IM-rows` with `skipped`), the catalogue writers of one farm (Sahib, Menecer; 403 `FORBIDDEN_SCOPE` otherwise). The
template header is the owner's file `Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün`
(`sources/import-sablonlar/3-gunemuzd-kateqoriyalari.csv`). Every row is checked first, all broken rows under 422
`IM-rows` with their `column`: a name of 2 .. 120 characters (the form's), a name an earlier line holds, a name a live
person (employee) of the farm holds (one name space, rule 3.10.5-unique), «Kişi ₼/gün» required (rule 3.10.5-rate, the
form's rule) and a number («22,5» = 22.5 ₼) of 0.01 .. 1 000 000 ₼, «Qadın ₼/gün» empty or a number up to the same
limit (0 = no women's rate). A name a live category of the farm holds (on or off) is skipped `EXISTS` and never filled; a
write is all or nothing. A new row is `payType` DAILY, rates in qəpik, `paySchedule` null (the farm's general one).
Mock: `src/mocks/handlers/workerCategories.ts` `planWorkerImport`. Audit: the BR-96 import line (P:9562) with the label
«Günəmuzd kateqoriyaları» (P:9413): «Günəmuzd kateqoriyaları — CSV/paste: {created} yeni · {skipped} dəyişiksiz». The
import accepts the «Bağ» column of the «Bütün bağlar» export (BR-100) as BR-96 says (`OTHER_FARM`, Q651 a, Q658 a).

- Owner decision: Q250 a, Q160 b, Q542 b, Q641 a, Q650 a, Q651 a, Q658 a (`MORNING_QUESTIONS.md`,
  `docs/questions/bf1x.md`, `docs/questions/fx5.md`).

### BR-100 Worker categories catalogue export

`GET /v1/worker-categories/export?farmId=` answers `{fileName, content, rowCount}` like BR-97:
`agri-reyestr-workers-{YYYY-MM-DD}.csv`, BOM, every cell quoted, «;», CRLF; the import header + «Mənbə» («əlavə»: every
category is the farm's own) + «Status» («aktiv» / «deaktiv»); rates in manat with «.» decimals, values > 0 only, and
empty for a caller without money read (as the list leaves the rate keys out); formula-like cells guarded (AN-195).
`farmId=all` («Bütün bağlar») gives each farm's own rows with a last column «Bağ» (the farm's name), as the list shows
them. Every reader of the catalogue. Audit: the BR-97 export line (P:14321) with the label «Günəmuzd kateqoriyaları»:
«— → {fileName} ({rowCount} sətir) — Günəmuzd kateqoriyaları».

- Owner decision: Q250 a, Q131 b, Q645 a.

### BR-101 Varieties catalogue import

`POST /v1/imports/varieties` `{farmId, csv, dryRun}`, the shape of BR-96 (`ImportResultDTO`, 422 `IM-format` / `IM-rows`
with `skipped`), the catalogue writers of one farm (Sahib, Menecer; 403 `FORBIDDEN_SCOPE` otherwise). The template
header is the owner's file `Sort adı;Məhsul;Yetişmə;Saxlama` (`sources/import-sablonlar/5-sortlar.csv`). Every row is
checked first, all broken rows under 422 `IM-rows` with their `column`: a name of 2 .. 120 characters (the form's), the
same name and product on an earlier line, «Məhsul» required and naming a live, active product of the farm by its
stored name or shown label, any case (the `productId` rule of `CreateVarietyRequestDTO`, 3.10.5-fk), «Yetişmə» empty, a
season by its label («Yay» SUMMER, «Yay sonu» LATE_SUMMER, «Payız» AUTUMN) or a month name (İyun, İyul → SUMMER; Avqust
→ LATE_SUMMER; Sentyabr, Oktyabr, Noyabr → AUTUMN; this table is the frontend's proposal, not from a source, Q642),
«Saxlama» empty, «5» / «5 ay» (5-5) or «4-6» / «4-6 ay» (whole months up to 32 767, low <= high, rule 3.10.5-storage).
A sort the product holds (on or off; a base sort by its stored name, its shown label or its chip) is skipped `EXISTS`
and never filled; a write is all or nothing. A new row is a user sort of the farm with the colour a new sort gets
(BR-34). Mock: `src/mocks/handlers/varieties.ts` `planVarietyImport`. Audit: the BR-96 import line (P:9562) with the
label «Sortlar» (P:9415): «Sortlar — CSV/paste: {created} yeni · {skipped} dəyişiksiz». The import accepts the «Bağ»
column of the «Bütün bağlar» export (BR-102) as BR-96 says (`OTHER_FARM`, Q651 a, Q658 a).

- Owner decision: Q250 a, Q233 b, Q160 b, Q542 b, Q640 a, Q642 a, Q643 a, Q651 a, Q658 a (`MORNING_QUESTIONS.md`,
  `docs/questions/bf1x.md`, `docs/questions/fx5.md`).

### BR-102 Varieties catalogue export

`GET /v1/varieties/export?farmId=` answers `{fileName, content, rowCount}` like BR-97:
`agri-reyestr-varieties-{YYYY-MM-DD}.csv`, BOM, every cell quoted, «;», CRLF; the import header + «Mənbə» («baza» for a
base sort, «əlavə» for the farm's own) + «Status» («aktiv» / «deaktiv»), in the list order. A base sort carries the
farm's own ripening and storage; names and products by their shown labels; ripening as its label, storage «{min}-{max}»
(so the file reads back in, Q643 a); formula-like cells guarded (AN-195). No row for a sort seen only in plantings: a
planting picks a catalogue sort by id. `farmId=all` («Bütün bağlar») gives each farm's own rows with a last column
«Bağ» (the farm's name). Every reader of the catalogue. Audit: the BR-97 export line (P:14321) with the label
«Sortlar»: «— → {fileName} ({rowCount} sətir) — Sortlar».

- Owner decision: Q250 a, Q233 b, Q131 b, Q645 a.

### BR-103 Task types catalogue import

`POST /v1/imports/task-types` `{farmId, csv, dryRun}`, the shape of BR-96 (`ImportResultDTO`, 422 `IM-format` /
`IM-rows` with `skipped`), the catalogue writers of one farm (Sahib, Menecer; 403 `FORBIDDEN_SCOPE` otherwise). The
template header is the owner's file `Ad;Vahid;Norma (adambaşı/gün)` (`sources/import-sablonlar/6-emeliyyat-novleri.csv`).
Every row is checked first, all broken rows under 422 `IM-rows` with their `column`: a name of 2 .. 120 characters (the
form's), a name an earlier line holds (case and İ / I / ı folded), «Vahid» naming a live, active unit by its name or
short, any case (the `unitId` rule of `CreateTaskTypeRequestDTO`, 3.10.5-fk; the BR-96 unit rule), an empty «Vahid» the
«cərgə» (ROW) unit and the text «müşahidə (kəmiyyətsiz)» an observation task with no unit (Q644 a), «Norma (adambaşı/gün)»
empty or a number above 0 with «,» or «.» (Q236 a, the BR-29 rule), no norm on an observation task (as the BR-29
`PUT`). A task the farm holds (on or off; a base task by its stored name or its shown label) is skipped `EXISTS` and
never filled, its norm too (Q160 b); a write is all or nothing. A new row is a user task of the farm, `workGroup`
GENERAL, `needsMaterial` false, and its norm is written in the same transaction as that farm's hand norm (BR-29
`normMilli`). Mock: `src/mocks/handlers/taskTypes.ts` `planTaskImport`. Audit: the BR-96 import line (P:9562) with the
label «Əməliyyat növləri» (P:9416; the tab reads «Əməliyyatlar»): «Əməliyyat növləri — CSV/paste: {created} yeni ·
{skipped} dəyişiksiz». The import accepts the «Bağ» column of the «Bütün bağlar» export (BR-104) as BR-96 says
(`OTHER_FARM`, Q651 a, Q658 a).

- Owner decision: Q250 a, Q160 b, Q236 a, Q542 b, Q640 a, Q644 a, Q637 a as the precedent, Q651 a, Q658 a
  (`MORNING_QUESTIONS.md`, `docs/questions/bf1x.md`, `docs/questions/fx5.md`).

### BR-104 Task types catalogue export

`GET /v1/task-types/export?farmId=` answers `{fileName, content, rowCount}` like BR-97:
`agri-reyestr-tasks-{YYYY-MM-DD}.csv`, BOM, every cell quoted, «;», CRLF; the import header + «Mənbə» («baza» for a
base task, «əlavə» for the farm's own) + «Status» («aktiv» / «deaktiv»), in the list order, the locked rows too, no
legacy fertigation row (AN-143). A base task by its shown label; «Vahid» the unit's shown short, «müşahidə
(kəmiyyətsiz)» for an observation task (so the file reads back in, Q644 a); «Norma» the farm's own hand norm (BR-29),
«.» decimals, empty without one; formula-like cells guarded (AN-195). `farmId=all` («Bütün bağlar») gives each farm's
own rows and norm with a last column «Bağ» (the farm's name). Every reader of the catalogue. Audit: the BR-97 export
line (P:14321) with the label «Əməliyyat növləri»: «— → {fileName} ({rowCount} sətir) — Əməliyyat növləri».

- Owner decision: Q250 a, Q131 b, Q645 a.

### BR-105 Amount caps named in the contract

The backend caps a material purchase (`POST /v1/purchases`) and a tara purchase (`POST /v1/tara-moves/purchases`) at
SUMMED_AMOUNT_MAX (BE cbdaf899, 36549ef3) and holds a late price (`POST /v1/price-overrides`) to the line range with
422 `3.0.9-2` (BE f64ca209), per the BX1 read `docs/backend/main-2026-11/bx1-c-registry-land-finance.md:83`; openapi
names none of them on these routes. Write in each route's description and DTO: the status, `code`, `rule`,
`details.field` and the cap value (in qəpik) of the amount refusal, and the range `3.0.9-2` holds (what «line range»
is measured on), as the worker-category `rate` maximum is written (`api/openapi.json:35566`). Until then the purchase
and tara forms show the generic error instead of the owner's text, and the mock's `3.0.9-2` range is an assumption
(AN-331, `src/mocks/handlers/materials.ts` price-overrides).

- Owner decision: Q655 a.

### BR-106 Geometry amount and delete pending-salary refusals named in the contract

Two refusals exist only in the BX1 read of the backend code, not on their openapi routes:

- `PATCH /v1/parcels/{id}`: a change of `rowGroups`, `rowSpacingCm`, `treeSpacingCm`, `sectionLengthsCm` or
  `sectionGapCm` re-checks the contract's yearly sum, 422 `3.4.5-amount` with `details.field` = «the first geometry
  field» (BE 055e8ede, `parcel.service.ts:290-298`, `docs/backend/main-2026-11/bx1-c-registry-land-finance.md:79`);
  openapi names `3.4.5-amount` only on the tenure and the fee (`api/openapi.json:21995`, `:33906`, `:46717`).
- `DELETE /v1/employees/{id}`: a role that does not read salaries deleting an employee still owed a month, 403
  `FORBIDDEN_SCOPE` `3.10.5-pending-salary` (BE 1a5a53e9, `employee.service.ts`, bx1-c:84); the openapi delete
  (`api/openapi.json:6573`) names only 422 `3.10.5-balance`.

Write both in the route descriptions as the PATCH's `salary` field does (`api/openapi.json:36057`): status, `code`,
`rule`, `details.field`, and for the parcel which field is named. The edit wizard always sends all five size keys
(`src/features/land/parcelFields.ts:44-66`), so «the first sent» would always name `rowGroups` (the rows step) even when
the user changed the row spacing; please name the first CHANGED size field. Until then the app maps all five
(`src/features/land/wizardErrors.ts`) and the mock names the first one sent in the order above
(`src/mocks/tenure.ts` `geometryAmountViolation`); the mock's delete rule reads «owed a month» as a row of a pending
salary month without its record (`src/mocks/handlers/finance.ts` `isOwedSalary`) and «does not read salaries» as the
«Maaşı dəyişə bilər» toggle, as on the PATCH (AN-332).

- Owner decisions: Q656 a, Q657 a.

### BR-107 Dashboard «Olacaq pul» with the inter-farm debts

`GET /v1/dashboard/summary` `expected` = cash + receivable.total − payable.total leaves the inter-farm debts out
(DTO `dashboard-summary-response.dto.ts:13-14`, vault `3.14-dashboard.md:197` №7). The prototype nets them in
(P:8708: «Olacaq pul» = cash + alacaq − verəcək, each with its bağlararası part). Requested: the summary carries the
inter-farm receivable and payable of the scope (the AN-102 NET pairs summed by side, `farmId=all` included) and
`expected` adds them in; DS3 shows the same two figures on the debt cards (Q665 c). Until then the app shows
`expected` as given (AN-334).

- Owner decision: Q455 note (all calculations in the backend), Q665 c (DS3).
- Source: `docs/inventory/drafts/ds1-shell-hero.md` DS1-13.

### BR-108 Dashboard pay-day signal: today's wages

The strip's first signal (P:14372, F-B5) reads «BU GÜN işçi ödəniş günüdür — {first 3 names}[ +n]» / «{sum} · {n}
kateqoriya/briqada — «Bu gün» bölməsində «Ödə»». `GET /v1/finance/payroll-today` says per wage group whether one is due
today (`wages[].today`) but its `open` is everything due by today, and it carries no group name; the vault left F-B5
out of the strip (`3.14-dashboard.md:200` №10). The owner's rule 2026-11-30 (frontend logic first) keeps the signal.
Requested: `todayWages {total, groupCount, names[]}` (the wages due on the farm's today only, the crew groups, their
category names, `farmId=all` included) on `payroll-today` or on `GET /v1/dashboard/signals`. Until then the app shows
the card on a pay day with «—» for the sum and the count and no names (AN-335).

- Owner decision: rule 2026-11-30 (frontend logic first), Q455 note (all calculations in the backend).
- Source: `docs/inventory/drafts/ds2-signals.md` DS2-5.

### BR-109 Dashboard «İşçilərə borc»: the owed people / crews count

The prototype's S1 value is «{sum} · {n} nəfər/briqada» (P:14368, P:14373): n = the employee and crew balance rows
(party × farm) the farms owe. `GET /v1/dashboard/signals` `employeeDebt` gives `employeeCount` (salaried employees owed)
and `wageRowCount` (open wage work rows); neither is that count. Requested: `employeeDebt.partyCount`, the employees
and crew categories with a debt (per farm under `farmId=all`). Until then the app shows «{sum} · — nəfər/briqada»
(AN-336).

- Owner decision: Q660 b.
- Source: `docs/inventory/drafts/ds2-signals.md` DS2-6.

### BR-110 Dashboard debt cards with the inter-farm part

The prototype's «Borclar» cards (P:8736-8744) put «bağlararası — öz bizneslərin» under each card, add it into the card
value (B1 «Alacaq» = kənar + nisyə + bağlararası, B2 «Verəcək» = kənar + bağlararası) and split the bar between kənar
and bağlararası. `GET /v1/dashboard/summary` has no inter-farm part (DTO `dashboard-summary-response.dto.ts:47-50`,
vault `3.14-dashboard.md:197` №7). Requested, with BR-107: `receivable.interFarm` and `payable.interFarm` (the AN-102
NET pairs summed by side, `farmId=all` included) and the card totals with them, the kənar figures kept apart. Until
then the app (owner Q665 c) shows the backend's totals on the cards, reads the pending `/balances/summary`
`receivableInterFarm` / `payableInterFarm` (BR-62) for the lines and shows «—» when it does not answer (AN-337).

- Owner decision: Q665 c, Q455 note (all calculations in the backend).
- Source: `docs/inventory/drafts/ds3-debts-year-cards.md` DS3-5, DS3-7, DS3-9, DS3-11.

### BR-111 Dashboard «Sərmayə (capex)» with the initial investment

The prototype's I3 card (P:10961-10962, P:10973) is the capex records of every year plus «İlkin sərmayə» (summed over
the farms under «Bütün bağlar»), with the sub «ilkin {X} + qeydlər {Y}» when the initial investment is above 0.
`GET /v1/dashboard/summary` gives `capexAllYears` (the records) only; `GET /v1/farm-settings/initial-investment` is
closed to the Viewer (`rbac-matrix.ts:365`) and adding the two is a frontend formula. Requested: `initialInvestment`
(Σ under `all`) and `capexTotal` (= `capexAllYears` + `initialInvestment`) on the summary. Until then the app shows
`capexAllYears` with «birdəfəlik investisiya · bütün illər» (AN-338).

- Owner decision: Q455 note (all calculations in the backend); DS3 question on the interim (DS3-QB, default a, in
  the inventory).
- Source: `docs/inventory/drafts/ds3-debts-year-cards.md` DS3-19.

### BR-112 Dashboard «Ziyan — {il}»: the year's losses

The prototype's I4 card (P:10977-10980) shows the year's Ziyan value, «{n} qeyd[ · {t} ağac itki] · mənfəətə/mayaya
girmir», or «—» with «bu il qeyd yoxdur — ayrıca uçot». The dashboard has no such figure and
`GET /v1/finance/damage-journal` is a uuid-only page of rows (`openapi.json:15170`). Requested: `lossYear {count, value,
trees}` on `GET /v1/dashboard/summary` (tree losses of the year not moved + Ziyan records dated in the year, `farmId=all`
included). Until then the app shows «—» with «mənfəətə/mayaya girmir» (AN-339).

- Owner decision: rule 2026-11-30 (frontend logic first), Q455 note; DS3 question on the interim (DS3-QC, default a,
  in the inventory).
- Source: `docs/inventory/drafts/ds3-debts-year-cards.md` DS3-20.

### BR-113 Dashboard chart: the net to date and the month income passes expense

The owner's 05.11 «Gəlir və xərc · {il}» card (change file `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`
C:188-192, C:232-244) shows «İlin xalisi: ±X ₼» (the year's income minus expense through the current month, coloured by
sign) and a dashed mark with «{Ay}: gəlir xərci keçdi» at the first month whose cumulative income reaches the
cumulative expense after a month below it (January excluded). `GET /v1/dashboard/monthly-chart`
(`dashboard-chart-response.dto.ts`) has neither: `summary.profit` is the whole year (it differs once a confirmed record is
dated after the farm's day), and the crossing month would be a frontend comparison of two backend series. Requested on
the chart answer: `netToDate` (qəpik, int64) and `crossMonth` ('YYYY-MM' | null), `farmId=all` included. The app already
reads both as optional fields (`src/features/dashboard/schemas.ts`): until they come, the net shows «—» and no mark is
drawn (AN-340, AN-341). Measured on the local backend 2026-12-03 (`scripts/parity/ds/out/ds4-backend-seed.txt`): the
cumulative income 1 500 ₼ passes the expense 700 ₼ in 2026-09, the card shows no mark.

- Owner decision: rule 2026-11-30 (frontend logic first); the backend calculates everything (CLAUDE.md).
- Source: `docs/inventory/drafts/ds4-income-expense-chart.md` DS4-4, DS4-13.

### BR-114 Dashboard chart: the route's description says six months

`dashboard.controller.ts:52-55` and `openapi.json` (`/v1/dashboard/monthly-chart` summary «Income and expense, the last
six months (3.14)», description «Six calendar months up to the farm's current one … across a year's end») still describe
the old six-month chart, while the service returns the twelve months of the calendar year (`dashboard.service.ts:109-125`,
the DTO «January … December of the year»). Requested: the route text follows the DTO (docs only, no behaviour change).

- Owner decision: none needed (contract text).
- Source: `docs/inventory/drafts/ds4-income-expense-chart.md` «API needs».

### BR-115 Dashboard season yield: the total, the shares and one row per variety name

«Bu mövsüm yığım — fakt» (prototype P:397-417, P:8792-8809) shows the season's total in the head («120 kq», «19,61 t»),
each row's whole-percent share of it («· 46%», a small share «· 0%») and, under «Bütün bağlar», one row per variety name
over the farms (live: «Golden 8035 kq» summed over two farms while QA-SEZON alone has 7 500 kq). `GET
/v1/dashboard/season-yield` (`dashboard-season-yield-response.dto.ts`, `maya.repo.ts:102-121`) answers one row per farm
× season × variety id (variety ids are per farm), with no total and no share: the sum, the division and the merge would
be frontend arithmetic. Requested on the answer: `totalGram` (int64, the sum of the rows), each row's `sharePct` (whole
percent of the total, rounded) and, for several farms, rows merged by variety name (grams summed, most grams first;
ids of the merged rows kept). The app reads `totalGram` and `sharePct` as optional fields
(`src/features/dashboard/schemas.ts`): until they come the head and the share show «—», and the rows stay per farm ×
variety (AN-342, AN-343). Local backend 2026-12-03 (`scripts/parity/ds/out/ds5-backend-seed.txt`): Fuji 1 250 000 g
and Gala 55 500 g on «Demo Bağı», no total, no share.

- Owner decision: rule 2026-11-30 (frontend logic first); the backend calculates everything (CLAUDE.md).
- Source: `docs/inventory/drafts/ds5-harvest-recent.md` DS5-3, DS5-6, DS5-11.

### BR-116 Dashboard recent operations: the names as written

«Son əməliyyatlar» names each row's task and parcel («Budama», «Alma bağı · 1-ci kvartal»). `GET
/v1/dashboard/recent-operations` (`dashboard-recent-response.dto.ts`) carries only `taskTypeId` and `parcelId`, so the
app names them from the farm's task-type list and active parcels: a task type deleted since (R-25) or an archived
parcel is no longer listed and the row shows «—». Requested on each item, as the journal row has them (AN-325 for the
irrigation journal): `taskName` (the name the row was written with) and the parcel's label snapshot (`parcelNo` /
position and `productId` or the product name), so the row keeps its names.

- Owner decision: R-25 (records keep their names), rule 2026-11-30.
- Source: `docs/inventory/drafts/ds5-harvest-recent.md` DS5-23, DS5-24.

### BR-117 Dashboard season yield: the sort's name as written

«Bu mövsüm yığım — fakt» names each row by its sort. `GET /v1/dashboard/season-yield`
(`dashboard-season-yield-response.dto.ts`) carries only `varietyId`. A user sort that plantings hold is soft-deleted,
never blocked (owner Q230 b, AN-221; `variety.service.ts:165-190`); the list then leaves it out
(`catalogue.repo.ts:88-90`), there is no read by id, and `includeDeleted` is refused (422). A season's harvest of a sort
deleted since therefore shows «—». Requested on each item: `varietyName`, the name the harvest line was written with
(R-25, as AN-280 asks for the planting's `varietyName`). The app already shows it when sent (the live name first).

- Owner decision: Q230 b (soft delete), R-25 (records keep their names), rule 2026-11-30.
- Source: `docs/inventory/drafts/ds5-harvest-recent.md` DS5-9b (DS gate G-6).

### BR-118 Kassa «Təchizatçısız» line: the date of its last movement

Owner Q648 b (OD-g-6, BR-98 Kassa) puts the open party-less credit debt into «Verəcək — kənar» as one line
«Təchizatçısız — {Σ}» without «Ödə». The prototype row of that debt carries a date like every payable row
(P:2153 «son ödəniş {last}», P:8325 `lastIso` = the latest record date; owner Q646 a: «son hərəkət {date}»). The
summary key `payableNoParty` (OD-g-6) is a sum only, so the line shows «son hərəkət —». Requested on
`GET /v1/balances/summary`: `payableNoPartyLastDate` (`YYYY-MM-DD` | null), the newest business date of the scope's open
party-less OWED records; null when there are none.

- Owner decision: Q648 b, Q646 a, rule 2026-11-30 (frontend logic first).
- Source: `docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md` FF1-15 (FF gate G-1).

### BR-119 Audit journal: the unfiltered total of the reader's journal

The «Audit jurnalı» count reads «{n} / {hamısı} qeyd» (P:2858, P:17147): the rows that match the filters over every
row the reader may see. `GET /v1/audit` sends `meta.total` (filtered, capped at 10 000) only, so the app shows
«{n} / — qeyd». Requested on its `meta`: `totalAll`, the count of the reader's rows with no filter (its farms and
modules, 3.15.4 rule 7, W10 S3), capped like `total` (`totalAllCapped` when it stops at 10 000). The app reads
`totalAll` when present.

Amended 2026-12-06 (owner Q678 b, OA gate G-1): `totalAll` counts the rows of the same `farmId` scope, without the
other filters: with `farmId` sent, that orchard's rows only; without it («Bütün bağlar»), every orchard's.

- Owner decision: `docs/questions/lg.md` «sual olmayanlar» (the count stays), rule 2026-11-30 (frontend logic first).
- Source: `docs/inventory/drafts/lg1-audit-shell.md` LG1-24.

### BR-120 Audit journal: column sort

The «Audit jurnalı» table sorts by its heads «Kim», «Nə vaxt», «Modul», «Əməliyyat» (P:10172-10176): a click sorts the
whole filtered journal ascending, a second click descending (P:9025-9031), and then the page is cut. `GET /v1/audit`
always answers newest first (`audit.repo.ts:76`) and refuses an undeclared query key with 422
(`app.module.ts:122-123`), so on today's backend a head click shows the list error. Requested on `GET /v1/audit`:
`sort` = `occurredAt` | `actorName` | `sourceModule` | `operation` and `dir` = `asc` | `desc` (default `occurredAt`
`desc`), applied before the page cut, ties by `occurred_at DESC, id DESC`. `sourceModule` and `operation` sort by the
stored code (owner Q682 a; the prototype ordered by the Azerbaijani label). The app sends both keys today.

- Owner decision: `docs/questions/lg.md` «sual olmayanlar» (the sort stays), Q682 a, rule 2026-11-30.
- Source: `docs/inventory/drafts/lg2-audit-table.md` LG2-7.

### BR-121 Audit journal: the finance record kind

The prototype names a finance row by its record kind in «Modul»: Gəlir, Məsrəf, Sərmayə, Kassa & Balanslar, Maliyyə,
Maya, Ziyan (map §9, P:16317). The backend writes one `finance` code, and `fin_event_recorded` does not say the kind,
so every finance row reads «Maliyyə». Requested on each `finance` row of `GET /v1/audit`: the record kind (a sub-module
such as `finance:income`, or a `kind` field: income, expense, capital, cash, cost, damage).

- Owner decision: rule 2026-11-30 (frontend logic first).
- Source: `docs/inventory/drafts/lg2-audit-table.md` LG2-17.

### BR-122 Audit journal: names behind the ids in a change

The prototype's change line names what changed («ödəyən: Elçin Şəfa · kassa: Quba Bağı», map §5). The backend stores
raw ids in `diff` (live `parcel_created` `productId` uuid, `lg0-backend.txt` :18); a name looked up later is lost when
the record is renamed or deleted (R-25). Requested on each `GET /v1/audit` row: the display name of each id value as at
the write (a snapshot label per diff field). Until then the app shows the raw value (owner Q681 a).

- Owner decision: Q681 a, R-25, rule 2026-11-30.
- Source: `docs/inventory/drafts/lg2-audit-table.md` LG2-21 (and LG4-22).

### BR-123 Audit journal: search by the words the journal shows

The prototype finds a row by what the reader sees: the Azerbaijani module and operation words, the worded change and
the «DD.MM.YYYY» time (P:10129, vault 3.15.8 #3). The backend `q` reads codes only (actor name, module code, operation
code, diff JSON, role code; `audit_search_page`, repo :88-121): live `q=giriş` finds 0 rows, `q=login` 99
(`scripts/parity/lg/out/lg3-audit-filters-paging-backend.txt`). Requested: `q` that also matches the shown labels (az
and en) and the shown date, or a label → code list the frontend can expand into `q`. The 3-character minimum stays;
the app sends `q` only from three letters or digits in a row and shows a hint otherwise (owner Q676 a).

- Owner decision: Q676 a.
- Source: `docs/inventory/drafts/lg3-audit-filters-paging.md` LG3-2, AN-351.

### BR-124 Audit journal export file

The prototype's «İxrac» offers «Audit jurnalı» (P:14232) and downloads it as CSV (P:14252, P:14280-14282), then writes
its own journal row «Hesabat · ixrac · — → {file} ({n} sətir)» (P:14284). The backend has no export route for the
journal (map §11; live `GET /v1/exports?type=audit` 404, `scripts/parity/lg/out/lg4-audit-detail-export-backend.txt`).
Requested: `GET /v1/audit/export` (vault 3.15.3), or the shared export route, for the caller's journal in the page's
filter (`from`, `to`, `q`; the header orchard does not narrow it, Q678 a): CSV UTF-8 with a BOM, `;`, every cell quoted,
CRLF, header «Kim;Modul;Əməliyyat;Dəyişiklik;Nə vaxt», newest first, the words the journal shows, file
`agri-audit-{YYYY-MM-DD}.csv`; a count for the drawer's hint; rights READ_EXPORT on `audit` plus «Pul məbləğlərini
görür» (R-63, P:14231); its own row with `source_module` `report` and a named operation code (the mock uses
`audit_exported`) with the file name and the row count.

- Owner decision: Q131 b, Q678 a, lg.md «sual olmayanlar» (export = the current filter).
- Source: `docs/inventory/drafts/lg4-audit-detail-export.md` LG4-34 .. LG4-36, AN-174.

### BR-125 Audit journal: field words, units and kinds in a change

The prototype's detail shows each part of a change as ready text («14 000 ₼», «sayğac 0 h», P:10145-10168). The backend
stores raw field codes and values (live `rowSpacingCm` 400, `rowGroups` array, `status` «ACTIVE», `priority` «NORMAL»).
Requested: the field catalogue in the contract (per field: its words az / en, unit, kind: qəpik, cm, enum with its
words, list, date, id of what) or display values on each `GET /v1/audit` row. Until then the app words the fields it
knows and shows the rest as sent (owner Q681 a).

- Owner decision: Q681 a, rule 2026-11-30.
- Source: `docs/inventory/drafts/lg4-audit-detail-export.md` LG4-23, AN-352.

### BR-126 Agronomy: the open count without executed recommendations

The «Aqronomluq» head reads «Açıq: {N}» (P:2236): the recommendations still to be carried out, open or in work; an
executed one (its work entry done) and a closed one are out (P:11871). `GET /v1/agro-tasks` documents `meta.total` of
`status=OPEN` as this counter (agro-task-list-query.dto.ts:9), but an OPEN row whose work entry is already done counts
there too. Requested on the list's `meta`: `openCount`, the farm's open + in-work recommendations whatever the
`status` / `priority` filter (or the row `state` of BR-128 with a `state` filter). The app reads `openCount` when
present and the `status=OPEN` total until then.

- Owner decision: `docs/questions/ag.md` «sual olmayanlar» (prototype features stay), rule 2026-11-30.
- Source: `docs/inventory/drafts/ag1-agronomy-shell.md` AG1-16, AN-354.

### BR-127 Agronomy: due day and late recommendations

A recommendation carries a day it must be done by; one open or in work past it is late: the head shows «{N} gecikmiş»
(P:2236) and the card its late days (P:11831); a due of today is not late. `agro_tasks` has no due day. Requested:
`dueDate` (date, optional) on the create and the row, the row's `isLate` and `lateDays` from the farm's day (K-16), and
`meta.lateCount` on `GET /v1/agro-tasks`. Until then the app shows no pill and no late mark.

- Owner decision: `docs/questions/ag.md` «sual olmayanlar», Q686 a, rule 2026-11-30.
- Source: `docs/inventory/drafts/ag1-agronomy-shell.md` AG1-17, AG1-19, AN-355.

### BR-128 Agronomy: the state from the work entries

The prototype's card has four states: open, «iş qeydində» (a work entry made with «İş qeydinə çevir»), «icra olunub»
(that entry done) and closed («görülüb») (P:11829). The backend has `status` OPEN / DONE only. Requested: the work
entry's `recommendationId` (AN-75) and the row's derived `state` OPEN / IN_WORK / EXECUTED / DONE (cancelled entries
do not count) with the linked entries (`id`, `docNo`, `workDate`, `status`).

- Owner decision: `docs/questions/ag.md` «sual olmayanlar», Q537 a, rule 2026-11-30.
- Source: `docs/inventory/drafts/ag1-agronomy-shell.md` AG1-29, AN-356.

### BR-129 Agronomy: the structured recommendation and its number

The prototype's recommendation names its kvartal, target, materials with dose and unit, method (spray, fertigation, root),
due day and sorts, and carries a number «AQ-nnn», one series per organisation (P:3564-3591, P:11825-11827). The create
takes `text`, `priority` and `parcelId` only and refuses any other key (422 «property … should not exist», live
`ag0-backend.txt` :20); the vault gives no number (3.11.2). Requested: those fields on the create and the row, `text`
optional when the structured fields are given (Q689 a), and `docNo`. The app sends only the backend's keys until then.
Until BR-129 lands the app folds the structured parts (target, sorts, each preparation with dose and unit, method, due
day, then the note) into `text` as one line in the user's language, and holds the save when that line passes the 200 of
`AGRONOMY_LIMIT.textMax` (Q701 default, gate AG G-2).

- Owner decision: Q686 a, Q687 a, Q689 a, rule 2026-11-30; Q701 (default) for the folded text.
- Source: `docs/inventory/drafts/ag1-agronomy-shell.md` AG1-28, AN-357 (the field rules: AG4 / AG5 inventories).

### BR-130 Agronomy: the list over the caller's farms

«Bütün bağlar» shows every covered orchard's recommendations in one list (P:11821). `GET /v1/agro-tasks` requires
`farmId` (403 without, live :9). Requested: the list without `farmId` over the caller's farms (or `farmId=all`, BR-05),
in the same order, with the counts of BR-126 / BR-127 over all of them. Until then the app reads one list per orchard and
merges them.

- Owner decision: Q693 a.
- Source: `docs/inventory/drafts/ag1-agronomy-shell.md` AG1-24, AN-358.

### BR-131 Agronomy: the evaluation of an executed recommendation

An executed recommendation is evaluated «Təsirli oldu» or «Təkrar lazımdır» by the Owner or the Agronomist (P:11837,
P:11843-11845); «Təkrar» opens a new recommendation linked to it. The backend has no route. Requested:
`POST /v1/agro-tasks/{id}/evaluation` `{farmId, result: EFFECTIVE | REPEAT}`, the row's `evaluation {result, byName,
at, repeatDocNo}` and the right on the agronomy subject (Owner, Agronomist).

- Owner decision: Q690 a.
- Source: `docs/inventory/drafts/ag1-agronomy-shell.md` AG1-8, AN-359 (the action: AG6 inventory).

### BR-132 Agronomy: the fact of an executed recommendation

The card of an executed recommendation shows what its work entries used (P:2275, P:11840-11842): «Fakt: {Sİ-№}:
{material} {used} {unit}[ → {actual dose} {dose unit} ({±%})] + … · fərq səbəbi: … · doza səbəbi: …», or «material
sərfi yazılmayıb». The work entry holds the material lines, the dose check and the reasons; nothing links them to the
recommendation. Requested on the agro-task row (with BR-128's link): `fact[{workEntryId, docNo, materials[{name,
usedMilli, unit, actualDoseMilli, doseUnit, deviationPct}], diffReason, doseReason}]` for each COMPLETED / PARTIAL linked
entry. The figures are the backend's (the completion's dose check); the app only formats them.

- Owner decision: `docs/questions/ag.md` «sual olmayanlar», rule 2026-11-30.
- Source: `docs/inventory/drafts/ag2-agronomy-cards.md` AG2-28, AG2-29, AN-360.

### BR-133 Agronomy: the evaluation due days

An executed recommendation that is not evaluated asks for it after five days: «İcradan {N} gün keçib — nəticəni
qiymətləndirin» (P:2278, P:11838-11839), counted from the latest COMPLETED / PARTIAL linked entry's day to the farm's
day (K-16); under five days no line. Requested: `evaluationDueDays` on the row (0 = no line), with BR-128 and BR-131.

- Owner decision: Q690 a.
- Source: `docs/inventory/drafts/ag2-agronomy-cards.md` AG2-32, AG2-33, AN-361.

### BR-134 Agronomy: the list order

The page lists late recommendations first, then the other open / in-work ones, then executed and closed ones, each
group by the newest day (P:11848). `GET /v1/agro-tasks` orders by `status`, then `task_date` DESC
(agro-task.repo.ts:51-58), so an executed recommendation (still OPEN) sorts among the open ones. Requested: that order
(late, state rank, `taskDate` DESC, `createdAt` DESC, id DESC) with BR-127 and BR-128. The app sorts the merged list by
the same keys meanwhile (sort only).

- Owner decision: `docs/questions/ag.md` «sual olmayanlar».
- Source: `docs/inventory/drafts/ag2-agronomy-cards.md` AG2-42 .. AG2-44, AN-362.

### BR-135 Agronomy: the target list of the organisation

The recommendation form picks its target from a list: nine base targets («Alma meyvə qurdu» … «Alaq otu», P:11884-11886)
and the targets the organisation added with «Başqa (yaz)», one list for every orchard; a new target typed in «Başqa» is
added to it on save with its own journal row (P:11920-11927). The backend has no target catalogue and the create refuses
`target` (422, live `ag0-backend.txt` :20). Requested: `GET /v1/agro-targets` (`[{name}]`, base first, then the
additions; read by the agronomy readers), the addition on the create when `target` is not yet listed (a name once under
the catalogue name fold, `catalogue_name_key`, owner Q699 a) and its journal row. Until then the app offers «Başqa» only
on the real backend (the mock serves the list).

- Owner decision: Q686 a, Q699 a, rule 2026-11-30.
- Source: `docs/inventory/drafts/ag4-agronomy-new-fields.md` AG4-25, AN-364 (the addition on save: AG5 inventory).

### BR-136 Agronomy: the planted varieties of a parcel for the Agronomist

The recommendation form offers the kvartal's planted varieties («Sort — bir neçəsini seçmək olar…», P:3568,
P:11900-11907); a recommendation for some varieties only stores them (BR-129). AGRONOMIST has `NavModule.PLANTINGS` NONE
(`rbac-matrix.ts:274`), so `GET /v1/plantings` answers 403 and the Aqronom's form has no Sort field. Requested: the
list read of plantings for the Agronomist (view only, as `LandSubject.PARCEL_LIST`), or `varietyIds` on the parcel row.

- Owner decision: Q686 a; LND-27 (the Aqronom reads land fully, AN-178).
- Source: `docs/inventory/drafts/ag4-agronomy-new-fields.md` AG4-16, AG4-17, AN-365.

### BR-137 Agronomy: the create's checks and its journal rows

One recommendation names a preparation once (the form refuses a second row with the same one, P:11911-11915:
««{name}» iki dəfə seçilib — bir sətirdə saxlayın, dozanı orada yazın»). One save writes, newest first, the evaluation
row of a repeat (AG6), the «hədəf siyahısı» row of a new target (BR-135) and the «tövsiyə» row whose text names the
number, target, kvartal, preparations with dose and unit, method, due day and priority (P:11923-11926). The create
has no structured fields (BR-129) and its `agro_task_created` diff has `parcelId, text, priority, taskDate` only
(agro-task.service.ts:87-94, live `ag0-backend.txt` :33). Requested with BR-129: 422 `VALIDATION` `details
[{field: 'materials'}]` for a repeated `materialId`; the created diff with `docNo`, `target`, `materials` (name, dose,
unit), `method`, `dueDate`, `varietyIds`; the rows of one save in one transaction in that order.

- Owner decision: Q686 a, Q699 a, rule 2026-11-30.
- Source: `docs/inventory/drafts/ag5-agronomy-save-done.md` AG5-3, AG5-21, AG5-22, AN-366.

### BR-138 Agronomy: the repeat in one write and the evaluation journal rows

«Təkrar lazımdır» opens «Yeni tövsiyə» prefilled from the executed recommendation; its save writes the new one and
evaluates the old one «təkrar lazımdır → {new AQ}» (P:11845, P:11925-11926); İmtina writes nothing (P:11919).
«Təsirli oldu» writes the evaluation at once (P:11844). Each evaluation adds the journal row «nəticə · {AQ} · {target
or text} → {result}» (the repeat's: «→ təkrar lazımdır ({new AQ})»), newest first before the «hədəf siyahısı» and
«tövsiyə» rows of the same save. The backend has no evaluation (BR-131) and the create refuses any unknown key (422).
Requested with BR-131: `repeatOfId` on `POST /v1/agro-tasks`, which sets the old row's `evaluation {result: REPEAT,
byName, at, repeatDocNo}` in the same transaction and answers 409 when the old one is already evaluated or not
executed (nothing written); an `agro_task_evaluated` journal operation for both. The app sends `repeatOfId` to the mock
only until then.

- Owner decision: Q690 a, Q700 a, rule 2026-11-30.
- Source: `docs/inventory/drafts/ag6-agronomy-worklog-eval.md` AG6-19, AG6-28, AG6-30, AN-367.

### BR-139 Task norm: the largest value and the decimals

A task type's hand norm (BR-29 `normMilli`, the import's «Norma (adambaşı/gün)» of BR-103) has no upper bound and no
stated decimal rule: «99999999» is accepted and «1,2345» is stored 1.235 without a word (the app keeps three decimals,
`taskText.ts:17-23`; mock `taskTypes.ts:65-68` `int().positive()`). State the largest norm a person can do in a day
and the decimals the backend keeps, and refuse more with 422 on the norm write and as an `IM-rows` error of the import
(column «Norma (adambaşı/gün)»). The app's form and import then show the same bound; until then the frontend sets no
maximum of its own (it would be an invented number).

- Owner decision: none (a bound the backend states; rule 2026-11-30).
- Source: `docs/inventory/gates/bf1x-group.md:106` G-10; `docs/inventory/drafts/nt-gate-nits.md` NT-27; AN-368.

### BR-140 Machine types: the system names in the user's language

`GET /v1/machine-types` sends the 13 system types with English `name` («Tractor», «Trailer»; probe
`scripts/parity/tx/out/tx0-backend.txt:8`), while the prototype and every Azerbaijani screen show «Traktor», «Qoşqu»
(P:11102, P:11140). The app maps `systemKey` to its own label (`machineTypeName`, `registry.system.machineTypes.*`).
Either send `name` in the caller's language, or state in the contract that `systemKey` is the only label key of a system
type, so a new system key is never shown in English.

- Owner decision: none (a label rule; rule 2026-11-30).
- Source: `docs/inventory/drafts/tx1-machinery-shell.md` TX1-42; AN-369.

### BR-141 Machine list: the type and driver names on the item

`MachineListItemResponseDTO` (`machine-list-item-response.dto.ts:5-8`) carries `typeId` and `driverId` only; the row's
sub line «{növ} {model} · {bağ} · {sürücü}» (P:11102) then needs `/v1/machine-types` and `/v1/employees` per orchard
(two more reads each under «Bütün bağlar»; a role without the employees read names no driver). Add `typeName` (the
label of BR-140) and `driverName` to the list item and the detail.

- Owner decision: none (a read shape; rule 2026-11-30).
- Source: `docs/inventory/drafts/tx1-machinery-shell.md` TX1-49; AN-370.

### BR-142 Machine figures: the running-cost total

`MachineFiguresDTO` (`machine-figures.dto.ts:33-64`) carries `fuelValue`, `repairValue` and `otherValue` but no total; the
card shows one: the implement's «Xərclər» KPI «təmir + digər» (P:11226) and the «Cəmi» row of the «Xərclər» tab (P:11237).
The frontend does not add money (non-negotiable), so today both show «—» on the real backend. Add `runningValue` =
`fuelValue` + `repairValue` + `otherValue` (qəpik) to the figures of the list item and the detail.

- Owner decision: none (a read shape; rule 2026-11-30).
- Source: `docs/inventory/drafts/tx2-machinery-card.md` TX2-14, TX2-30; AN-371.

### BR-143 Machine work history: rows and sum per machine

The opened machine card's «İş tarixçəsi» lists the work entries that used the machine, as tractor or as implement, with a
sum line and period chips (P:11249, P:11258-11263). `GET /v1/work-entries` has `from` / `to` but no machine filter
(`work-entry-list-query.dto.ts:14-56`) and no machinery route serves the history, so on the real backend the tab shows «—».
Add `GET /v1/machines/{id}/work-entries?farmId&from&to&page&limit` (MACHINERY read right, `@FarmScoped(query)`, 404 for a
machine of another farm): the entries whose `machine_id` or `implement_id` is the machine, CANCELLED left out, newest
`work_date` first then the newest doc number, pages of 20. Row: `id, docNo, workDate, status, taskTypeId, taskName,
parcelId, parcelNo, productName, driverId, driverName, machineId, machineName, implementId, machineHoursMilli, fuelMilli`
(litres of the YN issues bound to the entry). `meta.sum` over every filtered row, not only the page: `doneCount`
(COMPLETED + PARTIAL), `hoursMilli` and `fuelMilli` of those, `pendingCount`. The fuel issue «İş qeydinə bağla» (TX8)
reads the same route.

- Owner decision: none (a read shape; rule 2026-11-30, front logic first).
- Source: `docs/inventory/drafts/tx3-machinery-history.md` TX3-1, TX3-7, TX3-8, TX3-12, TX3-23, TX3-24; AN-372.

### BR-144 Fuel tank open batches (FIFO split) on the tank read

The «Yanacaq» tank card lists the tank's open batches oldest first, «{litres} L × {price} ₼/L — {date}», the first four and
«+ daha {n} partiya» (P:2631-2637, P:11284, P:11290). The backend keeps them in the view `fuel_batch_balances` but no route
serves them (`routes.constant.ts:65-67`). Add to the `GET /v1/fuel-tanks` item (or as `GET /v1/fuel-tanks/{id}/batches`,
MACHINERY read right): `batches[] {businessDate, docNo, litresLeftMilli, unitPrice}` of the live batches (oldest first by
business day, written, id; at least the first four) and `batchCount`. `unitPrice` is the batch's qəpik a litre (its cost ÷
litres, half up).

- Owner decision: none (a read shape; rule 2026-11-30, front logic first).
- Source: `docs/inventory/drafts/tx6-fuel-layout.md` TX6-18; AN-373.

### BR-145 Fuel movement author

The fuel movement detail ends with «Yazan» «{who} · {when}» (P:11413-11416). `FuelMoveResponseDTO` has `createdAt` but no
author (`fuel-move-response.dto.ts:21-139`). Add `createdById` and `createdByName` (the signed-in writer, as the audit row
keeps it) to the list item and the detail.

- Owner decision: none (a read shape; rule 2026-11-30, front logic first).
- Source: `docs/inventory/drafts/tx6-fuel-layout.md` TX6-43; AN-374.

### BR-146 Fuel purchase preview

The fuel purchase modal shows «CƏM» (litres × price, two decimals) while typing and, for a cash purchase over the farm's
kassa, the red block «Kassada bu qədər nağd yoxdur — BLOKLANIB. Nisyə seçin və ya kassaya mədaxil edin.» with the save off
(P:3814-3818, P:11335, P:11345). The backend prices the purchase and checks the kassa only on save (`fuel-purchase.service.ts`
`priced`, `cash.lockAndCheck`; 409 `OVERDRAFT` / `HARD_CAP_RETRO`). Add `POST /v1/fuel-moves/purchases/preview` (MACHINERY
create right, nothing written) with the purchase's own keys `{farmId, tankId, businessDate, litresMilli, unitPrice,
payMethod, retro}` answering `amount` (F-3, half up; null without litres and price), the farm kassa balance and `overdraft`
(null, or `{kind: BALANCE | PAST_DATE, balance}` as the materials purchase preview of BR-08).

- Owner decision: none (the prototype's own control; rule 2026-11-30, front logic first).
- Source: `docs/inventory/drafts/tx7-fuel-tank-purchase.md` TX7-33, TX7-35; AN-375; extends BR-08 / AN-81.

### BR-147 Fuel count preview

The tank count modal shows «Fərq» (`{±diff} L`, red when short) as soon as the fact is typed (P:11386). The backend
tells the difference only inside the save's 422 R-12 (`details.differenceMilli`, `fuel-count.service.ts:66-72`). Add
`POST /v1/fuel-moves/counts/preview` (MACHINERY create right, nothing written) with `{farmId, tankId, countedMilli}`
answering `expectedMilli` (the tank now), `differenceMilli` (counted − expected) and, if cheap, the shortfall's FIFO
`lossValue` (the take the save would make), as the stocktake preview of BR-08 / AN-85.

- Owner decision: none (the prototype's own control; rule 2026-11-30, front logic first).
- Source: `docs/inventory/drafts/tx8-fuel-issue-count-return.md` TX8-26, TX8-29; AN-376; as BR-08 / AN-85.

### BR-148 Salary months on the employee due row

The «Verəcəyik — bu gün» row of a monthly employee names what is due: «2 ay maaş (Avq, Sen)», with « + 2 qeyd» when other
open records are due too, or «{n} qeyd» without a salary (P:9257, audit F-3). `GET /v1/finance/payroll-today`
`PayrollEmployeeDTO` (`payroll-today-response.dto.ts:48-76`) has the sum and the oldest day only. Add `months` (YYYY-MM of
the confirmed salaries `MW-` with something open and due by the farm's today, oldest first) and `otherCount` (its other
open records due, a driver's wage `MS-` among them).

- Owner decision: none (the prototype's own text; rule 2026-11-30, front logic first).
- Source: `docs/inventory/drafts/am1-kassa-pay-schedule.md` AM1-1 .. AM1-4; AN-377.

### BR-149 A crew's own pay period (the Kassa schedule chip)

The «Verəcək — kənar» crew row has a chip «həftəlik · C. · növbəti 04.12.2026»; a click cycles the crew's pay period
həftəlik → 2 həftəlik → aylıq, kept as the crew's own exception and removed when it equals the farm's general one, with the
audit row «S2d qrafik: {crew} → {label} (briqada istisnası | ümumi defolt)» (P:9238-9244, audit F-4). The backend has the
category's own schedule (every N days / weekdays, AN-254) and the farm's general period, nothing per crew. Add `PUT
/v1/worker-categories/{id}/pay-period {farmId, period: WEEKLY | BIWEEKLY | MONTHLY | null}` (the pay schedule right,
`writesPaySchedules`: Owner, else 403 rule `3.10.5-pay-schedule`; a day-paid category, else 422 with the same rule; no
`updatedAt`, last-write-wins; equal to the general period or null clears it; journalled as
`worker_category_pay_period_set` (BR-160), diff `payPeriod`; a later general-period change leaves a stored own period as
it is (Proposal); revised 2026-12-07, DOC2 review R-7, R-8), read it back as the crew's `payPeriod` on the BR-78 crew rows and as the wage group `schedule {period, weekday}`
of `/finance/payroll-today` (the crew its own group), and date the crew's wages with it (`wage_due_on_general` with the
crew's period). A category's own schedule still wins over it (P:7799).

- Owner decision: Q707 a (`docs/questions/am.md`).
- Source: `docs/inventory/drafts/am1-kassa-pay-schedule.md` AM1-7 .. AM1-15; AN-378; with BR-78, AN-254.

### BR-150 Void cash check before the save

The void dialog of money that came in (a received payment `ÖD-`, a `KS-` opening / cash in / transfer on the receiving
farm, a sale paid in cash) shows «Bu ödənişin pulu artıq xərclənib: {farm} kassasında qalıq {balance}, ödəniş isə
{amount} …» when it opens and keeps «Ləğv et» off (P:3994-4008, P:16278-16317, audit M-18; owner answer M-18 «blocks
before save, the kassa figure from a backend preview»). The backend refuses only on the save (`lockAndCheck`,
`cash-balance.service.ts:29-57`); no read answers it before. Add `GET /v1/payments/{id}/void-check?farmId`,
`GET /v1/cash-operations/{id}/void-check?farmId` and `GET /v1/finance/events/{id}/void-check?farmId` →
`{block: null | {code: OVERDRAFT | HARD_CAP_RETRO, farmId, balance, amount, day?, closing?}}`: the same
`farm_cash_shortfalls` walk the void's save runs (the receiving farm of a transfer), nothing written, the void's own roles,
404 and 403; an outflow answers `null`. Revised 2026-12-07 (DOC2 review R-9): the query `farmId` is the one the void's
body sends (the record's Kassa book); `balance` = the farm's cash now, before the void, as the cancel's 409
`details.balance`; the check answers the cash rule only (`block: null` for a record the void refuses for another reason).

- Owner decision: M-18 audit answer (`docs/OWNER_QUESTIONS_2026-11-03.md`); rule 2026-11-30, front logic first.
- Source: `docs/inventory/drafts/am2-void-block-maya-source.md` AM2-1 .. AM2-9; AN-379; extends AN-93.

### BR-151 The season of a Maya carry line

«Tam qeydə bax» on a Xərc-izahat carry line (`MayaSource` CARRY_IN / CARRY_OUT) opens the Maya view of the season the
cost came from or goes to (owner Q708 a, audit Y-8). `MayaShareResponseDTO` (`maya-response.dto.ts:159-177`) has no
document, id or season on those rows. Add `carrySeasonId` (uuid, null on every other source): the earlier season of a
CARRY_IN row, the later one of a CARRY_OUT row.

- Owner decision: Q708 a (`docs/questions/am.md`).
- Source: `docs/inventory/drafts/am2-void-block-maya-source.md` AM2-16; AN-380; with AN-124.

### BR-152 Names a finance record was written with

A record keeps the name it was written with (the paper-book rule, audit F-7): after a party, finance category, product or
sort is renamed, the Məsrəf, Sərmayə and Gəlir lists show today's name and «qeyddə köhnə ad: {old names}» (P:8184-8199,
P:8224, P:8228); the Kassa journal shows today's names only. The backend sends ids only (`fin-event-response.dto.ts:82,85,115,139`;
only a sale's typed `productName` :130 is stored as written), the app joins today's names itself
(`src/features/finance/schemas.ts:934-938`), and the backend keeps no name at write time on finance rows (rename history exists only as audit diffs). Keep the names a record is written with (party,
category, product, variety) and send `formerNames: string[]` on each `GET /v1/finance/events` row: the written names that
differ from today's, party first, then category / product / variety, without repeats; empty when none (a name renamed
back is equal again). The list `q` decides on its own whether an old name matches; exports keep their columns.
Revised 2026-12-07 (DOC2 review R-10): the sale `channelId` is legacy (null on every later row) and not asked; rows
written before the change: Proposal, today's names stored as the written ones at the migration.

- Owner decision: none (the prototype and the audit answer F-7 decide); rule 2026-11-30, front logic first.
- Source: `docs/inventory/drafts/am3-old-name.md` AM3-2 .. AM3-9; AN-381.

### BR-153 Spray without an agronomist recommendation

Completing a spraying work entry (a spraying task, not an observation) that no agronomist recommendation is linked to
shows an amber box «Bu dərmanlama aqronom tövsiyəsi olmadan aparılır. Səbəb yazın (məs. təcili sirayət, aqronom şifahi
dedi) — qeydə mane olmur.» with a reason field (trimmed ≥ 3), from the moment the dialog opens (P:14917, P:4857-4862,
P:15094-15103). It is a reason, never a block: with the reason the entry is written and keeps it (`agNoRec {reason}`),
and the entry detail shows it. The complete-preview answers `agronomy {kind: 'NO_RECOMMENDATION', recommendationNo: null,
missing: [], extra: []}` for such an entry (the same `agronomy` object the recommendation diff uses, AN-75); the complete
needs `agronomyReason` then (422 `agronomyReason` without it) and stores it on the entry's `agronomy`. A completion with
no material at all takes the no-material reason instead (owner Q38 b). Today the backend has no complete-preview (BR-08)
and no `agronomyReason`, so the box never shows on the real backend. Revised 2026-12-07 (DOC2 review R-11 .. R-14): a
spraying entry = not an observation and its task type `systemKey = 'SPRAYING'` (owner Q728 a, 2026-12-07; not
`workGroup = CHEMICAL`, which holds FERTILIZING too); amends AN-75: `NO_RECOMMENDATION` and `DIFF` both requested now;
ships with or after BR-128 (`DIFF` with BR-129); `agronomyReason` 3 .. 200; read back on `WorkEntryResponseDTO` (list
rows) and the detail.

- Owner decision: Q713 a (`docs/questions/av.md`; Q34's condition «with the agronomy module» is met).
- Source: `docs/inventory/drafts/av1-shell-fieldwork.md` FW-21; AN-382; with AN-75, BR-08.

### BR-154 Spray day and PHI days on the sale preview's PHI entries

A sale whose FIFO range falls on a harvest taken inside the PHI wait shows the amber «PHI POZULMUŞ YIĞIM» box; each
harvest entry reads «{docNo} · {date} · partiya {a} – {b} · {the harvest's PHI warning, first 80 characters}», the
warning being «PHI XƏBƏRDARLIĞI: «{material}» {spray date}-də bu {term} sahəsinə vurulub, gözləmə {n} gündür — təhlükəsiz
yığım {safe date}-dən başlayır. …» (P:15651, P:15047). The sale preview's `phi.entries[]` items carry `materialName` and
`safeFrom` only. Add `sprayedOn` (ISO date of the spray the flag came from) and `phiDays` (int, the preparation's PHI
days) to each item, from the harvest's stored PHI flag. Until then the app shows the short entry «{material}:
{safe date} tarixinə qədər». Revised 2026-12-07 (DOC2 review R-15): one entry per harvest; `materialName`, `sprayedOn`
(= the item's `appliedOn`) and `phiDays` come from the flag's head item, the first item whose `safeOn` equals the
flag's `safeOn` (`safeFrom`), as the prototype's latest-safe-day rule (P:15041-15047).

- Owner decision: Q715 a (`docs/questions/av.md`).
- Source: `docs/inventory/drafts/av2-finance-income-expense.md` D-16; AN-383; with AN-96.

### BR-155 Fuel-stock flag on the finance record detail

A fuel purchase (`POST /v1/fuel-moves/purchases`) writes its expense in the farm's Yanacaq category; that money is stock
in the tank and reaches the maya only when the fuel is used (R-46). The prototype's record detail says so in a
«Təsvir» line after «Status»: «Yanacaq anbarına mədaxil (YN) — maya SƏRF olunanda düşür (R-46)» (P:16057, the scope text
P:8217-8222), only for that expense, not for a hand-written Yanacaq expense. `GET /v1/finance/events/{id}` does not say
which one a record is. Add `fuelStock` (boolean): true for the expense a fuel purchase wrote. The app holds the text in
its locales; until the field lands the real backend shows no «Təsvir» line. Withdrawn 2026-12-07 (DOC2 review R-16):
the expense a fuel purchase writes already carries `sourceModule: "fuel"` (`fuel-purchase.service.ts:119`, on
`FinEventResponseDTO`); the app reads that instead (frontend follow-up); the backend only confirms the literal stays.

- Owner decision: none (prototype element, audit M-12).
- Source: `docs/inventory/drafts/av3-finance-records-maya.md` M-12; AN-384; with AN-95.

### BR-156 Audit operation filter by the action word

The owner wants the backend's operation filter on the audit screen (Q677 b). The journal shows an operation by its
action word («yaradıldı», «ləğv edildi»), the last part of the code (`parcel_created`, `cash_operation_voided`; 154 codes,
`scripts/parity/lg/out/lg2-be-operations.txt`), so the filter offers those words; two codes can share a word
(`created` / `planned` «yaradıldı», `voided` / `cancelled` «ləğv edildi», `done` / `completed`, `reissued` / `resent`,
`marked` / `flagged`). `GET /v1/audit` takes one exact code today (`audit-list-query.dto.ts:59-63` `@IsString`,
`audit.repo.ts:61-62` `a.operation = $`), so «yaradıldı» lists no row. Make `operation` repeatable (like `module`, at most
50, each at most 100 characters) and let each value match the whole code or its last part
(`a.operation = v OR a.operation LIKE '%\_' || v`, also in `audit_search_page`); the audit export takes the same key. Until
then the app sends the first word of the choice alone: the whole-code words (`login`, `logout`, `password_reset`,
`refresh_reuse_detected`) work, the others list nothing. Revised 2026-12-07 (DOC2 review R-17, R-18, R-28): 158 codes
(154 constants + the 4 auth literals); the bounds are new and for `operation` only; match with
`a.operation = v OR right(a.operation, length(v) + 1) = '_' || v` (no `LIKE`, so `_` / `%` in `v` are plain).

- Owner decision: Q677 b (`docs/questions/lg.md`).
- Source: `docs/inventory/drafts/oa1-audit.md` OA1-8; AN-385.

### BR-157 Dashboard payable counts the party-less debt

The owner wants the dashboard «Verəcək» to count the open party-less credit debt (a credit record written without a
party, BR-98 «partyFix», e.g. a tara purchase on credit, Q593 a), as Kassa «Verəcək — kənar» does (Q648 b, OD-g-6).
`GET /v1/dashboard/summary` builds `payable` from the parties' and the employees' balances and the wages
(`dashboard.service.ts:91-99`); the DTO defines `parties` as the parties above zero on `GET /v1/balances`
(`dashboard-summary-response.dto.ts:36-37`), so a debt without a party is in none of them. Keep `parties` as it is and
add `payable.noParty` (int64 ≥ 0): the scope's open party-less credit records (the same set `payableNoParty` of
`GET /v1/balances/summary` sums, BR-98); count it in `payable.total` (`parties + employees + wages + noParty`) and so in
`expected`. The prototype does the same: its «—» row is inside `_supp` (P:8703), so the card, its «kənar» line and
«Olacaq pul» (P:8708) move with it (live: Quba Bağı 94 559 → 94 568 ₼ after a 9 ₼ purchase). The app shows
`payable.total` as sent. Money rule (DOC2 review R-19): sent to a caller with money read, left out otherwise.

- Owner decision: Q674 b (`docs/questions/ff.md`).
- Source: `docs/inventory/drafts/oa2-kassa-dashboard.md` OA2-1 .. OA2-4; AN-386.

### BR-158 Party-less payable debt per orchard

In «Bütün bağlar» the owner wants one «Təchizatçısız» line per orchard, with the orchard name, as the party rows
(Q684 b; prototype P:8317 keys its rows by party | farm). `GET /v1/balances/summary` (AN-104, not built yet) gives the
debt as one Σ `payableNoParty` (BR-98). Add `payableNoPartyByFarm: [{ farmId, amount }]`: each orchard of the scope with
an open party-less credit debt (amount int64 > 0), in farm id order (as `cashByFarm`; DOC2 review R-20), their Σ =
`payableNoParty`; left out for a caller without money read (R-19). The app
takes the orchard name from the user's orchards, as for the party rows. Without the key the app keeps one Σ line.
Added 2026-12-06 (DOC2 Part Q, with BR-118): each item also carries `lastDate` (`YYYY-MM-DD`), BR-118's date for that
orchard alone (the prototype's per-row `lastIso`, P:8325); the app reads `lastDate` (OA5, 2026-12-06: optional /
nullable, «son hərəkət {date}» on the orchard line, «—» without it).

- Owner decision: Q684 b (`docs/questions/ff.md`).

### BR-159 Money switch and Finance level: one rule on role save

The owner's rule (Q611, 2026-12-06: «Maliyyə haqq-hesab üçündür»): a role with Finance «Baxır» or «Tam» sees money;
a role whose «Pul məbləğlərini görür» is off has Finance «Görmür». Today the backend has no separate money flag:
`seesMoney(principal)` is the Finance READ (`auth/models/rbac/money-visibility.helper.ts:15-17`), so the rule already
holds. It must keep holding once the per-farm role rows carry the money switch as its own toggle (BR-10, BR-10c; the
switch alone gives money to a role at Finance «Görmür», Q488 a, e.g. the Operator's driver pay, BR-20):

- `seesMoney` = the money toggle on OR Finance READ.
- A role write that sets Finance above NONE while the role's money toggle is off is refused: 422, rule
  `4.3-money-finance` (proposed id, next to `4.3-money` / `4.3-parent`, `users.constant.ts:34-36`), details
  `{ field, subject: 'finance', needs: 'SEE_MONEY' }`. The money toggle off while Finance is above NONE: the same 422.
  The app refuses both before sending (a toast) and shows the same text for the 422.
- Revised 2026-12-07 (DOC2 review R-21 .. R-23): «Finance» is the one `finance` cell (`NavModule.FINANCE`); the
  `finance:*` sub-subjects are Owner-only or have `finance` as parent (`grant-rules.ts:67-69,81-83`, rule `4.3-parent`).
  The rule holds per (role, farm) (BR-10a / BR-10c). The toggle-off refusal is a deliberate exception to «lowering is
  never refused» (the app hides the switch at Finance ≥ «Baxır»; the backend may follow its cut rule instead: say so).
- Finance lowered to NONE leaves the toggle as stored; after the migration below no stored «off» sits under Finance
  above NONE, so no toggle row is written by it (the mock's «verildi» row is not asked of the backend).
- Stored rows (migration of BR-10c) with Finance above NONE and the money toggle off are written as money on, one
  `role_permissions_changed` row per role and farm.
- Q611 a (the Finance tabs, Dashboard and Alerts showing «—» to a Finance reader without money, FF-X-5, OD-X-1 a) is
  dropped: no Finance reader is without money.

- Owner decision: Q611 (`MORNING_QUESTIONS.md` Q611 «Cavab:», owner 2026-12-06).
- Source: `docs/inventory/drafts/oa4-money-finance.md` OA4-1 .. OA4-9; AN-388.

### BR-160 Audit operation codes for every write the app makes

The owner wants every write of the app in the audit journal under its own operation code, and the codes the journal
needs requested (Q718 b, 2026-12-07). The backend journals most writes (`*_OPERATION` constants, 154 codes + 4 auth
literals), but some writes have no code: their route is still pending, or the route exists and writes no row. When
each route below is built, write one `audit_entries` row with the code named here (snake_case `<object>_<verb>`, the
last part one of the journal's action words, which BR-156 filters by), with the usual actor / farm / entity / diff,
and the reason where the action asks one.

New codes with their pending route:

- agronomy: `agro_task_evaluated` (POST /v1/agro-tasks/{id}/evaluation, BR-131).
- alerts: `alert_seen`, `alert_unseen` (PUT /v1/alerts/seen).
- field-work: `work_entry_imported` (POST /v1/imports/work-entries; one row per batch, as the other imports).
- finance: `storage_lot_recorded`, `storage_lot_closed`, `storage_lot_reopened` (BR-59); `write_off_recorded`
  (POST /v1/finance/write-offs, BR-41); `damage_value_set` (BR-66); `worker_category_pay_period_set` (BR-149);
  `cash_count_voided` (BR-68); `other_income_recorded` (POST /v1/finance/other-income; `fin_event_recorded` if it
  writes a fin event); `fin_event_date_changed`, `fin_event_party_changed` (PATCH .../business-date, .../party).
- land: `parcel_trellis_set` (POST /v1/parcels/{id}/trellis, BR-41).
- materials: `field_material_returned`, `field_material_write_off_recorded` (POST /v1/materials/field/{id}/return,
  /write-off); `stock_transfer_recorded` (POST /v1/stock-transfers).
- plantings: `harvest_window_set` (PUT /v1/farms/{farmId}/varieties/{varietyId}/harvest-window).
- registry: `material_imported`, `task_type_imported`, `variety_imported`, `worker_category_imported`
  (POST /v1/imports/{materials|task-types|varieties|worker-categories}); `role_permissions_copied` (POST /v1/roles/copy).
- report (R-20, source `report`): `damage_journal_exported`, `fin_events_exported`, `work_entries_exported`,
  `maya_exported`, `maya_breakdown_exported`, `audit_exported`, `stock_exported`, `spraying_exported`
  (GET /v1/exports?type=ziyan|fin|fw|maya|mayaiz|audit|anbar|cilame, BR-09).

Reuse, no new code: task type norm → `task_type_updated`; variety colour → `variety_updated` (BR-34); farm-level role
module / toggle → `role_permissions_changed`.

Existing route without a row: POST /v1/auth/forgot-password writes none (only `password_reset` on the reset). Decide
whether to journal an issued link as `password_reset_requested` in the account's organisation (never for an unknown
address, so nothing leaks).

The app adds the three new action words (`evaluated`, `unseen`, `copied`) when the codes exist; every other last part
is a word the journal already has.

Revised 2026-12-07 (DOC2 review R-24 .. R-28; the full table with route, item and `source_module` per code is DOC2
BR-160): 24 writes, 32 codes; 158 existing codes (154 constants + 4 auth literals). Each code's `source_module`
(Proposal): `agronomy`, `field-work`, `finance`, `land`, `materials`, `plantings`, `registry:<catalogue>`,
`registry:users` for the role copy, the alert's own module for `alert_seen` / `alert_unseen` (`PUT /v1/alerts/seen`
body `seen`, BR-90); the exports go under new `report:finance` (ziyan, fin, maya, mayaiz), `report:field-work` (fw,
cilame), `report:materials` (anbar) and `report:audit` (audit), each read with that module's cell, not under
`report` (which needs the attendance-days and land cells). Routes' items: BR-58 business date, BR-98 party, BR-57
stock transfer, BR-65 other income, BR-39 harvest window, BR-96 + BR-99 + BR-101 + BR-103 imports, BR-12 role copy,
BR-29 norm. `password_reset_requested` is optional, the backend's choice (entity = the user, empty diff).

- Owner decision: Q718 b with «backend-dən lazım olanları istəyək» (`docs/questions/oa.md`, 2026-12-07).
- Source: `docs/inventory/drafts/ob-audit-operations-research.md` §4b (each write with its frontend file:line).
- Done when: each write above, made on the real backend, lists one row under its code in GET /v1/audit, and
  `operation=<last part>` (BR-156) finds it.

### BR-161 Super Admin: the administrator's live session, one read

Today the live entry session is known only from the start answer and from the 409 `platform-session-active` of a second
start (`platform-session.service.ts:63-70`); no route reads it, so after a reload the panel cannot show the banner or
end the session (P:39-54, P:350-365). Add `GET /v1/platform/session` → `{ session: null }` or `{ session: { sessionId,
orgId, orgName, mode, reason, startedAt, expiresAt, maxExpiresAt } }` (`maxExpiresAt` = start + 120 min). Priority P1.

- Owner decision: Z-30.4 b; Handoff P-03.
- Source: `docs/backend/DOC3-2026-12.md` BR-161; backend `cdf45683` `platform/repos/platform-session.repo.ts:36`.

### BR-162 Super Admin: the customer app inside an entry session

`GET /v1/auth/me` answers 403 to the org-entry token (`auth.service.ts:294-300`) and extend / end need the platform
token, so the customer app cannot show the support banner or extend / end from inside (FMS P:7549-7571, FMS
P:8386-8391). Requested: `/v1/auth/me` with the entry token returns `platformSession { sessionId, mode, startedAt,
expiresAt, maxExpiresAt, platformAdminName }`, and extend / end accept the entry token for its own session (or the
backend states that the app holds both tokens). Priority P1.

- Owner decision: Z-30.2, Z-30.4 b; Handoff P-03, P-04.
- Source: `docs/backend/DOC3-2026-12.md` BR-162.

### BR-163 Super Admin: session history with its end state

The history exists only as imp_start / imp_extend / imp_end journal rows; an expiry writes none
(`platform-session.service.ts:129-134`). Add `GET /v1/platform/sessions?orgId=&page=&limit=`, row with `state:
LIVE|ENDED|EXPIRED`, `durationMinutes`, `extensionCount`, `orgName`, mode, reason, times, computed by the backend
(P:366-371, P:526 `imp_expire`). Priority P2.

- Owner decision: Z-30.4 b, Z-30.5 b.
- Source: `docs/backend/DOC3-2026-12.md` BR-163.

### BR-164 Super Admin: platform journal customer name, search, action groups

`GET /v1/platform/audit` rows carry `orgId` without a name (`platform-audit-log.repo.ts:37-45`); `action` takes one
value; no text search (`platform-audit-log-query.dto.ts:7-27`). Add `orgName` per row, `action` as a comma list (the
«Sessiyalar» group), `q` (2 .. 100 chars) over the organisation name and the reason (P:410-425, P:1039-1045). Priority
P2.

- Owner decision: Z-30.5 b.
- Source: `docs/backend/DOC3-2026-12.md` BR-164.

### BR-165 Super Admin: customers and platform journal exports, journalled

The platform journal has «No export yet (W11-4)» (`platform-audit.controller.ts:25`); no customers export. Add
`GET /v1/platform/exports?kind=organizations|platform-audit` with the list's filters, file and preview as BR-09, columns
P:1100 / P:1118 (without `Rol` and `Tip`; Q723 c: `Tarif` and `Bitmə` kept, `Aylıq AZN` dropped; «Sınaq» status per
Q724 a), and one platform journal row `export` per file (P-10). Priority P3.

- Owner decision: Handoff P-10; Q131 b (exports from the backend); Z-30.1 a (no role column); Q723 c (2026-12-07).
- Revised 2026-12-11 (DOC3 review L-8, L-9): the files use Asia/Baku, no `tz` on the request; a TRIAL row's
  `Ödənilib (tarixə qədər)` cell is the screen's `Sınaq: DD.MM.YYYY` (Proposal).
- Source: `docs/backend/DOC3-2026-12.md` BR-165.

### BR-166 Super Admin: every platform action in the platform journal

`CHK_platform_audit_action` allows only imp_start / imp_extend / imp_end / imp_change
(`1790394700000-AddPlatformAuditActionCheck.ts:13`); organisation create, invite re-send, status and farm limit go to the
organisation's journal only (`platform-organization.service.ts:147-166, :217-223, :303-309, :347-353`); platform
sign-in writes nothing (ADR-0016 P5 b). Requested (owner Q726 a, 2026-12-07): also write platform journal rows
`org_create`, `invite`, `status` (TRIAL transitions included, BR-168), `lic`, `note`, `export`, `login` (P:526, Handoff
`:580`), the organisation rows kept. Priority P2.

- Owner decision: Z-30.5 b; Q726 a (`docs/questions/sa.md`, 2026-12-07).
- Revised 2026-12-11 (DOC3 review L-1): a `lic` row's `operation` = the organisation journal operation
  (`organization_payment_recorded`, `organization_payment_voided`, the existing farm-limit operation); the app tells
  them apart by it.
- Source: `docs/backend/DOC3-2026-12.md` BR-166.

### BR-167 Super Admin: audited (A) entry and its reason in the customer's journal

Withdrawn 2026-12-17 (owner): «Profilə daxil ol» is silent only (mode B, no dialog, no reason); the app never starts
mode A. Kept for the record.

A mode-A start writes only the platform journal (`platform-session.service.ts:72-74`); the customer sees the changes but
not the entry or its reason, while the modal promises «müştəri bu səbəbi öz auditində görəcək» (P:454; FMS P:8390). On
an A start write one `audit_entries` row in the organisation, operation `platform_session_started`, actor PLATFORM with
the session id, `reason` = the session reason; B writes none. Priority P2.

- Owner decision: Z-30.2 («normal giriş müştəri auditində görünür»); Handoff P-04.
- Source: `docs/backend/DOC3-2026-12.md` BR-167.

### BR-168 Super Admin: status TRIAL; suspend / reactivate with a required reason

`PATCH …/{orgId}/status` takes `{ status }` only and journals no reason (`change-organization-status-request.dto.ts:5-10`,
`platform-organization.service.ts:303-309`). Add `reason` (trimmed 5 .. 500, 422 rule `platform-reason`), store it, put
it in the journal rows and return `statusReason`, `statusChangedAt` on the list and profile reads (P:486-491, P:721, FMS
P:127). Owner Q724 a (2026-12-07): a third status TRIAL (P:527): enum `organization-status.enum.ts:2-5` and type
`organization_status` (migration `1790183599917-AddOrganizationStatus.ts:13`) gain `TRIAL` (`ALTER TYPE … ADD VALUE`,
default stays ACTIVE); the sign-in / refresh / principal join (`auth/utils/active-organization.helper.ts:13-18`, today
`status = 'ACTIVE'`) admits TRIAL as ACTIVE; the trial's end (licence `expiresOn`, BR-170) gives only the BR-172 alert
(P:723), never a block. Transitions (Proposal, backend may change): ACTIVE <-> TRIAL <-> SUSPENDED and ACTIVE <->
SUSPENDED, all on the same PATCH with the reason. Audit: the existing `organization_status_changed` (diff old / new may
be TRIAL) plus platform `status` (BR-166). Priority P2.

- Owner decision: Handoff P-07 (reason ≥5); Q724 a (`docs/questions/sa.md`, 2026-12-07).
- Revised 2026-12-11 (DOC3 review L-4, L-5, L-10, L-11, L-13; Proposals): `trialUntil` rules `platform-trial-until`,
  `platform-trial-until-status`, `platform-trial-until-past`; `trialDaysLeft` beside `trialUntil`; a `trialUntil`
  diff part on every status write that changes it; 200 `{ id, status, statusReason, statusChangedAt, trialUntil }`; a
  TRIAL create requires `trialUntil`.
- Source: `docs/backend/DOC3-2026-12.md` BR-168.

### BR-169 Super Admin: farm limit change with a required reason

`PATCH …/{orgId}/farm-limit` takes `{ farmLimit }` only (`change-organization-farm-limit-request.dto.ts:5-12`). Add
`reason` as BR-168, journalled (P:481-484, P:784, licence history P:296-301). Merged into BR-170 (owner Q723 c,
2026-12-07). Priority P2.

- Owner decision: Handoff P-06 (reason ≥5); farm limit in the panel (`OWNER-QERARLAR.md:655`).
- Source: `docs/backend/DOC3-2026-12.md` BR-169.

### BR-170 Super Admin: licence terms (plan and dates)

Only `farm_limit` exists. Owner Q723 c and Q724 a (2026-12-07): one write `PUT …/{orgId}/licence { plan, farmLimit,
startsOn, expiresOn, reason }`, journal row `organization_licence_changed` with a diff per field; reads return the terms
and a backend `daysLeft`. No `trialUntil`: the trial is the status TRIAL (BR-168) and lasts until `expiresOn` (P:723
reads one `expiry` for both). No money (price list, `monthlyAmount`, the modal's preview) until the owner confirms the
prices. Priority P2.

- Owner decision: Q723 c, Q724 a (`docs/questions/sa.md`, 2026-12-07); `OWNER-QERARLAR.md:655` (licence key after MVP).
- Revised 2026-12-11 (DOC3 review L-2, L-3, L-6, L-7, L-12): journal diff `amount` / `reference` as
  `{ old: null, new }` on add and void, `paidUntil` before → after, entity = payment id; no organisation row (Q741 b,
  owner 2026-12-11: payments and voids only in the platform journal, never in the customer's `/v1/audit`); rule
  `platform-payment-reference`; second void 409 `STALE_UPDATE`; every licence «today» in Asia/Baku. (The plan-and-dates
  text above predates the 2026-12-10 payment-record rewrite; DOC3 BR-170 is current.)
- Source: `docs/backend/DOC3-2026-12.md` BR-170.

### BR-171 Super Admin: customers list search, filters, sort and row figures

`GET /v1/platform/organizations` takes page / limit only, newest first, with user counts, `lastLoginAt`, status
(`organization-summary-response.dto.ts:9-38`). Add `q`, `status` (ACTIVE | TRIAL | SUSPENDED, Q724 a), `attention`,
`crop`, `sort` (area, sales, lastActivity, expiry, name; no `monthly` under Q723 c), row `ownerName`, `ownerEmail`,
`region` (Q727 c), `crops`, `areaHa`, `salesAmount`, `activeFarmCount`, `farmLimit`, licence fields, `statusReason`,
`health`, `alerts`, and `statusCounts { all, active, trial, suspended, attention }` for the chips (P:161-199,
P:896-932, P:925). Priority P1.

- Owner decision: Handoff P-08, P-09; owner P3 (`OWNER-QERARLAR.md:521`); Q723 c, Q724 a, Q727 c (2026-12-07).
- Source: `docs/backend/DOC3-2026-12.md` BR-171.

### BR-172 Super Admin: alerts per customer

None today. Each customer carries `alerts [{ kind: SUSPENDED | LICENCE_EXPIRED | LICENCE_EXPIRING | TRIAL_EXPIRED |
TRIAL_EXPIRING | INACTIVE | FARM_LIMIT_REACHED, tone, days?, date?, reason? }]` and `GET /v1/platform/alerts?limit=8`
lists them across customers, red first (P:99-109, P:719-730, P:888-892). Thresholds 30 / 14 days. Expiry kinds from
the licence `expiresOn` (Q723 c): `TRIAL_*` when the status is TRIAL, `LICENCE_*` otherwise (P:723, Q724 a); the alert
is the whole effect, nothing is blocked or suspended on its own. Priority P2.

- Owner decision: Handoff P-08; Q723 c, Q724 a (2026-12-07).
- Source: `docs/backend/DOC3-2026-12.md` BR-172.

### BR-173 Super Admin: platform statistics by crop

None today. `GET /v1/platform/statistics`: customers by status (active, trial, suspended; Q724 a, P:880), farms,
limits, area, planted, harvest, sold, sales, ₼/kq, `byCrop` with a stable crop code per fruit group (P:517, P:594-599),
no revenue (Q723 c); the backend's own
module figures (P:81-158, P:864-887). Priority P2.

- Owner decision: owner P3 «indiki hamısı + gələcəkdə hamısı» (`OWNER-QERARLAR.md:521`); Handoff P-09; ADR-0016 §5.
- Source: `docs/backend/DOC3-2026-12.md` BR-173.

### BR-174 Super Admin: customer profile read

No single-organisation read; farms are readable only inside an entry session. Add `GET /v1/platform/organizations/{orgId}`:
status and reason, owner, phone / region (Q727), licence, counts, `lastActivityAt`, alerts, figures, `byCrop`, `farms
[{ id, name, location, archived, crops, parcelCount, areaHa }]` (P:202-303, P:944-990). Priority P1.

- Owner decision: Handoff P-09; owner P3.
- Source: `docs/backend/DOC3-2026-12.md` BR-174.

### BR-175 Super Admin: internal notes on a customer

None today. `GET` / `POST /v1/platform/organizations/{orgId}/notes` (text 3 .. 2000, `clientUuid`, author and time),
never visible to the organisation, platform journal row `note` (P:305-317, P:1106-1110). Priority P3.

- Owner decision: frontend logic first (owner 2026-11-30); Handoff `:578` `tenant_notes`.
- Source: `docs/backend/DOC3-2026-12.md` BR-175.

### BR-176 Super Admin: customer phone and region, and an edit

The organisation has only a name (`create-organization-request.dto.ts:14-51`). Owner Q727 c (2026-12-07): optional
`phone` (max 32) and `region` (max 100) on create and in `PATCH /v1/platform/organizations/{orgId}`, journalled
`organization_updated` (P:182, P:208, P:898); the app builds the create and «Linki yenilə» screens on the existing
routes. Priority P3.

- Owner decision: Q727 c (`docs/questions/sa.md`, 2026-12-07).
- Source: `docs/backend/DOC3-2026-12.md` BR-176.

### BR-177 Super Admin: suspended customer refusal after a correct password

A suspended organisation's member gets the generic 401 before the password check (`auth.service.ts:73-87`). Owner
Q725 a (2026-12-07; SUSPENDED only, a TRIAL member signs in, BR-168): after a correct password answer 403 `forbiddenScope`, rule `3.1-suspended`, `details.reason`, and
journal `login_refused_suspended` in the organisation; a refresh of an open session answers the same 403 (FMS
P:123-129, FMS P:8391). Same pattern as BR-04. Priority P2.

- Owner decision: Handoff P-07 (owner 2026-10-28); OQ-7 a (BR-04 precedent); Q725 a (`docs/questions/sa.md`, 2026-12-07).
- Source: `docs/backend/DOC3-2026-12.md` BR-177; AN-AU-2 (`docs/questions/auth-shell-au.md:313`).

### BR-178 Super Admin: platform sign-in that survives a reload

The platform login returns `{ accessToken, expiresIn }` with no refresh (`platform-auth.controller.ts:28`,
`platform-auth.service.ts:67-68`). Requested: a platform refresh cookie as BR-02 (path `/v1/platform/auth`, logout ends
the live entry session, P-03), or the backend states that the app signs the administrator out on every reload.
Priority P2.

- Owner decision: none (ADR-0016 §3 «no refresh» is an architect decision); BR-02 / Q444 a for the customer app.
- Source: `docs/backend/DOC3-2026-12.md` BR-178.

### BR-179 Gəlir head cost of sold = the sum of the varieties' costOfSold

The Gəlir head («Maya dəyəri», «Xalis marja») and the per-season variety table showed two costs for the same sold
weight (orchard × fruit average, Q54 a / Q71 a, against each variety's own maya; gate BG6 G-36 / G-48). Owner Q616 b:
the farm read `GET /v1/finance/income-summary` without `seasonId` (document 1 BR-64) answers `cost` = Σ of the season
reads' non-null `varieties[].costOfSold` over the viewed seasons of the scope (api/openapi.json:44569-44579), `margin`
= Σ their `revenue` − `cost`; a variety without `costOfSold` goes to `uncosted` (Q70 a). Per-kg lines unchanged. The
season read gains no total (owner §34 Q12 a, api/openapi.json:20009). Amends document 1 BR-64 (sent). Priority P2.

- Owner decision: Q616 b (`MORNING_QUESTIONS.md`, 2026-12-07).
- Source: `docs/backend/DOC2-2026-12.md` BR-179; mock `src/mocks/handlers/finance.ts:6456`; task_plan Phase OC2.

### BR-180 Custom role name: not a system role's name

`POST /v1/custom-roles` and `PATCH /v1/custom-roles/{id}` refuse only a live custom-role name of the organisation
(`users/services/role.service.ts:111-141`, `:161-176`). Owner Q589 a: also 422 `3.10.5-unique` for a name whose fold
equals a system role's name in az or en (Sahib / Owner, Mühasib / Accountant, Menecer / Manager, Aqronom / Agronomist,
Operator, Baxış / Viewer; prototype P:16591, `_nrmNm` P:7747). The 60-character limit already exists in the backend;
the app's form drops from 120 to 60 (Phase OC7). Priority P3.

- Owner decision: Q589 a (`MORNING_QUESTIONS.md`, 2026-12-07).
- Source: `docs/backend/DOC2-2026-12.md` BR-180; `src/features/registry/components/NewRoleDialog.tsx:9`.

### BR-185 Per-user permission override (per farm)

One optional permission row per (user, farm), the same shape as the role's farm row (document 1 BR-10a / BR-10c, the
money toggle included); on that farm the user's row replaces the role's row for every rights read (`/me`, guards, money
read). BR-159's constraint holds on it (`finance` > NONE needs money on, 422 `4.3-money-finance`). Reads carry
`farmOverrides` per user; `PUT` / `DELETE /v1/users/{id}/permissions?farmId=` (Sahib only). A `farmId=all` list answers
only the farms where the caller's effective row reads the module, and `meta.total` counts only those rows (UPR2 gate
G-9; added 2026-12-11). Priority P1, ships with or after BR-10a / BR-10c / BR-11 / BR-13.

- Owner decision: Q743 a, Q744 a (`MORNING_QUESTIONS.md`, 2026-12-10); Q742 b re-confirms BR-159 (backend OD-x-3).
- Source: `docs/backend/DOC2-2026-12.md` BR-185; frontend Phase UPR (`task_plan.md`).

### BR-186 Tenure split: none when there is no area

The land rollup (`ownedPercent` / `leasedPercent`, BR-39, AN-158) leaves both fields out when the active area of the
scope is 0 (an orchard with no parcel, «Bütün bağlar» over empty orchards). The prototype printed 0 % / 100 %
(P:10855), which claims a lease that does not exist; the KPI card then reads «—» without its bar. Priority P2, ships
with BR-39.

- Owner decision: frontend logic first (2026-11-30); seen in Phase LT (`findings.md`, 2026-12-20), fixed 2026-12-21.
- Source: `src/mocks/handlers/land.ts` `rollupOf`; `src/features/land/components/LandKpis.tsx`.

## Rows not turned into requests

These rows came up but are not requests yet: an owner answer or owner data is still needed, or the frontend can solve
them without the backend.

- Section re-target on a parcel edit (land row 15, AN-18): the spec re-targets, the backend blocks; the row asks the
  owner whether blocking is acceptable. No answer in the sources.
- Per-range variety / date / age on a planting (land row 22, AN-137): either the backend splits or the frontend posts
  one planting per group; needs the owner's word on atomicity.
- Agronomist recommendations as data and the agronomy reason on completion (land row 34, F15 `agronomyReason`,
  AN-75): Z-28, nothing changes until the owner brings the data (`recheck-2026-11-19.md:89`). The no-recommendation
  case is now BR-153 (Q713 a, 2026-12-05).
- Orchard name uniqueness (land row 32, Q435 open).
- Task group names (Y-14: two groups Adi / Dərman-gübrə; backend GENERAL / WATER / CHEMICAL; frontend GENERAL /
  IRRIGATION / SPRAY_FERT): with Z-25 b the irrigation group leaves Sahə işləri; no decision on the names.
- Attendance day writer / approver names (F24) and the batch `state` filter (M20): the frontend joins the names and
  filters `inStockMilli > 0` itself.
- `sort` on lists (core row 4, registry row 12, AN-7): the frontend stops sending it; creation order stays AN-7.
- Manager pay-schedule rights (registry row 24): covered by the per-farm toggles of BR-10.

## Index

| BR     | title                                           | owner decision                     |
| ------ | ----------------------------------------------- | ---------------------------------- |
| BR-01  | Rotate the committed secrets (priority)         | Q445 a                             |
| BR-02  | Refresh token in an httpOnly cookie             | Q444 a                             |
| BR-03  | Password-set page: confirm the contract         | Q457 a                             |
| BR-04  | Deactivated account refusal after the password  | OQ-7 a                             |
| BR-05  | `farmId=all` on every read                      | Q446 a, OQ-2 c, Q47 b              |
| BR-06  | Per-farm terminology in farm settings           | Q455-2, Q128, Q132 b               |
| BR-07  | Farm settings: wizard defaults                  | vault spec                         |
| BR-08  | Calculation previews for every form             | Q455-4, Q455 note, AN-96           |
| BR-09  | Exports, «Baxır» includes export, R-63          | Q455-7, Müzakirə 1f, Q132 b        |
| BR-10  | Role editor: per farm, editable, custom roles   | Q447, Q448, Q458 b, Müzakirə 1a-1d |
| BR-11  | A user's role is set per farm                   | Müzakirə 1b                        |
| BR-12  | New farm: default matrix, copy from a farm      | Müzakirə 1e, Q448                  |
| BR-13  | The caller's effective permissions              | Q455-5, Z-13                       |
| BR-14  | Default: Aqronom reads land and field work      | Z-24                               |
| BR-15  | Default: attendance reads                       | Z-23 b, Z-24, Q121 a               |
| BR-16  | Default: Menecer resolves a PHI harvest         | Q37 b, Q455-9                      |
| BR-17  | Default: Operator cancels a pending plan        | Q461 a                             |
| BR-18  | Default: Operator does not change the day rate  | Q456 b, Z-13                       |
| BR-19  | Default: Operator does not plan piece pay       | Q24                                |
| BR-20  | Operator sees the driver pay amount             | Q27 b                              |
| BR-21  | Units: one list for the organisation            | Z-19 b, Q455-6                     |
| BR-22  | Records keep their written name                 | Q450 a, Q276 b                     |
| BR-23  | Keep: name key and similar-name warning         | Q451 b, Z-18                       |
| BR-24  | Keep: system rows in English with `systemKey`   | Q449 a                             |
| BR-25  | Delete impact (B3) for catalogues and parties   | Q455-8, B3                         |
| BR-26  | Duplicate answer carries the existing row       | Q422 a, Q319 a                     |
| BR-27  | Landowner import                                | Q165 b                             |
| BR-28  | Customer import: «Növ» to `legalForm`           | Q167 a                             |
| BR-29  | Hand norm per farm, task-type figures           | vault spec                         |
| BR-30  | Registry row figures                            | Q455 note                          |
| BR-31  | FERTIGATION task type locked                    | Q239 a                             |
| BR-32  | One name space for staff and categories         | Q304 a, Q318 a                     |
| BR-33  | Product category rename                         | Q223 a                             |
| BR-34  | Varieties: cross-product name, ripening, colour | Q232 a, Q234 a                     |
| BR-35  | PRIORITY: kvartal with records is archived      | §46, Q455-1                        |
| BR-36  | PRIORITY: planting with records is archived     | §46, Q455-1, OQ-14 a               |
| BR-37  | Archive: reason required, who and when          | Q459 a                             |
| BR-38  | Pai (share lease): fee and pay schedule         | OQ-8 a, Q455-9                     |
| BR-39  | Land reads and figures not built                | Q394 b, Q455 note                  |
| BR-40  | Row group length left empty: derive it          | vault spec                         |
| BR-41  | Trellis step and the IN_FIELD stock state       | vault spec                         |
| BR-42  | Void a wrong loss with a reason                 | prototype (AN-38)                  |
| BR-43  | Work line keeps its task name                   | Q455-3, Q249 a, Q450 a             |
| BR-44  | Journal filters                                 | prototype (AN-50, AN-72, AN-150)   |
| BR-45  | Fertigation: hours, lake, fertiliser            | Z-25 b, Q455-12                    |
| BR-46  | «Suvarma & Göllər» as its own module            | Z-25 b, Y-01, Q455-12              |
| BR-47  | Attendance and the monthly tabel                | Q395 a, AN-60                      |
| BR-48  | Work-line fields still missing                  | Q455 note                          |
| BR-49  | Journal import of old records                   | Q160 b                             |
| BR-50  | Tara deposit, booked to the kassa               | Q460 a                             |
| BR-51  | Tara «qaldı» goes to Gəlir                      | Q455-10                            |
| BR-52  | Tara age and the «qayıtmır» signal              | Q455-10                            |
| BR-53  | Sale and tara in one document                   | Q455-10, Q453 b                    |
| BR-54  | Keep: no automatic tara expense                 | Q453 b, Z-07 b                     |
| BR-55  | Tara reads and figures                          | Q455 note                          |
| BR-56  | Materials figures and fields                    | Q399 a, Q455 note                  |
| BR-57  | Stock transfer between farms (R-34)             | vault spec                         |
| BR-58  | Change the date of a money record               | Q455-7                             |
| BR-59  | Own-harvest storage lot (N8)                    | Q455-11                            |
| BR-60  | Expense lines: object group and links           | vault spec                         |
| BR-61  | Shipments: list, figures, links                 | Y-09, vault spec                   |
| BR-62  | Summaries, «Bu gün», kassa totals               | Q455 note                          |
| BR-63  | Finance lists: filters and names                | open API needs                     |
| BR-64  | Maya: overview, filters, carry                  | Y-04, Q455 note                    |
| BR-65  | Other income                                    | vault spec                         |
| BR-66  | Ziyan: value later, MATERIAL category           | open API needs                     |
| BR-67  | Sale: beh and reminder at create                | open API needs                     |
| BR-68  | Cash count void                                 | none named                         |
| BR-69  | Monthly salary drafts                           | Y-02                               |
| BR-70  | Keep: the salary cost date                      | Q454 b, Z-02 a                     |
| BR-71  | Users list fields                               | open API needs                     |
| BR-72  | Global search                                   | none named                         |
| BR-73  | Beh on a credit material purchase               | Q548 (2026-11-30)                  |
| BR-74  | System unit «dəst»                              | Q496 (2026-11-30)                  |
| BR-75  | Variety changed on this farm                    | Q229 a, Q499                       |
| BR-76  | Party import: prototype row rules               | Z-17 b, Q542                       |
| BR-77  | Tara purchase: total, no money record           | Q3, Q544                           |
| BR-78  | Crew wage payment by category                   | Q556 (2026-11-30)                  |
| BR-79  | Split expense: backend sums the lines           | Q561 (2026-11-30)                  |
| BR-80  | Registry items filed only in drafts             | Q495, Q508, Q509                   |
| BR-90  | Alerts: «Görüldü» per user                      | Q632 a                             |
| BR-91  | Alerts: no FINANCE row without money read       | P:14656, Q611 a                    |
| BR-92  | Alerts: the farm's own below-norm window        | Q635 a                             |
| BR-93  | Alerts: today's wage pay day                    | rule of 2026-11-30                 |
| BR-94  | Alerts: storage lots                            | rule of 2026-11-30, BR-59          |
| BR-95  | Alerts: tara held too long                      | rule of 2026-11-30, BR-52          |
| BR-96  | Materials catalogue import                      | Q250 a, Q160 b, Q637 a, Q640 a     |
| BR-97  | Materials catalogue export                      | Q250 a, Q131 b, Q640 a, Q645 a     |
| BR-98  | Credit record without a party: party once       | Q631 a, Q639 a                     |
| BR-99  | Worker categories catalogue import              | Q250 a, Q160 b, Q641 a, Q650 a     |
| BR-100 | Worker categories catalogue export              | Q250 a, Q131 b, Q645 a             |
| BR-101 | Varieties catalogue import                      | Q250 a, Q233 b, Q160 b, Q642 a     |
| BR-102 | Varieties catalogue export                      | Q250 a, Q233 b, Q131 b, Q645 a     |
| BR-103 | Task types catalogue import                     | Q250 a, Q160 b, Q236 a, Q644 a     |
| BR-104 | Task types catalogue export                     | Q250 a, Q131 b, Q645 a             |
| BR-105 | Amount caps named in the contract               | Q655 a                             |
| BR-106 | Geometry amount and delete salary refusals      | Q656 a, Q657 a                     |
| BR-107 | Dashboard «Olacaq pul» with inter-farm          | Q455 note, Q665 c                  |
| BR-108 | Dashboard pay-day signal: today's wages         | rule 2026-11-30, Q455 note         |
| BR-109 | Dashboard «İşçilərə borc» people / crews count  | Q660 b                             |
| BR-110 | Dashboard debt cards with the inter-farm part   | Q665 c, Q455 note                  |
| BR-111 | Dashboard «Sərmayə» with the initial investment | Q455 note, DS3 question            |
| BR-112 | Dashboard «Ziyan — {il}» the year's losses      | rule 2026-11-30, Q455 note         |
| BR-113 | Dashboard chart net to date and cross month     | rule 2026-11-30                    |
| BR-114 | Dashboard chart route text says six months      | none (contract text)               |
| BR-115 | Dashboard season yield total, shares, name rows | rule 2026-11-30                    |
| BR-116 | Dashboard recent operations names as written    | R-25, rule 2026-11-30              |
| BR-117 | Dashboard season yield sort name as written     | Q230 b, R-25, rule 2026-11-30      |
| BR-118 | Kassa «Təchizatçısız» line last movement date   | Q648 b, Q646 a, rule 2026-11-30    |
| BR-119 | Audit journal unfiltered total                  | lg.md decision, rule 2026-11-30    |
| BR-120 | Audit journal column sort                       | lg.md decision, Q682 a             |
| BR-121 | Audit journal finance record kind               | rule 2026-11-30                    |
| BR-122 | Audit journal names behind ids in a change      | Q681 a, R-25, rule 2026-11-30      |
| BR-123 | Audit journal search by the shown words         | Q676 a                             |
| BR-124 | Audit journal export file                       | Q131 b, Q678 a, lg.md decision     |
| BR-125 | Audit journal field words, units and kinds      | Q681 a, rule 2026-11-30            |
| BR-126 | Agronomy open count without executed ones       | ag.md decisions, rule 2026-11-30   |
| BR-127 | Agronomy due day and late recommendations       | Q686 a, rule 2026-11-30            |
| BR-128 | Agronomy state from the work entries            | Q537 a, rule 2026-11-30            |
| BR-129 | Agronomy structured recommendation, number      | Q686 a, Q687 a, Q689 a             |
| BR-130 | Agronomy list over the caller's farms           | Q693 a                             |
| BR-131 | Agronomy evaluation of an executed one          | Q690 a                             |
| BR-132 | Agronomy fact of an executed recommendation     | ag.md decisions, rule 2026-11-30   |
| BR-133 | Agronomy evaluation due days                    | Q690 a                             |
| BR-134 | Agronomy list order (late, state, day)          | ag.md decisions                    |
| BR-135 | Agronomy target list of the organisation        | Q686 a, Q699 a, rule 2026-11-30    |
| BR-136 | Agronomy planted varieties for the Agronomist   | Q686 a, LND-27                     |
| BR-137 | Agronomy create checks and journal rows         | Q686 a, Q699 a                     |
| BR-138 | Agronomy repeat in one write, evaluation rows   | Q690 a, Q700 a                     |
| BR-139 | Task norm largest value and decimals            | none (backend bound)               |
| BR-140 | Machine types system names in the user language | none (label rule)                  |
| BR-141 | Machine list type and driver names on the item  | none (read shape)                  |
| BR-142 | Machine figures running-cost total              | none (read shape)                  |
| BR-143 | Machine work history rows and sum per machine   | none (read shape)                  |
| BR-144 | Fuel tank open batches on the tank read         | none (read shape)                  |
| BR-145 | Fuel movement author                            | none (read shape)                  |
| BR-146 | Fuel purchase preview                           | none (prototype control)           |
| BR-147 | Fuel count preview                              | none (prototype control)           |
| BR-148 | Salary months on the employee due row           | none (prototype text)              |
| BR-149 | Crew pay period (Kassa schedule chip)           | Q707 a                             |
| BR-150 | Void cash check before the save                 | M-18 audit answer                  |
| BR-151 | Season of a Maya carry line                     | Q708 a                             |
| BR-152 | Names a finance record was written with         | F-7 audit answer                   |
| BR-153 | Spray without an agronomist recommendation      | Q713 a                             |
| BR-154 | Spray day and PHI days on sale PHI entries      | Q715 a                             |
| BR-155 | Fuel-stock flag on the finance record detail    | none (prototype element)           |
| BR-156 | Audit operation filter by the action word       | Q677 b                             |
| BR-157 | Dashboard payable counts the party-less debt    | Q674 b                             |
| BR-158 | Party-less payable debt per orchard             | Q684 b                             |
| BR-159 | Money switch and Finance level: one save rule   | Q611 (owner rule 2026-12-06)       |
| BR-160 | Audit operation codes for every app write       | Q718 b (2026-12-07)                |
| BR-161 | Super Admin: live session read                  | Z-30.4 b, P-03                     |
| BR-162 | Super Admin: customer app in an entry session   | Z-30.2, Z-30.4 b, P-03, P-04       |
| BR-163 | Super Admin: session history with end state     | Z-30.4 b, Z-30.5 b                 |
| BR-164 | Super Admin: platform journal name, search      | Z-30.5 b                           |
| BR-165 | Super Admin: customers / journal exports        | P-10, Q131 b, Z-30.1 a             |
| BR-166 | Super Admin: every platform action journalled   | Z-30.5 b, Q726 a                   |
| BR-167 | Super Admin: A entry and reason in org journal  | Z-30.2, P-04                       |
| BR-168 | Super Admin: status TRIAL; suspend with reason  | P-07, Q724 a                       |
| BR-169 | Super Admin: farm limit with a required reason  | P-06, Q723 c                       |
| BR-170 | Super Admin: licence terms                      | Q723 c, Q724 a                     |
| BR-171 | Super Admin: customers list search and figures  | P-08, P-09, owner P3, Q724 a       |
| BR-172 | Super Admin: alerts per customer                | P-08, Q723 c, Q724 a               |
| BR-173 | Super Admin: platform statistics by crop        | owner P3, P-09, Q723 c             |
| BR-174 | Super Admin: customer profile read              | P-09, owner P3                     |
| BR-175 | Super Admin: internal notes                     | frontend logic first (2026-11-30)  |
| BR-176 | Super Admin: customer phone and region          | Q727 c                             |
| BR-177 | Super Admin: suspended refusal after password   | P-07, OQ-7 a, Q725 a               |
| BR-178 | Super Admin: platform sign-in across reloads    | none (architect choice)            |
| BR-179 | Income head cost of sold = Σ sort costOfSold    | Q616 b (2026-12-07)                |
| BR-180 | Custom role name: not a system role's name      | Q589 a (2026-12-07)                |
| BR-185 | Per-user permission override (per farm)         | Q743 a, Q744 a (2026-12-10)        |
| BR-186 | Tenure split: none when there is no area        | frontend logic first (2026-11-30)  |
