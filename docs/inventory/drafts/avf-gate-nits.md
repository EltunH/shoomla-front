# Inventory AVF: three nits of the AV group gate (G-1, G-3, G-6)

Gate: docs/inventory/gates/av-group.md
Status: draft (built 2026-12-05, group AV; group gate pending)

Scope: the AV group gate passed round 1 with 6 nits. This slice fixes G-1 (audit F2-06), G-3 (mock machine prices) and
G-6 (F2-08 «Ödəyən» by name). G-2, G-4 and G-5 stay as the gate reported them. Prototype 8090 with the owner data
(`agri-data-2026-11-03.json`, Sahib), app mock 5173 (`sahib@`).

## Rows

| row   | audit / gate     | status | what                                                                                                                                                             |
| ----- | ---------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AVF-1 | F2-06 / G-1      | built  | lot card «LT-n · {məhsul}» widens to `min(880px,92vw)` from 960 px (P:56-59, the card has ≥ 5 children; map `Finance Lots Logic.md:81-84`); 350 at 390 unchanged |
| AVF-2 | F2-04 data / G-3 | built  | mock machines without a seeded price carried 1 qəpik («alış 0,01 ₼»); every seed card now has a price (see «Decision AVF-2»)                                     |
| AVF-3 | F2-08 / G-6      | built  | «Ödəyən» of a purchase lot: the user's id when it is an option, else the option named as the current user (P:12322 `buyOd:this.currentUserName()`)               |

Owner answers checked for AVF-1: no question or answer covers the lot card width (grep `F2-06`, «lot card», `lot.*880` in
`MORNING_QUESTIONS.md`, `docs/questions/*.md`: 0 hits). CF1a (`cf1-confirm-frame.md:227-228`) measured only the close 440 /
reopen 880 confirms. `docs/inventory/drafts/A4-open-2026-11-19.md:146` marked F2-06 `built` at 700: corrected to `open`
→ fixed here.

### Decision AVF-2 (deviation from the brief's «null» wording)

The brief asked for a missing price to be null. The real backend has no machine without a price:
`machine.entity.ts:46` `buy_price` NOT NULL, `create-machine-request.dto.ts:55-58` / `update-machine-request.dto.ts:62-65`
`@IsInt() @Min(1)`, `machine-response.dto.ts:28` `buyPrice!: number`; the app schema follows it
(`src/features/machinery/schemas.ts:34` `z.number().int()`) and the mock POST / PATCH refuses < 1
(`src/mocks/handlers/machinery.ts:331`). A null seed price would fail the `/machines` parse and the depreciation
(`handlers/machinery.ts:59-61`) and machine card (`MachineCard.tsx:411`, `:513`) readers. The prototype too has a price on
every machine (live `avf-proto-1280.txt` ZYTEX: «dwadwwq — Traktor sdawd · alış 12 500 ₼», «Test aqreqati — Qoşqu t-722 ·
alış 14 000 ₼»). So the seed default 1 is removed and each card carries a price: those mirroring an owner-data machine take
its price (MTZ-80 = «dwadwwq» 12 500 ₼, Qoşqu 2PTS-4 `t-722` = «Test aqreqati» 14 000 ₼, QA-Traktor = owner data audit line
«QA-Traktor (Traktor) · 5 000 ₼»); Kotan PLN-3 and Belarus MTZ-1221 have no owner counterpart and get (mock) values
3 500 ₼ and 85 000 ₼. The no-price label path stays reachable through `/machines/options` (`machineryApi.ts:79`
`buyPrice: null`, the Operator / no register read), pinned by `av4FinancePart2.test.tsx` «without the register read».

## Behaviour table

