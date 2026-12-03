# FF1 own live run (2026-12-03)

Inventory: `docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md`. Scripts: `scripts/parity/ff/ff1-proto.mjs`,
`ff1-app.mjs` (`mock` | `backend`), shared measures `ff1-lib.mjs`. Raw outputs: `out/ff1-proto.txt`,
`out/ff1-app-mock.txt`, `out/ff1-app-backend.txt`; screenshots `out/ff1-proto-390.png`, `out/ff1-app-mock-{1280,390}.png`,
`out/ff1-app-backend-{1280,390}.png`. Each run wrote to the scratchpad first, then was copied here (no RELOAD line).

## Prototype (owner data, Sahib, 8090)

- Card «Verəcək — kənar» 94 559 ₼ → 94 568 ₼ after the party-less credit tara purchase of 9 ₼ (TA-034 / SR-009) (+9 ₼).
- Row «—»: 15th of 16 lines (header counted), sorted by amount (9 ₼ before «Damla Suvarma MMC» 1 ₼), sub
  «Təchizatçı | son ödəniş 03.12.2026», button «Ödə».
- Row (1280 / 390): 982x59 / 360x59, pad 11px 18px, gap 10px, border-top 1px solid rgb(248,250,252), align center.
  Name 13px 600 rgb(15,23,42) h16. Sub 11px 400 rgb(148,163,184) mt 2px gap 6px h18. Chip 11px 600 rgb(124,58,237) on
  rgb(243,232,255) r 6px pad 2px 9px. Amount 13.5px 700 rgb(3,105,161) h16. Party row «Damla Suvarma MMC» identical.

## App on the mock (5173, Sahib, Quba Bağı)

The seed is a direct db write, so no query is invalidated: the run waits out the 30 s `staleTime`
(`src/shared/api/queryClient.ts` STALE_MS) before going back to Kassa. The PATCH of B-9 needed no wait.

| B    | result | measure                                                                                                        |
| ---- | ------ | -------------------------------------------------------------------------------------------------------------- |
| B-2  | pass   | before the seed: no line (count 0)                                                                             |
| B-8  | pass   | card 10 425 ₼ → 10 434 ₼ (+9 ₼); line «Təchizatçısız · Təchizatçı · 9 ₼», last (8 of 8), no button             |
| B-1  | pass   | chip «Təchizatçı», amount rgb(3,105,161) (text-info), no «Ödə», last row                                       |
| B-4  | pass   | chip «İşçi» → line count 0                                                                                     |
| B-5  | pass   | «Təchizatçı» → count 1, 4 of 4 (last); «Hamısı» → count 1                                                      |
| B-7  | pass   | «Tarix ↓» → 8 of 8; from 2026-01-01 → 8 of 8                                                                   |
| B-9  | pass   | detail «TƏCHİZATÇI YAZ» → Box Pak MMC, toast; line gone at once; card 10 434 ₼ same; Box Pak 1 200 → 1 209 ₼  |
| B-10 | pass   | «Bütün bağlar»: 10 485 ₼ → 10 505 ₼ (+20); one line «Təchizatçısız 20 ₼», 9 of 9, no orchard prefix            |
| B-6  | n-t    | not reached live (the seed has party rows); covered by the unit test                                           |

Line geometry vs the prototype «—» row (1280 / 390): row 982x59 / 360x59, pad, gap, border, name, sub, chip and amount
font / weight / colour / height all equal to the prototype values above. Party row next to it («Alətli işçi», mock) has
the same styles; its name box is 17 px high (late chip inside), the line's 16 px, as in the prototype rows without a
late chip.

Differences other than the owner-decided ones (name «Təchizatçısız», no «Ödə», no «son ödəniş» sub text, last place):

1. With no «Ödə» button the line's amount sits at the row's end edge, so it does not line up with the amounts of the
   party rows above (they end before their «Ödə»). Seen in `ff1-app-mock-390.png` / `-1280.png`; the x offset was not
   measured. A consequence of the decided «no Ödə»; the prototype row has the button, so its amount lines up.
2. None other found in the measured properties. Not measured: the date-range band text (the selector found nothing).

## App on the real backend (5180, one Owner login, in-app navigation only)

- `GET /v1/balances/summary?farmId=…` → 422 VALIDATION «Validation failed (uuid is expected)» (three times). Card
  «Verəcək — kənar —»; the section shows its one party row («DS3 Təchizatçı 800 ₼») and no «Təchizatçısız» line;
  no error boundary, no reload, overflow 0 at 390. B-3: pass.
- Other answers >= 400 on the way: 422 `/auth/refresh` (known), 422 `/balances/today`, 404 `/balances/wages/categories`,
  422 `/alerts/summary` (`seen`) - all listed in REAL_BACKEND.md «Known failures».

## Alerts (FF-h-1)

- Mock `/alerts` (f1): no `debt_due_today_in` row; `/v1/alerts` and `/v1/alerts/summary` answers hold 0
  `debt_due_today_in` and 0 `"balance"` keys. The visible «alacaq: 8 000 ₼ — «Ödəniş al» ilə bağla» line is another
  code (not checked which). B-11 .. B-15 not reachable live: unit tests only.
- Real backend: `/v1/alerts` 200 `data: []`, 0 `"balance"` keys (empty database).

## Re-run after 6512d632

Mock 5173 only, script `scripts/parity/ff/ff1-rerun.mjs`, raw `out/ff1-rerun.txt`. Amount right edge =
`getBoundingClientRect().right` of the row's amount span.

| role / width   | line amount right | rows above (right edge)                                            | aligned       |
| -------------- | ----------------- | ------------------------------------------------------------------ | ------------- |
| Sahib 1280     | 1156.2            | every row 1156.2 (all have «Ödə»)                                  | yes           |
| Sahib 390      | 282.2             | every row 282.2                                                    | yes           |
| Menecer 1280   | 1221              | supplier rows (no «Ödə») 1231; crew / İşçi rows («Ödə») 1156.2     | no (-10 px)   |
| Menecer 390    | 347               | supplier rows 357; crew / İşçi rows 282.2                          | no (-10 px)   |

- Sahib: fixed. The line has one button in the DOM inside `span[aria-hidden=true][inert]` (visibility hidden), 0
  visible and 0 focusable buttons; Tab from «Alətli işçi»'s «Ödə» lands on «Kassanı say» (outside the line) at both
  widths.
- Menecer: the brief's premise does not hold: Menecer has «Ödə» on the crew / İşçi rows (`PayButton`
  `canPayWages && isPayroll`, BalanceBits.tsx:85) and none on the supplier rows. The hidden copy is typed SUPPLIER,
  so `PayButton` returns null and the wrapper span is empty but still a flex item: the row's 10 px `gap` puts the
  line's amount 10 px left of the supplier rows' amounts (1221 vs 1231; 347 vs 357), and it also does not line up with
  the crew rows (1156.2). New difference. Line has 0 buttons, 0 focusable; Tab from the crew row's «Ödə» lands on
  «Kassa hərəkətlərində axtar» (outside the line).
- Possible fix (not applied, src/ untouched): render the wrapper only when the hidden copy renders (the same
  `canSettle` rule), so a role without supplier «Ödə» has no wrapper and no extra gap.
