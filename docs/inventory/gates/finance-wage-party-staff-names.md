# Gate: finance-wage-party-staff-names

Date: 2026-11-09
Checked: owner answer Q67 c (`MORNING_QUESTIONS.md:76`); prototype P:14185 (`crew` join), P:15190 (party), P:14016
(monthly group `who:'Daimi briqada'`), P:12612-12613 (Maya search over `r.party`); app `/finance?tab=opex` (Məsrəf row,
record detail, search) and `/finance?tab=cost-price` (Xərc-izahat row, search); widths 1280 / 390; role Sahib; state
reached by staff injected into Sİ-009 in the page's MSW db (the seed has no line with a crew and monthly staff)
Result: pass

Round 1 of 2. Open findings: nits only.

## How it was checked

`node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/wage-party.mjs <width> <two|one|gone>`
(Sİ-009 = MS-029, crew «Həmyəlidən gələnlər» 3 + «Göylərdən» 2).

| row           | measured                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| for I-1 (two) | 1280 and 390: Məsrəf row, record detail party and Xərc-izahat row all «Həmyəlidən gələnlər + Göylərdən + Elşən Quliyev + Rauf Hüseynov · 7 nəfər» |
| for I-1 (one) | crew cut to «Həmyəlidən gələnlər» 3 + Rauf Hüseynov: «Həmyəlidən gələnlər + Rauf Hüseynov · 4 nəfər» in the row, the detail and Xərc-izahat       |
| for I-2       | test «Məsrəf: the driver-pay record is a row …» asserts Sİ-009 «Həmyəlidən gələnlər + Göylərdən · 5 nəfər»: green                                 |
| for I-3       | search «Rauf»: Məsrəf 1 row (MS-029), Xərc-izahat 1 row (MS-029), 1280 and 390                                                                    |
| edge (gone)   | staff `emp-f1-2`, `emp-gone`: «Həmyəlidən gələnlər + Göylərdən + Rauf Hüseynov · 7 nəfər» (unknown id counted, not named)                         |
| detail crew   | the detail's crew lines stay separate, as the scope says: «İşçi — 2 nəfər · aylıq maaşlı» (two), «İşçi — 1 nəfər · aylıq maaşlı» (one)            |

Readers of the same text: `crewText` feeds `partyName` of the Məsrəf row (`src/mocks/handlers/finance.ts:1475`) and
`WAGE_EVENTS.party` (`:2137`) read by the Xərc-izahat rows and search (`:2467`, `:2499`); the wage balances group by
the category id (`partyId`, `:1473`), not by the text, so they do not move. Page width at 390: no horizontal scroll on
both tabs. Console: only the 401 refresh probe.

| id  | severity | finding                                                                                                                                                                                                                                                                     | prototype       | app                                   |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------- |
| G-1 | nit      | I-3 and the «for I-3» row say «P:line not verified yet»: the Maya search is P:12612-12613 (`(r.party+' '+r.docNo+' '+r.desc)…indexOf(_myq)`), input P:1691.                                                                                                                 | P:1691, P:12613 | inventory I-3 (doc only)              |
| G-2 | nit      | The behaviour row «the record detail … the same party text» names the Q67 c test, which checks the API (`financeApi.expenses`, `financeApi.mayaExplain`), not the detail; the detail was checked live here (same text). A detail assertion would close it in the tests too. | -               | `src/test/finance.test.tsx:4795-4818` |

Not verified: the state through the app's own forms (plan a line with a crew and monthly staff, complete «veriləcək»);
the plan drawer takes `staffIds` (`PlanDrawer.tsx`, grep), not run end to end here.

Result: pass
