# BS1 hand-over notes for BS2

Reported by the BS1 agents (2026-12-24). A line marked «check» is not verified yet.

## T2: land, plantings, field work, irrigation, machinery (track B)

Connect the routes that exist now:

- parcels: groups, variety-finder, preview, timeline (needs `group`, `parcel-timeline-query.dto.ts:13`), links, rows, row-list
- plantings: kpis, parcel-summary, preview, seasons, delete-check, row-trees, replant-check
- seasons: status, close-checks; harvest-window; `machines/{id}/work-entries`; work-entries preview, complete-preview;
  `imports/work-entries`

Decide / fix:

- Ownership split from `ownedAreaM2` / `leasedAreaM2` (`farm-response.dto.ts:41-48`; the DTO leaves the share to the UI).
- Lake `sources` / `parcelIds`, planting range sort and date differences: check live, then remove the drift entries.
- Mock differs from the backend: same-named categories merged across farms (backend: separate); attendance days newest
  first (backend: oldest first); `driverWage` hidden (the backend sends it unmasked on purpose, «Not masked (BR-20)»,
  `work-complete-preview-response.dto.ts:226`: the mock follows).
- Check: is the stored `taskName` of a system task English; the screen when `PlantingDeleteCheckResponseDTO.workEntries`
  is null.
- The machine type list stands in two schemas: a shared export made an import cycle that broke every test file.

Backend still lacks (requests): planting `lossOnlyCount`, `currentAge`, `lifeStage`, `lifePercent`; farm `orchardCount`,
ownership percents, `/v1/farms/rollup`; work row `taskUnit` and machine / implement / driver names. Check each once more
against the backend code before filing.

T2 did no live run.

## T1: auth, registry, agronomy, audit, dashboard, alerts, platform (track A; agronomy = track B)

- Recommendation form: on the real backend it still folds everything into `text` behind an `isApiMocking` condition.
  `CreateAgroTaskRequestDTO` now takes `target`, `materials`, `method`, `dueDate`, `varietyIds`, `repeatOfId`; the
  evaluation route exists. Remove the condition: one behaviour, mock or real.
- Check live: `/alerts/seen`, `/audit/fields`, `/search`, `/exports`, delete-impact / usage routes, `/parties/export`, the
  lock-date preview, `platform/*`.
- Audit: show `names`. Dashboard: use `lossYear`, `grandTotal`, `interFarm`, `partyCount`; the schema lacks
  `initialInvestment`, `capexTotal`, `todayWages`.
