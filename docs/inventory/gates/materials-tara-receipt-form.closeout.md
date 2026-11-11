# Closeout: materials-tara-receipt-form

Date: 2026-11-11
Result: closed

Round 2 (`materials-tara-receipt-form.md`) confirmed the round 1 fixes of G-1 .. G-9 and failed on three findings, two
of them side effects of my own round 1 fixes: G-17 (the G-7 hidden deposit still checked for one answer), G-19 (the G-6
automatic type switch kept a holder «Haradan»), and G-18 (a new kind or type showed the previous answer's «Haradan»
list, same cause as G-2). Each fixed with a test seen red on the code before the fix: the form now keeps each «Haradan»
list by kind and type and each «Hara» list by kind, so neither a typed figure nor a new kind shows a stale list; only a
shown deposit is checked; the automatic type switch clears a holder «Haradan» like a picked type. G-20 (a party
returning tara into another farm) went to the owner as Q91 (inventory I-29 `deferred`). Nits: G-21 references and
comments fixed, G-10 icon radius fixed (round 1), G-11 .. G-16 stay listed in the report.

Re-run after the fixes: `src/test/materialsTara*.test.tsx` (74 passed), `npm run verify`, `npm run e2e`,
`scripts/parity/s3-b11/receipt-app.mjs` 1280 / 390 (sizes as the prototype: 640 × 725 / 810 / 639 / 678 / 661, 350 ×
718 / 810 / 619 / 671; «Bütün bağlar» no button, no «Qaytar»), `gate-receipt-r2-fixes.mjs` (no «yoxdur» deposit error
on a party change, the gonder from Şamaxı body `typeId tt-f2-box`), `gate-receipt-r2-qaytar.mjs`,
`gate-receipt-app-flicker.mjs` (639 throughout).

| id   | fix file:line                                                                                                                                                   | test name                                                                            |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| G-1  | `src/features/materials/components/MaterialsView.tsx:78` header button only in one farm, `TaraView.tsx:164` «Qaytar» likewise (`7b37a4c`), confirmed by round 2 | I-2, G-1: «Bütün bağlar» is view only (OQ-2 c): no «Yeni tara qəbzi», no «Qaytar»    |
| G-2  | `src/features/materials/components/TaraReceiptForm.tsx:137` «Haradan» from the list kept by kind and type (`7b37a4c`, completed with G-18)                      | G-2: typing «Say» never shows a hidden «Haradan» while the answer loads              |
| G-3  | `docs/API_NEEDS.md:104` AN-90 S3 B11d1 preview and save (`7b37a4c`), confirmed by round 2                                                                       | doc only                                                                             |
| G-4  | inventory row I-27 `coming-soon` AN-90 (S3 B11e) (`7b37a4c`), confirmed by round 2                                                                              | doc only                                                                             |
| G-5  | inventory row I-28 the shared picker (`7b37a4c`), confirmed by round 2                                                                                          | doc only                                                                             |
| G-17 | `src/features/materials/components/TaraReceiptForm.tsx:537` the deposit checked only when its field is shown                                                    | G-17: a «Haradan» party without an open deposit never shows the hidden deposit error |
| G-18 | `src/features/materials/components/TaraReceiptForm.tsx:103` lists kept by kind / type («Haradan») and kind («Hara»); unknown → empty list                       | G-18: while a new kind is asked, «Haradan» never offers the previous kind’s list     |
| G-19 | `src/features/materials/components/TaraReceiptForm.tsx:119` the automatic type switch clears a holder «Haradan»                                                 | G-19: the automatic type switch also clears «Haradan» for qayıt (I-6)                |
