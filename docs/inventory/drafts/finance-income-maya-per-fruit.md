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

| id  | element                                                                               | prototype               | status   | ref | gap                               |
| --- | ------------------------------------------------------------------------------------- | ----------------------- | -------- | --- | --------------------------------- |
| I-1 | One fruit sold: the prototype sentence, figure = that fruit's maya                    | P:12705                 | building |     | same text, per-fruit figure       |
| I-2 | Several fruits sold: one clause per fruit (name, ₼/kq, tons)                          | P:12705 (blended)       | building |     | owner Q54 a                       |
| I-3 | `cost` of sold = Σ per fruit (sold kg × that fruit's maya); margin from it            | P:12701-12704 (blended) | building |     | same rule                         |
| I-4 | A sold fruit without harvest facts: its clause left out; none at all → the empty note | P:10197                 | building |     | no invented figure                |
| I-5 | «Bütün bağlar»: per fruit over the farms (orchard × fruit is the Maya tab rule)       | -                       | building |     | q: per orchard × fruit? see below |

I-5 note: the decision names «bağ×meyvə». Under «Bütün bağlar» the Gəlir summary covers several orchards; the clause
is per fruit over all orchards (the Maya tab lists orchard × fruit rows there). Filed as an open point in the
closeout if the owner wants orchard × fruit here too.

## Behaviour table

| row     | input / action                    | expected result                                                       | source  | test |
| ------- | --------------------------------- | --------------------------------------------------------------------- | ------- | ---- |
| for I-1 | farm with only apple sales        | «Canlı maya {Alma maya} ₼/kq (…) satılan {t} t-a tətbiq olunub. …»    | P:12705 |      |
| for I-2 | apple and peach sales             | «Canlı maya: Alma … ₼/kq · … t; Şaftalı … ₼/kq · … t (…)»             | Q54 a   |      |
| for I-3 | same                              | «Maya (satılan)» = Σ(sold kg × fruit maya); margin = sales − that     | P:12701 |      |
| for I-4 | peach sold, no peach harvest fact | the peach clause left out; only peach → the empty note (P:10197 text) | P:10197 |      |
| edge    | no sales                          | the empty note, as today                                              | P:10197 |      |