- `REFRESH_RETRY` (`error-code.constant.ts:10`): wait `Retry-After`, a bounded number of tries (read the backend's rule).
- Role mock: `VOID_LAKES` default, token check order, the `4.3-*` money refusals the backend does not have.
- `src/mocks/handlers/dashboard.ts` wraps the old `/dashboard/summary` of `handlers/finance.ts`: merge them (track C + A).
- `farmOverrides` exists only in the mock (BR-185 is not in the contract).
- `/agro-targets`: the 404 fallback is dead now.
- Check in the backend code: does `/me` without `SEE_MONEY` read dashboard, finance, machinery and audit as NONE (DTO text)?

Backend still lacks (requests): `/v1/users/{id}/permissions` (BR-185), `POST /v1/platform/auth/refresh` (BR-178).

T1 did no live run.

## T3: finance, materials, tara (track C)

- `maya/explain`, `salaries`, `events`: the counts come in `meta.sum`; the app looks in `meta`.
- `/finance/income-summary` answers one of two shapes (season or farm).
- Connect: storage-lots, `balances/today`, `balances/summary`, tara receipts, every preview (`scripts/parity/backend/out/t3-cmp1.txt`).
- Previews may leave money keys out (`overdraft.balance`, `unpricedMilli`).
- C4 must fix: a crew with its own schedule gets `schedule: null`, and BS1 hid its Kassa chip and reversed test am1 B1-10.
  That lost a feature. The same row still carries `payPeriod: row.period` (`crew-balance.service.ts:66-67`): show the chip
  from it (no «növbəti» date, the backend sends none), keep the click that writes the period, restore the test.
- Not opened live yet: the tara receipt window.
- Three tests removed (`oa6StockCategory` S6-7, S6-7b, S6-8: a stock row without a category). Checked: the backend derives
  the category from two flags (`stock-row.type.ts:67-68`), so a row always has one.

Backend issues to file after a check: the openapi marks keys required that are left out without `finance.SEE_MONEY`
(salary `remaining`, party `balance` / `aging`, expense amounts, lot `amount` / `price`); the shipment row `oneOf` has no
discriminator mapping.

- C4: the old test J4-5 named «load and lot links are sent» but only read the drift list. It is deleted; write the real test
  (`shipmentIds` / `lotIds` in `POST /v1/finance/events`).
- C2 (Q757 a): the Manager writes a tara deposit. Facts, `tara-deposits.spec.ts:239-266`: ships / sales / returns 201 at the
  default Finance level, 403 at Finance «Baxır»; without SEE_MONEY a deposit is taken in (201, keys left out of the answer)
  but never paid back (403).

## Orchestrator decisions for wave 2 (2026-12-24)

- B2 owns the `/finance/maya` schema change (keys left out without `SEE_MONEY`) and checks every reader; C5 takes it over
  later.
- B2: F-2 and F-5 go before F-3.
- B2: age, life stage and loss badge code stays (owner 2026-11-30). The mock drops the four keys the backend lacks; the
  display keeps one test on a fixture that carries them.
- A4: the Accountant reads plantings in the backend (`rbac-matrix.ts:186`), our default list gives no access: check the
  menu and the route with `muhasib.a`.
- A4: a Manager without `SEE_MONEY` opens the dashboard and it asks `GET /finance/payroll-today` and
  `GET /balances/summary`; both answer 403 (seen live by C1). Do not send them without the right, then remove the two
  allowed 403s from `scripts/parity/backend/live-c1.mjs`.
- A2: F2 (hidden amounts must not wipe stored rates) starts after A1 is merged; the shared delete dialog (F1, F8) is A2's,
  A3 only reads it.
- C2 starts after C1 (shared `cash-persons` and refusal texts); its mock preview is fixed first, then fix 3.
- C3 / C4 / C5: with Finance open and `SEE_MONEY` off six answers break our schemas (seen live by A1, keys listed in
  `a1.md`): `/finance/income-summary`, `/finance/shipments`, `/finance/storage-lots` (C3), `/accounts/cash`,
  `/finance/capex-summary` (C4), `/finance/maya/overview` (C5). Hidden is «—» or «gizli», never 0.
- A4: A1 says the dashboard asks no money route without the right any more; confirm it at the BS3 merge with
  `live-c1.mjs` and drop its two allowed 403s then.
- B3: `POST /v1/imports/work-entries` exists (`field-work/controllers/work-import.controller.ts:25`); `fieldWork/schemas.ts:1351`
  still says «NOT IN BACKEND YET». Connect it on the real shape.
- A3: search the whole `src/modules` before writing «no such route»; the comments «NOT IN BACKEND YET» in
  `registry/api/{workers,varieties,tasks,materials}Api.ts` are old, the routes exist.
- B1 left: hand-typed row numbers of the wizard's material step count over the whole kvartal and do not follow a removed
  group (the user corrects them).

## Orchestrator decisions for wave 3 (2026-12-24)

- C3 owns the `meta.sum` change of `finance/schemas.ts` for its own lists; C4 (same track, next) does the rest the same way.
- The void of an expense row picks its address by the document: tara = C2, lot = C3, fuel = C4. No branch may fall through to
  `/purchases/{id}/void`.
- C3: a preview answered 4xx never opens the save.
- C4: the backend imports employees and opening balances, the app has no button (owner question Q758, default: not added).
- B3: F-4 / F-5 are money (a Manager without the money right picks «Verildi» and a debt is written): `worker-deep`, live check with
  the written payment read back. The mock is corrected before F-1, F-2 and F-13.
- C4 (C3 for the lot rows): the mock answer of `POST /finance/events/{id}/cancel` differs from the contract in 30 places (C2);
  the backend sends no `taraReceiptId` on it, the app opens the count dialog by `sourceModule: 'tara'`: drop the mock's key.
- BS5 scenarios, not reachable live in the slices: failed preview of a planting, refusals of a tree move and a replanting, reopening a
  season with sales (423), deleting a party with an open tara deposit or a fuel debt, R-52 texts with a real lock date, a network
  error and 429 during refresh.
- BS4 review, C2: another farm's place picked in a tara form takes the same-named type, else the first one (`TaraReceiptForm.tsx:130`,
  `TaraCountForm.tsx:231`). Judge whether a silently picked other type can be saved by mistake; an empty choice is safer.
- BS5, tara: closed period (423), archived farm, `HARD_CAP_RETRO`, `R-28`, credit purchase.

## Orchestrator decisions for wave 4 (2026-12-24)

