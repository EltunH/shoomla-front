# Gate: AVG - lot card head and 390 sort table (round 1)

Date: 2026-12-05
Checked: one fresh checker, no builder summary, 18:26 - 18:33 AST (wall time about 7 min). Inventory
`docs/inventory/drafts/avg-lot-card.md` (rows AVG-1, AVG-2 and behaviour rows 1-11, every row walked); commits `2ab179f8`
(code: `StorageLotDialog.tsx` + `src/test/avgLotCard.test.tsx`) and `10bc5b3d` (docs); map
`wiki/prototype/Finance Lots Logic.md` §3; prototype markup `sources/agri FMS.dc.html` P:4339-4345 read. Code read: the
whole `2ab179f8` diff, `src/shared/ui/Modal.tsx:100-330` (untouched by the slice; `closeButton` at `:127`, `:163`, `:307`),
the other `closeButton={false}` caller `ExpenseDetailDialog.tsx:50` (untouched), `OpeningBalanceDialog.tsx:190-211`
(own `headerAction`, not affected).
Live, my own probes (`scripts/parity/gates/avg/r1.mjs`, outputs `scripts/parity/gates/avg/out/`): prototype 8090 with
the owner data (`agri-data-2026-11-03.json`, Sahib, LT-008) and app mock 5173 (`sahib@`, LT-002 and LT-001), 1280
(`r1-lot-1280.txt`) and 390 (`r1-lot-390.txt`: card, close paths both sides, Tab stops, cached reopen, sideways scroll);
every demo login at 1280 (`r1-roles-1280.txt`) and 390 (`r1-roles-390.txt`); real backend 5180, one `sahib@shoomla.az`
login, in-app navigation, 1280 then 390, no write (`r1-real.mjs`, `r1-real.txt`). Tests: `npx vitest run
src/test/avgLotCard.test.tsx src/test/avfGateNits.test.tsx`: 2 files, 7 passed (`r1-vitest.txt`).
Result: pass

## Findings

| id  | severity | inventory row | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | evidence                                                                                                   |
| --- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| G-1 | nit      | AVG-1 (head)  | The status chip sits 9 px lower than the prototype's: the prototype head is `align-items:flex-start` (P:4340), so «AÇIQ» is at the head's top (y 93.5 at 1280, 83.5 at 390); the app head is the shared `Modal` header `items-center` (`Modal.tsx` header div), chip at 102.5 / 92.5 (centred on the 38 px tile). Not caused by this slice (the same before, the × was centred too) but it is the AVG-1 row's chip; a `classNames.header` `items-start` on this card would match. | `r1-lot-1280.txt` PLOT HCHILD SPAN «AÇIQ» @994.5,93.5 vs ALOT @994.1,102.5; `r1-lot-390.txt` 83.5 vs 92.5. |
| G-2 | nit      | AVG-1 (head)  | The sub «saxlama lotu — kart CANLIDIR» is 11px / 500 #64748b in the app (the shared list `Dialog.Description` `text-[11px] font-medium text-muted`), the prototype's 11.5px / 400 #94a3b8 (P:4343); tile-to-title gap 10 vs 11 (title x 282 vs 283). Title 16px / 700 #0f172a, tile 38×38 radius 10 #f0f9ff, chip 11px / 800 pad 3px 12px radius 7 and the head box 812×49 / 302×49 are equal. Pre-existing, shared header styles.                                                | `r1-lot-1280.txt` PLOT SUB 11.5px/400 rgb(148,163,184) vs ALOT SUB 11px/500 rgb(100,116,139).              |

## Holds (measured)

- AVG-1, rows 1-3 (head, buttons): app head 812×49 at 1280 (@234,93.5) and 302×49 at 390 (@44,83.5), 0 buttons in it, border-b
  1px #eef2f7, pad-b 10 = prototype 812×49 / 302×49, 0 buttons. The card has one «Bağla» (footer, 75.7×39 at 970.3,767.5 /
  270.3,777.5 = prototype position). Sahib: «+ Xərc əlavə et», «Yekunlaşdır», «Bağla» at the prototype's positions
  (1280 and 390). Title at 390 no longer wraps (192×20, one line). Card 880×765 at 1280, 350×765 at 390 = prototype.
- Rows 4-6 (close paths): prototype Escape and an outside click keep the card open, «Bağla» closes; app Escape, an outside
  click (5,450) and «Bağla» all close (`r1-lot-390.txt` PCLOSE / ACLOSE). Judged: the app's keep-closing on Escape /
  outside click is the shared `Modal` default (`dismissible = true`, `Modal.tsx:162`) that every read-only card of the app
  uses, same as the record detail AV3 already passed in `av-group.md`; OQ-18 / OQ-24 (`OWNER_QUESTIONS_2026-11-03.md:22`,
  `:43`) state the owner's «qırağa basanda bağlansın» for drawers / the impact modal, and Escape there only for the
  impact modal (the wizard keeps Escape open, OQ-18 b), so OQ-18 does not literally cover Escape on a card; the card
  has no field and nothing to lose, the slice did not change the behaviour (before = after), so no finding.
