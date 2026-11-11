# Closeout: materials-tara-receipt-money

Date: 2026-11-11
Result: closed

Round 2 (`materials-tara-receipt-money.md`) confirmed every round 1 bug fix (G-1, G-2, G-3, G-4, G-6), the G-5 mapping
onto owner Q3 and the nits G-8, G-9, G-10. It failed on one open risk, documentation only: G-7, whose owner question Q93
was cited by inventory row I-23 but never filed (my round 1 docs script stopped at the API_NEEDS step before it wrote
`MORNING_QUESTIONS.md`). Q93 is filed now; new nits G-11 .. G-13 fixed; G-14 filed as owner question Q94 (default a:
keep the prototype text).

Note on the report: when the inventory moved from `docs/inventory/drafts/` to `docs/inventory/` at this closeout, a
repo-wide path rename also rewrote the path string `docs/inventory/drafts/materials-tara-receipt-money.md` to
`docs/inventory/materials-tara-receipt-money.md` inside the round 2 report (the old path no longer exists). No finding,
severity or status in the report was changed.

Re-run after the fixes: `src/test/materialsTaraReceiptMoney.test.tsx` (13 passed), every inventory `file:line`
re-pointed by its code text (prettier and the round 1 fixes had moved them), `npm run guards`, the slice's pre-push
`npm run verify` and `npm run e2e`.

| id   | fix file:line                                                                                                                                                       | test name                                                                                                 |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| G-1  | `src/features/finance/api/useFinanceMutations.ts` `useCreateIncomeMutation` re-reads `['materials']` after a save with `taraMove` (`18d0118`), confirmed by round 2 | G-1, G-2: after the Gəlir save the tara lists re-read, so the next pending receipt names the next number  |
| G-2  | same fix (`18d0118`), confirmed by round 2                                                                                                                          | G-1, G-2: after the Gəlir save the tara lists re-read, so the next pending receipt names the next number  |
| G-3  | `src/mocks/tara.ts` `taraCalc` qayıt credits `typeIdTo` (`18d0118`), confirmed by round 2                                                                           | I-19 (owner Q91 a): qayıt into another farm keeps the sender type and lands on that farm’s same-name type |
| G-4  | `src/features/materials/components/TaraReceiptForm.tsx:155` `canMoney`, mock 403 on `money` (`18d0118`), confirmed by round 2                                       | G-4 (owner Q3): Menecer writes tara without finance: no money toggle, the receipt alone                   |
| G-6  | `src/features/materials/components/TaraMoneyBlock.tsx` segment without `mt-3` (`18d0118`), confirmed by round 2                                                     | G-6: the Nağd / Nisyə segment has no extra top margin (P:6257)                                            |
| G-7  | `MORNING_QUESTIONS.md:952` Q93 filed (default a applied), inventory row I-23 `deferred` Q93                                                                         | doc only                                                                                                  |
| G-11 | `scripts/parity/s3-b11/money-app-manager.mjs:1` cites owner Q3                                                                                                      | doc only                                                                                                  |
| G-12 | `docs/API_NEEDS.md:104` AN-90 note «Tara alışı — {qty} {unit} ({id})»                                                                                               | doc only                                                                                                  |
| G-13 | `docs/inventory/materials-tara-receipt-money.md` row I-24 `TaraReceiptForm.tsx:155`; every row re-pointed                                                           | doc only                                                                                                  |
| G-14 | `MORNING_QUESTIONS.md:961` Q94 filed (default a: the prototype text stays)                                                                                          | doc only                                                                                                  |
