# Inventory: plantings - «İtki qeydi ləğv edilsin?» dialog

Status: in_progress
Prototype: P:6696-6711 (markup), P:13654-13664 (logic), P:723, P:10757-10758 (trash icon)
Gate: docs/inventory/gates/plantings-loss-void.md

Scope (A3-PR slice V, audit PL-25): the trash icon on an open loss line and its void dialog: title, loss line, text,
reason, buttons, the reason rule, the void. Entry points: Əkmələr › Tarixçə loss lines (app) and Bağlar & Torpaq › row
detail «İTKİ TARİXÇƏSİ» (prototype; Q57 / OQ-36: the row detail is not built yet, deferred there).

Logic source: `wiki/prototype/Plantings Loss Replant Logic.md` §0, §1, §3; live checks with
`scripts/parity/m1-plantings/loss-replant-delete.mjs` part C on the owner export.

API: backend 3.05 `DELETE /v1/plantings/{id}/losses/{lossId}` (filled loss not deletable); the reason AN-38 (inferred
body `{farmId, reason}`).

| id   | element                                                                                                                                                                                                               | prototype             | status   | ref         | gap                         |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | -------- | ----------- | --------------------------- |
| I-1  | Trash icon on an open (not filled) loss line: border #fecaca, white, radius 7, padding 3px 8px, icon 12 #dc2626, title «Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır»; write roles only | P:723, P:10757-10758  | pending  |             |                             |
| I-2  | Card `.agri-modal-card`, 880 from 960px up (880 × 298), overlay .44; title «İtki qeydi ləğv edilsin?» 16px / 700, no icon                                                                                             | P:6698-6700           | pending  |             |                             |
| I-3  | Loss «−40 Konfrans · Quruma · 2 May 2026» tnum 12.5px / 600 #b91c1c                                                                                                                                                   | P:6701                | pending  |             |                             |
| I-4  | Text «Yanlış yazılmış qeydlər üçündür: …» 12px #64748b line 1.55                                                                                                                                                      | P:6702                | pending  |             |                             |
| I-5  | «Səbəb *» label 12px / 600 #334155, star #dc2626; text input border #fecaca, radius 9, padding 10px 12px, min-height 44, 13px, placeholder «məs. say səhv yazılıb — 15 yox, 5»                                        | P:6703-6704           | pending  |             |                             |
| I-6  | «Ləğv et» always #dc2626 (never grey); a trimmed reason under 5 → error toast «Ləğv səbəbini yazın (ən azı 5 simvol).», stays open                                                                                    | P:6707, P:13659-13660 | pending  |             |                             |
| I-7  | Valid reason: the loss is removed (live count back, its Ziyan row goes), toast «Yadda saxlanıldı», closes                                                                                                             | P:13661-13664         | pending  |             | backend (3.05, AN-38)       |
| I-8  | «İmtina» closes; reason reset                                                                                                                                                                                         | P:6706                | pending  |             |                             |
| I-9  | Escape / outside click close (prototype: neither)                                                                                                                                                                     | P:6698                | pending  |             | OQ-18 / OQ-24               |
| I-10 | Double click on «Ləğv et» with a valid reason: one void                                                                                                                                                               | P:13661               | pending  |             |                             |
| I-11 | Entry in Bağlar & Torpaq › row detail                                                                                                                                                                                 | P:716-726             | deferred | Q57 / OQ-36 | row detail screen not built |

## Behaviour table

Prototype results from `loss-replant-delete.mjs 1280` part C (QA-SEZON Armud «1-ci kvartal» row 5).

| row          | input / action                         | prototype result                                                     | P:line        | test |
| ------------ | -------------------------------------- | -------------------------------------------------------------------- | ------------- | ---- |
| for I-1..I-5 | trash icon                             | dialog 880 × 298, «−40 Konfrans · Quruma · 2 May 2026», reason empty | P:6700-6704   | V-1  |
| for I-6      | reason «», «abcd», « abcd », «Ləğv et» | toast «Ləğv səbəbini yazın (ən azı 5 simvol).», stays                | P:13659-13660 | V-2  |
| for I-7      | « abcde », «Ləğv et»                   | toast «Yadda saxlanıldı», the loss line goes                         | P:13661-13664 | V-3  |
| for I-8      | İmtina, open again                     | reason empty                                                         | P:6706        | V-4  |
| for I-1      | a filled loss                          | no trash icon                                                        | P:723         | V-5  |
| for I-9      | Escape / outside                       | (prototype stays) app closes                                         | P:6698        | V-6  |
| for I-1      | view role                              | no trash icon                                                        | OQ-25 a       | V-7  |
