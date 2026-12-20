# LT2 - dashboard text pass (inventory + behaviour table)

Status: closed (owner-decision rows, no prototype P:line, so it stays in drafts; gate docs/inventory/gates/lt-group.md Result: pass, nits closed in lt-group.closeout.md)
Source: owner 2026-12-20 (chat, mockup `less-text.html` approved: «bu stili bəyəndim»; style frozen, only surplus text
goes, needed text into an «i» toggletip; layout may change where text removal leaves cards uneven). Every cut is an
owner deviation from the prototype (parity n-a). Code: `src/features/dashboard/components/*`.

## Per-string fate (az key → fate)

| Key                                                      | Text today                                                      | Fate                                                    |
| -------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------- |
| `dashboard.subtitle`                                     | Təşkilat üzrə ümumi göstəricilər                                | remove (the nav already says «İdarə paneli»)            |
| `hero.cashSub`                                           | indi kassada real                                               | «i» on «Əldə olan pul»                                  |
| `hero.expectedSub`                                       | əldə + alacaq − verəcək · hamısı yığılandan sonra               | «i» on «Olacaq pul»                                     |
| `hero.profitSub`                                         | gəlir − xərc · təsdiqlənmiş                                     | «i» on «Mənfəət — {il}»                                 |
| `signals.none` chips (S1 .. S4 off)                      | «… yoxdur» grey chips                                           | remove; one muted line `signals.othersNone` / `allNone` |
| `signals.attendanceNone` chip                            | bu ay hələ qeyd yoxdur                                          | remove (counted in the muted line)                      |
| `signals.paydayValue`                                    | {sum} · {n} kateqoriya/briqada — «Bu gün» bölməsində «Ödə»      | cut the instruction tail (the card opens Kassa)         |
| `signals.employeeDebtValue` with count «—»               | {sum} · — nəfər/briqada                                         | the sum alone while the count is unknown (AN-336)       |
| `debts.receivableExternal` / `interFarm` lines + amounts | kənar tərəflər · o cüml. nisyə … / bağlararası — öz bizneslərin | «i» on «Alacaq» (both lines with amounts)               |
| `debts.payableExternal` / `interFarm` lines + amounts    | kənar tərəflər — təchizatçı, … / bağlararası — …                | «i» on «Verəcək»                                        |
| `year.expense` label                                     | Xərc — illik məsrəf                                             | label «Xərc» (`year.expenseShort`), rest in «i»         |
| `year.capex` label                                       | Sərmayə (capex)                                                 | label «Sərmayə» (`year.capexShort`), rest in «i»        |
| `year.incomeSub` / `expenseSub` / `capexSub` / `lossSub` | təsdiqlənmiş · {il} …                                           | «i» on each card                                        |
| `year.lossYear` label                                    | Ziyan — {il}                                                    | label «Ziyan», «Ziyan — {il}» in the «i»                |
| `chart.sub`                                              | təsdiqlənmiş · ilin əvvəlindən cəm · ₼                          | «i» beside the chart title                              |
| `yield.sub`                                              | Tamamlanmış yığım qeydlərindən (sort üzrə, …)                   | «i» beside the card title                               |

Kept as is: hero / debt / year values and labels, signal cards that are on, the S5 info chip with figures, chart
legend, «İlin xalisi», month labels, yield rows, empty states, the recent operations table.

## Layout (owner: allowed where text removal leaves cards uneven)

- Year cards: 2 × 2 → 4 in one row from `xl` (1200 px); below `xl` 2 × 2 as today; phone 2 × 2 as today.
- Debt cards: two in a row from `xl`, one column below (at 960 the 2 × 2 year block made the side-by-side debt cards
  170 px tall and empty; stacked they match its two rows). Measured live (`scripts/parity/lt/dash-check.mjs`): 1280 all
  eight cards 96 px; 960 debts 96 / 96 beside year rows 96 / 96; 390 no overflow.
- «Ziyan — {il}» wrapped in the 134 px card at 1280: label «Ziyan» like the others, «Ziyan — {il} · …» in its «i».
- The «i» of a card that is a link sits at the card's top end corner (a button cannot live inside a link; the link
  keeps the whole card and its accessible name); beside the title on the chart and harvest cards.
- Phone: the muted «Başqa siqnal yoxdur» line takes its own row (it squeezed the amber card).

## Behaviour rows

| Id     | Element               | Input / action                      | Expected result                                                                     | Status |
| ------ | --------------------- | ----------------------------------- | ----------------------------------------------------------------------------------- | ------ |
| LT2-1  | InfoTip trigger       | render                              | button, accessible name `common.explain`, Lucide `Info` 14px `text-subtle`          | built  |
| LT2-2  | InfoTip open / close  | click, Enter; Escape; outside click | opens the text (FarmSwitcher menu style); Escape / outside closes, focus back       | built  |
| LT2-3  | InfoTip inside a card | click «i» on a hero card            | text opens; no navigation                                                           | built  |
| LT2-4  | Card link             | click the card outside «i»          | navigates as today (stretched link, the whole card)                                 | built  |
| LT2-5  | Page subtitle         | dashboard                           | absent                                                                              | built  |
| LT2-6  | Hero subs             | dashboard                           | not on the card; in each «i»                                                        | built  |
| LT2-7  | Off signals           | S1 .. S4 off, S5 without days       | no chip; muted line «Başqa siqnal yoxdur» when one is on, «Siqnal yoxdur» when none | built  |
| LT2-8  | On signals            | on                                  | amber cards as today, same order and targets                                        | built  |
| LT2-9  | S5 with days          | attendance filled                   | info chip as today                                                                  | built  |
| LT2-10 | S1 count unknown      | employeeDebt on                     | value is the sum alone                                                              | built  |
| LT2-11 | S0 pay day            | pay day                             | value without the «Bu gün … Ödə» tail                                               | built  |
| LT2-12 | Debt card lines       | dashboard                           | lines not on the card; «i» lists kənar (+ nisyə) and bağlararası with amounts       | built  |
| LT2-13 | Year cards            | dashboard                           | no sub line; short labels; each «i» holds the old sub (+ the long label part)       | built  |
| LT2-14 | Year cards layout     | 1280 / 960 / 390                    | 4 in a row at ≥ 1200 (xl), 2 × 2 below incl. the phone; equal heights               | built  |
| LT2-15 | Chart / yield subs    | dashboard                           | not under the titles; in an «i» beside each title                                   | built  |
| LT2-16 | Money hidden          | role without SEE_MONEY              | unchanged (the hidden-money states keep their own text)                             | built  |
| LT2-17 | i18n                  | az / en                             | new keys in both, removed keys deleted when unused, parity check                    | built  |
