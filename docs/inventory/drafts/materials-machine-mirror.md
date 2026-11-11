# Inventory: materials - Texnika / Aqreqat cards and the «Reyestrə güzgü» machine list (S3 B10b, audit M-05)

Status: draft
Gate: not yet
Prototype: P:2909-2920 (cards), P:2921-2938 (mirror markup), P:11111-11133 (card figures, `matCatMachine`, `machMirror`).
Map: `wiki/prototype/Materials Stock Logic.md` §5, §6. Live: `scripts/parity/s3-b10/mirror-proto.mjs` (owner data, 1280
Sahib Quba / Şamaxı / «Bütün bağlar», 390 Sahib, 1280 Operator, 2026-11-11). API: AN-78 (card count and Σ price),
AN-176 (the machine list, new).

Live Quba 1280: card «Texnika · 2 maşın · Özügedən — reyestrə keçid · 57 500 ₼» 237 × 96, active background
rgba(180, 83, 9, 0.07) and border #b45309. Texnika on → strip, state cards, banner, search, groups and footer gone;
mirror 984 × 182, header padding 13px 18px «Texnika» / «Reyestrə güzgü — fiziki maşınlar anbar stoku kimi sayılmır
(ikili uçotdan qaçış)»; rows 61 high, pointer: «Belarus MTZ-82 · Özügedən · Traktor · Trl-45 · Quba Bağı · Reyestrdə
bax», badge #dcfce7 / #15803d, padding 2px 9px, 10.5px. Aqreqat on → «Test aqreqati · Aqreqat · Qoşqu · t-722 · Quba
Bağı», badge #fef3c7 / #92400e. A second click on the active card → the stock view back; Texnika then İnventar → the
stock view with İnventar. Row click → the Texnika view («Özügedən · 2», «Aqreqat · 1», «Yanacaq», no machine opened).
Şamaxı: «0 maşın · … · 0 ₼», mirror 984 × 119 «Bu bağda texnika/aqreqat qeydi yoxdur — Texnika bölməsindən əlavə
edin.». «Bütün bağlar»: 7 / 4 rows of every farm, a machine without a model «Traktor · QA-Bağ». 390: card 362 × 86,
mirror 362 wide, a row with a long sub 81 high. Operator: the same rows, cards without a value (77 high).

## Behaviour table and status

| id   | element (input → prototype result)                                                                                                                          | prototype                      | status | reference | note                                                            |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ | --------- | --------------------------------------------------------------- |
| I-1  | Texnika / Aqreqat card click → that card active (tint + border in its colour), the state card filter cleared                                                | P:11121, P:11122               | todo   |           | `matCat` = id, `matFilter` = null                               |
| I-2  | the active machine card clicked again → the stock view back                                                                                                 | P:11121                        | todo   |           |                                                                 |
| I-3  | another card while one is active (machine or stock) → that one active                                                                                       | P:11121                        | todo   |           |                                                                 |
| I-4  | a machine card active → strip, state cards, unpriced banner, search, groups and footer hidden                                                               | P:2921, P:2939 (`matCatStock`) | todo   |           |                                                                 |
| I-5  | mirror card: white, border, radius 14; header #fffbeb, padding 13px 18px, icon tractor 17 #b45309, title «Texnika» / «Aqreqat» 14px / 700, sub 11px #94a3b8 | P:2922-2926                    | todo   |           |                                                                 |
| I-6  | one row per machine of that kind in the farm scope: tile 34 #f0fdf4 tractor 17 #16a34a; name 13.5px / 600; badge                                            | P:2928-2931, P:11128-11131     | todo   |           | AN-176                                                          |
| I-7  | badge «Özügedən» #dcfce7 / #15803d, «Aqreqat» #fef3c7 / #92400e, radius 999, padding 2px 9px, 10.5px / 700                                                  | P:11130-11131                  | todo   |           |                                                                 |
| I-8  | sub 11px #94a3b8 «{type}[ · {model}] · {farm}»                                                                                                              | P:11128                        | todo   |           | AN-176 model                                                    |
| I-9  | right «Reyestrdə bax» 11.5px / 600 #0369a1 + chevron-right 14                                                                                               | P:2932                         | todo   |           |                                                                 |
| I-10 | row click → the Texnika view, no machine opened                                                                                                             | P:11132                        | todo   |           | the app's machinery module is a placeholder page (`/machinery`) |
| I-11 | no machine of that kind → «Bu bağda texnika/aqreqat qeydi yoxdur — Texnika bölməsindən əlavə edin.», padding 22, centre, 12.5px #64748b                     | P:2927                         | todo   |           |                                                                 |
| I-12 | «Bütün bağlar» → machines of every farm, the farm in each sub                                                                                               | P:11064, P:11128               | todo   |           |                                                                 |
| I-13 | a role without money: the same rows; the card has no value                                                                                                  | P:11120                        | todo   |           | built before (S3 B4) for the card                               |
| I-14 | 390: one column, mirror full width, the row grows when the sub wraps                                                                                        | P:2928                         | todo   |           |                                                                 |
| I-15 | the list read fails → error with retry; while it loads → a skeleton                                                                                         | n-a (local data)               | todo   |           | app only                                                        |

## Status

Draft. Built from the map and the live runs above.
