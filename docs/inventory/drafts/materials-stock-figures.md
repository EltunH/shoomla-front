# Inventory: materials - Anbar figures: two unpriced counts, Yararsız lines (S3 B4, audit M-07, M-08)

Status: draft (moves to `docs/inventory/` with its gate)
Prototype: P:10206-10212 (value strip), P:2957-2963 and P:11941-11943 (unpriced banner), P:2995-2998 and
P:10281-10308 (location rows), P:13866 (Ziyan `extraMatRows` loc). Map: `wiki/prototype/Materials Stock Logic.md` §7,
§9, §10. Live: `scripts/parity/s3-b4/proto.mjs` (owner data `agri-data-2026-11-03.json`, 1280, 2026-11-10). API: AN-172
(second unpriced count), AN-166 (disposal origin and unit price); mocked here.

Live owner data (Quba Bağı): strip «12 qiymətli partiya» (no unpriced in stock), banner «5 material qeydinin alış
qiyməti yoxdur — maya dəyərində iştirak etmir» (five field rows of «Nar · 1-ci kvartal»); «Yararsız» lines «Yolda
qırıldı · 7 ₼/ədəd · 35 ədəd», «Ziyan — Avtokar dasiyarken qirildi · 04.08.2026 · anbar · — · 50 ədəd», «Ziyan —
Desildi turba · 03.08.2026 · sahə: Alma bağı · 1-ci kvartal · — · 10 metr».

## Behaviour table and status

| id  | element (input → prototype result)                                                                                                     | prototype       | status | reference                                           | note                                                                                                                                                                                 |
| --- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-1 | value strip «… · {n} qiymətsiz partiya cəmə girmir — «Toplu qiymət» ilə tamamla»: n = unpriced batches IN STOCK                        | P:10206-10212   | built  | src/features/materials/components/StockView.tsx:382 | unchanged rule; live app «4 qiymətli partiya · 2 qiymətsiz partiya …»; test I-1 .. I-3                                                                                               |
| I-2 | unpriced banner «{N} material qeydinin alış qiyməti yoxdur …»: N = unpriced rows in stock AND in the field (not trees, not unusable)   | P:11941-11943   | built  | src/features/materials/components/StockView.tsx:443 | backend `pricelessCount` (AN-172, mock adds the unpriced field rows); live app banner 5 = 2 in stock + 3 field                                                                       |
| I-3 | the banner shows with N > 0 even when the strip has no unpriced part                                                                   | P:2957          | built  | src/features/materials/components/StockView.tsx:439 | the banner reads its own count                                                                                                                                                       |
| I-4 | Yararsız line of a direct disposal: place = its reason («Yolda qırıldı»), price = the batch unit price «7 ₼/ədəd» (not the line total) | P:2996-2997     | built  | src/features/materials/components/StockView.tsx:205 | the app showed «{reason} · {date}» and the total; backend `origin` / `unitPrice` (AN-166); live «Yolda qırıldı · — · 35 ədəd» (that seed batch is unpriced); test I-4, I-5, I-7      |
| I-5 | Yararsız line of a Ziyan from stock: «Ziyan — {reason or description} · {dd.mm.yyyy} · anbar», price «—»                               | P:13866, P:2996 | built  | src/features/materials/components/StockView.tsx:210 | the finance Ziyan write marks its disposal WRITE_OFF; test I-4, I-5, I-7                                                                                                             |
| I-6 | Yararsız line of a Ziyan from a kvartal's field: «Ziyan — … · {date} · sahə: {kvartal}», price «—»                                     | P:13866         | built  | src/features/materials/components/StockView.tsx:214 | the line can only show under a catalogue material (AN-87, B3 I-13); shown when the backend sends `parcelName`; a field loss has no catalogue material yet (AN-87, B3 I-13); test I-6 |
| I-7 | lines with the same place and price merge, quantity summed                                                                             | P:10281-10308   | built  | src/features/materials/components/StockView.tsx:219 | test I-4, I-5, I-7 (two «Sınıb» moves → one line, 5 ədəd)                                                                                                                            |

## Status

Built 2026-11-10. Tests `src/test/materialsStockFigures.test.tsx` (3, seen red first); two tests in
`src/test/materials.test.tsx` updated to the new rules (the move line label, the banner count). Own live run
`scripts/parity/s3-b4/proto.mjs` / `app.mjs` at 1280: the two counts follow the prototype rules; the line texts equal.
