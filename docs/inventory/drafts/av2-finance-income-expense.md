# AV2 - finance income chip, other-income grid, channel segment, PHI entry text, due-late / PHI inputs; expense closed season and farm change

Gate: docs/inventory/gates/av-group.md
Status: draft (built 2026-12-05, group AV; group gate `docs/inventory/gates/av-group.md` Result: pass in round 1 (0 bug / 0 risk / 6 nit); nits handled in AVF or kept, see the gate report)

Slice AV2 of group AV (`scripts/parity/av/BUILD-BRIEF.md`). Rows of `docs/AUDIT_2026-11-03.md` (F-10 :452, D-11 :457,
D-12 :458, D-14 .. D-17 :459-462), measured in `docs/inventory/drafts/av-not-verified-a.md` (live outputs
`scripts/parity/av/out/a-<id>.txt`). Owner: `docs/questions/av.md` (F-10, D-11, D-12, D-17 = the prototype's measured
value, no question; D-15 decided at the top of the file: links stay and block the save; D-14 = Q711 Default a; D-16 =
Q715 Default a).

## Rows

| id   | what                                                                                                                    | P:line                        | app file                                                                                              | ending                                           |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| F-10 | «Ziyan — bu il» chip: inline-flex (content width), mt 9, radius 9, padding 7px 12px                                     | P:1461-1463, Income Logic :56 | `src/features/finance/components/IncomeCards.tsx:157-170`                                             | built                                            |
| D-11 | «Xidmət / Digər gəlir»: the Müştəri row keeps the 1fr 1fr grid (half width)                                             | P:5841                        | `IncomeDrawer.tsx:936`                                                                                | built                                            |
| D-12 | Yerli / İxrac segment: 13px / 600, radius 9, padding 0, off text #475569                                                | P:15634 `_giSeg2`             | `IncomeDrawer.tsx:950`                                                                                | built                                            |
| D-14 | closed season: Save stays enabled, note label «(istəyə görə)», no inline error; Save → toast, nothing written           | P:15848, P:6028, Exp map :104 | `ExpenseDrawer.tsx:306`, `:328`, `:463-464`, `:1035-1040`                                             | built (Q711 a)                                   |
| D-15 | farm change keeps the lot / load links; an other-farm lot or load shows red and blocks the save                         | P:15800, P:15832, R-42        | `ExpenseDrawer.tsx:330-334`, `:588`; `LotLinks.tsx`, `ShipmentLinks.tsx` (chip label kept once known) | built                                            |
| D-16 | PHI entry tail = the PHI warning text cut to 80 characters                                                              | P:15651, P:15047              | `IncomeDrawer.tsx:121-146`, `schemas.ts:1138-1146`, `src/mocks/handlers/finance.ts:2966-2973`         | built (mock) + api-need AN-383 / BR-154 (Q715 a) |
| D-17 | due-late text 11.5px / 600; due-late reason input 44 tall, border #fcd34d; destination error 11px; PHI input 44 #fde68a | P:5872, P:5860, P:5796        | `IncomeDrawer.tsx:609-615`, `:1001-1005`, `:1112`, `:1119-1127`                                       | built                                            |

