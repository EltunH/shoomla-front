# Inventory AVG: lot card head × and the 390 sort table (AV follow-ups)

Gate: docs/inventory/gates/avg-lot-card.md
Status: draft (built 2026-12-05, slice AVG; gate `docs/inventory/gates/avg-lot-card.md` Result: pass in round 1 (0 bug / 2 nit); G-1 / G-2 fixed after it, see the report)

Scope: the two residuals the AVF live run found (`avf-gate-nits.md` «Build evidence», last bullet): the app lot card
«LT-n · {məhsul}» (`src/features/finance/components/StorageLotDialog.tsx`) has a 28 × 28 × («Bağla») in its head the
prototype card lacks, and at 390 its sort table's SORT column is 46 px wide against the prototype's 31. Prototype 8090
with the owner data (`agri-data-2026-11-03.json`, Sahib, LT-008), app mock 5173 (`sahib@`, LT-002). Map
`wiki/prototype/Finance Lots Logic.md` §3 (`:79-99`).

## Rows

| row   | what                                                                                                                                                                      | status | source                                                       |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------ |
| AVG-1 | head = tile + title / sub + status chip, no ×; reuse `Modal closeButton={false}` (AV3, `ExpenseDetailDialog.tsx:50`); `Modal` untouched                                   | built  | map `:84-91` (head P:4342-4345, buttons P:4403-4405)         |
| AVG-2 | sort table «SORT · İLKİN · SATILIB · QALIQ · ₼/KQ»: no 420 px min width, so the SORT column shrinks to its own text at 390 like the prototype (31 head, the name per row) | built  | map `:93` (P:4352-4370); live `avg-before-390.txt` PLOT ROW1 |

Close paths: the prototype card closes only by «Bağla» (live `avg-before-*.txt` PCLOSE: Escape and an outside click keep
it open; map `:84-85`). The app keeps Escape and the outside click closing the card: owner rule OQ-18 / OQ-24 («qırağa
basanda bağlansın», `docs/OWNER_QUESTIONS_2026-11-03.md:22`, `:43`) for a dialog without a typed field; only forms
stay (Q691 a) and reason confirms (Q710 a). The card has no field, so it stays as today (same choice as the record
detail, `av3-finance-records-maya.md:47` «Escape still closes»). After AVG-1 the app close paths are footer «Bağla»,
Escape, outside click; the × is gone. Not a new question: OQ-18 / OQ-24 answer it.

Roles that open the card: every finance reader on the lots tab (the card has no role check; «Yekunlaşdır» / «Yenidən
aç» Sahib only `canCloseLot`, «+ Xərc əlavə et» `canWrite`). The head is the same for every role; live run `roles`
below lists each role's head and buttons.

## Behaviour table

| #   | input / action                                     | expected (prototype)                                                                                                                       | source                                  |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| 1   | 1280: open a lot card                              | head 812 × 49, 0 buttons in it (app before: 1, «Bağla» 28 × 28 at 1018,99)                                                                 | P:4342-4345; `avg-before-1280.txt` HEAD |
| 2   | 390: open a lot card                               | head 302 × 49, 0 buttons (app before: 302 × 62, the × at 318,95 wraps the title)                                                           | `avg-before-390.txt` HEAD               |
| 3   | the card's buttons                                 | «+ Xərc əlavə et» (open, writer), «Yekunlaşdır» / «Yenidən aç (səbəblə)» (Sahib), «Bağla»: one «Bağla» only                                | P:4372, P:4403-4405                     |
| 4   | click footer «Bağla»                               | card closes                                                                                                                                | P:4405 `lotDetailId = null`             |
| 5   | Escape                                             | prototype stays open; app closes (owner OQ-18 / OQ-24, unchanged)                                                                          | map `:85`; PCLOSE / ACLOSE              |
| 6   | click outside the card                             | prototype stays open; app closes (owner OQ-18 / OQ-24, unchanged)                                                                          | map `:85`; PCLOSE / ACLOSE              |
| 7   | 390: sort head row                                 | row 274 × 21, gap 10, border-b 1 #e2e8f0; SORT 31 × 13 at x 58, İLKİN 86 at 99, SATILIB 86 at 195, QALIQ 86 at 291, ₼/KQ 76 at 387         | `avg-before-390.txt` PLOT ROW1          |
| 8   | 390: sort data row «Golden»                        | row 274 × 28, border-b 1 #f1f5f9; name 43.5 (its text), numbers 86 / 86 / 86 / 76 after a 10 gap (100 kq at 111.5)                         | PLOT ROW2                               |
| 9   | 390: the overflow                                  | the columns run past the 274 px box (prototype: the card scrolls sideways, scrollW 456); app: the box's own sideways scroll, same geometry | PLOT CARD / BOX                         |
| 10  | 1280: sort table                                   | rows 784; SORT 410 at 248, İLKİN 668, SATILIB 764, QALIQ 860, ₼/KQ 956 (unchanged, equal before)                                           | `avg-before-1280.txt`                   |
| 11  | 1280 / 390: the rest of the card (meta, maya card) | unchanged by this slice                                                                                                                    | `avf-after-app-*.txt`                   |