- Focus with the × gone: opening focuses the footer «Bağla» (first load) or «+ Xərc əlavə et» (cached reopen), both inside
  the card, `:focus-visible` false, body scrollTop stays 0 at 390 (VSCROLL top 0); Tab cycles inside the card
  (maya box, «Yekunlaşdır», «Bağla», «+ Xərc əlavə et»). Prototype focuses nothing (body). No jump.
- AVG-2, rows 7-8 at 390: head row 274×21 gap 10 border-b 1 #e2e8f0 pad 2px 0 5px; SORT 31.2 at 58, İLKİN 86 at 99.2,
  SATILIB 195.2, QALIQ 291.2, ₼/KQ 76 at 387.2, 10.5px / 800 #64748b; «Golden» row 274×28 border-b #f1f5f9 pad 6px 0,
  name 43.5, numbers at 111.5 / 207.5 / 303.5 / 399.5, 12.5px (₼/kq 12px) = prototype (31 / 99 / 195 / 291 / 387; 43.5 /
  111.5 / 207.5 / 303.5 / 399.5). The box #f8fafc pad 11px 13px 302 wide = prototype.
- Row 9 (overflow): app sort wrapper scrollW 418 / clientW 274, scrolls to 144, ₼/KQ then at 243..319 inside the box,
  title and meta stay put, page `scrollWidth` 390 (no page sideways scroll). Prototype: the whole card scrolls (scrollW 456,
  to 106; title and «Tarix» move off to x -13 / -62). The builder's kept difference (only the table moves) is a better
  phone behaviour for the same cell geometry; accepted.
- Row 10, 1280: rows 784, SORT 410 at 248, columns 668 / 764 / 860 / 956, same fonts = prototype.
- Row 11: meta text (Tarix, Mənbə, Mənbə bağ, Yer, Yaş, Xəbərdarlıq həddi, Qeyd, Yaradıb) and the maya card render
  unchanged; the diff touches only the head prop and the sort-table wrapper.
- Roles: sahib, muhasib, menecer, baxis open LT-002 at 1280 and 390 with a 0-button head; buttons sahib «+ Xərc əlavə et» /
  «Yekunlaşdır» / «Bağla», muhasib «+ Xərc əlavə et» / «Bağla», menecer and baxis «Bağla». aqronom lands on `/orchards`
  and operator on `/field-work` (no finance module); yeni, sezon, sezonbaxis, teskilat, bos see the lots tab with
  «0 lot · 0 açıq», so no card (this closes the builder's «tab hidden or no lot in scope» open point).
- Other callers: `Modal` is not in the diff; `ExpenseDetailDialog.tsx:50` keeps `closeButton={false}` unchanged;
  `OpeningBalanceDialog` passes its own `headerAction` and the default × logic it uses is untouched.
- Tests: `avgLotCard.test.tsx` 4 + `avfGateNits.test.tsx` 3 = 7 passed. The builder's red file shows «one Bağla» and
  «no 420 px min width» red before the code; «Escape» was a pin (green before), as the inventory says.
- Real backend 5180: `GET /v1/finance/storage-lots` 404 (known) and `GET /v1/finance/lots` 200 with no lot; the empty
  text at 1280 and 390, 0 openers, so no card.

## Not verified

- The closed lot head («YEKUN» chip, «Yenidən aç (səbəblə)»): every mock lot is open and closing one is a write; the slice
  does not touch the chip or the buttons.
- A long product name wrapping the title at 390 next to the chip (mock and owner lots are all «Alma»).
- The card on the real backend (no lot there; creating one is a write).
- The viewer «+ Xərc əlavə et» difference the builder noted (prototype shows it to Baxış, map `:95`; app `canWrite`):
  outside this slice, not measured in the prototype here.

Overall round 1: pass - 0 bug, 0 risk, 2 nit, 0 q.

Fixes after round 1 (orchestrator, 2026-12-05): G-1 and G-2 fixed in `StorageLotDialog.tsx` `classNames` (head
`items-start gap-[11px]`, title `mt-[2px]`, sub `mt-0 text-[11.5px] font-normal text-subtle`); test
`avgLotCard.test.tsx` «AVG gate G-1 / G-2» red first (`scripts/parity/av/out/avg-g12-red.txt`, `-red2.txt`), green
13 / 13 with avf + av4 (`avg-g12-green.txt`). Live with this report's script (`r1.mjs <w> alot`,
`scripts/parity/av/out/avg-g12-app-1280.txt`, `-390.txt`): title 283,95.5 / 93,85.5, chip 93.5 / 83.5, sub 115.5 /
105.5 11.5px / 400 #94a3b8, all equal to the prototype; the sort rows below did not move (469.5 / 527.9 before and
after).
