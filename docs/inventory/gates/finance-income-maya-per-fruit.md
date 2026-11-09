# Gate: finance-income-maya-per-fruit

Date: 2026-11-09
Checked: owner answer Q54 follow-up a (`MORNING_QUESTIONS.md:77`), decision `sources/wiki/Decisions.md:32` («Bağ×meyvə
çəkili orta əsas rəqəmdir»); prototype P:12700-12705 (code) and live Maliyyə › Gəlir with the owner data; app
`/finance?tab=income` «Satış xülasəsi», Quba Bağı (f1) and «Bütün bağlar»; widths 1280 / 390; role Sahib; owner data
agri-data-2026-11-03.json
Result: fail (round 2: R2-1 bug open; G-1 fixed for a fruit with no harvest, not for an unharvested sort of a costed fruit; G-2 fixed)

Round 1 of 2. Open: one risk (G-1), one owner question (G-2).

## How it was checked

- Builder script rerun: `scripts/parity/s2/income-maya-fruit.mjs <width> <seed|peach>` (nohmr preloader), 1280 and
  390: seed «Canlı maya 0,4391 ₼/kq (…) satılan 3,2 t-a tətbiq olunub. …»; peach injected «Canlı maya: Alma 0,4391
  ₼/kq · satılan 3,2 t; Şaftalı 0,2998 ₼/kq · satılan 1 t (…)»; note box 946 / 324 px wide, page width 1280 / 390.
- `node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/income-summary.mjs 1280`: the
  card and the `income-summary` answer for f1 and «Bütün bağlar».
- `SHOOMLA_OWNER_DATA=… node scripts/parity/gate-s2/proto-income.mjs 1280`: the prototype card.
- Tests «Q54 a: …» (three) green in the full run (232 passed).

### Measured

| state                                | Satış gəliri | Miqdar | Maya dəyəri | Xalis marja   | note                                                          | answer                                                                       |
| ------------------------------------ | ------------ | ------ | ----------- | ------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| app f1                               | 2 670 ₼      | 3,5 t  | 1 405,06 ₼  | 1 264,94 ₼    | «Canlı maya 0,4391 ₼/kq … satılan 3,2 t …»                    | `costPerKgByFruit [{Alma, 4391, 3 200 000}]`, `cost 140506`, `margin 126494` |
| app «Bütün bağlar»                   | 5 670 ₼      | 8,5 t  | 1 405,06 ₼  | 4 264,94 ₼    | the same sentence, «satılan 3,2 t»                            | the same one clause; `cost 140506`, `margin 426494`                          |
| prototype, owner data (default farm) | 7 288,50 ₼   | 6,41 t | 899 575 ₼   | −892 286,50 ₼ | «Canlı maya 140,3394 ₼/kq … satılan 6.41 t-a tətbiq olunub …» | -                                                                            |

Seed sales (page db): f1 GS-001 1,2 t + GS-002 2 t «Alma — Golden», GS-004 0,3 t «Armud» (no harvest fact), f2 GS-003
5 t «Alma — Mədrəsə» (export, f2 has no harvest fact in the Maya overview).

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | prototype                      | app                                                                                           |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------- |
| G-1 | risk     | A sold fruit without a maya now counts as revenue with zero cost, so «Xalis marja» is overstated and the card does not say so. f1: 0,3 t pear revenue is in «Satış gəliri» and in the margin, with no cost; «Bütün bağlar»: 5,3 t of 8,5 t sold (f1 pear, f2 apple 5 t / 3 000 ₼) carry no cost, margin 4 264,94 ₼ on 5 670 ₼ sales. The prototype costs every sold kg (`_mc = salesQtyTN×1000×blend`, P:12701-12705; live: note tons 6.41 t = Miqdar 6,41 t), and where it has no maya it writes «— maya qeydi yoxdur» instead of a figure (P:12693-12700, the «fake data» rule). The inventory's I-3 («margin from it») and I-4 («its clause left out … no invented figure») do not cover the margin. Either the margin is shown only over the costed sales (with the uncosted weight named in the note, or «—»), or the backend falls back to some rule; which one is an owner question, then AN-100 and a test. | P:12693-12705; live owner data | `src/mocks/handlers/finance.ts:3503-3520`; `IncomeCards.tsx:103-105`; `docs/API_NEEDS.md:113` |
| G-2 | q        | «Bütün bağlar»: the clause and the cost pool one fruit over all orchards (`byFruit` by product name, cost = Σcost × Σsold ÷ Σharvest), while the decision names the orchard × fruit average (`Decisions.md:32`); with two orchards harvesting the same fruit the two give different «Maya dəyəri». Already flagged by the builder (inventory I-5); not measurable in the seed (f2 has no harvest fact). Owner: per orchard × fruit here too?                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `sources/wiki/Decisions.md:32` | `src/mocks/handlers/finance.ts:3489-3510`                                                     |

