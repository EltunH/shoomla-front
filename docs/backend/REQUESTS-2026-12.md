# Shoomla: frontend requests to the backend (December 2026)

- **Purpose:** every change the frontend still needs from the backend, in one list, ordered by priority. Earlier
  documents are not needed to read it.
- **Reviewed:** backend `main` at `cdf4568`, against frontend branch `feat/finance-17i` (review of 2026-11-30).
- **Numbering:** the BR numbers are the same as in the earlier document (`BACKEND_REQUESTS.md`, BR-01 .. BR-80), so
  old references still hold. A letter (BR-10a) marks one part of a request. NEW-n is a point the earlier document did not have.
- **Evidence:** backend paths are files of `cdf4568` (`file.ts:line`). Field names are the names in your `openapi.json`.
- **How to answer:** fill in the reply table at the end: `done` / `will do by <date>` / `will not: <reason>`.
- **Owner decision ids** (Q-n, Z-n, §n, «Müzakirə») are the product owner's recorded answers. The seven points that
  waited for the owner were settled on 2026-11-30 (next section); nothing in this document waits for the owner.

## Owner decisions of 2026-11-30

1. BR-01 `.env` tracked: keep `.env` / `.env.develop` tracked as development values (your runbook, `docs/runbook.md:46`);
   no longer a request, see the Done table.
2. BR-10b custom role start: Q482 a confirmed, the request stands (`baseRole` optional; absent = every cell NONE).
3. BR-31 FERTIGATION: your lock is accepted (material always required, Z-25 b; replaces Q493 a); no longer a request.
4. BR-10c toggles: Q483 a / Q484 a / Q488 a / Q489 a / Müzakirə 1a confirmed, the request stands.
5. BR-45 water correction rights: Q30 b confirmed, the request stands (Sahib / Menecer only).
6. NEW-1 archived farm: your rule (settlement writes only, §54.4) is confirmed; no longer a request.
7. BR-46c irrigation read: your rule (irrigation needs field-work read) is accepted; no longer a request.

## Done: thank you, please confirm

| BR                                      | what we found at `cdf4568`                                                                                                                                                                                                                                                                                                                  | please confirm                                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| BR-03 password-set page                 | `ResetPasswordRequestDTO {token, password}`; link `${APP_PUBLIC_URL}/parol-teyin-et?token=` (`account-mail.service.ts:55`); new: policy 422 before the token check, 401 for an invitation already accepted elsewhere, one forgot-password mail per 60 s                                                                                     | the contract stays                                                                    |
| BR-14 Aqronom reads                     | AGRONOMIST: LAND, FIELD_WORK, ALERTS, IRRIGATION, lakes and catalogue names READ (`rbac-matrix.ts:265,276,294,297-298,304`)                                                                                                                                                                                                                 | —                                                                                     |
| BR-18 Operator day rate                 | `field-work:wage-rates`: OPERATOR NONE (`rbac-matrix.ts:331`), grantable [N, F] (`grant-rules.ts:110`), else 422 `3.6.4-rate`                                                                                                                                                                                                               | per farm is open: BR-10a                                                              |
| BR-21 one unit list                     | units have no farm column; `seedUnits(manager, orgId, cause)`                                                                                                                                                                                                                                                                               | —                                                                                     |
| BR-23, BR-24, BR-54, BR-70 (keep)       | name key and `?similarTo`; `systemKey`; no automatic tara expense (`tara-move.controller.ts:92-104`); `salary-month.helper.ts:12-17`                                                                                                                                                                                                        | keep them as they are                                                                 |
| BR-45 water inside the completion       | `CompleteWorkEntryRequestDTO.waterHoursMilli` (1 .. 24000) + `waterLakeId` on every WATER-group work, one transaction, 422 `3.6.5-water` (`work-completion.service.ts:1148-1167`); FERTIGATION needs preparations (`:155-160`); Operator reads `GET /v1/lakes?active=true` (`rbac-matrix.ts:345`); `PUT /v1/work-entries/{id}/water` exists | the open part is the correction rights: BR-45 in P1                                   |
| BR-46 «Suvarma & Göllər»                | `/v1/irrigation/*` (logs + cancel, journal + summary, plans + end / delete / summary, lakes water, season water); hours only, no money; base IRRIGATION refused in field work (422 `3.6.5-irrigation`); lake card with volume, dimensions, note, archive with reason                                                                        | two open points: BR-46a, BR-46b                                                       |
| BR-69 salary drafts                     | `GET /v1/finance/salaries/pending`, `POST /v1/finance/salaries/calculate`, `PUT /v1/farm-settings/salary-start` (all present)                                                                                                                                                                                                               | (1) the start month can be set only once; (2) an unconfirmed month reaches no balance |
| BR-09 (part)                            | «Baxır» includes export (`effective-permissions.ts:17-24`); R-63 on the lease register (`lease-register.service.ts:38-45`); CORS exposes `Content-Disposition`, `Retry-After`                                                                                                                                                               | the rest: BR-09 in P3                                                                 |
| BR-10 (part)                            | `PUT /v1/roles/{role}/permissions`, `POST/PATCH/DELETE /v1/custom-roles`, `PUT /v1/custom-roles/{id}/permissions`; owner row fixed; a used role refused (422 `3.2.5-role-used`)                                                                                                                                                             | the rest: BR-10a .. BR-10d                                                            |
| BR-13 (part)                            | `MeResponseDTO.permissions [{subject, actions}]` + `customRole`                                                                                                                                                                                                                                                                             | per farm and levels: BR-13 in P1                                                      |
| BR-01 (closed by the owner, 2026-11-30) | `.env` / `.env.develop` stay tracked as development values                                                                                                                                                                                                                                                                                  | please confirm they are never reused in production (as `docs/runbook.md:46` says)     |
| BR-31 FERTIGATION                       | locked with material required (`registry.constant.ts:60-62`, migration LockFertigationTask): accepted by the owner 2026-11-30 (replaces Q493 a)                                                                                                                                                                                             | —                                                                                     |
| NEW-1 archived farm                     | archived farm takes settlement writes only (422 `F09-1`, `farm-scope.guard.ts`): confirmed by the owner 2026-11-30 (§54.4)                                                                                                                                                                                                                  | —                                                                                     |
| BR-46c irrigation read                  | irrigation read needs field-work read (G2 parent, W12-15): accepted by the owner 2026-11-30                                                                                                                                                                                                                                                 | —                                                                                     |
| BR-15 (part)                            | VIEWER reads ATTENDANCE and ATTENDANCE_DAYS (`rbac-matrix.ts:372-373`)                                                                                                                                                                                                                                                                      | the rest: BR-15 in P2                                                                 |

## P0: security, data loss, sign-in

### BR-02 — Refresh token in an httpOnly cookie

- **Why:** without it the browser cannot sign in against the real backend; owner Q444 a (AN-1).
- **Now:** `cors.helper.ts:14,28` no credentials («no cookie is set»); `SessionResponseDTO {accessToken, refreshToken,
expiresIn}`; `/auth/refresh` and `/auth/logout` require `RefreshTokenRequestDTO`, so the frontend's body-less call gets 422.
- **Request:** login and refresh set the refresh token as a `Set-Cookie` (HttpOnly, Secure, Path limited to `/v1/auth`);
  `SessionResponseDTO` drops `refreshToken`; `POST /v1/auth/refresh` and `/logout` take no body and read the cookie;
  logout clears it; CORS answers `Access-Control-Allow-Credentials: true` with the exact allowed origin; CSRF protection
  on the cookie routes (your choice of method, AN-194). The frontend already sends `credentials: 'include'`.
- **Done when:** login → cookie set and no token in the body; refresh with only the cookie → 200 and a rotated cookie;
  logout → cookie cleared and the next refresh 401; a cross-site request without the CSRF proof → refused.

### BR-35 — A kvartal (parcel) with records is archived, never deleted

- **Why:** deleting a parcel today also deletes its plantings and losses; owner §46, Q455 item 1.
- **Now:** `parcel.service.ts:327-366`: only rule `3.3.5-fuel` blocks; `impact.removeAllOn` (`:348`) cascades, then
  the parcel is soft-deleted.
- **Request:** `DELETE /v1/parcels/{id}?farmId` refuses a parcel with any linked record (plantings, work entries,
  material moves, finance lines): 422 VALIDATION with a new rule (e.g. `3.3.5-linked`) and `details` holding the count
  per link kind; no cascade. A parcel with no records is deleted as today. New read `GET /v1/parcels/{id}/links?farmId`
  returns the same counts. Check and delete in one transaction. The archive path is BR-37.
- **Done when:** a parcel with one planting → 422 with `plantings: 1`, parcel and planting unchanged; a parcel without
  records → 200; `GET …/links` returns the same counts as the refusal.

### BR-36 — A planting with records is archived, never deleted

- **Why:** owner §46, Q455 item 1, OQ-14 a.
- **Now:** `planting.service.ts:283-316`: no work-entry or harvest guard; losses are deleted (`deleteLossesOf`, `:316`).
- **Request:** `DELETE /v1/plantings/{id}?farmId` refuses a planting with work entries or harvests (422 with a rule and
  the counts); losses are never deleted by it. New read `GET /v1/plantings/{id}/delete-check?farmId` → the work entries
  that block (id, docNo) and the season count. An archive for such a planting (status or `archivedAt`, your choice),
  with the BR-37 reason.
- **Done when:** a planting with one work entry → 422, nothing deleted; without records → deleted; the check read
  names the blocking entry.

## P1: real writes refused, owner decisions contradicted

### Auth and core

#### BR-04 — Deactivated account: say so after a correct password

- **Why:** the sign-in screen tells a deactivated user why (OQ-7 a, AN-279).
- **Now:** `auth.service.ts:73-87` refuses before the bcrypt compare with the generic 401 (openapi: «account-enumeration
  oracle», 3.01 §3.1.4).
- **Request:** compare the password first; only when it is correct, answer 403 `FORBIDDEN_SCOPE` with rule
  `3.1-deactivated` (locked / suspended organisation: your rule names). A wrong password stays the generic 401. The
  state is shown only to someone who already has the password, so it does not let a guesser list accounts.
