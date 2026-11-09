# Gate: fieldwork-check-order (section «Regression fix 2026-11-08», row I-4 focus after a backend refusal)

Date: 2026-11-09
Checked: prototype P:14153-14166 (`opSave` gates; the focus rule itself is the app's, gate G-5 of the check-order
round); app `/field-work` plan drawer «Yeni əməliyyat»; widths 1280 / 390; roles Sahib (all cases), Operator (L1-L3);
lock 2026-10-31 on f1 and no lock, attendance on 2026-10-20 and today with 3 «Həmyəlidən gələnlər»
Result: pass

Round 1 of 2. Open findings: nits only.

## How it was checked

`node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/regress-2026-11-08/fw/order-focus-timeline.mjs <width> <lock|open> [email]`
(the builder's script; it prints the focus timeline after «Yadda saxla» and the final state).

| case                                | 1280                                                                                                        | 390                                                  |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| L7 N2 alone (backend 422, no field) | POST 422, toast N2; timeline BUTTON (disabled) → BODY at 70 ms → BUTTON at 82 ms; final focus «Yadda saxla» | the same, final «Yadda saxla» (2nd run)              |
| N3 harvest 20.10 + N2 (backend 422) | POST 422; BODY at 64 ms → BUTTON at 76 ms; final «Yadda saxla»                                              | BODY at 69 ms → BUTTON at 77 ms; final «Yadda saxla» |
| N1 R-17 (backend 422, field `date`) | POST 422; final focus the date input «1990-01-01», `aria-invalid`                                           | the same                                             |
| client gates (L1-L6, L8, L9, N2)    | no POST; focus on the field, the banner or «Yadda saxla», as before                                         | the same                                             |

Code: `src/features/field-work/components/PlanDrawer.tsx:214-227` refocuses «Saxla» one frame after the request
settles, only when the focus is on the body / the button / null, so a named field (N1) keeps it. Test «plan drawer:
after a backend refusal the focus is on the field or back on «Saxla» …» green (`src/test/fieldWork.test.tsx:2773`).

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                 | prototype | app                                                                   |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| G-1 | nit      | The saved script is flaky: the first `390 lock` run stopped at the first save with «Failed to resolve module specifier 'undefined'» (`mod()` finds `/src/shared/ui/toast.ts` in `performance.getEntriesByType('resource')`, which can miss a module, likely when the resource timing buffer is full; not verified); the second run passed. A fallback lookup would make the rerun safe. | -         | `scripts/parity/regress-2026-11-08/fw/order-focus-timeline.mjs:19-27` |
| G-2 | nit      | The Operator's backend-refusal case is not reachable through the script: it stops at L5 («İşə görə» is disabled for the Operator, «İşə görə qiyməti Sahib / Menecer yazır»), so L7 / N3 were run for the Sahib only; L1-L3 for the Operator end on «Yadda saxla» as for the Sahib. The refocus code has no role branch.                                                                 | -         | same script, `lock` branch                                            |

Result: pass
