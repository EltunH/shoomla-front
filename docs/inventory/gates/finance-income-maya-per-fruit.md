# Gate: finance-income-maya-per-fruit

Date: 2026-11-09
Checked: owner answer Q54 follow-up a (`MORNING_QUESTIONS.md:77`), decision `sources/wiki/Decisions.md:32` («Bağ×meyvə
çəkili orta əsas rəqəmdir»); prototype P:12700-12705 (code) and live Maliyyə › Gəlir with the owner data; app
`/finance?tab=income` «Satış xülasəsi», Quba Bağı (f1) and «Bütün bağlar»; widths 1280 / 390; role Sahib; owner data
agri-data-2026-11-03.json
Result: fail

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

Result: fail
