# Inventory: finance - a credit tara purchase without a supplier (group BF, slice BF3, Q631 a)

Status: draft
Scope: group BF (`task_plan.md` «Phase BF», BF3): owner default Q631 a (`MORNING_QUESTIONS.md:4045-4057`,
`docs/questions/open-2026-11-23.md:3958`, «Default: a … Built: c»): the debt of a credit tara purchase written without
a supplier stays on its Sərmayə event («veriləcək»); when a supplier is written on the event later, it becomes a normal
supplier debt and is paid by the normal payment (the backend gives a way to write `partyId` on the event). Built today:
c (the event stays «veriləcək», nothing pays it). Backend document: OD-e-1 / BR-77 (`docs/backend/FINAL-2026-12.md:103-106`,
`:4951-5008`, Rules `:4994-4999`).
Prototype: P:6244-6275, P:11632-11634, P:11784-11800 (the tara receipt money block: «Təchizatçı (istəyə bağlı)»,
«Nağd» / «Nisyə (veriləcək)»), P:11682-11687 (the «sərmayə» record of the purchase: `party` = supplier or empty,
`paid` false on Nisyə), P:10936 (Sərmayə row «Ödə» only when the party owes), P:16085-16104 (detail «TARİXİ DÜZƏLT»:
«Məbləğ, tərəf və kateqoriya dəyişmir …»). Maps: `wiki/prototype/Materials Tara Modals Logic.md:146-180`,
`wiki/prototype/Finance Investment Logic.md:62-68`, `wiki/prototype/Finance Record Detail Logic.md:63-74`.
Gate: docs/inventory/gates/bf-group.md
API: no route writes `partyId` on an event: `/v1/finance/events/{id}` has GET only (`api/openapi.json:16134-16244`),
cancel `:16245`; `POST /v1/tara-moves/purchases` requires `partyId` on credit today (`api/openapi.json:13264`, BR-77
asks it optional). Planned BR-new-BF3-1: `PATCH /v1/finance/events/{id}/party` `{farmId, updatedAt, partyId}` on an
OWED event with no party and no payment (or a new key on BR-77). The app sends the pick; the balance, the FIFO and the
debt state stay the backend's.
Owner answers used: Q631 a (default), Q593 a («Təchizatçı» optional on credit, OD-e-1), Q3 (a money record is a finance
write), Q372 a / OQ-2 c («Bütün bağlar» view only), decision 6a (archived farm: settlement writes only), owner rule
«confirm destructive actions» (not destructive here: a pick, no confirm), owner «request buttons busy». New question:
Q639 (where and how the supplier is written later).
Live: `scripts/parity/bf/bf3-capex-noparty-proto.mjs` → `scripts/parity/bf/out/bf3-capex-noparty-proto.txt`
(2026-12-02, owner export, Sahib Quba Bağı): the owner data holds no such record; one written: toast «TA-034 yazıldı ·
SR-009 sərmayəyə düşdü (nisyə → verəcək)»; the Sərmayə row «Tara — Plastik yeşik · SR-009 · 02.12.2026 · — · Tara
alışı — 3 ədəd (TA-034) · SR-009 · ödənilib · 45 ₼», buttons only «Ətraflı bax» and «Ləğv et» (no «Ödə»); the detail
«Tərəf —», «Status ödənilib — ödənişlə bağlanıb», «Ödənilib 45 ₼ — tərəfə edilən ödənişlərdən bu qeydə düşən pay»,
«QALIQ 0 ₼», «Məbləğ, tərəf və kateqoriya dəyişmir …»; Kassa «Verəcək — kənar» lists no such debt. The prototype thus
shows a debt nobody paid as paid: its FIFO pays the empty party with payments that name no party (rule read: the
detail «tərəfə edilən ödənişlərdən bu qeydə düşən pay»; which payments, not verified).