- B4 starts on `bs/b` after the B3 commit. F-5 (lake rights): two conditions stand in the backend, `farm-cells.ts:231` (the lakes cell
  must have UPDATE, from the registry level) and `farm-cells.spec.ts:150,333` (`VOID_LAKES` gives nothing while Irrigation is NONE):
  follow both, one test per case.
- B4: F-6b first; live check = edit a lake twice and compare the served kvartals before and after.
- B4: «today» comes from the browser, in the backend from the farm's time zone; note it for BS5 (a run near midnight).
- A4 starts on `bs/a` after A3. Fix 1 (search breaks on a salary row without `partyName`) first, live with the Manager and the Viewer.
- C4 is cut in two on `bs/c`, after C3: C4a (rows 1-29: expense, capital, cash, lock), C4b (rows 30-53: debts, payments, wages,
  salaries). Both `worker-deep`. C4a order: the fuel void, then answers that save but show an error (double entry risk), then the
  rest. C4b order: `categoryId` of a split wage, the salary preview (a failed preview never sends the full amount), then the rest.
- C5 after C4b. Fixes 1 and 2 first, each live: a loss value written and read back; a forecast tonnage changed by a reader who cannot
  see the price, the Owner reads the price back.
- B5 is cut in two on `bs/b` after B4: B5a (agronomy and machines), B5b (fuel, money; `worker-deep`). B5a needs B3's
  `recommendationId`. B5b: an operation that was saved must never look like an error.
- A5 on `bs/a` after A4: fixes 1-5 first (the panel does not open on the real backend); the export is saved in the format the
  backend really sends. The support session choice «Mən» touches B files: A5 does it after the wave merge.
- Pattern for the BS4 review, found in A2, C2, C5: a hidden or unread value that a form sends back as null or 0. Search every PATCH / PUT
  body for it.
- BS5, field work: PHI refusal of a late spraying, a deleted kvartal or driver, a wage of 0 ₼, the task type of a job deleted (R-9).

## Hand-overs of waves 3 and 4 (2026-12-24, orchestrator)

For BS4 (review):

- Values that only the mock sends (as `belowNorm` totals, B5b): search every optional schema field and check whether the
  backend sends it; one that it does not send is filed as a request and leaves the shared mock.
- `answers-report.mjs` names the test files of each difference now: one file alone is mostly that test's made-up answer
  (`landListSorts`, `landLiveTreesLf2`, `landDetailCellsA`, `land`, `txfTermSort`, `contractBW8j1`), several are the mock.
- `src/mocks/handlers/dashboard.ts` still wraps the old `/dashboard/summary` of `handlers/finance.ts` (A4).
- The text «TA-001 pul qeydi TA-001 tara qəbzinə bağlı idi» repeats itself on the real backend (one number for both).

For BS5 (scenarios), not seen live by the slices:

- Custom roles in attendance, irrigation and lakes (B4); «today» of the browser against the farm's time zone.
- C3: locked period, archived orchard, PHI, export sale from the form, sale with tara left, over 100 open lots.
- A4: 390 px, English, `namesApproximate`. A3: export over 50 000 rows, line break in a party's note in the file.
- A5: work plan form in a support session, expired link, export limit, 429, refused invitations.
- B5b: R-53 at the fuel purchase, 390 px. C4a: the texts of `3.8.5-source`, `3.9.5-employee`, `3.8.5-salary`.

For BS6 (security):

- «Çıxış» of the platform admin ends all sessions of that admin and a running support session: compare with the backend's
  own spec. No live script presses it.

Backend requests to file from the tables: «Bağ» column in `parties/export?farmId=all` (A3 R1), `responsible.id` as a name
in the audit catalogue (A4), preview of a tank count (B5b R-1), `belowNorm` totals (B3 R-11), a person who left stays on a
corrected day (B4 R-10), `repeatOfId` typed wrongly in openapi (B5a), money keys required in openapi but left out without
`SEE_MONEY` (C3, C4a).

## BS4 review, part A (access, registry, platform), 2026-12-24

Range `c502dd91..0dc15c24`; reviewer read only. Findings, all given to a fix agent on `bs/a`:

| #   | Kind | Finding                                                                                                        |
| --- | ---- | -------------------------------------------------------------------------------------------------------------- |
| 1   | bug  | Support session of customer B shows user, orchards and rights of customer A from the cache (Back, then end)    |
| 2   | bug  | Platform payment: answer lost, amount corrected, same `clientUuid`: the first amount stays, the app says saved |
| 3   | risk | The same fixed key in employees, brigades, parties, roles, users, orchards, customers, notes, plantings, tara  |
| 4   | risk | A stored user whose answer was lost is refused by the form's own name check on the repeat                      |
| 5   | nit  | A customer's sign-out in another tab ends the Super Admin's support view                                       |
| 6   | nit  | Untrue «not in the backend yet» comments                                                                       |

