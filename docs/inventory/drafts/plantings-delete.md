# Inventory: plantings - «Əkməni sil?» dialog

Status: in_progress
Prototype: P:6926-6946 (markup), P:13553-13565 (logic), P:13890-13903 (cancel, delete)
Gate: docs/inventory/gates/plantings-delete.md

Scope (A3-PR slice D, audit PL-30, owner OQ-14 a, panel inventory I-39 «confirm content is its own inventory»): the
confirm a click on «Sil» of an expanded planting opens: tile, title, label, seasons note, work-entry block, audit note,
buttons, the blocked click, the delete. Not here: the «Sil» button itself (panel I-39), replant and loss void (slices R,
V).

Logic source: `wiki/prototype/Plantings Loss Replant Logic.md` §0, §4; live checks 2026-11-07 with
`scripts/parity/a3-pr/delete.mjs` (both sides) and `scripts/parity/m1-plantings/loss-replant-delete.mjs` (prototype: A8
blocked Fuji, B12 plain replant delete, B13 the loss reopens), owner export `agri-data-2026-11-03.json`.

Owner answers used: OQ-14 a (built against the mock, AN-39 `delete-check`), OQ-18 / OQ-24 (Escape and a click outside
close), OQ-25 a (no write buttons for the view role, panel I-94), confirm-destructive-actions rule.

| id   | element                                                                                                                                                                                                                                                            | prototype                     | status   | ref   | gap                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- | -------- | ----- | ----------------------------------------------------------------------- |
| I-1  | Card `.agri-modal-card`: 430 wide (plain, 430 × 277), 880 when the block or the seasons note shows (≥ 5 children, 880 × 302); at ≥ 960 padding 0 34 with 26 white top / bottom borders, below 960 16 borders, sticky title and buttons; overlay rgba(15,23,42,.44) | P:6928-6929, P:38-40, P:56-59 | pending  |       | app before: `ConfirmDialog` always 880 at ≥ 960                         |
| I-2  | Tile 38 × 38 #fee2e2 with trash 18 #dc2626; title «Əkməni sil?» 16px / 700                                                                                                                                                                                         | P:6930-6933                   | pending  |       | app before: shared 34px tile                                            |
| I-3  | Label «{sort} əkməsi — {orchard} · {product} bağı · {kvartal} silinəcək; cərgə→sort bölgüsü strukturdan çıxacaq.» 13.5px #334155 line 1.55                                                                                                                         | P:6934, P:13556               | pending  |       | live equal text                                                         |
| I-4  | Seasons note, only when the planting has seasons and is not blocked: «{n} mövsüm qeydi bu əkməyə bağlıdır — tarixçəsi ilə birlikdə siyahıdan çıxacaq.» #fff7ed / #fed7aa, radius 9, padding 9px 12px, 12.5px #9a3412                                               | P:6935-6937, P:13557-13559    | api-need | AN-39 | `seasonCount` of the delete check                                       |
| I-5  | Block, when work entries of the kvartal are dated on or after the plant date: «Bu əkmədən sonra kvartalda {n} iş qeydi var ({first three docNo}[ …]) — əkmə silinmir: …» #fef2f2 / #fecaca, 12.5px #b91c1c                                                         | P:6938, P:13560-13562         | api-need | AN-39 | live text equal (mock Sİ-012, Sİ-017, Sİ-031; prototype Sİ-069, Sİ-039) |
| I-6  | Blocked «Sil» #cbd5e1 not-allowed; a click shows the block text as an error toast and keeps the dialog                                                                                                                                                             | P:6942, P:13565               | pending  |       | app before: disabled, a click did nothing                               |
| I-7  | «İmtina» outline, min-height 44, 14px / 600: closes, nothing deleted                                                                                                                                                                                               | P:6941, P:13890               | pending  |       | app before: «Ləğv et», 39 high                                          |
| I-8  | «Sil» #dc2626 white min-height 44: deletes, toast «Yadda saxlanıldı», closes; a deleted replant reopens the loss it filled (the «Yenidən əkin» button comes back)                                                                                                  | P:6942, P:13891-13903         | pending  |       | app before: toast «Əkmə silindi», 39 high                               |
| I-9  | Note «Silinmə Audit jurnalına yazılır.» 12px #64748b                                                                                                                                                                                                               | P:6939                        | pending  |       | live equal                                                              |
| I-10 | Escape and a click outside close the dialog (prototype: neither)                                                                                                                                                                                                   | P:6928                        | pending  |       | OQ-18 / OQ-24                                                           |
| I-11 | While the check loads: a placeholder, «Sil» grey; a failed check: its error in the block box, «Sil» grey                                                                                                                                                           | -                             | pending  |       | not in the prototype (no backend read)                                  |

## Behaviour table

Prototype results from `delete.mjs proto 1280` and `loss-replant-delete.mjs 1280` (owner data, Sahib).

| row          | input / action                             | prototype result                                                                                           | P:line        | test                                          |
| ------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------- |
| for I-5, I-1 | «Sil» on Quba «2-ci kvartal» Golden / Fuji | block «… 2 iş qeydi var (Sİ-069, Sİ-039) …», card 880 × 302                                                | P:13560-13562 |                                               |
| for I-6      | click the grey «Sil»                       | error toast with the block text, dialog stays                                                              | P:13565       | I-6: a click on the grey «Sil» …              |
| for I-7      | «İmtina»                                   | closed, nothing deleted                                                                                    | P:13890       | I-7: «İmtina» closes …                        |
| for I-1, I-8 | «Sil» on the new QA-SEZON Konfrans replant | card 430 × 277, «Sil» #dc2626; toast «Yadda saxlanıldı», closed, the row 5 loss shows «Yenidən əkin» again | P:13891-13903 | I-8: a plain delete says «Yadda saxlanıldı» … |
| for I-10     | Escape; click outside                      | (prototype stays) app closes                                                                               | P:6928        |                                               |
| for I-1      | 390                                        | 16px borders, sticky title / buttons                                                                       | P:38-40       | live                                          |
