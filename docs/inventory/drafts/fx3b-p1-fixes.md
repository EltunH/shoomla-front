# FX3b - the P1 fixes outside the role editor (fix slice, 2026-11-30)

Status: built (fix slice FX3b, `4c144b11`, `29bc9886`, `b0c71f20`, `92e21488`, 2026-12-01). Source: `docs/backend/main-2026-11/FRONTEND_FIXES.md` (the unticked P1 lines
other than the role editor), `bx1-b-fieldwork.md` C4, C8, §3 items 5 .. 7, `bx1-c-registry-land-finance.md` 2.2, 2.3.
Backend = read-only clone of `main` `cdf4568` (paths below are under its `src/`). Owner decisions of 2026-11-30
(`MORNING_QUESTIONS.md` «Backend `main` (`cdf4568`) yoxlamasının yeddi qərarı»): 3a (FERTIGATION locked, material
always, replaces Q493 a), 6a (an archived farm takes settlement writes only, rule `F09-1`), 7a (irrigation needs the
field-work read; the irrigation module is not built yet, so nothing to change here).

## Backend facts (code read, not run against a live backend)

- FERTIGATION: `registry/registry.constant.ts:58-62` `LOCKED_SYSTEM_KEYS.taskTypes = ['HARVEST', 'FERTIGATION']`;
  `registry/services/task-type.service.ts:117-130`: a locked row with `active: false` and FERTIGATION with
  `needsMaterial: false` are 422 VALIDATION rule `3.10.5-system` (`REGISTRY_RULE.systemRow`, `registry.constant.ts:89`),
  the material refusal with `details.field = 'needsMaterial'`. The migration forces material on and active (BX1-C row 31).