App today: the tara form sends a credit without a supplier (`src/features/materials/components/TaraMoneyBlock.tsx:142-154`,
label «(istəyə bağlı)»); the mock writes the event `payment: OWED`, `partyId` null (`src/mocks/handlers/tara.ts:1550-1559`,
the event `:877-895`); the Sərmayə row shows party «—» (`src/features/finance/components/CapexView.tsx:159-163`) and the
state badge (`:169-174`); «Ödə» only with a party (`src/features/finance/components/ExpenseTable.tsx:188-215`); the
detail lists «Tərəf» «—» (`src/features/finance/components/ExpenseDetailDialog.tsx:97`) and offers only the date fix
(`:145-153`); the payment routes need a live party or a worker category (`src/mocks/handlers/finance.ts:879-892`
`payeeOf`); a typed expense refuses a party-less credit (`:1934`). The MSW seed has no such event (to add, DoD 5).

Element rows: 16.

| id   | element                                                                                                                            | prototype                                                              | status (planned) | ref (planned)                                                                  | now                                                                                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-1  | Tara receipt money block: «Təchizatçı (istəyə bağlı)», «Nağd» / «Nisyə (veriləcək)», due date optional                             | P:6244-6275, P:11784-11800; live W form                                | built            | src/features/materials/components/TaraMoneyBlock.tsx:142                       | Q593 a                                                                                                                                                      |
| T-2  | A credit purchase with no supplier writes a Sərmayə event, owed, no party                                                          | P:11682-11687; live W toast                                            | api-need         | BR-77                                                                          | mock `src/mocks/handlers/tara.ts:1550-1559`; backend requires the party on credit today (`api/openapi.json:13264`)                                          |
| T-3  | Sərmayə row of that event: party «—», amount, category «Tara — {type}», doc «SR-n» (app: the receipt's TA- number)                 | P:11682-11687; live S row                                              | built            | src/features/finance/components/CapexView.tsx:159                              | the event shares the receipt's `TA-` number (BR-77 Rules `:5001`)                                                                                           |
| T-4  | The row's status: prototype «ödənilib» (FIFO artifact)                                                                             | live S row, S detail                                                   | built            | src/features/finance/components/CapexView.tsx:170                              | «veriləcək» from the backend state OWED: Q631 a «borc hadisənin üzərində qalır («veriləcək»)»; the prototype's «ödənilib» is not followed (nothing paid it) |
| T-5  | No «Ödə» on the row (no party owes)                                                                                                | P:10936; live S row buttons                                            | built            | src/features/finance/components/ExpenseTable.tsx:198                           | needs `partyId`                                                                                                                                             |
| T-6  | Detail: «Tərəf —», state, paid share, «QALIQ», the date fix, «Məbləğ, tərəf və kateqoriya dəyişmir — …»                            | P:16085-16104; live S detail                                           | built            | src/features/finance/components/ExpenseDetailDialog.tsx:97                     | the app's remaining is the backend's (`remaining`)                                                                                                          |
| T-7  | «Təchizatçı yaz» (new, no prototype element): a supplier picker in the detail of an OWED event with no party and no payment        | Q631 a (no P:line: the prototype never lets the party change, P:16104) | api-need         | BR-new-BF3-1 (Q639)                                                            | —                                                                                                                                                           |
| T-8  | Picker list: the event farm's live suppliers (and customers, as the tara form's `_taraParties`), searchable, «+ Yeni təchizatçı …» | P:11457-11461 (`_taraParties`), P:11784-11800                          | api-need         | BR-new-BF3-1 (Q639)                                                            | the tara form's lists (`TaraMoneyBlock.tsx:71-76`)                                                                                                          |
| T-9  | Who: finance writers (Sahib, Mühasib); not under «Bütün bağlar»; an archived farm: allowed (a settlement write, decision 6a)       | P:7580-7585 (write gate)                                               | api-need         | BR-new-BF3-1                                                                   | `useFinancePermissions` (`ExpenseDetailDialog.tsx:93`)                                                                                                      |
| T-10 | Save: the event gets the party; the dialog shows it; the row gets «Ödə»; the debt joins the supplier's «Verəcək — kənar»           | —                                                                      | api-need         | BR-new-BF3-1                                                                   | the backend recomputes the balance and the state; the app re-reads (no frontend formula)                                                                    |
| T-11 | Once only: an event with a party has no picker                                                                                     | —                                                                      | api-need         | BR-new-BF3-1 (Q639)                                                            | —                                                                                                                                                           |
| T-12 | Kassa «Verəcək — kənar» before the supplier: the debt is in no balance                                                             | live K                                                                 | built            | src/features/finance/components/PayablesSection.tsx                            | Q631 a                                                                                                                                                      |
| T-13 | Its due date raises no «ödəniş gecikib» alert (alerts are per party)                                                               | P:9115 (`put(r.party, …)` with an empty party)                         | n-a              | `debt_overdue_out` is per `partyId` (`api/openapi.json:53982-53992`); BF2b F-6 | —                                                                                                                                                           |
| T-14 | Void of the party-less event (× «Ləğv et»)                                                                                         | live S row buttons                                                     | built            | src/features/finance/components/VoidExpenseDialog.tsx                          | unchanged                                                                                                                                                   |
| T-15 | Paying it before a supplier is named                                                                                               | none (no route)                                                        | deferred         | Q631 a (owner default): it is paid only after the supplier is written          | —                                                                                                                                                           |
| T-16 | Seed: one OWED party-less tara event on Quba Bağı, one with a due date                                                             | DoD 5 (state reachable)                                                | built            | src/mocks/handlers/tara.ts (seed)                                              | none today                                                                                                                                                  |

