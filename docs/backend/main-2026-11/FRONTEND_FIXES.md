# Frontend fixes to follow backend main cdf4568 (2026-11-30)

The frontend changes the three BX1 reviews list where the backend is right, or where the frontend adopts the backend
contract (Q441 a). Sources: `bx1-a-core.md` (A), `bx1-b-fieldwork.md` (B), `bx1-c-registry-land-finance.md` (C), all in
this folder. What the backend still owes is in `docs/backend/REQUESTS-2026-12.md`; the owner settled its seven open
decisions on 2026-11-30 (its «Owner decisions of 2026-11-30»). Decision #1 (BR-01, `.env` stays tracked as dev values)
needs nothing from the frontend. File paths are under `src/`; line numbers are from the 2026-11-30 working tree (uncommitted changes in
field work, users and drift), so check them before editing.

Priority: P0 = the real backend breaks sign-in or a screen today; P1 = a contract mismatch that makes a real write or
read fail; P2 = error texts, bounds and mappings (generic error today); P3 = cleanup after the contract re-vendor.

## P0

- [x] **P0 /me `permissions` breaks sign-in.** (Done FX1, 2026-11-30: both shapes accepted, mapping in
      `docs/inventory/drafts/fx1-me-permissions.md`.) The backend always sends `permissions: [{subject, actions}]` and
      `customRole {id, name} | null`; the frontend parses `[{farmId, role, modules, toggles}]`, so Zod fails, `parseOrThrow`
      raises CONTRACT and every `/me` fails. Parse the new shape; map subject `land` → `orchards`, `field-work` → `fieldWork`
      (the other 10 modules have the same names); derive `accessOf` from `actions`, applied to every farm until BR-13 gives
      per-farm levels; replace `roleName` with `customRole.name`. Files: `features/auth/schemas.ts:35-49,63,78`;
      `shared/api/apiClient.ts:136-146`. Source: A C1, A §3.1. Not observed at runtime (inferred from schema + parseOrThrow).
- [x] **P0 tenure money hidden for roles without Finance read.** (Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` FX2-19 .. FX2-21: absent = left out like a
      masked amount; the schedule read only with `canSee(…, 'finance')`.) `ParcelTenureResponseDTO.leaseFee` / `leasePay` are now
      optional (absent for such a role, e.g. AGRONOMIST); `GET /v1/parcels/{id}/lease-schedule` answers 403 and is journalled.
      Make both keys `.optional()` and treat «absent» as «hidden», not «no fee»; call the lease schedule only when the caller
      reads finance (from the new `/me.permissions`). Files: `features/land/schemas.ts:682-683`;
      `features/land/components/ParcelAttributes.tsx:74-94` (`:77` tests `=== null` only); `features/land/api/useLandQueries.ts:150-154`.
      Source: C 2.1.
- [x] **P0 water inside the completion.** (Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` FX2-1 .. FX2-9; Q584 re-decided as Q587 a, built.) Every WATER-group «Tamamla» is 422 `3.6.5-water` today. Send
      `waterHoursMilli` and `waterLakeId` (key always present, `null` for «Göl yoxdur») in `POST /v1/work-entries/{id}/complete`
      on every `needsWaterFact` line; drop the post-200 `PUT …/water` and its «Su faktı yazılmadı» path; map 422
      `3.6.5-water` and `3.10.5-fk` (field `waterLakeId`) to the water block. Files:
      `features/field-work/components/CompleteDialog.tsx:818-852` (body), `:859-881` (PUT afterwards);
      `features/field-work/types.ts:84-93`. Source: B C1, B §3.1; owner Q538 b (2026-11-30).
      Owner question: re-decide Q584 (complete without water when the lake read fails): the backend now needs the
      `waterLakeId` key and `null` would record «no lake» (B C5; `CompleteDialog.tsx:814-816`, `:862-866`; MORNING_QUESTIONS.md:2696).
