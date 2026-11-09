# Gate: finance-maya-explain-scroll

Date: 2026-11-09
Checked: owner answer Q55 b (`MORNING_QUESTIONS.md:74`); prototype P:12178 (kvartal sort `open`), P:12264 (fruit table
sort `open`), P:14486 (Əkmələr «Maya izahatına bax ›»), all set state without a scroll; app `/finance?tab=cost-price`;
widths 1280 / 390; roles Sahib, Mühasib, Baxış; reduced motion on / off
Result: pass

Round 1 of 2. Open findings: one nit.

## How it was checked

- Builder script rerun: `scripts/parity/s2/maya-scroll.mjs 1280|390` (with the nohmr preloader).
- `node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/maya-scroll-extra.mjs <width> <email> [reduce]`

| row       | measured                                                                                                                                                                                            |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| for I-1   | 1280: fruit row click scrollY 0; «Golden» click → scrollY 775, «Xərc-izahat» title top 91 (bar bottom 60), filter «Golden». 390: scrollY 954 (Sahib), 913 (Mühasib), 954 (Baxış), title top 91 each |
| for I-1   | same sort again after `scrollTo(0,0)`: scrolls again (775 at 1280, 913 / 954 at 390), filter still «Golden» (no toggle)                                                                             |
| for I-2   | kvartal table explain click: 1280 scrollY 893, 390 scrollY 1072, title top 91                                                                                                                       |
| for I-3   | `reducedMotion: reduce`: 30 ms after the click scrollY 775 already (instant); without it 30 ms → scrollY 27, 900 ms → 775 (smooth)                                                                  |
| for I-4   | fruit row click: scrollY 0 at 1280 and 390                                                                                                                                                          |
| edge 390  | title at 91 px under the 60 px bar (`scroll-mt-[72px]`, `MayaExplain.tsx:105`); `scrollWidth 390 = clientWidth 390`                                                                                 |
| must stay | deep link `?variety=var-f1-golden` (the Əkmələr link): scrollY 0 at 1280 and 390, filter «Golden» set (unchanged)                                                                                   |

Code: one handler `explain` (`CostPriceView.tsx:77-85`) for both tables (`:256`, `:626`), scroll in the next frame
after the filter change. Console: only the 401 refresh probe.

| id  | severity | finding                                                                                                                                                                                                                      | prototype                 | app                                                     |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------- |
| G-1 | nit      | The inventory and the code comment cite P:12008 for the click; P:12008 is `_exBal` (a ledger balance lookup). The sort-row clicks are P:12178 (kvartal table, `myKv:kvId, mySort:srt`) and P:12264 (fruit table, `myKv:''`). | P:12008, P:12178, P:12264 | inventory header, I-1, I-2, I-4; `CostPriceView.tsx:75` |

Result: pass