- **Done when:** deactivated user + right password → 403 `3.1-deactivated`; + wrong password → the same 401 as an
  unknown email.

#### BR-05 — `farmId=all` on every read

- **Why:** «Bütün bağlar» (all the caller's farms, view only) in every module (Q446 a, OQ-2 c, Q47 b).
- **Now:** 15 GET routes accept `all`, 88 require a uuid; only the 5 new `/v1/irrigation/*` reads were added.
- **Request:** accept `farmId=all` (`FarmOrAllQueryDTO`) on every list and read, scoped to the caller's farms. Rows
  carry `farmId`, and `farmName` where the screen shows it (stock, batches, tara, machines); totals across farms are
  computed by the backend. Named gaps: work entries, attendance days, finance cash / balances / events / maya, materials
  stock / batches / disposals / tara, machines, catalogues and parties, damage-journal rows (they have no `farmId` today).
- **Done when:** each listed GET with `farmId=all` → 200 with rows of every farm in scope and none outside it.

#### BR-71 — Users: note and list fields

- **Why:** the user form saves a note; the list shows farm names, cash summary and the employee link (AN-260 .. AN-262,
  Q353 a, Q519).
- **Now:** `UserResponseDTO` gained only `customRoleId`; no `note` on Create / Update / Response, so a save with a note is 422.
- **Request:** `note: string | null` (≤ 500) on `CreateUserRequestDTO` and `UpdateUserRequestDTO`, returned on list and
  detail; `null` on PATCH clears it. On the list row: farm names, the per-farm cash summary, the linked employee id.
- **Done when:** POST with `note` → 201 and the note on GET; PATCH `note: null` → cleared.

### Roles and permissions

#### BR-10a — Role matrix per farm

- **Why:** each farm has its own matrix, edited by the Sahib (Müzakirə 1b, Q481 a, Q447, Q448).
- **Now:** per organisation: `UQ_role_permission_overrides_org_id_role_subject` (`…CreateRolePermissionOverrides.ts:41`),
  no farm column (`role-permission-override.entity.ts:7-25`); writes only by an owner over every farm (403 otherwise).
- **Request:** add `farmId` to the overrides (unique on org, farm, role, subject); `GET /v1/roles?farmId=<uuid>` returns
  that farm's matrix (no `all`); `SetRolePermissionsRequestDTO` takes `farmId`; an owner whose scope includes the farm
  may write it. Effective permissions are computed per farm (BR-13).
- **Done when:** OPERATOR `materials` set to NONE on farm A → farm B unchanged, and the Operator's `/me` shows the
  difference per farm.

#### BR-10b — New custom role starts at «Görmür»

- **Why:** Q482 a: a role is created once for the organisation, shows on every farm, and starts at NONE everywhere.
  Owner decision: Q482 a, confirmed 2026-11-30.
- **Now:** `CreateCustomRoleRequestDTO.baseRole` required (ACCOUNTANT, MANAGER, AGRONOMIST, OPERATOR, VIEWER); the role
  starts with that role's code defaults.
- **Request:** `baseRole` optional; absent = every cell NONE on every farm. Rules for what a role with no
  base may be granted stay yours (state them in the reply).
- **Done when:** POST without `baseRole` → 201 and `GET /v1/roles` shows every cell NONE for it.

#### BR-10c — Extra toggles per farm

- **Why:** seven toggles under the modules, set per farm by the Sahib (Müzakirə 1a; Q483 a placement; Q484 a «only at
  Tam»; Q488 a money; Q489 a period lock). Owner decision: Q483 a / Q484 a / Q488 a / Q489 a / Müzakirə 1a,
  confirmed 2026-11-30.
- **Now:** `SET_DAY_RATE` = `field-work:wage-rates` [N, F] and `SET_SALARY` = `finance:salary-amounts` [N, F] exist;
  `field-work:phi-resolution` and `settings:period-lock` are OWNER_ONLY (`grant-rules.ts:63,71`); cancel-plan and delete
  have no cell (VOID sits inside FULL); «sees money» = Finance read (G3). With no Finance read, land, plantings,
  materials and registry are cut to read + export and GATED cells to nothing (`effective-permissions.ts:100-105`), so an
  Operator cannot get Materials FULL. A toggle needs only the parent's READ (`:100`).
- **Request:** per farm and role, these grantable [N, F] cells:
  `field-work:wage-rates` (exists), `finance:salary-amounts` (exists), `field-work:phi-resolution` (grantable, no
  longer owner-only), `settings:period-lock` (grantable, forward only; moving the lock back stays the owner's, Q489 a),
  a cancel-plan cell (cancel of a PENDING plan), a delete cell on each module that deletes (land, plantings, materials,
  finance, registry), and a «sees money» cell independent of the Finance level (default on: Accountant, Manager,
  Viewer; off: Operator, Agronomist). «Sees money» off masks amounts; it does not lower a module's write level. A toggle
  other than «sees money» and the registry salary / delete toggles needs the parent at FULL (422 `4.3-parent`
  otherwise) and is switched off when the parent drops below FULL (Q484 a, Q575 c). `/me` and `GET /v1/roles` return them.
- **Done when:** Manager on farm A with the PHI cell → `POST …/phi-resolution` 200; Operator with Materials FULL and
  Finance NONE → can write materials and sees no amounts; field-work set to VIEW → its toggles read NONE.

#### BR-10d — Refusing to delete a used role gives the user count

- **Why:** the Sahib moves the users first; the message names how many (Müzakirə 1d).
- **Now:** 422 `3.2.5-role-used` with no details (`role.service.ts:205-209`).
- **Request:** `details: { userCount: <integer> }` on that 422.
- **Done when:** a role with 2 users → 422 with `userCount: 2`.

#### BR-11 — A user's role per farm

- **Why:** e.g. Menecer on one farm and Baxış on another (Müzakirə 1b, Q486 a).
- **Now:** one `role` + one `customRoleId` + scope per user.
- **Request:** `CreateUserRequestDTO` / `UpdateUserRequestDTO` accept `farmRoles: [{farmId, role, customRoleId |
null}]` (sent only when roles differ; `role` + scope stay for the common case); `UserResponseDTO` returns
  `farmRoles`. Sahib is organisation-wide only.
- **Done when:** a user created with two different farm roles gets per-farm rights in `/me`.

#### BR-12 — New farm matrix and «copy from another farm»

- **Why:** Müzakirə 1e, Q448 (Menecer may write farm settings per the prototype default).
- **Now:** no farm dimension, no copy route; `settings:farm` FIXED (`grant-rules.ts:72`); Menecer write RBAC_PENDING (`rbac-matrix.ts:426-430`).
- **Request:** a new farm starts with the default matrix; `POST /v1/roles/copy {sourceFarmId, farmId}` copies every
  role's cells and toggles from the source farm to `farmId`, all or nothing, the Owner row untouched, audited; answers
  the target farm's matrix. `settings:farm` grantable to the Manager.
- **Done when:** after copy, `GET /v1/roles?farmId=<target>` equals `?farmId=<source>`.

#### BR-13 — The caller's effective permissions per farm, with levels

- **Why:** the app shows menus and buttons per farm without copying the matrix (Q455 item 5, Z-13; AN-314).
- **Now:** `/me.permissions` is organisation-wide action lists; levels are only on `GET /v1/roles`, which is owner-only (`role.controller.ts:25`).
- **Request:** on `/me`, per farm in scope: the level per module (NONE / VIEW / FULL) and the toggles that are on, e.g.
  `farmPermissions: [{farmId, role, customRoleId, levels: {<subject>: level}, toggles: [<subject>]}]` (names your choice).
- **Done when:** a user with different rights on two farms sees two different entries.

#### BR-16 — Default: the Menecer resolves a PHI harvest

- **Why:** Q37 b, Q455 item 9.
- **Now:** MANAGER `PHI_RESOLUTION` NONE (`rbac-matrix.ts:232`), and the cell is OWNER_ONLY, so no grant can change it.
- **Request:** MANAGER default READ + UPDATE on `field-work:phi-resolution`; grantable per farm (BR-10c).
- **Done when:** a Manager resolves a PHI line → 200.

#### BR-17 — Default: the Operator cancels its farm's PENDING plan

- **Why:** Q461 a.
- **Now:** cancel needs FIELD_WORK VOID (`work-entry.controller.ts:118-119`); OPERATOR FIELD_WORK is [R, C, U] (`rbac-matrix.ts:326`).
- **Request:** cancel of a PENDING plan allowed for the Operator by default, behind the cancel-plan cell (BR-10c); the
  fuel / 409 rules stay.
- **Done when:** Operator cancels a PENDING plan → 200; with the cell off → 403.

#### BR-19 — Default: the Operator does not plan piece pay

- **Why:** Q24.
- **Now:** a PIECE plan from a role without `field-work:wage-rates` is accepted with the remembered rates (`create-work-plan-request.dto.ts:261`, `work-plan.service.ts:110`).
- **Request:** refuse a PIECE plan from a role without `field-work:wage-rates`: 422 with a rule.
- **Done when:** Operator PIECE plan → 422; DAILY plan → 201.

### Land

#### BR-37 — Archive with a reason; who and when kept

- **Why:** today the app cannot archive at all (Q459 a, Q523 a).
- **Now:** `UpdateParcelRequestDTO` has `status`, no `archiveReason` (whitelist 422); `ParcelResponseDTO` has no archive fields.
- **Request:** `archiveReason` (3 .. 200) on `UpdateParcelRequestDTO`, required when `status: ARCHIVED`; return
  `archivedAt`, `archivedById`, `archiveReason` on `ParcelResponseDTO`. Same pattern for the planting archive (BR-36).
- **Done when:** PATCH `{farmId, updatedAt, status: ARCHIVED, archiveReason}` → 200 with the three fields; without a reason → 422.

#### BR-38 — Pai (share lease): fee and schedule

- **Why:** OQ-8 a, Q455 item 9.
- **Now:** rule `3.4.4-1` «share lease: no fee and no schedule» (`tenure.constant.ts:20-21`, `parcel-tenure.controller.ts:75`).
- **Request:** `UpdateParcelTenureRequestDTO` accepts `leaseFee` and the pay schedule on SHARE_LEASE; the lease register shows them.
- **Done when:** PATCH tenure SHARE_LEASE with a fee → 200, the fee appears in the register.

#### BR-42 — Void a wrong loss with a reason

- **Why:** the prototype asks why a loss is cancelled (AN-38, Q531 a).
- **Now:** `DELETE /v1/plantings/{id}/losses/{lossId}` takes only `farmId`.
- **Request:** a required `reason` (3 .. 200), stored with who / when. The frontend already sends `{reason}` as the DELETE body (`farmId` in the query).
- **Done when:** DELETE with a reason → 200 and the reason is stored; without → 422.

### Field work and irrigation

#### BR-45 — Water correction rights

- **Why:** Q30 b: correcting the water fact from the detail is the Sahib's / Menecer's (confirmed 2026-11-30).
- **Now:** `PUT /v1/work-entries/{id}/water` needs FIELD_WORK UPDATE (`work-entry.controller.ts:159-160`), so the Operator can correct too.
- **Request:** require OWNER or MANAGER (or a separate grantable cell defaulting to them).
- **Done when:** Operator PUT water → 403; Manager → 200.

#### BR-46a — Göllər: the Operator has full rights

- **Why:** Z-24 / DD:76: Operator «tam» on lakes; Q491 a: the Manager has Tam everywhere.
- **Now:** Operator and Manager have lakes without delete and archive (`rbac-matrix.ts:248-250,343-345`, «no delete, no archive (W12-3)»).
- **Request:** OPERATOR and MANAGER default `registry:lakes` FULL, including archive / restore (reason required) and
  delete of a lake without facts.
- **Done when:** Operator archives a lake with a reason → 200.

#### BR-46b — No «Suvarma» work with a wage in field work

- **Why:** Z-25 b: irrigation lives only in its module, by the hour, with no wage.
- **Now:** only base IRRIGATION is refused (422 `3.6.5-irrigation`); a farm's own WATER-group task type can still be
  planned in field work with a wage (commit `4e69d1fc`). Base IRRIGATION is still listed by `/task-types` (`registry-seed.constant.ts:109`).
- **Request:** refuse any WATER-group task type other than FERTIGATION in a field-work plan (same rule), and mark base
  IRRIGATION so field-work pickers can leave it out (or leave it out of `/task-types?group=` for plans: your choice).
- **Done when:** a plan with a farm's own WATER task → 422 `3.6.5-irrigation`.

### Materials and tara

#### BR-50 — Tara deposit, booked to the kassa

- **Why:** the deposit is real money (Q460 a, Q543).
- **Now:** `CreateTaraPartyMoveRequestDTO` has no deposit; the frontend sends `depositQepik` and `depositPersonId`, so
  `POST /v1/tara-moves/ships` / `sales` / `returns` are refused (422) when a deposit is typed (BW8h6).
- **Request:** optional `depositQepik` (integer > 0) and `depositPersonId` (uuid; a person with kassa permission) on
  ships, sales (the form takes a deposit with a sale too, P:11777) and returns. In one transaction: the move and a kassa
  entry (ship and sale: cash in, return: cash out; text «Tara depoziti — {docNo} · {party}»; in
  `GET /v1/accounts/cashbook` a row with `what: TARA_DEPOSIT`, `docNo` the TA- number, `description` the party, as the
  frontend mock answers since BW8j1). A return over the party's open deposit, or a kassa that cannot pay it, → 422 with a
  rule. The open deposit per party is readable (a field on the party tara balance, or a read). The app reads (gate BG5
  G-27, 2026-12-02): over the open deposit → `rule: "3.7.5-tara-deposit"`, `details {field: "depositQepik",
openDeposit}` (qəpik); the kassa → `code: OVERDRAFT` or `rule: "R-01"`, `details {balance}` (qəpik) as on the other
  kassa refusals. Without the figure the field still names the reason; a refusal without the rule reads as «the deposit
  keys are not taken yet».
- **Done when:** ship with 50 ₼ deposit → kassa +50; return of 60 ₼ against 50 open → 422; nothing written on a refusal.

#### BR-73 — Beh on a credit material purchase

- **Why:** Q548: «nisyə alışda da beh ola bilir».
- **Now:** `CreatePurchaseRequestDTO` has no `advance`; the purchase is refused (422).
- **Request:** `advance {amount, paidById}` (qəpik, 0 < amount < total) when `payMethod: CREDIT`. In one transaction: the
  purchase, a cash-out payment from the payer's kassa (R-53 permission, R-01 overdraft refusal with its 422) and the
  supplier debt of the rest. The answer carries `advance {amount, paidById, docNo}`; the purchase preview (BR-08) takes
  `advanceAmount` and returns the remaining debt.
- **Done when:** credit purchase 100 ₼ with 30 ₼ advance → supplier debt 70 ₼, kassa −30 ₼.

#### BR-77 — Tara purchase: typed total, no money record

- **Why:** the form takes a total; with the money switch off, or for the Menecer, no money is written (Q3, Q544).
- **Now:** `CreateTaraPurchaseRequestDTO` needs `unitPrice ≥ 1` and always writes a CAPEX event.
- **Request:** accept `totalQepik` in place of `unitPrice`, and `noMoneyRecord: true` (no CAPEX event, no kassa entry).
  The frontend sends `unitPrice` only when the type has a price, so a type without one comes with `totalQepik` or
  `noMoneyRecord` alone (BW8h6). A credit purchase may leave the supplier out (the form's «Təchizatçı (istəyə bağlı)»,
  Q593); today `partyId` is required on credit (422 `3.7.5-payment`).
- **Done when:** a purchase with `noMoneyRecord: true` → stock only, no finance row.

#### BR-83 — Tara: a party's return into another farm

- **Why:** a party gives back one farm's tara into another farm's store, onto that farm's same-name type (Q91 a, Q549 a,
  AN-300).
- **Now:** `POST /v1/tara-moves/returns` writes into `farmId`'s own store only; the frontend sends `toFarmId` and is
  refused (422) (BW8h6).
- **Request:** optional `toFarmId` (another farm of the organisation in the caller's scope) and `toTypeId?` on returns:
  in one transaction the party's balance of `farmId`'s type goes down and the receiving farm's type (named, else the
  same-name one, else a new one, as a transfer) goes up.
- **Done when:** Bakı holds 35 of Quba's «Plastik yeşik»; a return of 2 with `toFarmId` Şamaxı → Bakı 33, Şamaxı's
  «Plastik yeşik» +2.

#### BR-84 — Tara: a return of a switched-off type

- **Why:** a type switched off while a party or another farm still holds it stays returnable (Q97 a, BW8h4 H4-17).
- **Now:** ships, returns and transfers need «a live, active tara type» (`3.7.5-tara-inactive`), so the balance «Qaytar»
  and the inter-farm «Qaytar» of such a type are refused.
- **Request:** a RETURN, and a TRANSFER that takes back an earlier transfer (the journal's «Qaytarma»), accept a live
  inactive type.
- **Done when:** «Taxta palet» off with 8 at Fermer → a return of 8 is written; a ship of it is still refused.

### Finance

#### BR-62a — Transfer between farms as a debt

- **Why:** Q51 a, Q554 (AN-102).
- **Now:** `CreateCashOperationRequestDTO` has no `debt`; the frontend sends `debt: true` only with the «Borc münasibəti»
  switch on (Q594 b), so a debt transfer is refused (422) and a transfer with the switch off goes through.
- **Request:** `debt: boolean` on TRANSFER; when true, an inter-farm receivable / payable in the same transaction,
  readable per farm pair (BR-62).
- **Done when:** TRANSFER A→B 100 ₼ with `debt: true` → B owes A 100 ₼.

#### BR-67 — Sale: beh and shipment reminder at create

- **Why:** Q563; same pattern as BR-73.
- **Now:** `CreateSaleRequestDTO` has neither; both are 422. Since BW8j4 the app sends both inside the sale (owner Q563
  b): `advance {amount, receivedById}` on a credit sale with a beh (no top-level `receivedById` then) and
  `shipReminderDays` on every sale, so a sale is refused until this lands.
- **Request:** `advance {amount, receivedById}` (cash-in in the same transaction, the rest stays a receivable) and `shipReminderDays` (integer ≥ 1).
- **Done when:** a credit sale with an advance → receivable = total − advance; the reminder is set.

#### BR-78 — Crew wage payment by category

- **Why:** a brigade is paid by category (Q556).
- **Now:** `WageDebtResponseDTO` has no `categoryId`; `CreateWagePaymentRequestDTO` takes `eventIds`.
- **Request:** `categoryId` on `/balances/wages` rows; a payment accepts `{categoryId, amount}` and allocates it to the
  open wage events of that category oldest first, in one transaction. The «Verəcək» crew rows read (BW8j2, called as
  `GET /v1/balances/wages/categories?farmId`, `pending`): per category `{categoryId, name, balance, overdueDays,
lastMovementDate, schedule {period, nextDue}, openCount}`; and a crew's detail by its category (the app reads it as
  `GET /v1/balances/{categoryId}`: its wage records with what is covered and the advance block when we overpaid).
  Until then the app sends `categoryId` (`pending` drift) and shows no crew rows on the real backend (404).
- **Done when:** paying 100 ₼ against two open events of 60 + 60 → first closed, second 20 left.

#### BR-79 — Split expense: the backend sums the lines

- **Why:** no typed «Cəmi» on a split expense (Q561, AN-303).
- **Now:** `CreateFinEventRequestDTO.amount` required (min 1). Since BW8j4 a split expense sends the preview's total as
  `amount`; without the preview (BR-08, 404) it leaves `amount` out, so the real backend refuses it (422) until this
  lands.
- **Request:** `amount` optional when `lines` are given (the server sums them; if both are given they must match); the expense preview (BR-08) returns the total.
- **Done when:** POST with lines 30 + 70 and no amount → event of 100.

## P2: figures, previews, reads

### Core

- **BR-06 Per-farm terminology.** Now: `FarmSettingsResponseDTO` / `UpdateFarmSettingsRequestDTO` have no terminology.
  Request: `terminologyL2`, `terminologyL3` (strings) on both; server texts that name a kvartal use them (Q128, Q132 b,
  AN-191, AN-193). Done when: PATCH then GET returns them.
- **BR-07 Wizard defaults and warning days.** Now: same DTOs unchanged. Request: `defaultStartPoint`,
  `defaultRowSpacingCm` (spec `cfg_start_point`, `cfg_row_space`, AN-23), and `taraWarnDays`, `lotWarnDays`,
  `belowNormWindowDays`, the salary-start who / when (AN-269 .. AN-271) on read and PATCH. Done when: PATCH then GET.
- **BR-08 Previews.** The backend computes every figure a form shows before save; none exists. Routes the frontend
  calls (shape your choice; each returns the figures the save would produce, writes nothing):
  finance `/payments/preview`, `/cash-operations/preview`, `/cash-counts/preview`, `/finance/events/preview` (with the
  BR-79 total), `/finance/sales/preview` (per «qayıtmır» tara line `residualValueQepik`, Z-07 b, Q464),
  `/finance/salaries/preview`, `/finance/storage-lots/preview` (by ids since BW8j6: `productId`,
  `lines[{varietyId, quantityGram, price?}]`), `/finance/write-offs/preview`,
  `/finance/maya/forecast/preview`; `POST /farm-settings/lock-date/preview` (open items); `POST /work-entries/preview`,
  `POST /work-entries/{id}/complete-preview` (heads, wage split, shortfall, dose, busy machine, fuel, PHI / REI / season);
  `/purchases/preview` (with `advanceAmount`, BR-73), `/stocktakes/preview`, `/stock-transfers/preview`,
  `/tara/receipts/preview`, `/tara/counts/preview`, `/tara/types/preview`, `/materials/catalog/preview`;
  `POST /parcels/preview`, planting preview, `GET /seasons/{id}/close-checks`. Done when: each preview equals the
  figures of the following save.
- **BR-15 Attendance reads (rest).** Now: AGRONOMIST ATTENDANCE and ATTENDANCE_DAYS NONE (`rbac-matrix.ts:277-278`);
  OPERATOR ATTENDANCE NONE (`:327`, RBAC_PENDING `:421-425`). Request: Agronomist reads both; Operator reads the tabel
  without `earned` (Z-23 b, Z-24, Q121 a). Done when: those GETs → 200, Operator rows without `earned`.
- **BR-20 Operator sees the driver pay amount.** Now: `driverWage` left out without Finance read
  (`work-entry-response.dto.ts:341-346`). Request: send `driverWage` (amount, not rate) to the Operator (Q27 b). Done
  when: Operator reads a completed line with `driverWage`.
- **BR-89 Header search (replaces the BR-72 line; AN-25).** Now: no search route at `cdf4568`; the app's header box
  calls it since AU5 (2026-12-02, owner rule «frontend logic first»), mocked in `src/mocks/handlers/search.ts`; a refusal
  shows «Axtarış alınmadı» in the list. Request: `GET /v1/search?q=` (no `farmId`: the scope is the caller's, below).
  - **Replaces the vault contract of this route** (`3.16-cross-cutting.md:41`, `:47`, `:64`, `:77`); where they differ,
    this request wins and the app follows it:
    - Answer shape: typed hits (below), not `{icon, label, sub, hədəf(view+filter)}` (`:41`). Reason: the vault's own
      rule 9 keeps every UI text and the farm's term (L2 «kvartal» / «parsel») in the client, the server sends canonical
      fields (`:61`); the app words the rows from the fields and derives the target from `kind`, `id`, `farmId`.
    - Roles: the footnotes ¹ «Aqronomda qlobal axtarış GİZLİDİR» and ² Operator «Sahə işləri + Materiallar» only
      (`:47`, the prototype's fixed rule P:14329) are replaced by the module rule below: the owner made every role's
      rights per farm customisable (Q447, `docs/questions/backend-w9.md:147` «sahib her bagda isdediyi rola isdediyi
      icazeni vere biler»; role editor 1a / 1b, `:414-422`), so a fixed role list can not follow them (Q432 a, resolved
      by that answer, `docs/questions/OPEN-2026-11-19.md:1751`). With the default rights the result is close to the
      footnotes: the Operator gets materials and work entries, the Agronomist kvartals and work entries (he reads
      Bağlar & Torpaq and Sahə işləri; ¹ would give him nothing).
    - Farm scope: as `:64` («istifadəçinin scope-undakı bütün bağlar üzrə (activeFarm UX filtrindən asılı deyil — hit
      klik activeFarm-ı dəyişir)»), owner Q433 c (`docs/questions/open-2026-11-23.md:3579-3600`, Default and «Tövsiyəm»
      c, an empty «Cavab:» = accepted, `:10`).
    - `q` under 2 characters: `200` with `data: []`, as `:77` (the app never sends it).
  - `q`: trimmed. Match: the record's text contains `q` after folding case and the letters İ / I / ı → i and ə → e
    (owner Q434 a, as the name rule Q9 a): «BAKI» finds «Bakı», «aaf meyve» finds «Aaf Meyvə». Matched text per kind
    (prototype P:14330-14342): kvartal «{product} bağı · {label} {farm name}» (label with the farm's term, BR-06),
    planting «{variety} {product}», material its name, work entry «{docNo} {task type} {block}» (block «{product} bağı ·
    {label}»), finance record «{docNo} {party} {category, or the product of a sale}», customer / supplier its name.
  - Scope: every farm of the caller's scope (org guard, then the farm scope; `farmId` is not read). Each kind only from
    those farms where the caller's role on that farm reads its module: kvartals LAND, plantings PLANTINGS, materials
    MATERIALS, work entries FIELD_WORK, finance records FINANCE, parties REGISTRY (level «Baxır» or «Tam»; AN-12).
    `amount` only where «Pul məbləğlərini görür» is on for the record's farm, else null (R-63, Q488 a). No 403: a caller
    who reads nothing gets `data: []`.
  - Answer: `data: SearchHit[]`, at most 8: the sources in this order, each source's matches in its own order, cut after
    the 8th hit overall:
    1. kvartals, in creation order (oldest first; the prototype's `this.kvartals` insertion order, P:14330);
    2. plantings, in creation order (`this.ekmeler`, P:14331);
    3. materials: first the «Sahədə işlək» rows (one per farm and material name, in the order that group of the Anbar
       screen lists them), then farm by farm (in the order of the caller's farm list, `/auth/me` `farms`) each
       catalogue material in the Anbar screen's order: its «Anbarda» row (a material that ever had a batch, also at 0,
       AN-276) and then its «Yararsız» row (only when the unusable quantity is above 0);
    4. work entries, newest first: `createdAt` descending, then `docNo` descending by its number («Sİ-015» before
       «Sİ-014»);
    5. finance records (Gəlir, Məsrəf, Sərmayə, Kassa operations together), newest first: `businessDate` descending,
       then `docNo` descending by its number;
    6. customers, then suppliers, each in creation order.
  - Left out / kept: a soft-deleted kvartal, planting or party (`deleted_at` set) is left out; trees («tree-» records)
    are not materials here; a cancelled work entry is kept (status CANCELLED); a void finance record is kept (the
    prototype's `finList()` is every record, P:8205).
  - Hit shapes (each has `kind`, `id`, `farmId`, `farmName`; the app words the rows and names the farm in each, Q433 c):
    `PARCEL {productName|null, parcelPosition|null}`;
    `PLANTING {productName|null, parcelPosition|null, varietyName}`;
    `MATERIAL {name, state: IN_FIELD|IN_STOCK|UNUSABLE, quantityMilli, unit, places: string[]}` (one per row of the
    Anbar screen: `id` = the material for IN_STOCK / UNUSABLE, the merged field row for IN_FIELD; places distinct, in
    record order: the field places, «{farm name} anbarı» for a store batch, the record text of an unusable line);
    `WORK {docNo, taskTypeName, parcel: {productName|null, position|null}|null, businessDate, status}`;
    `FINANCE {docNo|null, partyName|null, categoryName|null, entryKind: INCOME|EXPENSE|CAPEX|CASH, amount|null}`
    (`categoryName` the category, null on a product sale: the row reads `r.party || r.cat`, P:14340, so a sale without
    a party shows its number alone; the product is matched, not sent);
    `PARTY {name, partyType: CUSTOMER|SUPPLIER}` (a party belongs to one farm: the same name on two farms is two hits).
  - Done when (each against a backend with that data, any header farm, the request without `farmId`):
    1. Owner holding «Quba Bağı» and «Şamaxı Bağı», «Topaz 100 EC» in stock on both: `GET /v1/search?q=topaz` →
       `200`, `data` = two `MATERIAL` hits `{state: IN_STOCK, farmName: 'Quba Bağı', places: ['Quba Bağı anbarı']}`,
       then the same for Şamaxı; `?q=TOPAZ` gives the same answer.
    2. A customer «Aaf Meyvə MMC»: `?q=aaf%20meyve` → a `PARTY` hit `{name: 'Aaf Meyvə MMC', partyType: CUSTOMER}`;
       «Bakı Marketləri ASC» on both farms: `?q=BAKI` → two `PARTY` hits, one per farm, after every finance hit.
    3. `?q=G` and `?q=%20g%20` → `200`, `data: []`.
    4. Twelve work entries «Sİ-001» .. «Sİ-012», created one after another: `?q=S%C4%B0-0` → exactly 8 `WORK` hits,
       «Sİ-012» first, «Sİ-005» last.
    5. A text that matches a kvartal and a sale (`?q=alma` with an «Alma» kvartal and a sale of «Alma»): the `PARCEL`
       hits come before the `FINANCE` hit.
    6. Operator with the default rights: `?q=bakı` → `data: []`; materials and work entries still found. Agronomist
       with the default rights: only `PARCEL` and `WORK` hits. A Mühasib without Sahə işləri: no `WORK` hit.
    7. The Operator raised to Maliyyə «Baxır» with «Pul məbləğlərini görür» off: `?q=GS-0` → `FINANCE` hits with
       `amount: null`; the Owner gets numbers.
    8. A Baxış whose scope is one farm: no hit with another `farmId`.
    9. A soft-deleted customer is not found; a cancelled work entry is found with `status: CANCELLED`; a void sale is
       found.
    10. A sale of «Armud» without a party: `?q=armud` finds it as `FINANCE {partyName: null, categoryName: null}`; an
        expense of category «Qablaşdırma» comes with `categoryName: 'Qablaşdırma'`.

### Registry

- **BR-22 Records keep the name they were written with.** Return the catalogue name as written (R-25, R-55) on every
  record that names a catalogue row, e.g. product and variety names on plantings (`PlantingResponseDTO` has none) (Q450 a).
  Next to each such name snapshot that has no row id, also send the row's `systemKey` (the pattern of
  `DamageJournalRowResponseDTO.lossReasonSystemKey`), so a system row reads in the user's language and not as its
  stored English name («Apple»). At `cdf4568` these carry `productName` with no key: `FinEventResponseDTO`,
  `LeaseRegisterRowResponseDTO`, `LeaseContractParcelDTO`, `CreateSaleRequestDTO` (AN-283, Q449 a, BR-24). Done when:
  each of those carries the product's `systemKey` (null for a user row) next to `productName` (key name your choice).
  Also `liveVarieties` on `GET /v1/parcels` (AN-41) and the land sort finder (AN-19): the planting's sort name as
  written, not the catalogue's current name, so after a sort rename one kvartal reads one sort name on the land row
  and in Əkmələr (Q463 b; gate BG1b G-48).
- **BR-23a System labels in the name key.** BR-23 (name key, `?similarTo=`) stays as it is. Request: the unique key
  and `?similarTo=` of every catalogue also match a system row's az and en labels (the frontend's label map, sent to
  you as a static table keyed by `systemKey`), so «Quruma» or «kq» typed by a user meets the system row («Dried out»,
  «Kilogram») instead of creating a twin. Until then the app checks the typed name against its own label map (AN-285,
  Q498 a, Q449 a, Q451 b). Done when: `POST /v1/units {name: "Kiloqram"}` → 422 `3.10.5-unique`, and
  `GET /v1/varieties?similarTo=Fuji.` lists the system «Fuji».
- **BR-25 Delete impact.** No delete-impact read exists. `GET /v1/{catalogue}/{id}/delete-impact` → `{linkedCount,
blocked?, stock?, balance?}` for task types, worker categories, varieties, materials, units (count only, never
  blocks), parties, employees, and also loss reasons (`GET /v1/loss-reasons/{id}/delete-impact`), products
  (`GET /v1/products/{id}/delete-impact`), product categories (`GET /v1/product-categories/{id}/delete-impact`, with the
  BR-33 delete) and finance categories (`GET /v1/fin-categories/{id}/delete-impact`): the app calls all eleven before a
  delete (a 404 asks the plain confirm); rule B3: open balance blocks, zero balance with history warns, unused deletes freely (Q455 item 8).
  For an employee `linkedCount` is one count of every record that names the person: work lines, attendance, finance
  events, payments, cash operations, purchases, machines (owner Q350 b; BG1b G-1), not the work lines only.
- **BR-26 The duplicate answer carries the existing row.** Now: 422 `3.10.5-unique` with rule only (`party.service.ts:224-227`
  and 8 more services). Request: `details.existing {id, name, active, type?}` (Q422 a, Q319 a).
- **BR-29 Hand norm per farm.** Now: norm = median only (`field-work.constant.ts:136-144`). Request:
  `PUT /v1/task-types/{id}/norm {farmId, normMilli | null}`, read back on the task-type row as `normMilli` (int64 | null,
  the app reads that key since OA8) with the median and counts;
  the below-norm check uses MANUAL before MEDIAN and stores the source (AN-225 .. AN-227, Q494).
  Also on the task-type row (AN-225, prototype P:9950-9951; the app already reads both keys and, while they are absent,
  shows «yoxdur — median işləyir»): `inheritedNorm
{farmName, value}` while this farm has no hand norm (the first other farm of the caller that holds a task type of the
  same name with a hand norm; the app shows it as the placeholder «digər bağdan: {value} {unit}»), and in the
  «Bütün bağlar» read (`farmId=all`, BR-05) `normByFarm [{farmName, value}]` (each farm's hand norm > 0; the app lists
  «{farm}: {value} {unit}»); `value` in the unit of `normMilli`. Done when: farm A writes a norm, farm B's row of the
  same task type carries `inheritedNorm` with farm A's name, and the all-farms row lists both farms.
- **BR-30 Registry row figures.** Counts, `varietyNames`, `farmName`, balance on catalogue rows; party summary and
  source (AN-3); stock on the material catalogue row (AN-235); `GET /v1/varieties/{id}/usage` → `{plantings, parcels}`
  (AN-221). The same detail read «Əlaqəli qeydlər» for three more catalogues (the app calls them; a 404 shows «—»):
  `GET /v1/units/{id}/usage` → `{stockLines}` (stock lines in that unit, AN-205), `GET /v1/products/{id}/usage` →
  `{parcels}` (active kvartals of the product, AN-215), `GET /v1/fin-categories/{id}/usage` → `{recordCount, amount}`
  (the farm's live records of the category and their sum, AN-243); task-type counts `entryCount` and `completedCount`
  on the row (AN-227). Done when: each route answers 200 with those keys.
- **BR-85 Party search columns.** `GET /v1/parties?q=` searches the names only («q to names holding a piece», openapi
  `cdf4568`); the prototype filters every cell of the row (P:17104), the app's placeholder promises «this list», and
  the mock matches name, phone, VÖEN (`taxId`), note, category, address and, under «Bütün bağlar», the orchard label
  (`src/mocks/handlers/parties.ts` `matches`). Request: `q` also matches `phone`, `taxId`, `note`, `category`,
  `address` (case-insensitive, az locale), and the farm name in the organisation-wide list (AN-5). Done when:
  `q=012 345` finds the customer whose phone holds it (AN-8; rule «frontend logic first», gate BG1b G-53).

### Land

- **BR-39 Land reads.** `GET /v1/parcels` `status=ACTIVE|ARCHIVED` (AN-16); `rowLengthCm` (AN-138); `liveTreeCount`,
  `isBelowCapacity` on parcel list and card, `liveTreeCount` on farm and groups (Q394 b; you have `farm_planting_trees`);
  farm KPI `liveTreeCount`, `orchardCount`, `ownedPercent`, `leasedPercent` (AN-158); routes `/farms/rollup`,
  `/parcels/groups`, `/parcels/variety-finder`, `/parcels/{id}/row-list`, `/parcels/{id}/rows/{n}`,
  `/parcels/{id}/timeline`; harvest windows per variety, «ready N / M», out-of-window count (AN-141); other land needs
  AN-24, 27-30, 34, 35, 41, 42, 127, 132, 134, 153, 180, 181, 190.
  Plantings (BW8f, rule «frontend logic first» 2026-11-30): routes `GET /v1/plantings/{id}/losses/{lossId}/replant-check`
  → `{freeTrees, maxTrees, blocked}`, the replant maximum before the save (AN-31, AN-295; you compute `free` on save,
  `planting.service.ts:615-620`), and `GET /v1/plantings/{id}/row-trees`, the live trees of a planting on the typed rows
  for the tree-loss dialog (AN-19); `movedCount` (trees moved out) and a `lostCount` without moves on the planting row
  (AN-293, Q532 b; today `lostCount` adds moves, `planting.repo.ts:525-528`); `details.shortage` (seedlings missing) on
  `409 STOCK_INSUFFICIENT` of a new planting (AN-294); per-range variety / date / age on `POST` / `PATCH /v1/plantings`
  in one transaction (AN-296, Q529 c; today a range is `{fromRow, toRow, treesPerRow}`,
  `create-planting-request.dto.ts:96-97`); the Operator and the Agronomist read `GET /v1/plantings` for the field-work
  forms' planted varieties (AN-59, Q536 a; `PLANTINGS` NONE for both at the BW8f review, `rbac-matrix.ts:244`, `:287`;
  at `cdf4568` not verified).
- **BR-40 Row-group length left empty.** Now: `ParcelRowGroupDTO.lengthCm` required, min 1. Request: accept
  `lengthCm: null` and derive trees per row × tree gap on the server (AN-21). Done when: a group with only trees per
  row → 201 with the derived length.

### Field work

- **BR-43 Task name snapshot.** Store the task name on plan and import writes, return `taskName` on every work-line read (AN-238, Q249 a).
- **BR-47 Attendance and tabel.** `GET /v1/attendance-days?status=PENDING` (AN-60); tabel «came vs worked» join with
  idle / over gaps per day; the driver of a completed line's machine counts as at work that day, once per line
  (Q395 a, AN-275; today a DAILY / HOURLY driver is refused as an attendee, `work-completion.service.ts:223-228`).
- **BR-48 Work-line fields.** Crew and line total on the list row (AN-58), `crewText` (AN-190), created by / completed
  by and the finance records (AN-162), `fullSize` (AN-54), fuel `value` (FIFO, null for the Operator, AN-67), wage
  document number and piece amounts per line (AN-145), decimal head count (AN-146).

### BR-81 — «Suvarma & Göllər»: what the screen needs beyond `/v1/irrigation/*`

- **Why:** the frontend builds the irrigation module from the prototype (map `wiki/prototype/Irrigation Logic.md`,
  IQ-2 .. IQ-8, IQ-11); owner Z-25 b (own module), rule «frontend logic first» (2026-11-30).
- **Now:** plans, logs, journal, lakes and season water exist (`/v1/irrigation/*`, `/v1/lakes`); these are missing.
- **Request:**
  - text search `q` on `GET /v1/irrigation/plans` and `GET /v1/irrigation/journal` (today «No text search», W12-10);
  - plans ordered running → due → parcel name, and `GET /v1/irrigation/plans/summary` taking the same filters as the list;
  - a day preview of a new schedule (the list of irrigation days for start, end, every N days) before saving;
  - pending water work entries on the journal (a `status` filter, PENDING rows and their count);
  - lake `sources[]` as a structured multi-choice (four kinds) instead of free text;
  - the served parcels on the lake write (`parcelIds[]`), a parcel may be served by more than one lake;
  - on the lake read, the record count and parcel count that decide delete or archive, before the DELETE;
  - `farmId=all` on `GET /v1/lakes` for «Bütün bağlar» (view only).
  - `cancelledById` on `IrrigationJournalRowDTO`, so a cancelled log shows who cancelled it (IR1, AN-319; the log
    answer already carries it).
  - a dimensions → volume preview for the lake form (width, length, depth → `volumeMilli`, the same figure
    `trg_lakes_volume` stores on save), so the form prints «= {v} m³» while typing (P:3626, P:10448; AN-324, gate BG4
    G-1); until then the app shows «= — m³» for new dimensions and the saved lake's own volume for its own.
  - `responsibleName` and `taskTypeName` as written on `IrrigationJournalRowDTO` (the BR-22 pattern), so a deleted
    employee or task type and another user still read by name on the journal and the same-day lines (P:10385,
    P:10397; AN-325, gate BG3 G-12).
- **Done when:** each list answers its new filter / order; the preview returns the days; a lake write with two
  `sourceKinds` and two parcels reads back the same; the lake read carries both counts.

### Materials and tara

- **BR-52 Tara age.** Per party, FIFO by batch: days the oldest open tara is out, and a «qayıtmır» signal after the
  farm's `taraWarnDays` (default 30) (Q455 item 10).
- **BR-55 Tara reads.** Balance totals `inFarmMilli`, `outsideMilli`, `partyCount`; places of a type; inter-farm net per
  farm pair with `returnMilli`; receipt detail; `GET /v1/tara-moves?q=` (party name, type name, note; Q546) with party /
  type names; on the type row `inFarmMilli`, `outMilli`, their total `totalMilli` and `hasReceipts` (AN-90; the app
  shows «—» without them and sums nothing, BW8h4). BW8h5: on each `GET /v1/tara/balances` row the place's total
  `placeTotalMilli` (the app groups the flat rows by place and adds nothing up); on a TRANSFER move that takes back an
  earlier transfer `ret: true` (the journal's «Qaytarma», P:11586); the move's `partyName`; the summary, the inter-farm
  net and the receipt detail (by the move id: writer, value, «qaldı» income link) stay on the app's pending routes
  `GET /v1/tara/summary`, `/tara/transfers`, `/tara/receipts/{id}` until then. With BR-52 on the same balance rows:
  per type `ageDays`, `isWarn`, `batchCount`, `batches`, per place `placeAgeDays`, `placeAgeTypeCount`, `placeIsWarn`;
  with BR-50 the party's open `deposit` on its rows and on the ship / return moves; with BR-05 on `farmId=all` the
  store's `farmId` and the party's owning farms `sourceFarms`.
- **BR-56 Materials fields.** `hasBatches` on the stock row (Q399 a, AN-276); stock summary cards, value strip,
  unpriced counts (AN-78, AN-172); batch `place`, effective price after a late price, `lockedBy` (AN-88, AN-277);
  disposal `origin`, `parcelName`, unit price (AN-166); catalogue `category`, `level`, stock (AN-79, AN-230, AN-235);
  `StockLineResponseDTO.category: INVENTORY | AGROCHEMICAL | SEEDLING` (Q585 b); one name for the retro flag (purchase
  `retro`, tara move `isRetro`).

### Finance

- **BR-61 Shipments.** The shipment list and its figures; on the card the N5 links, tara lines and lot lines (Y-09, AN-112, AN-171).
  BW8j6 (2026-12-01): the card, close, reopen and reminder are on `/v1/finance/sales/{id}/…`; the app still calls
  `GET /v1/finance/shipments?farmId&status=OPEN|CLOSED|ALL&season=<year>&q&limit` (a 404 / 422 shows the empty list with
  «—» stats) → `{stats{count, revenue, net, completeCount, incompleteCount}, counts{open, closed, all}, seasons[],
rows[{id (the sale), docNo, businessDate, partyName, product, quantityGram, revenue, fullCost, net, marginPercent,
closedAt, ageDays, reminderDays, isOverdue}]}`, and reads on `ShipmentCardResponseDTO` when sent: `lines[]` (PRODUCTION
  / LOT / EXPENSE / TARA rows with amount, share and ₼/kq × 10⁴), `fullPerKgE4`, `revenuePerKgE4`, `netPerKgE4`,
  `costCategoryId` (the Logistika category «+ Xərc əlavə et» starts with) and `closedByName` (AN-305).
- **BR-62 Summaries (rest).** `/balances/today` (AN-103; called again since the Q596 b fix after BW8j2, 2026-12-01:
  `GET /v1/balances/today?farmId` `{payables: [{partyId, partyName, partyType, farmId, amount, overdueDays, openCount,
partyTotal}]}`, the registry parties' debts due today or earlier for «Verəcəyik — bu gün»; the real backend matches
  it as `/balances/{partyId}` and answers 422, the app lists no party rows); balances summary with aging and filters (AN-104); finance and
  capex summaries (AN-94); BW8j2: the section totals, the «+N tərəf · X» rest and the date range sum of the balance
  lists (Q555 a shows «—»); BW8j3: `GET /v1/finance/summary?farmId&kind=EXPENSE&year` `{total, years[]}` («Ümumi
  məsrəf») and `GET /v1/finance/capex-summary?farmId` `{total, initialCapital, grandTotal, categories[{name, ids}]}`
  (the Sərmayə cards and its category filter, which holds the «… — anbar alışı» names) stay called, a 404 / 422 is
  «—» (the Sərmayə filter then offers the registry's CAPEX categories); the due day and days late of what the farm owes a party (`DebtCoverResponseDTO` has no
  `dueDate`; Q596), the party detail's sales total, payments in and last movement (AN-104); inter-farm balances per pair (AN-102, `GET /v1/inter-farm` called since BW8j1). No longer
  needed (BW8j1): the kassa total across farms (AN-117, read from `GET /v1/dashboard/summary?farmId=all` `cash`, Q550
  a) and `hasOpening` per farm (AN-106, read from `GET /v1/cash-operations?op=OPENING&status=CONFIRMED`).
- **BR-63 Finance list filters.** `GET /v1/finance/events`: `q`, `channel`, `sort`, `group`, `state`, category by name
  across farms; rows with `paymentState` (PAID / OWED / PARTIAL / SETTLED / RETRO / VOID), `remainingQepik` and joined
  names (AN-93, Q558, Q559); detail names (AN-95); `GET /v1/accounts/cashbook?kind=` with per-kind counts and void ids
  (AN-105, Q551 re-decided b: the chips send `kind` = SALE / EVENT / PURCHASE / TRANSFER / CASH_OP / OWNER_WITHDRAWAL /
  PAYMENT_IN / PAYMENT_OUT) and `GET /v1/accounts/cashbook/summary?farmId&kind&q` `{amount, count}` of the live
  receipts (the ÖD chips' strip); cash-operation void id and counterparty (AN-119); sales list filters (AN-121); receipt
  link (AN-169). Cashbook rows (BW8j1, the frontend reads them when present): `status` + `voidReason` with a void
  receipt kept struck (D-22), `partyName`, `assignedByName`, `executedByName`, `note`, `isDeposit` (a beh), `link`
  (the record a targeted receipt covers), `farmId` on a `farmId=all` page (BR-05), and the ids next to `description`
  (`partyId`, `categoryId`, people; AN-302: `description` joins stored names, so a system category reads in English).
  Record lists (BW8j3, 2026-12-01; the app sends these on `GET /v1/finance/events` and the real backend answers 422 to
  the whole request, `src/app.module.ts:119-124`): `group` = PAYABLE / REST («Ödəniləsilər» / the rest; refused →
  the app drops the PAYABLE card and reads the rest without `group`, Q558 b), `state` = OWED (fully open) / PARTIAL /
  PAID (with the settled ones) (Q558 b, Q598), `q`, `channel` = LOCAL / EXPORT, `sort` + `order` (Q559 b; refused →
  the list shows its error and retry), `categoryId` as a comma list under «Bütün bağlar» (Q559 b; `@IsUUID`). On
  each row the app reads when present: `state`, `remaining`, `partyOwed` (the payee's open balance), `partyType`, the
  stored names (`categoryName`, `partyName`, `assignedByName`, `paidByName`, `description`, `product`), a sale's
  `covered`; on the page `meta`: `groupTotal`, `matchedTotal` (both Məsrəf groups), `scopeTotal` (before the filters);
  on the detail (`GET /v1/finance/events/{id}`) `paid`, `targetedPaid`, `advancePaid`, `generalPaid`, `payments[]`,
  `workers[]`, `workSource`, `lotTakes[]`, `createdByName`, `machineName`, `paidVia`, `overdueDays`, `dateFix`
  (AN-95). Without them the screens show «—» (figures) or join the names by id (D-j3).
- **BR-64 Maya.** Overview farm × fruit (AN-123); `maya/explain` filters by type, search, category and grouping
  (AN-114, AN-124); archived-season list (AN-173); deferred / carried-in cost per variety, the Y-04 carry (AN-135); income summary farm totals (AN-100).
  BW8j5 (2026-12-01, owner Q565 / Q566 re-decided): the app reads `GET /v1/finance/maya`, `/maya/forecast`,
  `/income-summary`, `/product-balance` once per open season with `seasonId` and shows each block as sent; it still
  calls (a 404 / 422 is «—»): `GET /v1/finance/maya/overview?farmId[&season=<closed ids>]` (the farm × fruit sale
  price ₼/kq and margin, each kvartal's harvest, cost and maya range, the attention block, the unallocated farm cost,
  the unpriced samples) and `GET /v1/finance/income-summary?farmId` without `seasonId` (the farm totals across seasons
  of «Satış xülasəsi», the Yerli / İxrac cards with their share, the Ziyan line). `GET /v1/finance/maya/explain` gets
  `type` (TARGETED / SHARED / FARM / MATERIAL), `q` (party, doc, description) and `categoryId`, `/maya/categories`
  gets `type` and `q`; the app groups the shares by record in the browser and reads when present on each share
  `recordKey`, `recordAmount` (the record's part in the figure), `description`, `partyName`, `assignedByName`,
  `paidByName`, `farmId`, `parcelId`, `parcelName`, `varietyId`, `sharePercent`, `crew[]`, `materialText`, and on the
  page `meta.recordCount` and `meta.noHarvestCost` (a variety's cost on kvartals without its harvest); on a category
  bar `sharePercent` (AN-304); on a `MayaVarietyResponseDTO` `youngHarvestGram`, `deferredAmount`, `carriedInAmount`
  and on `fruit` `youngHarvestGram` (the Əkmələr sort table, AN-135).
- **BR-66 Ziyan.** Set the value later (AN-110); manual category MATERIAL (`DamageCategory` lacks it); damage list `q`; summary totals for cards and month rows (AN-306, Q569).
  BW8j8 (2026-12-01, owner Q569 re-decided, rule «frontend logic first»): the app reads `GET /v1/finance/damage-journal`
  every page and `/summary`, and still sends: `q` on the journal (the object, the reason, the writer; only when typed,
  today a 422) and `PUT /v1/finance/write-offs/{id}/value {value: qəpik | null}` (a value written later on any journal
  row by its `id`; a 404 is an error toast). It shows «—» for the stat cards and the month header until the summary
  carries the totals across categories and per month (count, valued count, value, trees). A chip shows its category's
  count only when the summary has one row for it (Digər from a record by hand and a tara loss shows no count, «Hamısı»
  none). Owner rule 2026-11-30 «a loss always needs a reason»: the form requires `reason` (3 .. 200) on every record;
  please make `CreateDamageEntryRequestDTO.reason` required.

## P3: other open requests

### Core

- **BR-09 Exports (rest).** Finance exports (`type=fin|maya|mayaiz|ziyan|audit`; agree one path: vault
  `POST /v1/finance/export` or `GET /v1/exports?type=`, AN-115) with R-63 (no finance export for a role that does not see
  money); stock CSV `type=anbar` (AN-89), field-work journal «fw» (AN-144), monthly tabel as a sheet (AN-164), parties
  (AN-199); kvartal export header with the farm's term and cells «1-ci kvartal» (`parcel-export-csv.helper.ts:12-14,46`).
  BW8j9 (2026-12-01, owner Q571 b, Q606, rule «frontend logic first»): the kvartal list reads `GET /v1/parcels/export`
  and saves it under the `Content-Disposition` name. Still sent: every other type on `GET /v1/exports?type=` (`fin`,
  `maya`, `mayaiz`, `ziyan`, `fw`, `anbar`, and `tabel` with `month`: the monthly sheet, not the day-by-day
  `/attendance-days/export`); the Ziyan file with the journal's filters `category` (the backend values since BW8j8:
  PRODUCT, STOCKTAKE, MATERIAL, TREE_LOSS, MACHINERY, INFRASTRUCTURE, OTHER), `q`, `from`, `to`; the row count before
  every download `GET /v1/exports/preview?type=…` → `{rowCount}`, the CSV routes too (AN-307; a refusal shows «—» and
  the file still downloads). Kvartal file: the farm's term in its name too (owner Q132 b; the app's name
  `agri-<term>-siyahisi-<day>.csv`, the backend's `shoomla-kvartallar-<day>.csv`) and `farmId=all` for «Bütün bağlar»
  (BR-05; today 422, `CatalogueFarmQueryDTO` `@IsUUID`). «Baxır» includes export (Müzakirə 1f) on the code defaults
  too: the Agronomist's Land READ_ONLY (`rbac-matrix.ts:265`) has no EXPORT, so his kvartal file is 403
  (`effective-permissions.ts` gives read + export only to a stored VIEW level).
- **BR-72 Global search.** A search read across modules (AN-25); the full request is BR-89 in P2 (2026-12-02).

### Registry

- **BR-27 Landowner import.** `PartyImportRequestDTO.partyType` accepts LANDOWNER with the landowner fields (Q165 b).
- **BR-28 Customer import.** «Növ» (Fiziki / Hüquqi) → `legalForm`, other values refused (`party-import.service.ts:48`) (Q167 a).
- **BR-32 One name space.** A worker-category name equal to a live employee's full name is refused, and the other way round (Q304 a, Q318 a).
- **BR-33 Product category rename and delete, per farm.** `PATCH /v1/product-categories/{id} {farmId, updatedAt, name}`
  and `DELETE /v1/product-categories/{id}?farmId` (B3 rule) (Q493 a replaces Q223 a).
- **BR-34 Variety colour.** `PUT /v1/varieties/{id}/color {color}`, one colour per variety name (Q228 a, AN-222). The
  suffix and free-text ripening parts are withdrawn (Q493 a).
- **BR-74 System unit «dəst».** Seed a ninth system unit, `systemKey: SET`, short name «dəst», read-only (Q496).
- **BR-75 Variety changed on this farm.** `overridesBase: boolean` on the variety row, or the base `ripening` / `storageMonths*` (Q229 a, Q499).
- **BR-76 Party import row rules.** Name 2 .. 120, phone format; a name under another party type is a row error, not
  «skipped» (`party-import.service.ts:33-34,64`) (Z-17 b, Q542); a name an earlier line holds is a row error, not
  skipped REPEATED (P:9487, Q610 default a; gate BG1b G-50).
- **BR-80 Small registry items.** `POST /v1/task-types` and `POST /v1/materials/catalog` accept a new unit inline
  (AN-284, Q495); `GET /v1/parties?q=` from 1 character (today `minLength 2`, Q508); party `note` / `address` longer than 200 (Q509);
  `partyName` (as written, the BR-22 pattern) on `OpeningBalanceResponseDTO` rows (AN-288, Q514 a); a stable `code` (and
  the field key) on every row error of the import 422 `IM-rows`, next to the English `message`, so the app words it (AN-289;
  gate BG1b G-52).

### Land

- **BR-41 Trellis step and «Sahədə işlək».** `trellis` on `CreateParcelRequestDTO` (AN-128); stock state IN_FIELD
  (`MaterialBatchSource` / stock state), field return and write-off, reads `GET /materials/field`,
  `/parcels/{id}/field-records`, `/parcels/{id}/rows/{n}/materials`, `/parcels/{id}/field-materials` (AN-87, AN-182, AN-189).
  BW8j8 (2026-12-01): a Ziyan «Material» loss from a kvartal's field material is still sent as
  `POST /v1/finance/write-offs {clientUuid, farmId, businessDate, category: MATERIAL, parcelId, fieldMaterial (name),
description, quantityMilli, unit?, value?, reason}` (FIFO from the field records, no store move); the journal should
  then list it as a DISPOSAL row with its `parcelId` and the material's name.

### Field work

- **BR-44 Journal filters.** `GET /v1/work-entries` `keepPending`, `phi`, `parcelIds` (AN-50, AN-72, AN-150). The frontend filters on the client until then.
- **BR-49 Journal import.** `POST /v1/imports/work-entries {farmId, dryRun, rows}`, all or nothing like the other imports (Q160 b, AN-201).

### Materials and tara

#### BR-82 — Opening-stock import answers the matched catalogue name

- **Why:** the import preview should show the material as the catalogue spells it, not as typed (owner Q591).
- **Now:** `POST /v1/imports/opening-stock` answers per line without the matched material's name.
- **Request:** each answered line carries `materialId` and the catalogue `materialName` it matched (dry run and save).
- **Done when:** a line typed «topaz 100 ec» answers `materialName: "Topaz 100 EC"` with its id.

#### BR-86 — Tara journal: the opening stock is a count

- **Why:** the prototype writes a new type's opening stock as a count receipt («Sayım · Yeni gate yeşiyi · 5 (+5)», P:11732
  `kind:'sayim', ilkin:1`) and its «Sayım» kind filter lists it; the filter has 8 kinds (P:3111-3113, P:11586). Gate BG5
  G-24: the app shows OPENING as «Sayım» since 2026-12-02.
- **Now:** `GET /v1/tara-moves?kind=COUNT` leaves the OPENING rows out (`TaraMoveKind` has both; `kind` takes one), and
  an OPENING row's `countedMilli` is not documented (the app shows its `quantityMilli` as the counted figure when null).
- **Request:** `kind=COUNT` also lists OPENING rows (or `kind` accepts a list); an OPENING row carries
  `countedMilli = quantityMilli` (the type starts at nothing).
- **Done when:** a type created with `openingMilli: 5000`, then `GET /v1/tara-moves?farmId&kind=COUNT` lists its OPENING
  row with `quantityMilli: 5000, countedMilli: 5000`.

- **BR-51 Tara «onlarda qaldı».** A `TaraMoveKind` that books tara left with the party as income: party balance and income record in one transaction (Q455 item 10). The app's mock lists such a move in `GET /v1/tara-moves` with the pending kind `LEFT` (BW8h5).
- **BR-53 Sale and tara in one document.** `CreateSaleRequestDTO` accepts tara lines (`taraLines`), written with the sale (Q453 b). Sent inside the sale since BW8j4 (`[{typeId, quantityMilli, returns}]`, owner Q564 b): a sale with tara is refused (422) until then.
- **BR-57 Stock transfer between farms (R-34).** `POST /v1/stock-transfers` (requested by / handed over by, FIFO lines,
  inter-farm debt); `MaterialBatchSource` TRANSFER (AN-86).

### Finance

- **BR-58 Change the business date of a money record.** Old and new date both checked by the period lock (R-52, AN-108). Called as `PATCH /v1/finance/events/{id}/business-date {businessDate}` (pending since BW8j4; a 404 is an error toast).
- **BR-59 Own-harvest storage lot (N8).** `LotSource` own harvest; close and reopen (Sahib); remainder to Ziyan; expense `lotLinks` (AN-111).
  BW8j6 (2026-12-01, owner Q567 a): purchase lots use `GET / POST /v1/finance/lots` (+ `/{id}`); the app still calls for
  the rest (a 404 / 422 lists no own lot and shows «—»): `GET /v1/finance/storage-lots?farmId&status&q` (own-harvest
  lots, `counts{all, open}` over every lot of the farm, purchase ones included), `GET …/storage-lots/{id}` (own lot
  card), `GET …/storage-lots/options?farmId` (`{defaultWarnDays, products[{id, varieties[{id}]}]}`, the sorts the farm
  plants), `POST …/storage-lots {clientUuid, farmId, businessDate, productId, lines[{varietyId, quantityGram}], location
{kind OWN | EXTERNAL, partyName?}, warnDays, note?, overReason?}`, `POST …/storage-lots/{id}/close {farmId}` and
  `…/reopen {farmId, reason ≥ 3}` for a lot of either source (Sahib; the remainder to Ziyan and back). On
  `POST /v1/finance/lots` it sends, only when set, `location {kind: EXTERNAL, partyName}` (another party's place) and
  `warnDays` (not the orchard default). On `LotResponseDTO` it reads when sent the card's keys: `location`,
  `quantityGram`, `soldGram`, `remainingGram` (lot totals), `fullCost`, `isComplete`, `costPerKgE4`, `ageDays`,
  `warnDays`, `isOverdue`, `status`, `costCategoryId`, `remainderValue`, `createdByName`, `createdAt`, `closed`,
  `reopened[]`, `purchase{docNo, partyName, amount, state, remaining, dueDate}`, `varietyRows[]`, `expenses[]`.
- **BR-60 Expense line links.** `FinEventLineDTO` object group (AN-120, AN-170), shipment links `gsLinks` (AN-112), lot links `lotLinks` (AN-111). Sent since BW8j4 when filled (owner Q562 b): top-level `objectGroup` (`ALL` or a product id) of a Sərmayə, `shipmentIds[]` / `lotIds[]` of a load or lot cost, and a split line `{objectGroup, amount, varietyId?}` without `parcelId`.
- **BR-65 Other income.** `CreateFinEventRequestDTO.kind` INCOME («Xidmət / Digər gəlir», AN-97). The list (BW8j3,
  Q560 a): `GET /v1/finance/other-income?farmId` → a page of `FinEventResponseDTO` (income without a product, live
  only, newest first) with `meta.groupTotal` (the card's sum); called since BW8j3, a 404 / 422 shows no card.
- **BR-68 Cash count void.** `POST /v1/cash-counts/{id}/void {farmId, reason (≥ 3)}`, who / when kept, the kassa difference reversed in the same transaction (Q552 re-decided b: the × stays on the count row and sends this since BW8j1; a surplus already spent 409 OVERDRAFT; on an archived farm refused like the count itself, F09-1).
- **BR-69b Salary month figures.** BW8j7 (2026-12-01, owner rule «frontend logic first», AN-126): the «Maaş hesabla»
  banner and dialog read `GET /v1/finance/salaries` and keep, read when sent (without them «—»): `meta.calculatedCount`
  and `meta.pendingCount` (the banner's «{n} hesablanıb, {m} qalır»); on `booked`: `state` (PAID / SETTLED / OWED /
  PARTIAL), `remaining` (what the month still owes, its «Ödə — qalıq»), `note` (the note of a changed amount); on a row:
  `previous[{eventId, docNo, month, remaining}]` (earlier months still open, their «Ödə»). Under «Bütün bağlar» the
  banner asks `farmId=all` (BR-05). The dialog figures are `/finance/salaries/preview` (BR-08).
- **BR-87 Kassa refusals carry the live balance.** A write that would take the kassa below zero answers 409
  `OVERDRAFT`; openapi defines no `details` for it. On the void of a paid record (Məsrəf / Gəlir row) and of a kassa
  row (a receipt, a cash operation, a count) the app reads, when sent, `details {balance}` (qəpik, the kassa now) and
  `details.farmId` (a transfer's other side) and names them: «… {farm} kassasında qalıq {balance}, … {amount} — ləğv
  kassanı mənfiyə salar …» (`finance.voidExpense.spent`, `finance.voidPayment.spent` / `spentOp`; gate BG6 G-28,
  J4-19; the tara deposit of BR-50 the same). Without the figure it shows the same refusal without the balance. Done
  when: voiding a paid 300 ₼ sale on a kassa of 100 ₼ → 409 `OVERDRAFT` with `details.balance: 10000`.
- **BR-88 Finance reasons and notes longer than 200.** The forms stop at 200 letters (owner Q572 a, as the backend:
  `VoidFinanceRequestDTO` / `VoidPurchaseRequestDTO` / cancel `reason`, `CreatePaymentRequestDTO.note`,
  `CreateSaleRequestDTO.note`, `lateReason`, `dueLateReason`, `phiReason` maxLength 200), while the Handoff rule R-64
  says note and reason texts are unlimited and the server must not cut them. Please lift the 200 limit on those fields
  or confirm 200 as the rule (then R-64 is changed); the app follows the answer (Q509 / BR-80 precedent).

## Reply table

| BR                                                  | priority | backend answer (done / will do by &lt;date&gt; / will not: reason) |
| --------------------------------------------------- | -------- | ------------------------------------------------------------------ |
| BR-02                                               | P0       |                                                                    |
| BR-35                                               | P0       |                                                                    |
| BR-36                                               | P0       |                                                                    |
| BR-04                                               | P1       |                                                                    |
| BR-05                                               | P1       |                                                                    |
| BR-71                                               | P1       |                                                                    |
| BR-10a                                              | P1       |                                                                    |
| BR-10b                                              | P1       |                                                                    |
| BR-10c                                              | P1       |                                                                    |
| BR-10d                                              | P1       |                                                                    |
| BR-11                                               | P1       |                                                                    |
| BR-12                                               | P1       |                                                                    |
| BR-13                                               | P1       |                                                                    |
| BR-16                                               | P1       |                                                                    |
| BR-17                                               | P1       |                                                                    |
| BR-19                                               | P1       |                                                                    |
| BR-37                                               | P1       |                                                                    |
| BR-38                                               | P1       |                                                                    |
| BR-42                                               | P1       |                                                                    |
| BR-45                                               | P1       |                                                                    |
| BR-46a                                              | P1       |                                                                    |
| BR-46b                                              | P1       |                                                                    |
| BR-50                                               | P1       |                                                                    |
| BR-73                                               | P1       |                                                                    |
| BR-77                                               | P1       |                                                                    |
| BR-83                                               | P1       |                                                                    |
| BR-84                                               | P1       |                                                                    |
| BR-62a                                              | P1       |                                                                    |
| BR-67                                               | P1       |                                                                    |
| BR-78                                               | P1       |                                                                    |
| BR-79                                               | P1       |                                                                    |
| BR-06                                               | P2       |                                                                    |
| BR-07                                               | P2       |                                                                    |
| BR-08                                               | P2       |                                                                    |
| BR-15                                               | P2       |                                                                    |
| BR-20                                               | P2       |                                                                    |
| BR-22                                               | P2       |                                                                    |
| BR-23a                                              | P2       |                                                                    |
| BR-25                                               | P2       |                                                                    |
| BR-26                                               | P2       |                                                                    |
| BR-29                                               | P2       |                                                                    |
| BR-30                                               | P2       |                                                                    |
| BR-39                                               | P2       |                                                                    |
| BR-40                                               | P2       |                                                                    |
| BR-43                                               | P2       |                                                                    |
| BR-47                                               | P2       |                                                                    |
| BR-48                                               | P2       |                                                                    |
| BR-52                                               | P2       |                                                                    |
| BR-55                                               | P2       |                                                                    |
| BR-56                                               | P2       |                                                                    |
| BR-61                                               | P2       |                                                                    |
| BR-62                                               | P2       |                                                                    |
| BR-63                                               | P2       |                                                                    |
| BR-64                                               | P2       |                                                                    |
| BR-66                                               | P2       |                                                                    |
| BR-09                                               | P3       |                                                                    |
| BR-72                                               | P3       |                                                                    |
| BR-27                                               | P3       |                                                                    |
| BR-28                                               | P3       |                                                                    |
| BR-32                                               | P3       |                                                                    |
| BR-33                                               | P3       |                                                                    |
| BR-34                                               | P3       |                                                                    |
| BR-74                                               | P3       |                                                                    |
| BR-75                                               | P3       |                                                                    |
| BR-76                                               | P3       |                                                                    |
| BR-80                                               | P3       |                                                                    |
| BR-41                                               | P3       |                                                                    |
| BR-44                                               | P3       |                                                                    |
| BR-49                                               | P3       |                                                                    |
| BR-51                                               | P3       |                                                                    |
| BR-53                                               | P3       |                                                                    |
| BR-57                                               | P3       |                                                                    |
| BR-58                                               | P3       |                                                                    |
| BR-59                                               | P3       |                                                                    |
| BR-60                                               | P3       |                                                                    |
| BR-65                                               | P3       |                                                                    |
| BR-68                                               | P3       |                                                                    |
| BR-69b                                              | P3       |                                                                    |
| BR-81                                               | P2       |                                                                    |
| BR-82                                               | P3       |                                                                    |
| BR-85                                               | P2       |                                                                    |
| BR-86                                               | P3       |                                                                    |
| BR-87                                               | P3       |                                                                    |
| BR-88                                               | P3       |                                                                    |
| BR-89                                               | P2       |                                                                    |
| BR-01, BR-03, BR-31, BR-46c, BR-69, NEW-1 (confirm) | done     |                                                                    |
