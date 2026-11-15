# Inventory: registry party delete dialog - usage states from the live ledger (S3 RP2)

Status: draft (built 2026-11-15 session 32; owner Q144 a)
Scope: group RP (registry parties), slice RP2, audit AR-10 (`docs/inventory/drafts/A4-group-b-open-2026-11-15.md:28`).
The «Silinsin?» dialog of a customer, supplier or landowner shows one of three states the prototype computes when it
opens: blocked by an open balance (with the amount), a warning with the count of linked records, or free. The backend
answers both figures (AN-4 delete impact; balance AN-2); the mock reads its finance ledger. The mock's party list balance
moves onto the same ledger, so the list, the detail, the Kassa and the delete block agree after a payment.
Not here: the other Registry tabs' delete (staff, materials, …), the dialog frame (gated: `ConfirmDialog`).
Logic source: `wiki/prototype/Registry Logic.md` §5, `wiki/prototype/Registry Parties Logic.md` §5; prototype impact
P:9680-9689, open P:9703-9704, flags P:17107-17111, markup P:4106-4143.
Live (`scripts/parity/registry-parties-g/proto-run.mjs`, owner data, Sahib, Quba Bağı, `out/proto-1280.txt`): «Sil» from
the detail of every party of the three lists, then «Ləğv et» (nothing deleted).

- blocked: Bakı Marketləri ASC «Açıq balans var: −52 399 ₼ — borc bağlanmamış qeyd silinmir. Əvvəl Kassa & Balanslarda
  hesabı bağlayın, sonra silin. Hələlik yalnız status açarı ilə deaktiv edə bilərsiniz.», «Sil» #cbd5e1 `not-allowed`,
  card 880x297; also Aaf Meyvə MMC −35 197 ₼, Gənclik Şərab MMC −600 ₼, AgroKimya MMC 6 030 ₼ (positive), Yara −25 ₼,
  Damla −1 ₼, Box Pak −91 ₼. A blocked party with records shows no warning line (Bakı has 2 records).
- warn: Şərab Zavodu №2 (balance 0 ₼) «Bu qeydlə bağlı 5 satış/ödəniş qeydi var — silinsə tarixçə köhnə adla qalır
  (kağız-dəftər prinsipi).» (4 sales + 1 payment, as its detail), Fermer Kooperativi 8 (3 + 5), Fermer dostu 1 (no
  movements in the balance, 1 sale), Azərişıq ASC «5 alış/məsrəf/ödəniş qeydi» (0 + 1 + 4); «Sil» #dc2626 pointer, 880x278.
- free: Test (supplier, no records) and the landowner dsfersefewdfw «Heç bir qeyddə istifadə olunmayıb — sərbəst
  silinir.», 880x255.
- the landowner's lead reads «dsfersefewdfw — Təchizatçılar siyahısından silinəcək.» (the pseudo-tab, P:9704).

App today (code read, `src/features/registry/components/DeletePartyDialog.tsx:24-55`): blocked from the list
`party.balance` (a static mock figure, never moved by a payment), blocked text without the amount and without «sonra
silin», no warning or free state; the landowner lead says «Torpaq sahibləri».
Gate: docs/inventory/gates/registry-parties-rp.md
API: AN-4 (delete impact: shape into `docs/API_NEEDS.md` with this slice), AN-2 (balance; mock now from the ledger).

## Elements

The element cell holds the element and what the app will show. Draft: a `built` row names the file the slice changes
(its current line); the ref is re-read after the build.