Still open for finance, after C4b and C5: the fixed key in `IncomeDrawer`, `ExpenseDrawer`, `CapexDrawer`, `CashOperationDrawer`,
`CashCountDialog`, `OpeningBalanceDialog`, `StorageLotForm` (and what C4b leaves in `PaymentDialog`, `SalaryDialog`).

Not reached by the reviewer: value wording of the audit (`change.ts`, `value.ts`, `search.ts`), the inside of
`CatalogImportDialog`, errors of `AccountActions`, export screens, details of the platform's session, audit and licence views.

## BS4 review, part B (land, field, machines, stock), 2026-12-24

| #   | Kind | Finding                                                                                               | State                            |
| --- | ---- | ----------------------------------------------------------------------------------------------------- | -------------------------------- |
| 1   | bug  | Fixed `clientUuid` in tara, planting, loss, replant and parcel forms (as A-2)                         | fix on `bs/a`                    |
| 2   | bug  | «Təkrar lazımdır» loses the chosen sorts: the recommendation is stored for the whole parcel           | fix on `bs/a`                    |
| 3   | risk | Tara receipt / count takes the first type when the picked orchard has none of that name (owner Q89 a) | fixed, Q762 a (owner 2026-12-25) |
| 4   | nit  | A corrected water fact leaves the irrigation journal old for 30 s                                     | fix on `bs/a`                    |
| 5-6 | nit  | Untrue «not in backend yet» comments                                                                  | fix on `bs/a`                    |
| 7   | q    | Planting edit after a 409: the old form values are sent with the fresh `updatedAt`                    | facts asked from the fixer       |

Not reached: `EntryDetailDialog`, `StockView`, `FuelMoveDetail`, `JournalImportDialog`, `SeasonsPanel`; whether each `.optional()` key
of land, plantings, field work and materials is required in the DTO.

## BS4 review, part C (finance), 2026-12-24

Range `c502dd91..08ca05c4`. All given to a fix agent on `bs/c`, 11 only as a request.

| #   | Kind | Finding                                                                                                                |
| --- | ---- | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | bug  | The void of a paid debt tells the person to write a reverse cash operation: false money, and the record stays blocked  |
| 2   | bug  | A cash count whose kassa changed meanwhile is refused and the screen says nothing                                      |
| 3   | risk | A third decimal of a price is rounded silently in the lot, fuel and material purchase                                  |
| 4   | risk | A payment can leave with the amount of the whole debt right after one record is picked                                 |
| 5   | risk | A debt partly covered by a general advance cannot be voided on screen, the backend allows it                           |
| 6   | risk | The loss form asks for a description of stock material and never sends it                                              |
| 7-9 | nit  | Two void refusals in general words; four forms keep the save open under a refusal; `overReason` after a failed preview |
| 10  | nit  | Two caches not refreshed after a void; five untrue comments                                                            |
| 11  | q    | A count's reason can be stored for another difference than the one seen (request to the backend)                       |

Not reached: export files, `MayaExplain`, `MayaAttention`, `MovementDialog`, income and capital cards, shipment and lot lists,
`TaraCountForm`, `TaraTypeForm`, `TransferDialog`, `BulkPriceDialog`, `StocktakeDialog`. For the cross-module reviewer.

## BS4 review, part D (cross-module, unread screens), 2026-12-24

Range `c502dd91..08ca05c4`. Fixes go to `bs/a` after the parts A and B are committed there.

| #   | Kind | Finding                                                                                                                                                     |
| --- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | bug  | The job completion stays shut on an old fuel shortage after fuel was bought (`useFieldWorkQueries.ts:136-148`, `CompleteDialog.tsx:896`)                    |
| 2   | bug  | «Toplu qiymət» drops a wrongly typed price without a word and says saved (`BulkPriceDialog.tsx:51, 86-104`)                                                 |
| 3   | risk | The lakes card links the Accountant into a closed section (`LakesCard.tsx:62-67`; owner Q115 b already settles it in `ParcelAttributes.tsx:153-154`)        |
| 4   | nit  | Links into closed sections for custom roles: `SeasonsPanel.tsx:601-614`, `SeasonSortDialog.tsx:149-162`, dashboard finance cards, `MayaExplain.tsx:150-153` |
| 5   | nit  | `FuelMoveDetail.tsx:101-109` asks for the work entry without the field-work right                                                                           |
| 6   | nit  | Caches of other modules left old for up to 30 s: party edit, sale, lock date, catalogue import, material writes, search                                     |