- [x] **P0 water correction body.** (Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` FX2-10 .. FX2-14.) `PUT /v1/work-entries/{id}/water` takes `{farmId, waterHoursMilli, waterLakeId,
reason?}` (`waterLakeId` always sent, null allowed); the frontend sends `{farmId, lakeId, hoursMilli, reason?}` (422
      under whitelist). Rename; send `reason` only when hours already exist; map 422 `3.6.5-water-reason`, 409, 423 LOCKED;
      keep the Sahib / Menecer gate (`canWriteWater`, Q30 b). Files: `features/field-work/types.ts:102-107`;
      `CompleteDialog.tsx:869-875`; `features/field-work/components/EntryWaterBlock.tsx`. Source: B C2, B §3.2.
- [x] **P0 water read from flat keys.** (Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` FX2-15 .. FX2-17.) Rows carry `waterHoursMilli` / `waterLakeId` (required, no lake name); the
      frontend reads a mock-only `water {lakeId, lakeName, hoursMilli}`, so every real line shows «Su yazılmayıb». Read the
      flat keys; join the lake name from `GET /v1/lakes` without `active` (archived lakes are listed); retire the mock
      `water` extra. Files: `features/field-work/schemas.ts:330-337`, `:638`; `features/field-work/water.ts:25-30`;
      `EntryWaterBlock.tsx:44`. Source: B C3, B §3.3.

## P1: role-editor contract

- [x] **P1 `GET /v1/roles` shape.** (Done FX3a, 2026-11-30, `docs/inventory/drafts/fx3a-role-editor-contract.md` FX3a-1 .. FX3a-3, FX3a-24: both shapes
      parsed, the answer's shape decides; the app still sends `farmId` (BR-10a), which the backend ignores: the
      route has no query DTO, `role.controller.ts:23-36`.) Row = `{role, customRole, permissions: [RolePermissionResponseDTO]}` with
      `level` possibly `null`, plus `levels`, `grant`, `gatedBy`; no `farmId` query (422 under whitelist). Parse it; read
      without `farmId`; list custom roles from rows with `customRole != null` instead of `GET /v1/custom-roles`. Files:
      `features/registry/api/rolesApi.ts:20-36,150-156`. Source: A C2, A §3.2. The per-farm matrix stays BR-10a.
- [x] **P1 role writes.** (Done FX3a, 2026-11-30, `docs/inventory/drafts/fx3a-role-editor-contract.md` FX3a-6 .. FX3a-15; the organisation rows only, the
      per-farm rows keep their routes, BR-10a.) Write cells through `PUT /v1/roles/{role}/permissions` and
      `PUT /v1/custom-roles/{id}/permissions` with `{cells: [{subject, level | null}]}` (1 .. 33 cells; `null` = back to the
      code default); no `updatedAt` on these PUTs; map 422 `4.3-grant`, `4.3-money`, `4.3-parent`; 403 for an owner without
      every farm. Files: `rolesApi.ts:177-200` (sends `updatedAt`). Source: A C10, A §3.2.
- [x] **P1 allowed levels per cell.** (Done FX3a, 2026-11-30, `docs/inventory/drafts/fx3a-role-editor-contract.md` FX3a-5.) Offer only the cell's `levels` (dashboard, alerts, audit and the list subjects
      are [NONE, VIEW]; a FULL send is 422 `4.3-grant`). Files: `rolesApi.ts:10,24`. Source: A C9.
- [x] **P1 custom role create.** (Done FX3a, 2026-11-30, `docs/inventory/drafts/fx3a-role-editor-contract.md` FX3a-16 .. FX3a-19; `baseRole` = Q588's
      `VIEWER`; rename n-a, FX3a-23: the prototype has none.) Body `{clientUuid, name (≤ 60), baseRole}`; answer is `RoleResponseDTO`, not
      `{id, name, userCount}`; duplicate name = 422 `3.10.5-unique` (not 409 DUPLICATE); limit 20 = 422 `3.2.5-role-limit`.
      Owner decision #2 (2026-11-30): Q482 a stands, BR-10b asks the backend to make `baseRole` optional (absent =
      «Görmür» everywhere); until it ships, `baseRole` is required. Rename = `PATCH
/v1/custom-roles/{id} {updatedAt, name}` (whether the prototype has rename: not verified). Files: `rolesApi.ts:65-69,107-121`;
      `features/registry/components/NewRoleDialog.tsx:32`. Source: A C3, A §3.3.
- [x] **P1 custom role delete refusal.** (Done FX3a, 2026-11-30, `docs/inventory/drafts/fx3a-role-editor-contract.md` FX3a-20 .. FX3a-22.) Read rule `3.2.5-role-used` (not `role-in-use`); `details.userCount` is absent
      until BR-10d, so the text must work without the count. Files: `rolesApi.ts:139-148`. Source: A C4.
