# Inventory: finance - Gəlir «Canlı maya» note per fruit (owner Q54 follow-up a)

Status: complete
Gate: docs/inventory/gates/finance-income-maya-per-fruit.md
Prototype: P:12700-12705 (`liveMayaBlendN` = Σ cost ÷ Σ kg over every sort of the farm, one figure for all fruits)
Owner answer: Q54 follow-up a (2026-11-08, `MORNING_QUESTIONS.md` «Owner answers 2026-11-08»): the per-fruit average,
as the owner decision of 2026-10-19 (`sources/wiki/Decisions.md:32`, «Bağ×meyvə çəkili orta əsas rəqəmdir»)

Scope: the note under «Satış xülasəsi» on Gəlir and the cost of what was sold (`cost`, `margin`), both from
`GET /v1/finance/income-summary` (AN-100). Today one blended figure for all fruits; after, one figure per fruit,
applied to that fruit's sold weight. Not here: the Maya tab (already per fruit), the per-sale maya of lots.

Logic source: `wiki/prototype/Finance Income Logic.md`; `wiki/prototype/Finance Maya Logic.md` §5 (fruit maya =
Σ cost ÷ Σ kg of its sorts, 4 decimals).

Decision on form (owner answered «per fruit», the text is the builder's): one fruit sold → the prototype's own
sentence unchanged («Canlı maya {X} ₼/kq (…) satılan {t} t-a tətbiq olunub. …»); several fruits → the same sentence
with the list «Canlı maya: Alma {X} ₼/kq · {t} t; Şaftalı {Y} ₼/kq · {u} t (…)». Backend field: `costPerKgByFruit
[{ product, costPerKgE4, quantityGram }]` (AN-100 extended); `costPerKgE4` kept for a one-fruit farm.

| id  | element                                                                               | prototype                                  | status | ref                                                | gap                               |
| --- | ------------------------------------------------------------------------------------- | ------------------------------------------ | ------ | -------------------------------------------------- | --------------------------------- |
| I-1 | One fruit sold: the prototype sentence, figure = that fruit's maya                    | P:12705                                    | built  | src/features/finance/components/IncomeCards.tsx:45 | same text, per-fruit figure       |
| I-2 | Several fruits sold: one clause per fruit (name, ₼/kq, tons)                          | P:12705 (blended)                          | built  | src/features/finance/components/IncomeCards.tsx:45 | owner Q54 a                       |
| I-3 | `cost` of sold = Σ per fruit (sold kg × that fruit's maya); margin from it            | P:12701-12704 (blended)                    | built  | src/mocks/handlers/finance.ts:3522                 | same rule                         |
| I-4 | A sold fruit without harvest facts: its clause left out; none at all → the empty note | P:10197                                    | built  | src/mocks/handlers/finance.ts:3524                 | no invented figure                |
| I-5 | «Bütün bağlar»: per fruit over the farms (orchard × fruit is the Maya tab rule)       | P:12705 (no orchard in the prototype note) | built  | src/mocks/handlers/finance.ts:3508                 | q: per orchard × fruit? see below |

I-5 note: the decision names «bağ×meyvə». Under «Bütün bağlar» the Gəlir summary covers several orchards; the clause
is per fruit over all orchards (the Maya tab lists orchard × fruit rows there). Filed as an open point in the
closeout if the owner wants orchard × fruit here too.

## Behaviour table

| row     | input / action                    | expected result                                                       | source  | test                                                               |
| ------- | --------------------------------- | --------------------------------------------------------------------- | ------- | ------------------------------------------------------------------ |
| for I-1 | farm with only apple sales        | «Canlı maya {Alma maya} ₼/kq (…) satılan {t} t-a tətbiq olunub. …»    | P:12705 | Q54 a + Q70 a + Q71 a: the Gəlir note names each orchard × fruit … |
| for I-2 | apple and peach sales             | «Canlı maya: Alma … ₼/kq · … t; Şaftalı … ₼/kq · … t (…)»             | Q54 a   | same                                                               |
| for I-3 | same                              | «Maya (satılan)» = Σ(sold kg × fruit maya); margin = sales − that     | P:12701 | Q54 a + Q70 a: the live maya per fruit; … ; Q54 a closeout R2-1: … |
| for I-4 | peach sold, no peach harvest fact | the peach clause left out; only peach → the empty note (P:10197 text) | P:10197 | Q70 a: a fruit sold without a harvest fact has no clause …         |
| edge    | no sales                          | the empty note, as today                                              | P:10197 | Gəlir shows only what the backend sends … (fixture with one fruit) |

Tests: `src/test/finance.test.tsx` «Q54 a: …» (three) red before the code 2026-11-09 (no `costPerKgByFruit`; the note
blended), green after. Seed effect, on purpose: f1 sells 3,2 t of apple (GS-001, GS-002) and 300 kq «Armud» (GS-004),
which has no harvest fact; the old blend put the apple maya on the pear too («Maya (satılan)» 1 536,78 ₼), now only the
apple weight counts (1 405,06 ₼) and the note says «satılan 3,2 t» (was 3,5 t). A sale belongs to a fruit by its variety
name, as the Maya tab's sale price. I-5 was one clause per fruit over the orchards; replaced by I-7 (owner Q71 a). Live 2026-11-09
(`scripts/parity/s2/income-maya-fruit.mjs`): 1280 seed «Canlı maya 0,4391 ₼/kq … satılan 3,2 t-a tətbiq olunub …»;
1280 and 390 with a peach harvest and sale injected «Canlı maya: Alma 0,4391 ₼/kq · satılan 3,2 t; Şaftalı 0,2998 ₼/kq ·
satılan 1 t (…)», no horizontal scroll at 390. Backend: AN-100 gets `costPerKgByFruit`.

## Gate round 1 fixes (owner Q70 a, Q71 a, 2026-11-09)

Round 1 (`docs/inventory/gates/finance-income-maya-per-fruit.md`) G-1: a sold fruit with no maya went into the margin at
no cost, unsaid; G-2: «Bütün bağlar» merged a fruit over the orchards. The owner answered Q70 a and Q71 a.

| id  | element                                                                                                                                                        | prototype                         | status | ref                                                 | gap                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------ | --------------------------------------------------- | ---------------------------------------------------- |
| I-6 | The sales with no maya are out of the maya of sold and the margin; the card says «{t} satışın ({fruits}) mayası yoxdur — maya dəyərinə və marjaya daxil deyil» | P:12701-12705 (blend on every kq) | built  | src/features/finance/components/IncomeCards.tsx:113 | owner Q70 a; mock src/mocks/handlers/finance.ts:3520 |
| I-7 | «Bütün bağlar»: one clause per orchard × fruit («Quba Bağı · Alma …»), also when there is one, and the orchard in the no-maya list                             | P:12705 (no orchard)              | built  | src/features/finance/components/IncomeCards.tsx:49  | owner Q71 a; mock src/mocks/handlers/finance.ts:3503 |
| I-8 | The margin = the sales with a maya less their maya                                                                                                             | P:12701-12705                     | built  | src/mocks/handlers/finance.ts:3547                  | owner Q70 a                                          |

| row     | input / action                       | expected result                                                                                                           | source | test                                               |
| ------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------------------------------- |
| for I-6 | f1 seed (apple 3,2 t, pear 0,3 t)    | maya 1 405,06 ₼, margin 2 460 − 1 405,06 = 1 054,94 ₼; «0,3 t satışın (Armud) mayası yoxdur …»                            | Q70 a  | Q54 a + Q70 a: the live maya per fruit; …          |
| for I-6 | a peach sale without a peach harvest | no peach clause; the list «Armud, Şaftalı», 1,3 t                                                                         | Q70 a  | Q70 a: a fruit sold without a harvest fact …       |
| for I-7 | «Bütün bağlar»                       | «Canlı maya: Quba Bağı · Alma 0,4391 ₼/kq · satılan 3,2 t (…)»; «5,3 t satışın (Quba Bağı · Armud, Şamaxı Bağı · Alma) …» | Q71 a  | Q71 a: under «Bütün bağlar» …; the Gəlir note test |
| for I-8 | same                                 | the margin card 1 054,94 ₼                                                                                                | Q70 a  | live                                               |

Tests red on the round 1 code 2026-11-09 (no `uncosted`, no `farmName`), green after. Live 2026-11-09
(`scripts/parity/s2/income-maya-fruit.mjs` 1280 seed, 1280 all, 390 all): the texts above, the cards «Maya dəyəri
1 405,06 ₼», «Xalis marja 1 054,94 ₼», no horizontal scroll at 390.

## Gate round 2 closeout (2026-11-09)

Round 2 R2-1: a sale was tied to a fruit by the names of its harvested sorts, so «Alma — Gala» (Gala without harvest)
was listed as without a maya next to the apple maya. Now a sale belongs to its fruit by the product name
(src/mocks/handlers/finance.ts:3500). The seed sale GS-003 read «Alma — Mədrəsə» on f2,
where Mədrəsə is a grape sort: now «Üzüm — Mədrəsə». R2-2 refs re-pointed above. Closeout:
`docs/inventory/gates/finance-income-maya-per-fruit.closeout.md`.