Row 9 difference kept: the prototype has no inner scroll box, so its whole card scrolls sideways (meta rows too); the app
keeps the sort table's own scroll wrapper so only the table moves. Cell geometry is equal; only the scrolling element
differs. Not changed: removing the wrapper would make the app body scroll sideways with the head fixed, a worse phone
behaviour for the same pixels.

## Tests to write first (`src/test/avgLotCard.test.tsx`)

- AVG-1: the open lot card has exactly one button named «Bağla» (the footer); red before (head × + footer = 2).
- AVG-1 close paths: footer «Bağla» and Escape close the card (rows 4-5); green before the code too (pins, not evidence).
- AVG-2: the sort head «SORT» sits in no `min-w-[420px]` container; red before. Evidence of the width is the live run.

## Build evidence

- Code commit `2ab179f8` (`StorageLotDialog.tsx`: `closeButton={false}`, the `min-w-[420px]` wrapper removed; the test
  file). `Modal` untouched; its only other `closeButton={false}` caller (`ExpenseDetailDialog.tsx:50`) unchanged.
- Tests `src/test/avgLotCard.test.tsx` 4: red before the code (`scripts/parity/av/out/avg-red.txt`): «one Bağla» got 2
  (head × + footer), «no 420 px min width» found the `min-w-[420px]` div, «footer Bağla closes» failed too but only
  because two buttons matched the name (not a behaviour red); «Escape still closes» was green before (a pin, not
  evidence). Green after with `avfGateNits.test.tsx` 7 / 7 (`avg-green.txt`); the pre-commit hook ran verify:fast and the
  staged tests (`avg-commit.txt`). No shared mock / helper / component changed: no full vitest.
- Live, prototype 8090 (owner data, Sahib, LT-008) vs mock 5173 (`sahib@`, LT-002), `scripts/parity/av/avg-live.mjs`:
  - Rows 1-2 (head): before app 1 head button «Bağla» 28 × 28 (1280 at 1018,99; 390 at 318,95) and at 390 a 302 × 62
    head (the × wrapped the title) (`avg-before-*.txt`); after 0 buttons, head 812 × 49 at 1280 and 302 × 49 at 390 =
    prototype 812 × 49 / 302 × 49 (`avg-after-*.txt`).
  - Row 3, every role (`avg-after-*.txt` ROLE): sahib «+ Xərc əlavə et», «Yekunlaşdır», «Bağla»; muhasib «+ Xərc əlavə
    et», «Bağla»; menecer and baxis «Bağla»; head 0 buttons for all four at 1280 and 390. aqronom, operator, teskilat
    («Bütün bağlar» over Sezon / Böyük) and sezonbaxis found no lot to open (tab hidden or no lot in scope: the script
    does not tell which), so no card for them.
  - Rows 4-6: prototype Escape and outside click keep it open, «Bağla» closes; app Escape, outside click and «Bağla» all
    close, before and after (PCLOSE / ACLOSE), as the owner rule above.
  - Rows 7-8, 390 (`avg-after-390.txt`): head row 274 × 21, SORT 31.2 at 58, İLKİN 86 at 99.2, SATILIB 195.2, QALIQ
    291.2, ₼/KQ 387.2; «Golden» row 274 × 28, name 43.5, numbers at 111.5 / 207.5 / 303.5 / 399.5 = prototype (31 / 99 /
    195 / 291 / 387; 43.5 / 111.5 / 207.5 / 303.5 / 399.5). Before: rows 420 wide, SORT 46 and «Golden» 46, the rest
    15 px further right. Borders, gaps, paddings, fonts equal.
  - Row 9: the app box scroll wrapper has scrollW 418 / clientW 274; the prototype card scrolls (scrollW 456).
  - Row 10, 1280: rows 784, SORT 410 at 248, columns 668 / 764 / 860 / 956 before and after = prototype.
- Real backend 5180 (`avg-real.txt`, `scripts/parity/av/avg-real.mjs`, one Sahib login, in-app navigation, no write):
  `GET /v1/finance/storage-lots` 404 (known), `GET /v1/finance/lots` 200 with no lot: the empty text shows at 1280 and
  390, no card to open, so AVG is not verified on the real backend.
- Bundle: app 804.7 / 804.8 KB, mock 344.4 / 344.4 KB (`avg-bundle.txt`); no budget commit.
- Seen, not in this slice: the map says «+ Xərc əlavə et» has no role check in the prototype (Baxış sees it, `:95`); the
  app shows it to writers only (menecer and baxis have none). Not measured in the prototype here.