- [x] **P1 custom role on users.** (Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` FX2-24, FX2-25; the base `role` of a created role is Q588's default
      `VIEWER`.) Send `role` = the base enum and `customRoleId`; read `customRoleId` from
      `UserResponseDTO`; drop the `WithRoleId` widening (a custom role id inside `role` is 422 on the UserRole enum). A role
      change without `customRoleId` removes it (PATCH description). Files: `features/registry/api/usersApi.ts:27,34-64,84-85`.
      Source: A C5, A §3.4. Expect `userRowSchema` typecheck to fail on `customRoleId` after regeneration [Ehtimal].
- [ ] **P1 toggles and money gate (no change yet).** The frontend toggle model (`rolesApi.ts:44-52`) differs from the
      backend cells (A C6), the backend cuts writes without Finance read (A C7) and allows toggles below Tam (A C8). Keep
      the frontend logic (owner rule «frontend logic first»): owner decision #4 (2026-11-30) confirmed Q483 a / Q484 a /
      Q488 a / Q489 a / Müzakirə 1a, and BR-10c asks the backend to match it.
- [ ] **P2 user mail limit and scope.** Map 429 rule `3.2.5-mail-limit` (100 mails / 24 h) on create, resend and reset
      to its own text; check the 403 for a Sahib whose scope covers only some farms (not verified). Files:
      `shared/api/errorMessage.ts:12`. Source: A C12.

## P1: field work

- [x] **P1 base «Suvarma» out of the plan.** (Done FX3b, 2026-12-01, `docs/inventory/drafts/fx3b-p1-fixes.md` FX3b-17 .. FX3b-19.) Remove task types with `systemKey === 'IRRIGATION'` from the plan options
      (the backend answers 422 `3.6.5-irrigation`; the prototype also leaves it out, P:13968). Make the mock refuse it the
      same way; pending base-IRRIGATION lines from before still complete, with hours. Files:
      `features/field-work/components/PlanDrawer.tsx:703-707` (filters only `LEGACY_FERTIGATION`). Source: B C4, B §3.5.
- [x] **P1 lakes read.** (Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` FX2-9; the mock's `/v1/lakes` is open to the Operator.) Replace `GET /v1/lakes/options` (no such route) with `GET /v1/lakes?farmId&active=true`, paged
      (open to the Operator now); reuse the land read. Files: `features/field-work/api/fieldWorkApi.ts:205-210`;
      `features/field-work/schemas.ts:174-177`; reuse `features/land/api/landApi.ts:157-158`. Source: B §3.4.
- [x] **P2 hours ≤ 24 h.** (Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` FX2-6, FX2-14: a field error before sending; a DTO 422 on
      `waterHoursMilli` maps to the same text.) `waterHoursMilli` is an integer 1 .. 24 000; validate in the form (today only > 0) or at
      least map the 422. Files: `CompleteDialog.tsx:790-791`. Source: B C7. Decimal precision of the hours input: not verified (B §5).
- [ ] **P1 wage cells.** Day rate and piece rates follow `field-work:wage-rates` (rate max 100 000 000 qəpik);
      `canSetWage` follows `finance:wage-payments` CREATE instead of the role code (a custom role without it gets 403 on
      PAID / paidById / isCapex). Files: `features/field-work/permissions.ts` (`canSetWage`). Source: B C10, B §3.7. Needs the P0 `/me` fix first.
      FX3b (2026-12-01): not built. The day rate already reads `field-work:wage-rates` (FX1 `TOGGLE_CELLS`
      `fieldWork.SET_DAY_RATE`); `canSetWage` needs the `finance:wage-payments` cell, which the app's per-farm `Access`
      (modules + toggles) does not carry, and the system roles' defaults give the same answer (OWNER, MANAGER,
      ACCOUNTANT hold CREATE): it goes with the role-cell work of BR-10c.
- [x] **P2 mock lake rights.** (Done FX3b, 2026-12-01, FX3b-20: `/v1/lakes` guarded as the Reyestr module; the mock has no
      `GET /v1/irrigation/lakes` route yet, season water already reads `orchards`.) The mock guards `/v1/lakes` as module `irrigation`; the backend uses `registry:lakes`
      (lakes and `GET /v1/irrigation/lakes`) and `land` READ (season water). Files: `mocks/session.ts:105`. Source: B C8.

## P1 / P2: land, registry, finance

- [x] **P1 «Bu sezon su» from the irrigation read.** (Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` FX2-22, FX2-23.) Read `GET /v1/irrigation/parcels/{parcelId}/season-water?farmId`
      → `{seasonStartOn | null, count, hoursMilli}` (needs only land read); drop the mock-only `parcel.seasonWater`. Files:
      `features/land/schemas.ts:97-104`; `features/land/components/ParcelAttributes.tsx:119-140`, `:255`. Source: C 2.11, B §3.8.
- [x] **P1 archived farm.** (Done FX3b, 2026-12-01, `docs/inventory/drafts/fx3b-p1-fixes.md` FX3b-7 .. FX3b-16: the archived
      farm's `Access` entry denies every write and toggle, the settlement rights opt in with `settling`; one shell
      notice; `F09-1` text; the mock refuses the rest. Not offered yet, safe side: opening-balance cancel (inside the
      create dialog), write-off delete, fuel-move void and farm rename (no screen).) A view-only state for an archived farm except the settlement writes the backend allows
      (payments, cash operations and cancel, event / damage / opening-balance cancel, salary calculate, purchase void,
      work-entry cancel, farm PATCH, lock date / notice) and a text for 422 rule `F09-1`. The owner confirmed the backend
      rule on 2026-11-30 (decision #6, §54.4). Files:
      `features/farm-scope/components/FarmSwitcher.tsx:79-80` and every write button of the modules. Source: C 2.3, A C13.
- [x] **P1 FERTIGATION task type.** (Done FX3b, 2026-12-01, FX3b-1 .. FX3b-6; «Tamamla» keeps opening without a material
      line, P:11027.) The owner accepted the backend lock on 2026-11-30 (decision #3, replaces Q493 a):
      its material cell shows «always» as text for `systemKey === 'FERTIGATION'` (no toggle; a switch-off is 422
      `3.10.5-system`), and its active switch follows `row.locked`. Fix the comments that cite Q493 a
      (`features/registry/catalogTabs.ts:174`, `features/registry/schemas.ts:370`). Files:
      `features/registry/components/TaskMaterialCell.tsx:20-27`. Source: C 2.2.
- [ ] **P1 salary drafts.** Read `GET /v1/finance/salaries/pending` for the month drafts (the frontend does not read it
      today, grep). Files: finance salary screen. Source: C BR-69. FX3b (2026-12-01): not built; it changes where the
      «Bu gün» salary rows and the Məsrəf salary banner get their months, a finance slice with its own behaviour table
      against the prototype.
- [ ] **P2 geometry 422.** Map 422 `3.4.5-amount` on a geometry field (`rowGroups`, `rowSpacingCm`, `treeSpacingCm`,
      `sectionLengthsCm`, `sectionGapCm`) to its own text (the yearly contract sum no longer fits), not the lease-amount text.
      Files: `features/land/wizardErrors.ts:84`. Source: C 2.4.
- [ ] **P2 task type out of WATER.** Map 422 `3.10.5-water-facts` in the task-type form. Source: C 2.5.
- [ ] **P2 loss `clientUuid`.** One key per record kind: a key reused for a loss and a move is 409 DUPLICATE. Files:
      `features/plantings/components/LossDialog.tsx:82-83`. Source: C 2.6 (low).
- [ ] **P2 import caps.** `csv` ≤ 102 400 characters (422 VALIDATION) and ≤ 20 000 rows (422 IM-format): check before
      send or map both. `/imports/stock` is a frontend-only path. Files: `features/registry/components/PartyImportDialog.tsx:19-20,106`. Source: C 2.7, B (import cap).
- [ ] **P2 amount caps.** Worker-category `rate` / `rateFemale` ≤ 100 000 000 qəpik; purchase and tara amounts ≤
      `SUMMED_AMOUNT_MAX`; map 422 `3.0.9-2` (retro price out of the line range). Files: `features/registry/components/WorkerCategoryFormDialog.tsx:109-117`.
      Source: C 2.8.
- [ ] **P2 employee delete.** Map 403 `3.10.5-pending-salary` on delete too (today only edit / status:
      `features/registry/components/StaffFormDialog.tsx:217`, `StaffStatusCell.tsx:54`). Only custom roles hit it. Source: C 2.9.

## P2: irrigation module (`/irrigation`, now `ModulePlaceholderPage`, `app/router.tsx:4,29`)

Needs a logic map first: no `wiki/prototype/*Irrigation*` map exists (`task_plan.md:778`). Prototype: P:2365, tabs
P:10417. Source: B §3.8, B BR-46. The lake «moves» (fill / level / pump, P:10492-10579) have no backend route: decide in
the map (B §5).

- [ ] Logic map `wiki/prototype/Irrigation Logic.md` from the prototype (qrafik / jurnal / göllər).
- [ ] **Qrafik:** `GET /v1/irrigation/plans` (status ACTIVE / FINISHED / ALL, productId, from, to) and
      `/plans/summary` (active, finished, dueToday, overdue); «Yeni qrafik» `POST /plans`; «Sonlandır» `POST
/plans/{id}/end` with a reason; «Qrafiki sil» `DELETE /plans/{id}`, finished only (422 `3.18-plan-finished`);
      «Təkrarla» = a new schedule (no edit route).
- [ ] **Jurnal:** `GET /v1/irrigation/journal` (from, to, productId, parcelId, lakeId; LOG and WORK rows, cancelled logs
      struck through) and `/journal/summary`; «Suvarma yaz» `POST /logs` (clientUuid, parcel, day ≤ today, hours, lake and
      responsible optional, note; show `sameDay`); «Ləğv» `POST /logs/{id}/cancel` with a reason.
- [ ] **Göllər:** `/v1/lakes` CRUD with volume or dimensions and a note; archive / restore with `archiveReason` (3 ..
      200, owner only today, B C9); `GET /v1/irrigation/lakes` for year hours and the parcels each lake waters.
- [ ] Names by id (parcelNo, lakeId, responsible user / employee, taskTypeId, docNo); `farmId=all` works on these reads.
      Whether the Operator can read user names for `responsibleUserId`: not verified (B §5).
- [ ] Permission mirror defaults: Owner, Manager, Operator O Y D L; Agronomist and Viewer O; Accountant none.
- [ ] Irrigation module rights follow the backend: no irrigation without field-work read (G2 parent, W12-15; owner
      decision #7, 2026-11-30).

## P3: contract re-vendor and drift

- [x] Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` Re-vendor `api/openapi.json` from backend `cdf4568`; regenerate `openapi.gen.ts` and `contract.gen.ts`. Expected
      typecheck breaks: `userRowSchema` (`customRoleId`, A §3.4) and `lakeSchema` (six required keys `volumeMilli`,
      `dimensions`, `note`, `archiveReason`, `archivedAt`, `archivedById`; `features/land/schemas.ts:387-398`,
      `test/contractBW8e4.test.tsx`; C 2.10). Both are inferred, not compiled.
- [x] Done FX2, 2026-11-30, `docs/inventory/drafts/fx2-contract-main.md` FX2-26.) Remove from `mocks/contractDrift.ts` (the routes now exist; ratchet C-12 in `apiContractBw8a.test.ts:241-242` will
      flag them): `POST /v1/custom-roles` (`:239`, body needs `baseRole`), `DELETE /v1/custom-roles/{id}` (`:245`),
      `PUT /v1/work-entries/{id}/water` (`:431-436`, after the body rename, else new body drift). Source: A §4, B §4, C §4.
- [ ] Remove after the migration above (`GET /v1/lakes/options` done FX2, 2026-11-30; `GET /v1/custom-roles` done FX3a,
      2026-11-30): `GET /v1/lakes/options` (`:295-300`), `GET /v1/custom-roles` (`:233`),
      `PUT /v1/roles/{id}/modules/{id}` (`:221`), `PUT /v1/roles/{id}/toggles/{id}` (`:227`). Source: A §4, B §4. The
      two `PUT` routes stay while the per-farm mode calls them (FX3a, BR-10a).
- [ ] Keep (backend still lacks them): `GET /v1/roles` query `farmId` (`:214`, BR-10a), `POST /v1/roles/copy` (`:251`,
      BR-12), `farmRoles` on users (`:257`, `:264`, BR-11), farm-settings keys (`:165-211`, BR-06 / BR-07), lock-date preview
      (`:159`, BR-08), exports (`:575`, `:581`, BR-09), complete `agronomyReason` (`:418-424`, AN-75), work-entry previews
      (`:406-417`, BR-08), `POST /v1/imports/work-entries` (`:425-430`, BR-49), every domain-C entry (C §4: none satisfied).
- [x] New keys that need no drift entry after the re-vendor: `waterHoursMilli`, `waterLakeId` on complete (B §4). (Checked FX2.)
