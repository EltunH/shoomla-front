# Inventory: finance - the record detail of an automatic wage record (and «Yaranma tarixi»)

Status: complete
Prototype: P:3441-3531 (modal), P:16045-16104 (lines, labour, «TARİXİ DÜZƏLT»), P:15187-15192 (wage record)
Gate: docs/inventory/gates/finance-wage-record-detail.md

Scope (A3-rest gate row from F3 G-10, plus audit M-11): the Məsrəf / Sərmayə record detail of a field-work wage record
shows its author, its note, the date block and the labour box like the prototype; «Yaranma tarixi» names who wrote any
record. Not here: the date save itself (AN-108, «tezliklə»), the void modal, the driver-pay record (gate G-6) and the void
of an auto wage record (gate G-7), both filed in `task_plan.md`.

Logic source: `wiki/prototype/Finance Record Detail Logic.md` §2-§5.

| id  | element                                                                                                                                                           | prototype              | status | ref                                                        | gap                                                                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| I-1 | «Yaranma tarixi» «{dmy}[ · {who}]» on every record; a wage record's who is the user who completed the line                                                        | P:16054, P:15187       | built  | src/features/finance/components/ExpenseDetailDialog.tsx:71 | audit M-11: date only; gate G-1: no author on a wage record, now src/mocks/handlers/finance.ts:2885 (AN-152) |
| I-2 | «Qeyd» line of a wage record: «Avto — {Sİ} {task} ({block})[ · işə görə: …]»                                                                                      | P:15192, P:16061       | built  | src/mocks/handlers/finance.ts:2849                         | F3 G-10: no note line                                                                                        |
| I-3 | «TARİXİ DÜZƏLT» on every finance record that is not void (auto wage, salary, sales too); the «Bu qeyd redaktə olunmur …» text only for void records and purchases | P:16090, P:3454-3467   | built  | src/mocks/handlers/finance.ts:2924                         | F3 G-10: an auto wage row said «redaktə olunmur»; the save is AN-108 («tezliklə»)                            |
| I-4 | Labour source line «Mənbə iş qeydi: {Sİ}[ · {type}][ · {block}] — hər sətir bir mənbədir», block «Alma bağı · 1-ci kvartal»                                       | P:16078                | built  | src/mocks/handlers/finance.ts:2916                         | crew-pay gate note: «Kvartal 4» from the parcel number                                                       |
| I-5 | Labour box title in its own case «TƏRƏFİN AÇILIŞI — hansı briqada · neçə nəfər · qiymət»                                                                          | P:3470                 | built  | src/features/finance/components/ExpenseDetailDialog.tsx:13 | gate G-2: forced to capitals                                                                                 |
| I-6 | Crew line «{who} — {n} nəfər × {rate} ₼/gün · {Kişi or Qadın}»; the monthly staff «İşçi — {n} nəfər · aylıq maaşlı»                                               | P:16076, P:14024-14025 | built  | src/mocks/handlers/finance.ts:2906                         | gate G-3: «· kişi»; G-5: the monthly line missing; a piece crew has no rate (owner Q64, default a)           |

## Behaviour table

| row               | input / action                                                                                         | prototype result                                                                   | P:line                    | test                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------- | --------------------------------------------------- |
| for I-1           | a manual Məsrəf by the Sahib (app MS-002)                                                              | «Yaranma tarixi {dmy} · Elçin Şəfa» (prototype GS-030 «24.09.2026 · Elçin Şəfa»)   | P:16054                   | record detail: «Yaranma tarixi» names who …         |
| for I-1           | an auto wage record (app MS-021, prototype MS-079)                                                     | «Yaranma tarixi {dmy} · Elçin Şəfa»                                                | P:15187, P:16054          | wage record detail round 1: author, …               |
| for I-1           | a line completed now by another user                                                                   | that user on the record                                                            | P:15187                   | wage record detail round 1: a line completed now …  |
| for I-2, I-3, I-4 | an auto wage record (app MS-021, prototype MS-079 / MS-104)                                            | «Qeyd Avto — Sİ-n …», «TARİXİ DÜZƏLT», «Mənbə iş qeydi: Sİ-n · {task} · {block} …» | P:16061, P:16078, P:16090 | Məsrəf detail: … labour shows its crew              |
| for I-3           | a salary record (MW-001), a sale (GS)                                                                  | «TARİXİ DÜZƏLT»                                                                    | P:16090                   | none: gate live check (round 1 «checked and equal») |
| for I-3           | a void record, a purchase                                                                              | «Bu qeyd redaktə olunmur …»                                                        | P:3465-3467               | none: gate live check                               |
| for I-5, I-6      | the labour box of a crew line with a gender, and monthly staff on the line (prototype MS-072 / MS-083) | title in its case; «… × 25 ₼/gün · Kişi»; «İşçi — 2 nəfər · aylıq maaşlı»          | P:3470, P:16076           | wage record detail round 1: author, …               |
| for I-6           | a piece-pay crew (prototype MS-079)                                                                    | prototype «× 0 ₼/gün»; app no rate (owner Q64 default a)                           | P:14192                   | none: owner question                                |

Own live run: `scripts/parity/fin-m/wage-detail.mjs` 1280 (2026-11-08): MS-021 «Qeyd Avto — Sİ-001 Budama (Şaftalı bağı ·
1-ci kvartal)», «TARİXİ DÜZƏLT», «Mənbə iş qeydi: Sİ-001 · Budama · Şaftalı bağı · 1-ci kvartal»; MS-002 «Yaranma tarixi
15.09.2026 · Elçin Şəfa». Prototype reference: the gate's runs (`scripts/parity/fin-m/gate-wagedetail/`).

Tests: `src/test/finance.test.tsx` «Məsrəf detail: … labour shows its crew», «record detail: «Yaranma tarixi» …», red
before the code 2026-11-08 (no date block label, date without author); round 1: «wage record detail round 1» (2), red
before their fixes (no author, no `wageAuthors`).

Round 2: the author test goes through the real completion request as the Menecer (red without the handler line, gate R2-1). The monthly group is «İşçi» without a gender: the app's monthly staff are employees with no group, «İşçi» is the prototype's fallback (gate R2-2 nit, MS-083).
