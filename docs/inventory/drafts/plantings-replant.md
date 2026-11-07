# Inventory: plantings - «{sort} — yenidən əkin» dialog

Status: in_progress
Prototype: P:6638-6670 (markup), P:13665-13715 (logic), P:16911 (qty error), P:10757-10759 (entry, defaults)
Gate: docs/inventory/gates/plantings-replant.md

Scope (A3-PR slice R, audit PL-31, PL-24 entry part): the replant dialog of a loss: tile, title, info, blocked note,
count with its maximum, date, errors, note, buttons, save and the «yeri doldurulub» mark. Entry points: Əkmələr ›
Tarixçə (app) and Bağlar & Torpaq › row detail «İTKİ TARİXÇƏSİ» (prototype; Q57 / OQ-36 default: both). Not here: the
loss void (slice V), the delete (slice D).

Logic source: `wiki/prototype/Plantings Loss Replant Logic.md` §0-§2; live checks with
`scripts/parity/m1-plantings/loss-replant-delete.mjs` (prototype parts A and B) on the owner export.

API: AN-31 (replant maximum): `GET /v1/plantings/{id}/losses/{lossId}/replant-check` → {freeTrees, maxTrees, blocked}
(inferred), read on open.

| id   | element                                                                                                                                                                    | prototype                | status  | ref | gap                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------- | --- | ---------------------------------------------------------- |
| I-1  | Card `.agri-modal-card` 430, 880 from 960px up (≥ 5 children in both states: 880 × 323 blocked); tile 38 #dcfce7 sprout 18 #16a34a; title «Fuji — yenidən əkin» 16px / 700 | P:6641-6644              | pending |     |                                                            |
| I-2  | Info «{product} bağı · {kvartal} · cərgə {a[–b]} · çıxarılan: {n} ağac ({reason}, {date})» 12px #64748b line 1.55                                                          | P:6646, P:13698          | pending |     |                                                            |
| I-3  | Blocked on open (no free place): amber note, no form, buttons «İmtina» / «Yeri doldurulub — işarələ» #b45309                                                               | P:6647-6649, P:6665      | pending |     | AN-31; PL-31: the app learned it from a 409 after the save |
| I-4  | «Əkilən ağac sayı» number, default min(loss, free); under it «maksimum {n} ağac[ (boş yer)]» 10.5px #94a3b8                                                                | P:6652, P:10759          | pending |     | AN-31                                                      |
| I-5  | «Əkin tarixi *» date, default today                                                                                                                                        | P:6653                   | pending |     |                                                            |
| I-6  | Count above the maximum: «Maksimum {n} ağac — itki qeydi qədər.» or «… — cərgələrdə bu qədər boş yer var (qalanı başqa əkmə ilə dolub).» 11.5px / 600 #dc2626, at once     | P:6655-6657, P:16911     | pending |     |                                                            |
| I-7  | Count «», «0», «-1»: grey save, no message; «1.5» rounds to 2, ok                                                                                                          | P:13667-13688            | pending |     |                                                            |
| I-8  | Date after today: «Əkin tarixi gələcəkdə ola bilməz.» at once; empty date: grey, no message                                                                                | P:6658-6660              | pending |     |                                                            |
| I-9  | Note «İtki qeydi tarixçədə qalır — …» 11.5px #94a3b8                                                                                                                       | P:6661                   | pending |     |                                                            |
| I-10 | «Əkildi qeyd et» #16a34a when ok, else #cbd5e1; does nothing unless ok                                                                                                     | P:6666, P:13715          | pending |     |                                                            |
| I-11 | Save: toast «Yenidən əkin yazıldı — cərgə xəritəsi yeniləndi», closes; the loss gets «→ yeri doldurulub (date)», the new planting is listed                                | P:13699-13714            | pending |     | the row spread and the stamp are backend writes            |
| I-12 | «Yeri doldurulub — işarələ»: toast «Yadda saxlanıldı», closes; the line gets the stamp, the buttons go                                                                     | P:13689-13693            | pending |     |                                                            |
| I-13 | «İmtina» closes; the next open has the defaults again                                                                                                                      | P:6664                   | pending |     |                                                            |
| I-14 | Escape / outside click close (prototype: neither)                                                                                                                          | P:6640                   | pending |     | OQ-18 / OQ-24                                              |
| I-15 | Entry in Bağlar & Torpaq › row detail «İTKİ TARİXÇƏSİ» «Yenidən əkin»                                                                                                      | P:716-726, P:10750-10760 | pending |     | Q57 / OQ-36 default (both places)                          |

## Behaviour table

Prototype results from `loss-replant-delete.mjs 1280` (owner data): A = Quba «2-ci kvartal» row 3 Fuji (blocked), B =
QA-SEZON Armud «1-ci kvartal» row 5 Konfrans loss 40 (40 free).

| row            | input / action           | prototype result                                                             | P:line           | test |
| -------------- | ------------------------ | ---------------------------------------------------------------------------- | ---------------- | ---- |
| for I-4        | open B                   | qty 40, today, «maksimum 40 ağac»                                            | P:10759          | R-1  |
| for I-6        | qty 41                   | «Maksimum 40 ağac — itki qeydi qədər.», grey                                 | P:16911          | R-2  |
| for I-7        | qty «», «0», «-1»; «1.5» | grey no message; green                                                       | P:13667-13688    | R-2  |
| for I-8        | date 2099-01-01; empty   | «Əkin tarixi gələcəkdə ola bilməz.»; grey                                    | P:6658-6660      | R-3  |
| for I-3        | open A                   | blocked note, «Yeri doldurulub — işarələ»                                    | P:6647-6649      | R-4  |
| for I-11, I-12 | save 25; mark filled     | toasts «Yenidən əkin yazıldı — cərgə xəritəsi yeniləndi»; «Yadda saxlanıldı» | P:13714, P:13693 | R-5  |
| for I-13       | İmtina, open again       | defaults back                                                                | P:6664           | R-6  |
| for I-4, I-6   | free 40 < loss           | «maksimum 40 ağac (boş yer)», «… — cərgələrdə bu qədər boş yer var …»        | P:6656, P:16911  | R-7  |