Rows that hold: I-1 one fruit keeps the P:12705 sentence (figure and tons of that fruit); I-2 several fruits list one
clause each (peach run); I-4 a fruit without a harvest fact has no clause (pear, f2 apple). Page width at 390: no
horizontal scroll. Console: only the 401 refresh probe.

Not verified: other roles (Mühasib, Baxış read the same endpoint; not run); the tests red before the code.

## Round 2

Date: 2026-11-09. Judged against owner answers Q54 a, Q70 a, Q71 a (`MORNING_QUESTIONS.md:713-725`) and the inventory
section «Gate round 1 fixes», not against the prototype's blend. App `/finance?tab=income`, widths 1280 / 390.

### How it was checked

- Builder script `node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/s2/income-maya-fruit.mjs`
  `1280 seed`, `1280 all`, `390 all`, `390 seed`, `1280 peach`, `390 peach`: all six print the texts and cards the
  inventory claims (seed / all «Maya dəyəri 1 405,06 ₼», «Xalis marja 1 054,94 ₼»; peach 1 704,88 / 1 955,12 ₼ =
  (2 460 + 1 200) − 1 704,88), note box 946 / 324 px, page scroll width = viewport.
- Gate script `scripts/parity/gate-s2/r2/income-r2.mjs <width> <seed|gala|two> <own|all> [email]` (same preloader):
  the `income-summary` answer, the «Satış xülasəsi» and Yerli / İxrac cards, the note colours and widths, overflow of
  the card's children, sales list rows, page scroll width, console errors. Modes: `gala` adds an f1 sale «Alma — Gala»
  0,5 t / 400 ₼ (Gala is an f1 apple sort, `src/mocks/plantings.ts:77`, offered by the sale form,
  `IncomeDrawer.tsx:235-262`, with no harvest fact); `two` adds a 1 t Golden harvest on f2k3 (f2, ACTIVE, Alma) and an
  f2 sale «Alma — Golden» 0,4 t / 360 ₼, so two orchards both have an apple maya.
- Readers of the changed data: `rg income-summary|useIncomeSummary` over `src/`: only `IncomeView.tsx:41` (Gəlir:
  `SalesSummaryCard`, `ChannelsCard`); no dashboard or other screen reads it.
- `npx vitest run src/test/finance.test.tsx`: 1 file, 134 passed (125 s).

### Measured