- Archived farm: `common/guards/farm-scope.guard.ts:90-99`: a write (not GET / HEAD) on a `@FarmScoped` route naming an
  archived farm is 422 VALIDATION rule `F09-1` (`common/constant/rule.constant.ts:15`, `common/helper/archived-farm.helper.ts`,
  `details.field` = the farm field) unless the handler carries `@AllowsArchivedFarm`. Organisation routes (users, roles,
  custom roles, units, `POST /farms`) name no farm and are not affected. The allowed list, pinned by the backend's
  `test/land/archived-farm.spec.ts:21-43` `EXPECTED_ARCHIVED_WRITES` and the decorator on each handler:
  `PATCH /farms/:id`; `POST /payments`, `/payments/wages`, `/payments/employees`, `/payments/:id/cancel`;
  `POST /cash-operations`, `/cash-operations/:id/cancel`; `POST /finance/events/:id/cancel`,
  `/finance/opening-balances/:id/cancel`, `/finance/damage-entries/:id/cancel`; `POST /purchases/:id/void`,
  `/fuel-moves/:id/void`; `POST /finance/salaries/calculate`; `POST /work-entries/:id/cancel`;
  `PUT /farm-settings/lock-date`, `/farm-settings/lock-notice`. The review's list missed `POST /fuel-moves/:id/void`
  (no machinery screen in the app). `PUT /farm-settings/lock-date/forward` (the delegate's forward lock) is not allowed.
- Base «Suvarma»: `field-work/services/work-plan.service.ts:570-573`: a plan line whose task type has `systemKey`
  `IRRIGATION` (`field-work.constant.ts:143-144`) is 422 rule `3.6.5-irrigation` (`:111`), `details.field`
  `entries[i].taskTypeId`. Only the plan create is checked; completing an existing line is not.
- Lakes: `land/controllers/lake.controller.ts:32-33` `@Requires(RegistrySubject.LAKES, READ)`; every system role reads
  lakes (`auth/models/rbac/rbac-matrix.ts:157, 200, 250, 298, 345, 391`). `GET /v1/irrigation/lakes` the same subject,
  season water `land` READ (BX1-B C8).

## Design (archived farm)

The app's write gates already live in one place per module (`features/*/permissions.ts`, from `useAccess()`), and
«Bütün bağlar» (OQ-2 c) is the farm-state gate the views add on top. 6a reuses that model instead of a new one:
`accessOf` marks the entry of an archived farm (`FarmAccess.archived`), `allowsOn` refuses every write and `toggleOn`
every toggle but «Pul məbləğlərini görür» on it (deny by default, like the backend), and the settlement rights opt in
by reading `settling(access)` (the same entry without the mark), like the backend's `@AllowsArchivedFarm`. The role
notice «Bu modulda rolunuz yalnız baxışdır» is not shown on an archived farm (the reason is the farm, not the role);
one shell notice says it instead (the «Bütün bağlar» notice pattern: an info `Callout`, `mb-[14px]`). A 422 `F09-1`
gets its own text through the shared `errorMessageKey`.

## Behaviour table

Sahib `sahib@`, Quba Bağı (f1) unless named. «Archived» = Şamaxı Bağı (f2) with `status: 'ARCHIVED'` in the mock (no
seed farm is archived and the app has no farm archive yet: the tests and the live run set it in the page's mock).

| #       | input / action                                                                               | expected                                                                                                                                      | source                                                               |
| ------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| FX3b-1  | Reyestr › Əməliyyatlar, row «Fertiqasiya», Sahib / Menecer, 1280 and 390                     | material cell is the text «həmişə (fertiqasiya)», no button                                                                                   | 3a; BE `task-type.service.ts:124-130`                                |
| FX3b-2  | same row                                                                                     | no active switch; the locked text «sistem qeydi — söndürülmür» as on «Məhsul yığımı»                                                          | 3a; BE `registry.constant.ts:60-62`; `catalogTabs.ts` `lockedStatus` |
| FX3b-3  | same row, Baxış / Mühasib / «Bütün bağlar»                                                   | the same text (no button for anyone)                                                                                                          | 3a                                                                   |
| FX3b-4  | mock `GET /v1/task-types?farmId=f1` FERTIGATION                                              | `locked: true`, `needsMaterial: true`, `active: true`                                                                                         | BE migration `LockFertigationTask.ts:14,20` (BX1-C row 31)           |
| FX3b-5  | mock `PATCH /v1/task-types/{fertigation}` `needsMaterial: false`                             | 422 VALIDATION rule `3.10.5-system`, `details.field` `needsMaterial`; row unchanged                                                           | BE `task-type.service.ts:124-130`                                    |
| FX3b-6  | mock `PATCH` `active: false` on FERTIGATION (or HARVEST)                                     | 422 rule `3.10.5-system`                                                                                                                      | BE `task-type.service.ts:118-122`                                    |
| FX3b-7  | header farm archived, any module                                                             | one notice «Bu bağ arxivdədir — yalnız baxış …» above the page; none on an active farm or «Bütün bağlar»; no «rolunuz yalnız baxışdır» notice | 6a; the «Bütün bağlar» notice pattern                                |
| FX3b-8  | archived, Sahə işləri (Sahib, Menecer, Operator)                                             | no «Plan yarat», no row «Tamamla»; a pending row's «Ləğv et» stays (Operator too, its CANCEL_PLAN toggle)                                     | allowed `POST /work-entries/:id/cancel`                              |
| FX3b-9  | archived, Maliyyə › Kassa (Sahib)                                                            | «Kassa əməliyyatı» primary stays; the void of a confirmed payment / cash line stays; the cash count off                                       | allowed cash operations and cancels; `cash-counts` not allowed       |
| FX3b-10 | archived, Maliyyə › Məsrəf (Sahib)                                                           | no «Məsrəf yaz»; a row's «Ləğv et» stays (event cancel, purchase void); the salary banner's button stays; «Ödə» on a debt stays               | allowed events cancel, purchase void, salaries calculate, payments   |
| FX3b-11 | archived, Bağlar / Əkmələr / Materiallar / Reyestr tərəflər and kataloqlar                   | no create button, no write switch (statuses as text, like «Bütün bağlar»)                                                                     | deny by default                                                      |
| FX3b-12 | archived, Dövr kilidi (Sahib)                                                                | the lock date can be changed (`PUT /farm-settings/lock-date`); a delegate (not the Sahib) cannot (`…/forward` is not allowed)                 | allowed list                                                         |
| FX3b-13 | a write answered 422 `F09-1`                                                                 | toast «Bu bağ arxivdədir — yalnız hesablaşma yazıları qəbul olunur (ödəniş, kassa əməliyyatı, ləğv, maaş, dövr kilidi).»                      | `archived-farm.helper.ts`                                            |
| FX3b-14 | mock: `POST /v1/work-entries`, `/v1/parties` on the archived farm                            | 422 VALIDATION rule `F09-1`, `details.field` `farmId`; nothing stored                                                                         | `farm-scope.guard.ts:90-99`                                          |
| FX3b-15 | mock: `POST /v1/payments`, `/work-entries/{id}/cancel`, `PUT /farm-settings/lock-date` there | pass the gate (the handler answers as on an active farm); `POST …/preview` (mock-only, BR-08) passes too                                      | allowed list                                                         |
| FX3b-16 | mock: reads on the archived farm                                                             | 200 as before                                                                                                                                 | `READS`                                                              |
| FX3b-17 | Sahə işləri › Plan yarat, task options (Sahib, Operator; 1280 / 390)                         | no «Suvarma» (base IRRIGATION), no legacy fertigation; «Fertiqasiya» and the user's own WATER types stay                                      | P:13968; BE `work-plan.service.ts:570-573`                           |
| FX3b-18 | mock `POST /v1/work-entries` with the base IRRIGATION task                                   | 422 VALIDATION rule `3.6.5-irrigation`, `details.field` `entries[0].taskTypeId`                                                               | BE `work-plan.service.ts:570-573`                                    |
| FX3b-19 | a pending base-IRRIGATION line from before («Tamamla»)                                       | completes with hours as built in FX2 (no change)                                                                                              | BE checks only the plan create                                       |
| FX3b-20 | mock `GET /v1/lakes` subject                                                                 | guarded as Reyestr (`registry:lakes`), every system role reads it; Operator and Aqronom still get the lakes in their screens                  | BE `lake.controller.ts:32-33`; rbac-matrix                           |
| FX3b-21 | a failed request on any of the above                                                         | the shared error text (unchanged)                                                                                                             | -                                                                    |

## FX3b built

Every row built; tests `src/test/fx3bP1Fixes.test.tsx` (14: 12 red on the old code, 2 green regressions FX3b-7 «no
notice on an active farm» and FX3b-20; then 14 green). Live run `scripts/parity/s3-bw/fx3b-app.mjs`, outputs
`scripts/parity/s3-bw/out/fx3b-app-1280.txt`, `-390.txt` (Şamaxı Bağı archived in the page's mock).

- **FERTIGATION (3a).** The mock seeds it with material on and locked, as the backend's migration does. That surfaced a
  bug the real backend already had: «Tamamla» on a «Fertiqasiya» line would open with a material line (any task that
  needs material seeds one), where the prototype opens it with none and its gate (P:7610 has no flag for it, P:11027;
  `fieldWork.test.tsx` FW-07 R2-2 went red). `CompleteDialog.tsx` no longer seeds a line for the system fertigation.
- **Archived farm (6a), how.** The app's permission model (`features/auth/permissions.ts`), not a new system: the entry
  of an archived farm carries `archived`; `allowsOn` refuses its writes and `toggleOn` its toggles but the money read
  (deny by default, as the backend); the settlement rights read `settling(access)`: finance `canSettle` (new: payments,
  cash operations and their cancel, the void of an event, the salary calculation; equal to `canWrite` on an active
  farm), `canPayWages`, the purchase void in Məsrəf, field work `canCancel`, the Sahib's `canLock`. The owner-only
  writes that are not settlement (season close, attendance approval, settings, catalogue delete, load / lot close,
  initial investment) add `!isArchived`; the delegate's forward lock is off (`…/lock-date/forward` is not allowed).
  The role notice «rolunuz yalnız baxışdır» is not shown there; one shell notice (`ArchivedFarmNotice`, the info
  `Callout` of the «Bütün bağlar» notices) is. Reyestr catalogue and party views read the role's rights from
  `settling` and gate the farm (as «Bütün bağlar»), so a writer sees the statuses as text.
- **Deviations (safe side: not offered although the backend takes them).** The opening-balance cancel (it lives inside
  the create dialog, whose button stays off), the write-off delete (its route was not checked), the fuel-move void and
  the farm rename (no screen yet). The mock's gate takes the farm a write names or the farm of the record its path
  names (the backend: only the named farm), and lets every `…/preview` through (mock-only dry runs, BR-08).
- **Suvarma (B C4).** The pending base-irrigation line Sİ-016 opens «Tamamla» with its water block for the Operator
  (live run, both widths); completing it is FX2's test (unchanged).
- **Lakes (B C8).** The change cannot be told apart by a read: every role list already allowed it (the guard's shared
  read rule); FX3b-20 pins the six roles' reads. The mock has no `GET /v1/irrigation/lakes` yet.