## Behaviour table

| row  | input / action                                   | prototype result                                     | P:line / live | app (planned test)                                                               |
| ---- | ------------------------------------------------ | ---------------------------------------------------- | ------------- | -------------------------------------------------------------------------------- |
| B-1  | write a credit tara purchase without a supplier  | written, toast «… sərmayəyə düşdü (nisyə → verəcək)» | live W        | written; row «veriləcək», party «—»                                              |
| B-2  | open its detail                                  | «Tərəf —», «ödənilib», QALIQ 0, no party control     | live S detail | «Tərəf —», «veriləcək», remaining = amount, the «Təchizatçı yaz» picker (Q639 a) |
| B-3  | pick nothing, save                               | n-a                                                  | -             | save disabled (no pick)                                                          |
| B-4  | pick a supplier, save                            | n-a                                                  | -             | `PATCH …/party` once; the dialog and the row show the name; «Ödə» appears        |
| B-5  | pick the same supplier again after saving        | n-a                                                  | -             | no picker (T-11)                                                                 |
| B-6  | save double click                                | n-a                                                  | -             | one request; the button busy until the answer                                    |
| B-7  | Escape / outside click while picking             | n-a                                                  | -             | the dialog closes, nothing written (OQ-18 / OQ-24)                               |
| B-8  | the request fails: 409 `STALE_UPDATE`            | n-a                                                  | -             | toast, the detail re-reads                                                       |
| B-9  | 422 the party is not a live supplier of the farm | n-a                                                  | -             | the error under the picker                                                       |
| B-10 | 423 the event's date is in a locked period       | n-a                                                  | -             | the lock toast (R-52)                                                            |
| B-11 | «Bütün bağlar»                                   | n-a                                                  | -             | no picker (view only)                                                            |
| B-12 | a role without finance write (Menecer, Viewer)   | n-a                                                  | -             | no picker                                                                        |
| B-13 | many suppliers                                   | the tara form's searchable list                      | P:11784-11800 | the same searchable picker                                                       |
| B-14 | after the supplier: pay with «Ödə»               | n-a                                                  | -             | the payment dialog targets this record (ExpenseTable.tsx:198-214)                |
| B-15 | Kassa «Verəcək — kənar» before / after           | none / —                                             | live K        | none / the supplier's balance includes it (backend)                              |
| B-16 | void before a supplier                           | allowed (no payment)                                 | live S row ×  | the void dialog as for any event                                                 |

## Not verified

- Which payments the prototype's FIFO counted against the empty party (the detail says «tərəfə edilən ödənişlərdən»).
- The app's toast text of a credit tara purchase with money (not opened live in this run).