| id   | element                                                                                                                                                                                                                                                              | prototype                     | status | ref                                                                                                                                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-1  | Impact read when the dialog opens (from the detail «Sil», the edit modal «Sil»): `GET /v1/parties/{id}/delete-impact?farmId=` → `{ balance, linkedCount }` (AN-4); the frontend shows, never sums                                                                    | P:9703 (computed at open)     | built  | src/features/registry/api/partiesApi.ts:53 (AN-4 filed with the shape; schema src/features/registry/schemas.ts:55; read at open src/features/registry/components/DeletePartyDialog.tsx:42) |
| I-2  | Blocked when the balance of the party on its farm is not 0: red box, `octagon-alert`, «Açıq balans var: **{fmt}** — borc bağlanmamış qeyd silinmir. Əvvəl Kassa & Balanslarda hesabı bağlayın, sonra silin. Hələlik yalnız status açarı ilə deaktiv edə bilərsiniz.» | P:9684-9685, P:4115-4119      | built  | src/features/registry/components/DeletePartyDialog.tsx:89 (the amount in `<strong>`, icon #dc2626, line 1.55)                                                                              |
| I-3  | Blocked «Sil»: #cbd5e1, `cursor:not-allowed`, no request                                                                                                                                                                                                             | P:17111, P:4139               | built  | src/features/registry/components/DeletePartyDialog.tsx:75 (`isBlocked`: the shared ConfirmDialog grey `not-allowed`)                                                                       |
| I-4  | Warn (not blocked, count > 0): amber box #fffbeb / #fde68a, `triangle-alert` #d97706, 12.5px #92400e «Bu qeydlə bağlı {n} {what} var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).»; «Sil» red, enabled                                                | P:17109, P:4127-4132          | built  | src/features/registry/components/DeletePartyDialog.tsx:99 (icon #d97706, text #92400e, line 1.55)                                                                                          |
| I-5  | `what`: customers «satış/ödəniş qeydi» (sales + payments on the farm); suppliers and landowners «alış/məsrəf/ödəniş qeydi» (purchases + expense / capex + payments)                                                                                                  | P:9688-9689                   | built  | src/features/registry/components/DeletePartyDialog.tsx:100 (`registry.delete.what.{type}`); counts src/mocks/handlers/parties.ts:152                                                       |
| I-6  | Free (not blocked, count 0): 12px #64748b «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.»                                                                                                                                                                     | P:17110, P:4133-4135          | built  | src/features/registry/components/DeletePartyDialog.tsx:103                                                                                                                                 |
| I-7  | Blocked hides the warning (a blocked party with records shows only the red box)                                                                                                                                                                                      | P:17109 `!blocked && cnt > 0` | built  | src/features/registry/components/DeletePartyDialog.tsx:89 (the blocked branch comes first; no warning with it)                                                                             |
| I-8  | Note under the states, unchanged: «Silinən qeydin surəti Audit jurnalına yazılır. …»                                                                                                                                                                                 | P:4136                        | built  | src/features/registry/components/DeletePartyDialog.tsx:105                                                                                                                                 |
| I-9  | Landowner lead: the prototype says «Təchizatçılar siyahısından» (its pseudo-tab); the app says «Torpaq sahibləri siyahısından»                                                                                                                                       | P:9704 `tabLabel`             | built  | src/features/registry/components/DeletePartyDialog.tsx:80 (owner Q144 a: «{list}» = the party's own tab, «Torpaq sahibləri»)                                                               |
| I-10 | While the impact loads: «Sil» disabled, the state area holds a one-line skeleton; impact error: shared inline error with retry, «Sil» stays disabled (app-only; the prototype is synchronous)                                                                        | P:9703                        | built  | src/features/registry/components/DeletePartyDialog.tsx:75 (blocked until the impact is known), :85 (error + retry), :87 (skeleton)                                                         |
| I-11 | The backend still refuses a delete with an open balance (422 `3.10.5-balance`, a payment between open and confirm): the blocked box with the amount from the error, no toast                                                                                         | P:9677 (blocked → nothing)    | built  | src/features/registry/components/DeletePartyDialog.tsx:20 (the 422 amount from `details.balance`)                                                                                          |
| I-12 | Mock impact: balance = the party's ledger (`partyItems` + `allocate` over live payments, the Kassa's own figure), null when it has no item and no payment; count as I-5 over live records                                                                            | P:9684, P:9688-9689           | built  | src/mocks/handlers/parties.ts:90 (`ledgerOf`), :152 (`impactOf`), :172 (route)                                                                                                             |
| I-13 | Mock list balance (AN-2): the same ledger figure instead of the fixture `balance`, so a payment in Maliyyə moves the Registry cell; null («— hərəkət yoxdur») with no movement                                                                                       | P:9783-9788                   | built  | src/mocks/handlers/parties.ts:214 (`served`: list rows carry the ledger balance; a fixture balance, also 0, marks a party settled before the seed)                                         |
| I-14 | Mock delete refuses on the ledger balance (not the fixture)                                                                                                                                                                                                          | P:9677                        | built  | src/mocks/handlers/parties.ts:281                                                                                                                                                          |
| I-15 | Delete success unchanged: toast «{name} silindi», dialogs close, the row leaves the list                                                                                                                                                                             | P:9654-9661                   | built  | src/features/registry/components/DeletePartyDialog.tsx:56                                                                                                                                  |
| I-16 | «Sil» request button: `useInFlight` + `loading` (spinner, one request on a double click) as today                                                                                                                                                                    | P:4139                        | built  | src/shared/ui/ConfirmDialog.tsx:49 (`useInFlight` + `loading`)                                                                                                                             |
| I-17 | Escape / outside click keep the dialog open (the prototype overlay has no handler, live); «Ləğv et» closes                                                                                                                                                           | P:4108, P:4138                | built  | src/features/registry/components/DeletePartyDialog.tsx:73 (`dismissible={false}`, ConfirmDialog prop src/shared/ui/ConfirmDialog.tsx:25; gate G-7)                                         |
| I-18 | 390: the boxes wrap inside the card, no horizontal scroll                                                                                                                                                                                                            | P:4109                        | built  | src/features/registry/components/DeletePartyDialog.tsx:65                                                                                                                                  |
| I-19 | Texts in `az.json` and `en.json` (blocked with amount, warn with count and two `what` texts, free); `npm run i18n:check`                                                                                                                                             | P:4118, P:4134, P:17109       | built  | src/shared/i18n/locales/az.json:234                                                                                                                                                        |
| I-20 | Seed reach: a party with records and balance 0 (warn), one with no records (free), one with an open balance (blocked); landowners all free today                                                                                                                     | P:9680-9689                   | built  | src/mocks/browser.ts:78 (dev seed: a paid sale of Fermer Kooperativi = the warning state; blocked: Bakı, AgroKimya, Yara, Box Pak, Aaf; free: Araz Market, Quba Bələdiyyəsi)               |

## Behaviour table (tests red first)

| input / state                             | expected                                                          | source                     |
| ----------------------------------------- | ----------------------------------------------------------------- | -------------------------- |
| customer balance −52 399 ₼, 2 records     | red box «Açıq balans var: −52 399 ₼ — …», no warn, «Sil» disabled | P:9685, P:17109            |
| supplier balance +6 030 ₼                 | red box with «6 030 ₼»                                            | P:9685                     |
| customer balance 0, 4 sales + 1 payment   | warn «5 satış/ödəniş qeydi», «Sil» enabled                        | P:9688                     |
| supplier balance 0, 0 + 1 + 4             | warn «5 alış/məsrəf/ödəniş qeydi»                                 | P:9689                     |
| no records                                | free text, «Sil» enabled                                          | P:17110                    |
| pay off a balance in Maliyyə, open delete | warn (count), not blocked                                         | P:9684 (live ledger)       |
| voided payment / record                   | not counted                                                       | P:9688 `finAct`, `finPays` |
| impact loading                            | «Sil» disabled                                                    | app                        |
| impact 500                                | inline error + retry, «Sil» disabled                              | app                        |
| 422 balance on confirm                    | red box with the error's amount                                   | P:9677                     |
| double click «Sil» (free)                 | one DELETE                                                        | owner rule 2026-11-09      |

## Own live run (2026-11-15, `scripts/parity/registry-parties-g/app-run.mjs 1280|390 sahib@shoomla.az X`)

`out/app-rp2-1280.txt`, `out/app-rp2-390.txt`, «Sil» from the detail of every Quba party, then «Ləğv et». Blocked
(880x302 / 350x396): Bakı Marketləri ASC «12 100 ₼» (the ledger: 12 400 ₼ less the dev receipt ÖD-002 of 300 ₼; the list
cell says the same), Aaf Meyvə MMC «8 000 ₼», AgroKimya MMC «−6 390 ₼», Yara Azerbaijan «−600 ₼» (its owed expense; the
list said «— hərəkət yoxdur» before this slice), Box Pak MMC «−1 200 ₼»; «Sil» `rgb(203,213,225)` `not-allowed`
disabled. Warn (880x283): Fermer Kooperativi «Bu qeydlə bağlı 1 satış/ödəniş qeydi var — …» (dev seed sale), «Sil» red.
Free (880x261): Araz Market ASC, Quba Bələdiyyəsi («— Torpaq sahibləri siyahısından silinəcək.», Q144 a), «Sil»
`rgb(220,38,38)` pointer. No horizontal scroll. The script waits for network idle and the end of CSS transitions (a first
run read a «Sil» mid-fade from grey to red).

## Live check plan (own run, 1280 / 390)

App script `scripts/parity/registry-parties-g/app-run.mjs`: open «Sil» for every party of sahib@ on Quba and Şamaxı, dump
the dialog text, box and «Sil» style, «Ləğv et»; one real delete of a free party in a throw-away context.
