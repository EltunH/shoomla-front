# Inventory: land - row detail loss history (replant, void) and the row share of materials (S3 B16c)

Status: draft
Scope: slice B16c of group B16 + B14c + B17 (question file `docs/questions/land-b16-b17.md`): the lower half of the row
card built in B16b: «İTKİ TARİXÇƏSİ» with «Yenidən əkin» and the loss void (owner Q57 a / OQ-36: the row detail gets
them and Əkmələr › Tarixçə keeps them; Q58 a: no buttons on a move), and «MATERİALLAR — cərgənin payı» with «Anbara
qaytar» / «Yararsız» (audit LND-14 card part, PL-24).
Size: 15 element rows, 11 behaviour rows.
Prototype: markup P:716-753; logic P:10750-10760, P:10792-10827; helpers P:7400-7411, P:7533-7535.
Maps: `wiki/prototype/Land Row Detail Logic.md` §3, §5; `wiki/prototype/Plantings Loss Replant Logic.md` §1-§3 (the
dialogs, built in A3-PR R / V); `wiki/prototype/Materials Stock Dialogs Logic.md` (return / «Yararsız», built in B15b /
B15c).
Gate: docs/inventory/gates/land-b16-b17.md (one group gate)
API: AN-188 (row detail read: loss lines with refill state and ids), AN-189 (new: the row share of each field material
with its approximate flag and the source record quantity), AN-47 (replant / fill), AN-31 (replant check), AN-36 (move
is not a loss), AN-87, AN-182 (field material writes).

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built.

## Live runs (2026-11-14)

Prototype, owner data: `row-proto-1280.txt`, `extra-proto-1280.txt` in `scripts/parity/s3-b16/out/`.

| what                                      | result                                                                                                                                                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| f1k1 row 60 / 64 (refilled loss)          | «İTKİ TARİXÇƏSİ — bu cərgəyə düşən qeydlər», «−280 Fuji — cərgə 60–64 üzrə bölünüb · Quruma · 22 İyul 2026 · Elçin Şəfa → yeri doldurulub (4 Avqust 2026)», no buttons                                                                     |
| f1k2 row 3 (open loss)                    | «−1 Fuji · Mexaniki zədə · 22 İyul 2026 · Elçin Şəfa» + «Yenidən əkin» + trash                                                                                                                                                             |
| f1k2 row 3 «Yenidən əkin»                 | «Fuji — yenidən əkin», «Alma bağı · 2-ci kvartal · cərgə 3 · çıxarılan: 1 ağac (Mexaniki zədə, 22 İyul 2026)», blocked note (no free place)                                                                                                |
| f1k2 row 3 trash                          | «İtki qeydi ləğv edilsin?», «−1 Fuji · Mexaniki zədə · 22 İyul 2026», «Səbəb *»                                                                                                                                                            |
| QA «Armud 1-ci» row 5                     | «−40 Konfrans · Quruma · 2 May 2026 · Elçin Şəfa» + «Yenidən əkin»; materials: «Bu kvartal üçün material qeydi yoxdur. …»                                                                                                                  |
| f1k1 row 1 materials                      | «Məftil ≈ 100 metr · kvartalda 8 400 metr», «Tros ≈ 14.3 metr · kvartalda 1 200 metr», «Gripler ≈ 29 ədəd · kvartalda 2 400 ədəd», «Anker ≈ 1 ədəd · kvartalda 120 ədəd», «Ana xətt turba (160-lıq)» (demo, no buttons)                    |
| Alma 4-cü row 1 / row 4                   | «Parsinka (stolba) 15 ədəd · cərgə 1–1: 15 ədəd» + memo «#metr derinliye» + «Anbara qaytar» «Yararsız»; «≈ 7 ədəd · cərgə 1–4: 30 ədəd»; row 4 «≈ 9 ədəd», «Anker 2 ədəd · cərgə 1–4: 8 ədəd», «Məftil ≈ 306 metr · cərgə 1–4: 1 078 metr» |
| «Sahə işləri jurnalındadır» link          | opens «Sahə işləri» (R goWork view)                                                                                                                                                                                                        |
| view role qa-baxis, QA «Armud 1-ci» row 5 | «Yenidən əkin» and the trash shown; «Yenidən əkin» opens the dialog (X1)                                                                                                                                                                   |

