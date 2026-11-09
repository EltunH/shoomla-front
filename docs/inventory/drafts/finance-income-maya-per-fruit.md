# Inventory: finance - Gəlir «Canlı maya» note per fruit (owner Q54 follow-up a)

Status: in_progress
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

| id  | element                                                                               | prototype               | status | ref                                                | gap                               |
| --- | ------------------------------------------------------------------------------------- | ----------------------- | ------ | -------------------------------------------------- | --------------------------------- |
| I-1 | One fruit sold: the prototype sentence, figure = that fruit's maya                    | P:12705                 | built  | src/features/finance/components/IncomeCards.tsx:44 | same text, per-fruit figure       |
| I-2 | Several fruits sold: one clause per fruit (name, ₼/kq, tons)                          | P:12705 (blended)       | built  | src/features/finance/components/IncomeCards.tsx:44 | owner Q54 a                       |
| I-3 | `cost` of sold = Σ per fruit (sold kg × that fruit's maya); margin from it            | P:12701-12704 (blended) | built  | src/mocks/handlers/finance.ts:3514                 | same rule                         |
| I-4 | A sold fruit without harvest facts: its clause left out; none at all → the empty note | P:10197                 | built  | src/mocks/handlers/finance.ts:3506                 | no invented figure                |
| I-5 | «Bütün bağlar»: per fruit over the farms (orchard × fruit is the Maya tab rule)       | -                       | built  | src/mocks/handlers/finance.ts:3489                 | q: per orchard × fruit? see below |

I-5 note: the decision names «bağ×meyvə». Under «Bütün bağlar» the Gəlir summary covers several orchards; the clause
is per fruit over all orchards (the Maya tab lists orchard × fruit rows there). Filed as an open point in the
closeout if the owner wants orchard × fruit here too.

## Behaviour table

| row     | input / action                    | expected result                                                       | source  | test                                                                                       |
| ------- | --------------------------------- | --------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------ |
| for I-1 | farm with only apple sales        | «Canlı maya {Alma maya} ₼/kq (…) satılan {t} t-a tətbiq olunub. …»    | P:12705 | Q54 a: the Gəlir note names each fruit; one fruit keeps the prototype sentence (P:12705)   |
| for I-2 | apple and peach sales             | «Canlı maya: Alma … ₼/kq · … t; Şaftalı … ₼/kq · … t (…)»             | Q54 a   | same                                                                                       |
| for I-3 | same                              | «Maya (satılan)» = Σ(sold kg × fruit maya); margin = sales − that     | P:12701 | Q54 a: the income summary has the live maya per fruit, and the cost of sold adds them up … |
| for I-4 | peach sold, no peach harvest fact | the peach clause left out; only peach → the empty note (P:10197 text) | P:10197 | Q54 a: a fruit sold without a harvest fact has no clause and no cost                       |
| edge    | no sales                          | the empty note, as today                                              | P:10197 | Gəlir shows only what the backend sends … (fixture with one fruit)                         |

Tests: `src/test/finance.test.tsx` «Q54 a: …» (three) red before the code 2026-11-09 (no `costPerKgByFruit`; the note
blended), green after. Seed effect, on purpose: f1 sells 3,2 t of apple (GS-001, GS-002) and 300 kq «Armud» (GS-004),
which has no harvest fact; the old blend put the apple maya on the pear too («Maya (satılan)» 1 536,78 ₼), now only the
apple weight counts (1 405,06 ₼) and the note says «satılan 3,2 t» (was 3,5 t). A sale belongs to a fruit by its variety
name, as the Maya tab's sale price. I-5: under «Bütün bağlar» one clause per fruit over the orchards (the Maya tab lists
orchard × fruit); if the owner wants orchard × fruit here too, that is a new question. Live 2026-11-09
(`scripts/parity/s2/income-maya-fruit.mjs`): 1280 seed «Canlı maya 0,4391 ₼/kq … satılan 3,2 t-a tətbiq olunub …»;
1280 and 390 with a peach harvest and sale injected «Canlı maya: Alma 0,4391 ₼/kq · satılan 3,2 t; Şaftalı 0,2998 ₼/kq ·
satılan 1 t (…)», no horizontal scroll at 390. Backend: AN-100 gets `costPerKgByFruit`.