| state (1280 unless said)         | Satış gəliri | Miqdar | Maya dəyəri | Xalis marja | «Canlı maya» note                                                                                    | no-maya line (amber, rgb(146,64,14))                      |
| -------------------------------- | ------------ | ------ | ----------- | ----------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| f1 seed (1280, 390)              | 2 670 ₼      | 3,5 t  | 1 405,06 ₼  | 1 054,94 ₼  | «Canlı maya 0,4391 ₼/kq (…) satılan 3,2 t-a tətbiq olunub. …»                                        | «0,3 t satışın (Armud) mayası yoxdur — …»                 |
| «Bütün bağlar» seed (1280, 390)  | 5 670 ₼      | 8,5 t  | 1 405,06 ₼  | 1 054,94 ₼  | «Canlı maya: Quba Bağı · Alma 0,4391 ₼/kq · satılan 3,2 t (…)»                                       | «5,3 t satışın (Quba Bağı · Armud, Şamaxı Bağı · Alma) …» |
| «Bütün bağlar» `two` (1280, 390) | 6 030 ₼      | 8,9 t  | 1 405,06 ₼  | 1 414,94 ₼  | «… Quba Bağı · Alma 0,4391 ₼/kq · satılan 3,2 t; Şamaxı Bağı · Alma 0,0000 ₼/kq · satılan 0,4 t (…)» | «5,3 t satışın (Quba Bağı · Armud, Şamaxı Bağı · Alma) …» |
| f1 `two` (own orchard)           | 2 670 ₼      | 3,5 t  | 1 405,06 ₼  | 1 054,94 ₼  | the one-fruit sentence, unchanged by the f2 harvest                                                  | «0,3 t … (Armud) …»                                       |
| f1 `gala` (1280, 390)            | 3 070 ₼      | 4 t    | 1 405,06 ₼  | 1 054,94 ₼  | «Canlı maya 0,4391 ₼/kq (…) satılan 3,2 t-a tətbiq olunub. …»                                        | «0,8 t satışın (Alma, Armud) mayası yoxdur — …»           |
| yeni@ (1280, 390, own and all)   | 0 ₼          | 0 t    | —           | —           | the empty note (`costNoteEmpty`)                                                                     | none                                                      |

Answers behind the rows: f1 seed `cost 140506, margin 105494, costPerKgByFruit [{farmName null, Alma, 4391, 3 200 000}],
uncosted {Armud, 300 000 g, 21 000}`; all seed the same clause with `farmName «Quba Bağı»`, `uncosted 5 300 000 g /
321 000`; `two` all `costPerKgByFruit` two rows (Quba Bağı · Alma 4391 · 3,2 t; Şamaxı Bağı · Alma 0 · 0,4 t),
`cost 140506` = their sum, `margin 141494` = (246 000 + 36 000) − 140 506; `gala` `uncosted {[Alma, Armud], 800 000 g,
61 000}`, `cost` and `margin` unchanged.

### G-1 / G-2 status

- G-1 (Q70 a): fixed for the case it named. A fruit with no harvest fact (f1 pear, f2 apple) is out of «Maya dəyəri»
  and «Xalis marja» and is named in the amber line, with the orchard under «Bütün bağlar»; margin = costed sales − their
  maya in every state measured (f1 2 460 − 1 405,06; peach 3 660 − 1 704,88; `two` 2 820 − 1 405,06). Not fixed for a
  sale of an unharvested sort of a fruit that has a maya: R2-1.