State on `bs/a` (tests `src/test/bs4DeReview.test.tsx`, live `scripts/parity/backend/live-bs4de.mjs`): 1, 2, 3 fixed; 4 fixed on the
dashboard; 5 fixed; 6 fixed for a party edit, the lock date, a catalogue import and the field return / write-off. Fixed in
the finance commit (`src/test/bs4DeFinance.test.tsx`): the rest of 4, the sale of 6. The search of 6 is left as it is.

Left open by this reviewer and given to part E: rights line by line, units and shared types, error codes of the journal import,
`IncomeView`, `IncomeLotBlock`, `LotLinks`, `ShipmentLinks`, the rest of `SeasonsPanel` and `MayaExplain`.

## BS4 review, part E (rights line by line, units), 2026-12-24

About 55 rights compared, 8 differ; 30 of 36 shared field names compared, one differs. No factor lost or applied twice, no
date shift, no unknown enum value found. Fixes go to `bs/a` together with part D.

| #   | Kind | Finding                                                                                                                                                                                                 |
| --- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | bug  | Finance lowered to «Baxır»: `canReadSalaries` (`finance/permissions.ts:25`) stays open, the salaries read answers 403 and the whole «Bu gün» block fails (`financeApi.ts:683`; `farm-cells.ts:106-112`) |
| 2   | bug  | A custom or raised role with field work «Tam» gets the water fact form and a 403 (`field-work/permissions.ts:32`; `work-entry.service.ts:419-421` wants the system role Owner or Manager)               |
| 3   | risk | Without the money right six kinds of void are offered and refused (`ExpenseTable.tsx:194-197`, `IncomeCards.tsx:262-263`, `CashbookCard.tsx:50-55`); a plain paid expense may be voided                 |
| 4   | risk | «Bütün bağlara eyni» of the lock sends farms without the right, and the backend refuses all (`PeriodLockDialog.tsx:282-299`; `farm-settings.service.ts:314`)                                            |
| 5   | risk | Completion for a role without Materials: the material part is empty without a word (`CompleteDialog.tsx:208, 1437`)                                                                                     |
| 6   | risk | The Agronomist sees «—» for the machine of a job: request `machineName` on the work row (the app reads it already, `schemas.ts:343, 613`)                                                               |
| 7   | nit  | Delete and void of machines and fuel hidden from a role with Machinery «Tam» (`FuelTab.tsx:45`, `MachineCard.tsx:102`, `ExpenseTable.tsx:190`)                                                          |
| 8   | nit  | `irrigation.VOID_LAKES` with field work «Görmür»: the app hides it, the backend reads the stored level                                                                                                  |
| 9   | nit  | The backend's mark 9999 («more than the whole solution») is shown as «+9999%» (`AgronomyCard.tsx:160`, `CompleteDialog.tsx:748`)                                                                        |

State on `bs/a`: 2, 5, 9 fixed; 7 fixed for machines and fuel. In the finance commit (`src/test/bs4DeFinance.test.tsx`,
`bs2C4aExpenseCash.test.tsx`; 1 and 3 also live, step 5 of `live-bs4de.mjs`): 1, 3, 4 and `ExpenseTable.tsx:190` of 7 fixed.
6 is a request to the backend. 8 is left: without field work the irrigation page itself is closed (`router.tsx:26`, owner
decision 7a), so the button cannot be reached. Known limit of 3: a material or lot purchase entered as retro (it never
touched the box) is marked paid too, so its void may be hidden from a reader without the money.

An amount with a third decimal is an error on its field in the machine, plan, tara receipt, tara type, employee and worker
category forms; the one rule is `src/shared/lib/isMoney.ts`.

Found by the reviewers of B and C and settled with it: the planting and the tara type edit keep the lock of the moment the
form opened (a second save after a 409 used to overwrite the other person's edit); a tara type whose answer was lost is saved
again under the same key. Not a finding: `MachineFormDialog.tsx:219` is the key of a new machine type, the machine itself has
the content key of `useRetryKey`.

The void of a transfer between two farms needs the right on both (`cash-operation.service.ts:278-283`): left as it is. The
cashbook row does not name the other farm, so the button cannot know; the void dialog says the refusal in words
(`VoidMovementDialog.tsx`, `setIsOutOfScope`). Request to the backend: the counter farm on the cashbook row.
Not compared: `everyDays`, `overdueDays`, `phiDays`,
`reiHandDays`, `reiMachineDays`, `remainingDays`; the backend side of `sharePercent` and of a sale's `unitPrice`.
