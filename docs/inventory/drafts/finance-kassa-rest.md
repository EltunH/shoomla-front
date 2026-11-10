# Inventory: finance - Kassa tab rest (S3 B2, audit F-2, F-5, M-5)

Status: draft (moves to `docs/inventory/` with its gate)
Prototype: F-2 P:2074-2081 (markup), P:9261 (logic), P:7906-7922 (`_salPending`), P:17078 (`tdOutEmpty`); F-5 P:2217
(markup), P:9358-9362 (logic); M-5 P:9383-9390 (detail lines). Maps: `wiki/prototype/Finance Kassa Logic.md` §3,
`Finance Salary Logic.md` §1, `Finance Cashbook Logic.md` §3-4. Live: `scripts/parity/s3-b2/proto.mjs` (owner data
`agri-data-2026-11-03.json`, 1280, 2026-11-10). API: AN-103 / AN-109 (pending salary groups), AN-105 (sum for payment
kinds), AN-169 (receipt link); mocked in this slice.

## Behaviour table (prototype, measured live)

### F-2 pending salaries in «Verəcəyik — bu gün»

| id  | input / action        | prototype result                                                                                                                                                                                                                                                                                                                                                                                                      | source                          |
| --- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| S-1 | which groups          | farm × month groups of monthly staff without the month's salary record, from the farm's salary start month up to the previous month, whose pay day (first number of `payday` in the month after) is today or earlier; only roles that see money (`canSeeMoney`); only the shown farm(s)                                                                                                                               | P:9261, P:7906-7922             |
| S-2 | row                   | before the debt rows; background `#fffbeb`, padding 11px 18px, rule `#f8fafc`, gap 10; title «{Ay YYYY} maaşları · {n} işçi» 13px / 600 `#0f172a`; chip «Maaş · təsdiq gözləyir» 11px / 600 `#92400e` on `#fef3c7`, padding 2px 9px, radius 6; the due chip (late «gecikib {n} gün» / «bu gün»); sub «[{farm} · ]hesaba düşməyib — əvvəl təsdiq» 11px `#64748b`; amount (sum of card salaries) 13.5px / 700 `#92400e` | P:2074-2081, live F2-1          |
| S-3 | «Təsdiqlə»            | icon `check` 12, 44 high, padding 0 12px, radius 8, border `#fde68a`, white, 12px / 600 `#92400e`, gap 5; for every role that sees the row (no write check)                                                                                                                                                                                                                                                           | P:2080, P:9261, live F2-2       |
| S-4 | click «Təsdiqlə»      | the salary modal opens on that farm and month («Oktyabr 2026 maaşları», «Quba Bağı · məsrəf (Əmək)», month input 2026-10)                                                                                                                                                                                                                                                                                             | P:9261 `open`, live F2-3        |
| S-5 | card total            | the «Verəcəyik — bu gün» total leaves the salary groups out (4 881 ₼ with a 1 900 ₼ group shown)                                                                                                                                                                                                                                                                                                                      | P:9262 `tdOutTotal`, live F2-1b |
| S-6 | empty line            | «Bu gün heç nə yoxdur.» only when there is neither a salary group nor a debt row                                                                                                                                                                                                                                                                                                                                      | P:17078                         |
| S-7 | «Bütün bağlar»        | groups of every farm; the sub starts with the farm name                                                                                                                                                                                                                                                                                                                                                               | P:9261                          |
| S-8 | after the salary save | the month has records, so its group leaves the list                                                                                                                                                                                                                                                                                                                                                                   | P:7906-7922                     |

### F-5 ÖD sum strip

| id  | input / action         | prototype result                                                                                                                                                                                   | source                  |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| C-1 | chip «ÖD — alınan»     | strip under the chips: `#f8fafc`, padding 9px 20px, rule `#f1f5f9` below, gap 8; icon `wallet` 14 `#64748b`; «Cəmi alınan: +{fmt} · {n} qəbz» 12.5px / 700 `#15803d` (Quba: «+90 621 ₼ · 19 qəbz») | P:2217, P:9360, live F5 |
| C-2 | chip «ÖD — verilən»    | the same, «Cəmi verilən: −{fmt} · {n} qəbz» `#b91c1c` (Quba: «−9 717 ₼ · 33 qəbz»)                                                                                                                 | P:9360-9362, live F5    |
| C-3 | other chips / «Hamısı» | no strip                                                                                                                                                                                           | P:9359, live F5 Satış   |
| C-4 | what is summed         | the filtered receipts (farm, kind, search) without the voided ones; the count is the receipts summed                                                                                               | P:9360                  |

### M-5 ÖD receipt detail

| id  | input / action            | prototype result                                                                                                                                                                              | source                   |
| --- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| D-1 | targeted receipt          | after «Sənəd №»: «Bağlı qeyd» «{record no} — hədəfli ödəniş»                                                                                                                                  | P:9383, live M5          |
| D-2 | the record's content      | «Qeydin məzmunu»: «Nisyə satış · {product} — {qty} × {price} ₼/kq» / «Məsrəf qeydi · {cat}[ · note ≤ 60]» / «Sərmayə qeydi · …» / «Anbar alışı (nisyə) · {name} — {qty} {unit}[ × {price} ₼]» | P:9384-9387, live M5     |
| D-3 | the record's total        | «Qeydin cəmi» «{fmt} · {dd.mm.yyyy}»                                                                                                                                                          | P:9388, live M5          |
| D-4 | a nisyə sale only         | «Qeydin CARİ qalığı» «{fmt}» (the record's current remainder, 0 shown)                                                                                                                        | P:9388, live M5 (GS-011) |
| D-5 | a beh receipt             | «Növ» «Beh» (prototype: the note contains «beh»)                                                                                                                                              | P:9389, live M5          |
| D-6 | order                     | Tarix, Kassa, Tərəf, Sənəd №, Bağlı qeyd, Qeydin məzmunu, Qeydin cəmi, Qeydin CARİ qalığı, Növ, Tapşırıq verən, İcra / qəbul edən, Qeyd, Status                                               | P:9383-9390, live M5     |
| D-7 | an untargeted receipt     | none of D-1 .. D-5 (ÖD-065: Tarix, Kassa, Tərəf, Sənəd №, İcra, Qeyd)                                                                                                                         | live M5 row 0            |
| D-8 | a voided targeted receipt | the link lines stay, plus «Status» «LƏĞV EDİLİB — {reason}»                                                                                                                                   | live M5 ÖD-050           |

App decisions (not prototype): «Növ: Beh» comes from the backend's receipt kind, not from the note text (AN-169); the
sums, groups and remainders are the backend's (AN-103, AN-105, AN-109, AN-169).

## Status

Not built yet.