- G-2 (Q71 a): fixed. `two`: one clause per orchard × fruit, each with its own figure from `mayaOverview` (the Maya
  tab's own function, `finance.ts:3490`), the orchard named even for a single clause under «Bütün bağlar»
  (`IncomeCards.tsx:49`), the fruit name only for one orchard; `cost` = Σ of the clauses.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | source                                                       | app                                                                                                                           |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| R2-1 | bug      | A sale is tied to an orchard × fruit by the names of the sorts that have harvest (or direct cost) in that orchard (`names = fruit.varieties…`, `row.product?.endsWith(name)`), not by its fruit. A sale of a sort of that fruit with no harvest fact is therefore treated as a fruit with no maya. Measured (`gala`, 1280 and 390): f1 sells 0,5 t «Alma — Gala»; the card keeps «Canlı maya 0,4391 ₼/kq … satılan 3,2 t», «Maya dəyəri 1 405,06 ₼», «Xalis marja 1 054,94 ₼», and the amber line says «0,8 t satışın (Alma, Armud) mayası yoxdur» while the same card gives the Alma maya. Q54 a / inventory I-3 apply the fruit's maya to that fruit's sold weight, and Q70 a is about «a sold fruit with no harvest fact»; Alma has one. Expected (derived from the same figures, not measured): apple 3,7 t × 0,4391, `cost` ≈ round(197 586 × 3,7 ÷ 4,5) = 1 624,60 ₼, margin (2 460 + 400) − 1 624,60 = 1 235,40 ₼, note «satılan 3,7 t», amber line only «0,3 t … (Armud)». Reachable from the UI: the sale form lists every planted sort, harvested or not (`IncomeDrawer.tsx:235-262`). The same rule gives «Şamaxı Bağı · Alma» both as a clause and in the no-maya list in `two` (seed GS-003 «Alma — Mədrəsə», `src/mocks/finance.ts:452-458`, names an Üzüm sort, `plantings.ts:84`; the seed sale itself is inconsistent). Fix: match a sale to the orchard × fruit by its fruit (the sort's `productId` in that orchard, or the product name before « — »), plus a test with an unharvested-sort sale; if the builder reads Q54 a as per sort here, that is an owner question, not a silent rule. | Q54 a, Q70 a (`MORNING_QUESTIONS.md:713-720`); inventory I-3 | `src/mocks/handlers/finance.ts:3493-3497`, `:3519-3529`; `src/test/finance.test.tsx:2859` covers only a fruit with no harvest |
| R2-2 | nit      | Inventory refs and test names drifted after the round 1 fix. Refs: I-3 `finance.ts:3514` is the sort comparator (the cost of sold is `:3507` / `:3517`); I-4 `finance.ts:3506` is `quantityGram` (the leave-out is `:3491` / `:3499`); I-1 / I-2 `IncomeCards.tsx:44` is the comment above `costNote` (`:45`). Tests: the first behaviour table and line 42 cite «Q54 a: the Gəlir note names each fruit; one fruit keeps the prototype sentence (P:12705)», «Q54 a: the income summary has the live maya per fruit, and the cost of sold adds them up …», «Q54 a: a fruit sold without a harvest fact has no clause and no cost», none of which exist now (renamed to `finance.test.tsx:2817`, `:2859`, `:2893`). The round 1 fix rows (I-6..I-8: `IncomeCards.tsx:113`, `:49`; `finance.ts:3520`, `:3503`, `:3542`) and their three test names hold.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | -                                                            | `docs/inventory/drafts/finance-income-maya-per-fruit.md:22-25`, `:36-42`                                                      |

### Other controls that read the summary (held)

- Yerli / İxrac card: f1 «Yerli 0,76 ₼/kq · 3 satış qeydi · 2 670 ₼ · 100%»; all «İxrac 0,60 ₼/kq · 1 · 3 000 ₼ · 53%»,
  «Yerli 0,76 ₼/kq · 3 · 2 670 ₼ · 47%»; `two` 50 / 50. Shares and amounts from the answer, unaffected by `uncosted`.
- «Ziyan — bu il» line: f1 «0 ₼ · 3 qeyd», all «68 ₼ · 4 qeyd», as the answer's `writeOffs`; the click to the Ziyan
  tab is covered by «Gəlir shows only what the backend sends; the Ziyan line opens the journal tab»
  (`finance.test.tsx:2241`, green), not clicked live.
- Sales list (`tbody tr`): f1 seed 4 rows, f1 `gala` 5, «Bütün bağlar» `two` 6; it reads `useSalesQuery`, not the
  summary.
- Roles (1280, own orchard): menecer@, muhasib@, baxis@ get the same answer and card as sahib@ (2 670 / 1 405,06 /
  1 054,94, the Armud line); muhasib@ at 390 under «Bütün bağlar» the same as sahib@. operator@ lands on `/field-work`,
  no `income-summary` request. yeni@: empty card and note, no amber line, no console error.
- 390: page scroll width 390 in every state run (seed, all, `two`, `gala`, roles); no child of the summary card
  overflows its box (measured right edges); the note and the amber line 324 px wide.
- Console: only the 401 refresh probe in every run. A duplicate-key React warning seen in a first `two` run came from
  the gate's own injection (the copied work entry kept farmId f1, so `productBalance` made two «f1-Golden» rows); with
  farmId f2 it is gone. Not an app finding.

Not verified: «Şamaxı Bağı · Alma 0,0000 ₼/kq» in `two` is the figure `mayaOverview` gives for a harvest with no cost
in its pool; whether the Maya tab shows the same row live in that injected state was not measured (the tab change
reloaded the page and reset the MSW db), and whether a zero maya should read «0,0000» or «—» is not decided by any
answer; the tests red before the code; the prototype was not re-opened (round 1 measured it, and this round judges
against the owner answers).

Result: fail (round 2: R2-1 bug open; G-1 fixed for a fruit with no harvest, not for an unharvested sort of a costed fruit; G-2 fixed)