| #   | input / action                                                                                  | expected                                                                    | source                                |
| --- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------- |
| 1   | 1280: open a lot card (LT-002 app, LT-008 prototype)                                            | card 880 wide, max-height 765 (85vh of 900)                                 | P:4339, P:56-59; `avf-proto-1280.txt` |
| 2   | 390: open a lot card                                                                            | card 350 wide, 765 max                                                      | P:38; `avf-proto-390.txt`             |
| 3   | 1280: the other `width="record"` caller (finance record detail, `ExpenseDetailDialog.tsx:45`)   | unchanged 700 (the change is at the lot card's use site, `Modal` untouched) | P:3358                                |
| 4   | Ziyan «Yeni», Texnika, f1, Sahib                                                                | «MTZ-80 — Traktor · alış 12 500 ₼»; no option with «0,01 ₼»                 | P:13843; gate G-3                     |
| 5   | Ziyan Texnika, f4 (`teskilat@`, «Sezon Bağı»)                                                   | «QA-Traktor — Traktor · alış 5 000 ₼», «Kotan PLN-3 — Kotan · alış 3 500 ₼» | P:13843                               |
| 6   | Ziyan Texnika, no register read (`/machines` refused)                                           | options without «alış», hint without the price (unchanged)                  | `av4FinancePart2.test.tsx:64-71`      |
| 7   | Texnika card «Dəyər» of MTZ-80                                                                  | «Alış qiyməti = 12 500 ₼», amortization «—» (no buy year)                   | `handlers/machinery.ts:56`            |
| 8   | «Yeni lot» → Alış, Sahib, cash list holds his id                                                | «Ödəyən» = «Elçin Şəfa» (unchanged)                                         | P:12322                               |
| 9   | «Yeni lot» → Alış, an f1 employee with the cash grant named «Elçin Şəfa» (the user row dropped) | «Ödəyən» = «Elçin Şəfa» (the employee option)                               | P:12322 `currentUserName()`           |
| 10  | «Yeni lot» → Alış, neither id nor name among the options                                        | «Ödəyən» empty (unchanged)                                                  | P:12322 (name not in list: no match)  |

## Tests to write first (`src/test/avfGateNits.test.tsx`)

- AVF-1: the lot card carries `lg:w-[min(880px,92vw)]` / `lg:max-w-[min(880px,92vw)]` and keeps `max-w-[700px]` (row 1-2).
  Row 3 is live only (the record detail keeps its own `grows` rule, `ExpenseDetailDialog.tsx:47`; `Modal` untouched).
  Evidence of the width is the live run.
- AVF-2: f1 machine options contain «MTZ-80 — Traktor · alış 12 500 ₼» and none «0,01 ₼» (row 4); every seed machine has a
  price ≥ 100 qəpik (row 4-5).
- AVF-3: with `emp-f1-2` renamed «Elçin Şəfa», the purchase lot's «Ödəyən» reads «Elçin Şəfa» (row 9).

## Build evidence

- Code commit `a8709ff6` (`StorageLotDialog.tsx` `grows`, `StorageLotForm.tsx` name fallback, `src/mocks/machinery.ts`
  per-card prices, test file). `Modal` and every other `width="record"` caller untouched.
- Tests `src/test/avfGateNits.test.tsx` 3: all three red before the code (`scripts/parity/av/out/avf-red.txt`: AVF-1 no
  `lg:w-[min(880px,92vw)]`, AVF-2 5 seed machines under 100 qəpik, AVF-3 «Ödəyən» empty), green after
  (`avf-green.txt`). Weak spot: AVF-2's option-text half was never seen failing alone (the seed assertion stopped the red
  run first; before the code the option read «alış 0,01 ₼», live `avf-before-app-1280.txt`). `av4FinancePart2.test.tsx`
  5 / 5 still green. Full vitest (shared mock changed): 331 files, 5049 tests passed (`avf-full-vitest.txt`).
- Live, prototype 8090 (owner data, Sahib, LT-008) vs mock 5173 (`sahib@`, LT-002), script `scripts/parity/av/avf-live.mjs`:
  - Row 1, 1280: before app card 700×765 at x 290 (`avf-before-lot-1280.txt`); after 880×765 at x 200, prototype 880×765 at
    x 200 (`avf-after-app-1280.txt`, `avf-proto-lot-1280.txt`). Inside: meta labels x 234, values x 396, sort box title
    784 wide at x 248, sort heads SORT 410 / İLKİN 86 / SATILIB 86 / QALIQ 86 / ₼/KQ 76 at the same x, «+ Xərc əlavə et»
    113.4×31 at x 919, footer «Yekunlaşdır» 115.4×39 at 845,768 and «Bağla» 75.7×39 at 970,768: equal on both sides.
  - Row 2, 390: 350×765 at x 20 before and after (`avf-before-lot-390.txt`, `avf-after-app-390.txt`), prototype 350×765
    (`avf-proto-lot-390.txt`); meta x 44 / 206, footer buttons at 145,778 / 270,778 on both.
  - Row 3: finance record detail MS-002 880 at 1280, 350 at 390 by its own rule (`avf-after-app-*.txt` AREC), unchanged.
  - Rows 4-5: f1 options «… MTZ-80 — Traktor · alış 12 500 ₼» (before «alış 0,01 ₼»), f4 (`teskilat@`) «Kamaz 5511 — Yük
    maşını · alış 60 000 ₼», «Kotan PLN-3 — Kotan · alış 3 500 ₼», «QA-Traktor — Traktor · alış 5 000 ₼»
    (`avf-after-av4-*.txt`, `avf-after-app-*.txt` ZYF4), prototype «dwadwwq — Traktor sdawd · alış 12 500 ₼»
    (`avf-proto-1280.txt`). Row 6 by the AV4 test. Row 7: MTZ-80 «Dəyər» «Alış qiyməti 12 500 ₼», amortization «—» at 1280
    and 390 (`avf-after-mcard-*.txt`).
  - Rows 8-9: «Ödəyən» «Elçin Şəfa» (seed, `avf-after-av4-*.txt`); with `emp-f1-2` renamed in the page's mock: one
    «Elçin Şəfa» option, prefilled (`avf-after-payer-*.txt`). Prototype prefills «Elçin Şəfa» (`avf-proto-1280.txt`).
  - Residuals seen, not in this slice: the app lot card head has a 28×28 × («Bağla») the prototype card lacks (map
    `Finance Lots Logic.md:84-85`: no Escape / outside close, no × in the measured buttons); the 390 sort table SORT
    column 46 vs 31.
- Real backend 5180 (`avf-real.txt`, `scripts/parity/av/av4-real.mjs`, one Sahib login, in-app navigation, no write):
  Ziyan Texnika «TX0 MTZ-82 — Kombayn · alış 45 000 ₼» with the price hint, lot purchase «Ödəyən» «Sahib Əliyev» at 1280
  and 390; no lot to open there (`storage-lots` known 404), so the lot card width is not verified on the real backend.
- Bundle: app 804.7 / 804.8 KB, mock 344.4 / 344.4 KB (`avf-bundle.txt`); no budget commit.
- `docs/inventory/drafts/A4-open-2026-11-19.md:146` F2-06 set to `open` with the AVF pointer (its §5 counts not
  recounted).