D-16 text: the app reuses the field-work PHI warning `fieldWork.phi.warn` («PHI XƏBƏRDARLIĞI: «{name}» {sprayed}-də bu
{term} sahəsinə vurulub, gözləmə {days} gündür — …»), the prototype's P:15047 text with the tenant's term (owner Q128,
Q155 b; the same choice as AV1 FW-21's footnote): the prototype's «bu kvartala» becomes «bu kvartal sahəsinə», so the
80-character cut ends at «… vurulub, gözl» instead of «… gözləmə 14 g».

## Behaviour table

Layout rows: the expected values are the prototype's measured px (owner data, Sahib; `a-<id>.txt`). Mock seed: Quba
Bağı, Golden harvest Sİ-027 (23.10.2026, 500 kq, PHI Topaz 100 EC sprayed 21.10.2026, safe from 04.11.2026,
`src/mocks/fieldWork.ts:1126-1145`); closed season Alma 2025; lots LT-001 / LT-002 (Quba).

| #   | row  | input / action                                                     | expected (prototype)                                                                                                                                      | source                         |
| --- | ---- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| 1   | F-10 | 1280 Gəlir tab, the chip                                           | inline-flex, content width (560 for the owner's text), 32.8 tall, padding 7px 12px, radius 9, 9 below the card text, border #fde68a, bg #fffbeb           | P:1461-1463, `a-F-10.txt`      |
| 2   | F-10 | 390                                                                | 324 × 49.6 (two lines, the parent's width)                                                                                                                | `a-F-10.txt`                   |
| 3   | F-10 | click                                                              | Ziyan tab (unchanged, `finance.test.tsx:2337`)                                                                                                            | Income Logic :59               |
| 4   | D-11 | «Xidmət / Digər gəlir», 1280                                       | Müştəri input 366 wide at x 488 (left half); 390: 165                                                                                                     | P:5841, `a-D-11.txt`           |
| 5   | D-11 | «Məhsul satışı»                                                    | channel segment left half, Müştəri right half (unchanged)                                                                                                 | P:5841                         |
| 6   | D-12 | sale, 1280 / 390                                                   | Yerli / İxrac 180 × 42 (390: 79.5 × 42), 13px / 600, radius 9, padding 0; off text rgb(71,85,105), border #e2e8f0; on text rgb(21,128,61) bg #f0fdf4      | P:15634, `a-D-12.txt`          |
| 7   | D-14 | date 01.06.2025 (closed Alma 2025), «Köhnə qeyd», 10 ₼, note empty | amber box «Bu tarix BAĞLI sezona düşür (…)» stays; label «Qeyd (istəyə görə)», not required, no text under it; Save green and enabled                     | P:6028, Exp map :104-108       |
| 8   | D-14 | click Save, note empty                                             | toast «Tarix bağlı sezona düşür — Qeyd sahəsində səbəb yazın.»; no POST; the drawer stays                                                                 | P:15848, `a-D-14.txt`          |
| 9   | D-14 | note «ab» (2 trimmed) → Save                                       | the same toast, no POST; note «gec faktura» → saved, `lateReason` = the note                                                                              | Exp map :117 (note < 3)        |
| 10  | D-14 | real backend (no preview): first Save answers 422 `lateReason`     | the backend's field error under «Qeyd» (unchanged, `contractBW8j4.test.tsx:410-433`); after a reason the save goes                                        | BR-08, R-07f                   |
| 11  | D-15 | LT-002 linked (Quba), farm → Şamaxı Bağı                           | lot box stays, chip keeps «LT-002 · 05.10.2026 · Alma · 1,5 t», red «Bağlı (YEKUN) lota …» + hint «Bağlı (YEKUN), silinmiş və ya BAŞQA BAĞIN …», Save off | P:15800, P:15832, `a-D-15.txt` |
| 12  | D-15 | farm back to Quba Bağı                                             | the lot is valid again: no red line, Save follows the rest of the form                                                                                    | P:15832 (`xcLotBad` per farm)  |
| 13  | D-15 | remove the chip after the farm change                              | plain expense: lot box gone, «Lota bağla» entry back when the farm has an open lot                                                                        | P:15651                        |
| 14  | D-15 | load GS-002 linked from its card (Quba), farm → Şamaxı Bağı        | load box stays with its chip, red «Bu göndərmələrə xərc bağlamaq olmur — …», Save off (Q714 b: loads of the form's farm only, like R-42)                  | Q714 b, P:15800                |
| 15  | D-16 | sale Golden 50 kq, Quba (mock)                                     | PHI entry «Sİ-027 · 23.10.2026 · partiya 3 000 kq – 3 500 kq · PHI XƏBƏRDARLIĞI: «Topaz 100 EC» 21.10.2026-də bu kvartal sahəsinə vurulub, gözl»          | P:15651, P:15047               |
| 16  | D-16 | preview entry without `sprayedOn` / `phiDays` (real backend today) | today's text «… · Topaz 100 EC: 04.11.2026 tarixinə qədər»                                                                                                | Q715 a                         |
| 17  | D-17 | İxrac + Nisyə, sale 01.11.2026, due 15.11.2026                     | due-late text 11.5px / 600 rgb(146,64,14); reason input 718 × 44 (390: full box width), border rgb(252,211,77)                                            | P:5872, `a-D-17.txt`           |
| 18  | D-17 | destination «a»                                                    | error «İxrac kanalında təyinat MƏCBURİDİR …» 11px / 600 rgb(220,38,38)                                                                                    | P:5860, `a-D-17.txt`           |
| 19  | D-17 | PHI box (row 15)                                                   | reason input min-height 44, border rgb(253,230,138)                                                                                                       | P:5796, Income Drawer map :116 |

## Tests to write first (`src/test/av2FinanceIncomeExpense.test.tsx`)

1. F-10: the «Ziyan — bu il» button has `inline-flex`, `mt-[9px]`, `rounded-[9px]`, `py-[7px]`, no `w-full` (rows 1-2;
   geometry live).
2. D-11: in «Xidmət / Digər gəlir» the Müştəri field's grid has `grid-cols-2` (row 4).
3. D-12: «Yerli» / «İxrac» have `text-body`, `rounded-control`, `p-0`; the off one `text-ink-3` (row 6).
4. D-14: closed date, note empty: no «Qeyd *» (not required), label note «(istəyə görə)», no inline «Tarix bağlı …»;
   Save enabled; click → toast, no POST; «ab» → toast again, no POST; «gec faktura» → saved with `lateReason` (rows 7-9).
5. D-15: LT-002 linked, farm → Şamaxı: chip text kept, alert `lotClosed`, hint `lotBadHint`, Save disabled; farm back →
   no alert (rows 11-12).
6. D-15: GS-002 linked from the load card, farm → Şamaxı: chip kept, alert `shipLink`, Save disabled (row 14).
7. D-16: Golden 50 kq: the PHI text holds the 80-character entry of row 15 (row 15); a preview without the two fields
   (a `financeApi.incomePreview` spy that nulls them; the schema parses an entry without them) shows today's text
   (row 16).
8. D-17: the due-late text has `text-badge font-semibold`; its input `min-h-11 border-warning-ring`; the destination
   error `text-[11px]`; the PHI input `min-h-11 border-warning-border` (rows 17-19; geometry live).

## Build evidence

Tests: `src/test/av2FinanceIncomeExpense.test.tsx`, 8 tests, all 8 seen red before the code
(`scripts/parity/av/out/av2-red.txt`: F-10 / D-12 classes, D-14 `aria-required`, D-15 lot and load boxes gone after
the farm change, D-16 short text instead of the warning, D-16 schema without `sprayedOn` / `phiDays`, D-17 PHI input
class), green after (`av2-green.txt`, with `finance.test.tsx`: 144 passed). One assertion came after the code: the
due-late text's `leading-[normal]` (D-17), added with the fix the live run found (text 34.5 vs 28 px tall); not seen red
on its own. Reader updated: `finance.test.tsx` «a date in the closed apple season needs a reason» pinned the old inline
error and the disabled Save (Q711 b behaviour); it now clicks Save, sees the toast, then types the reason
(`av2-finance-tests.txt` before the update: 1 failed, 192 passed). Full vitest once after the mock change: 328 files,
5034 tests passed (`av2-full-vitest.txt`; run before the `leading-[normal]` fix, which changes one class).

Commits: `da0a580a` chore(budget) app 804.2 KB measured, limit 804.0 → 804.3 (mock 344.4 / 344.4 unchanged,
`av2-bundle.txt`); `7e411618` fix(finance) code + tests (pre-commit verify:fast green, `av2-commit-code.txt`).

Live, prototype 8090 (owner data, Sahib) vs app mock 5173 (sahib@); before = `a-<id>.txt` (2026-12-05, unchanged code);
after = `av2-after-<id>.txt` (both sides re-run), `av2-after2-D-17.txt` (after the line-height fix), `av2-after-app.txt`
(app-only states):

| row  | width | prototype                                                                      | app before                                           | app after                                                                          |
| ---- | ----- | ------------------------------------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| F-10 | 1280  | inline-flex 560.1 × 32.8, padding 7px 12px, radius 9                           | block 946 × 34.8, padding 8px 12px, radius 10        | inline-flex 530.6 × 32.8, 7px 12px, radius 9 (width = the shorter mock text)       |
| F-10 | 390   | 324 × 49.6                                                                     | 324 × 51.6                                           | 324 × 49.6                                                                         |
| D-11 | 1280  | Müştəri 366 × 38 at 488,365                                                    | 744 wide                                             | 366 × 38 at 488,365: equal                                                         |
| D-11 | 390   | 165 × 38 at 24,360                                                             | 342 wide                                             | 165 × 38 at 24,360: equal                                                          |
| D-12 | 1280  | Yerli / İxrac 180 × 42, 13px / 600, pad 0, radius 9, off rgb(71,85,105)        | 12.5px, pad 9px 10px, radius 8, off rgb(100,116,139) | 180 × 42, 13px / 600, pad 0, radius 9, off rgb(71,85,105): equal                   |
| D-12 | 390   | 79.5 × 42 at 24 / 109.5                                                        | same box, old style                                  | equal                                                                              |
| D-14 | 1280  | note empty: Save green enabled, «Qeyd (istəyə görə)»; click → toast, no write  | «Qeyd *», inline error, Save disabled grey           | «Qeyd (istəyə görə)», no inline error, Save green enabled; click → toast, 0 POST   |
| D-14 | 390   | same                                                                           | same as 1280                                         | same as 1280                                                                       |
| D-15 | 1280  | lot chip kept, two red lines, Save grey                                        | lot box and chip gone, no message                    | chip «LT-002 · 05.10.2026 · Alma · 1,5 t» kept, the same two red lines, Save grey  |
| D-15 | 390   | same                                                                           | same as 1280                                         | same as 1280                                                                       |
| D-15 | both  | (load: the prototype lists every farm's loads, Q714)                           | load box gone after the farm change                  | GS-002 chip kept, «Bu göndərmələrə xərc bağlamaq olmur …», Save grey               |
| D-16 | both  | not reachable live (no open PHI harvest in the owner data, map :200)           | «… · Topaz 100 EC: 04.11.2026 tarixinə qədər»        | «Sİ-027 · 23.10.2026 · partiya 3 000 kq – 3 500 kq · PHI XƏBƏRDARLIĞI: … gözl»     |
| D-17 | 1280  | due-late text 28 tall at 858, 11.5px / 600; reason 718 × 44 at 501,894 #fcd34d | 12px / 400, 36 tall; reason 718 × 38 grey            | text 699 × 28 at 520,858, 11.5px / 600; reason 718 × 44 at 501,894 rgb(252,211,77) |
| D-17 | 390   | text 42 tall at 546; reason 316 × 44 at 37,596                                 | 54 tall; reason 38 grey                              | text 297 × 42 at 56,546; reason 316 × 44 at 37,596: equal                          |
| D-17 | both  | destination error 11px / 600 rgb(220,38,38)                                    | 11.5px (`text-badge`)                                | 11px / 600 rgb(220,38,38)                                                          |
| D-17 | both  | PHI input min-height 44, border #fde68a (P:5796, not reachable live)           | 38, grey                                             | 714 × 44 (390: 312 × 44), border rgb(253,230,138)                                  |

Residuals (not fixed, reason):

- F-10: the chip sits 32 px higher than the prototype's at 1280 (362 vs 394.6): the content above it differs (mock vs
  owner data figures); the 9 px margin itself matches.
- D-17: the due-late text box is 699 wide vs the prototype's 673.3 at 1280 (297 vs 281.4 at 390) with the same lines and
  height; the date inputs are 39.5 vs 40 tall everywhere in the drawer (the shared date input, outside these rows).
- D-16: the prototype prints the harvest date raw (`w.date`, P:15651); the app keeps dd.mm.yyyy like every date.
- D-16 / D-17 PHI: the PHI box could not be opened on the prototype with the owner data; compared from source.

Real backend 5180 (`av2-real.txt`, one Sahib login, in-app navigation, no write): Gəlir channel segment 180 × 42 /
79.5 × 42, 13px / 600, pad 0, radius 9, off rgb(71,85,105); due-late text 699 × 28 at 858 (390: 297 × 42 at 546), reason
718 × 44 at 894 (390: 316 × 44 at 596) rgb(252,211,77); destination error 11px / 600; «Xidmət / Digər gəlir» Müştəri
366 × 38 (390: 165 × 38). `POST /v1/finance/sales/preview` 404 (AN-96 pending), so no PHI box on the real backend. No
Ziyan rows this year (no chip). Məsrəf drawer: one farm («Demo Bağı»), no open lot, note label «Qeyd (istəyə görə)»: the
farm change (D-15) and the closed-season save (D-14, would need a write) were not exercised on the real backend.