## Elements

| id   | element                                                                                                                                                                                                                                                | prototype                | status   | where / why                                                                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | caption «İTKİ TARİXÇƏSİ — bu cərgəyə düşən qeydlər»; shown only when a loss of this kvartal covers the row (`row` or `rowA..rowB`)                                                                                                                     | P:716-718, P:10750-10755 | to build | loss list from AN-188                                                                                                           |
| I-2  | loss line 11.5px #b91c1c `tnum`: «−{qty} {sort}[ — cərgə {a}–{b} üzrə bölünüb] · {reason} · {date}[ · {who}][ → yeri doldurulub[ ({filled})]]»                                                                                                         | P:721, P:10756           | to build | the same text helper as Əkmələr › Tarixçə (src/features/plantings/components/PlantingHistory.tsx), if it formats the same parts |
| I-3  | «Yenidən əkin» (border #bbf7d0, #f0fdf4, 11px / 700 #15803d, `sprout` 12, title «Bu itkinin yerinə eyni sortla yenidən əkin — köhnə qeyd tarixçədə qalır»)                                                                                             | P:722, P:10757           | to build | opens the built `ReplantDialog` (src/features/plantings/components/ReplantDialog.tsx:36), page slot                             |
| I-4  | trash (border #fecaca, white, icon 12 #dc2626, title «Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır»)                                                                                                                     | P:723, P:10757-10758     | to build | opens the built `LossVoidDialog` (src/features/plantings/components/LossVoidDialog.tsx:15)                                      |
| I-5  | both buttons only while not refilled; on a move none (Q58 a)                                                                                                                                                                                           | P:10757, P:13661-13662   | to build | the same rule as src/features/plantings/components/PlantingHistory.tsx:104-122                                                  |
| I-6  | after a replant / void the row card, the rows list, the attribute figures and the timeline read again                                                                                                                                                  | P:13699-13714            | to build | invalidate the row detail, row list, parcel and timeline keys (no `setQueryData`, gate G-9 lesson)                              |
| I-7  | caption «MATERİALLAR — cərgənin payı, kvartal qeydlərindən» (always)                                                                                                                                                                                   | P:728                    | to build |                                                                                                                                 |
| I-8  | no materials: «Bu kvartal üçün material qeydi yoxdur. Qeydlər **Materiallar & Anbar**-da yaranır — yeni kvartal yaradılanda trellis materialları avtomatik düşür, iş qeydində götürülən material da kvartala bağlanır.»                                | P:729-731                | to build |                                                                                                                                 |
| I-9  | material line: `dot` 14 #16a34a, name 13px / 500 #334155, qty `tnum` 13px / 600 «{≈ }{share} {unit}», note 11.5px #94a3b8 width 132 «cərgə {a}–{b}: {qty} {unit}» or «kvartalda {qty} {unit}»                                                          | P:732-739, P:10792-10826 | to build | share, flag and note figures from AN-189                                                                                        |
| I-10 | memo (when the record has a note): `sticky-note` 11 #d97706, 11px #92400e                                                                                                                                                                              | P:740-742                | to build |                                                                                                                                 |
| I-11 | actions (user records only): «Anbara qaytar» → return dialog with the WHOLE record qty; «Yararsız» → the Ziyan / Maya dialog                                                                                                                           | P:743-748, P:10807       | to build | the built B15b / B15c dialogs (src/features/materials/components/FieldOrphanDialog.tsx), page slot                              |
| I-12 | info line (only with materials): «Pay təxminidir (≈): kvartal qeydi cərgələrə uzunluğa görə bölünür, Anker/Gripler cərgə sayına. Cərgə-cərgə ayrıca material qeydi aparılmır — gübrə/dərman sərfinin tarixi » + link «Sahə işləri jurnalındadır» + «.» | P:751-753                | to build | link only for roles with «Sahə işləri», plain text for the others (as Q115 b)                                                   |
| I-13 | writers: replant / void by the Əkmələr write rule; material actions by the land write rule of B15b                                                                                                                                                     | P:7572-7585              | to build | `plantingPermissions`, `landPermissions`; prototype shows them to every role (writes refused)                                   |
| I-14 | «Bütün bağlar»: lines and materials read, no buttons                                                                                                                                                                                                   | P:10599-10600            | to build | OQ-2 c                                                                                                                          |
| I-15 | Escape / outside click on the replant and void dialogs                                                                                                                                                                                                 | P:6640, P:6698           | deferred | the built dialogs close (owner OQ-18 / OQ-24); prototype keeps them                                                             |

## Behaviour table

| id   | input / action                                    | prototype result (live unless «code»)                                          | P:line         | app expected                                                           |
| ---- | ------------------------------------------------- | ------------------------------------------------------------------------------ | -------------- | ---------------------------------------------------------------------- |
| B-26 | row with a refilled loss (f1k1 row 60)            | the line with «→ yeri doldurulub (4 Avqust 2026)», no buttons                  | P:10756-10757  | the same                                                               |
| B-27 | row with an open loss (f1k2 row 3)                | the line + «Yenidən əkin» + trash                                              | P:10757        | the same (writer)                                                      |
| B-28 | «Yenidən əkin», no free place                     | blocked dialog «Bu cərgələrdə boş yer qalmayıb …», «Yeri doldurulub — işarələ» | P:6647-6649    | the built dialog's blocked state                                       |
| B-29 | «Yenidən əkin» → «Əkildi qeyd et»                 | code: new planting, the loss «→ yeri doldurulub», buttons gone                 | P:13699-13714  | the same; the card, list (meta), attribute «Ölçü» and timeline refresh |
| B-30 | trash → reason → confirm                          | code: the loss leaves the row, the live count comes back                       | P:13654-13664  | the same; the line leaves the card, the list meta loses « · −n itki»   |
| B-31 | a move with a source row                          | code: listed with both buttons                                                 | P:10754-10757  | listed, no buttons (Q58 a)                                             |
| B-32 | row with no loss                                  | no caption                                                                     | P:716          | no caption                                                             |
| B-33 | kvartal with no field material                    | the no-materials text                                                          | P:729-731      | the same                                                               |
| B-34 | «Anbara qaytar» on a row-range record             | return dialog with the whole record qty (15, not the row share)                | P:10807        | the built return dialog, whole qty                                     |
| B-35 | «Yararsız»                                        | «Yararsız — ziyan, yoxsa maya?» (B15c dialog)                                  | P:10807, P:746 | the built dialog                                                       |
| B-36 | link «Sahə işləri jurnalındadır»; role without it | opens Sahə işləri; code: no role check                                         | P:752          | link for roles with the module, text for the others                    |

## Seed needs (MSW)

- S-5: AN-188 `losses: [{ id, qty, variety, fromRow, toRow, split, reason, date, who, filledOn, kind: 'LOSS' / 'MOVE' }]`
  for the row, from the mock's losses (src/mocks/plantings.ts).
- S-6: AN-189 `materials: [{ id, name, unit, share, approximate, scope: 'RANGE' / 'PARCEL', fromRow, toRow,
recordQty, note, actionable }]` from `db.fieldMaterials`, the share computed in the mock (length split, Anker /
  Gripler per row).
- S-7: seed a row with an open loss and free place (replant possible), one with an open loss and no free place
  (blocked), one with a refilled loss, one with a move, and a kvartal with range and whole-kvartal material records.

## Not verified

- B-29, B-30, B-31 live in the row card (the dialogs are the A3-PR R / V ones, checked there; here only the entry).
- 390 (see `land-row-detail-b16b.md`).
