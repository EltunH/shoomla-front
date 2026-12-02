## bf2a-alerts-screen.md

Checked: prototype P:226-229, P:2312-2359 (markup read), P:14660, P:14765-14785, P:16879 (code read); prototype live 390
(`scripts/parity/bf/bf0b-alerts-proto.mjs 390`, owner data `agri-data-2026-11-03.json`, out `B-proto-390.txt` in my
scratchpad, summary below). App http://localhost:5173 routes `/`, `/alerts`, `/finance`, `/registry/staff`,
`/field-work`, `/materials`, `/orchards`, widths 1280 / 390; roles sahib@, muhasib@, menecer@, baxis@, aqronom@,
operator@, teskilat@ («Bütün bağlar»), sezonbaxis@, yeni@, bos@. Scripts `scripts/parity/gates/bf/B-bell.mjs` (parts a, b,
c, d), `B-stale.mjs`, the builder's `scripts/parity/bf/bf2-alerts-app.mjs` re-run by me (steps S, E, B, R at 390; A, M, K
Maliyyə at 1280). Outputs `scripts/parity/gates/bf/out/B-bell-a.txt`, `B-bell-b.txt`, `B-bell-c.txt`, `B-bell-d.txt`,
`B-stale.txt`, `B-app-390.txt`, `B-app-k.txt`. Code: `src/app/layout/TopBar.tsx`, `src/features/alerts/api/alertsApi.ts`,
`src/features/alerts/components/AlertsView.tsx`, `src/mocks/alerts.ts`, `src/mocks/handlers/alerts.ts`,
`src/shared/api/queryClient.ts`, `src/features/auth/api/useLogoutMutation.ts`.
Result: fail

Holds (measured): Bell request (owner risk 3): one `GET /v1/alerts/summary?farmId=f1&belowNormDays=7` on sign-in, none on
`/finance`, `/registry/staff`, `/field-work`, `/materials`, `/orchards`, `/` (staleTime 30 s, `queryClient.ts:6`), the bell
«44» on each (B-bell-a). Idle 70 s: exactly 1 read, at about +50 s of the idle window (60 s `refetchInterval`,
`alertsApi.ts:9`, `:75`); no tight loop. Farm switch Şamaxı: one read `farmId=f2`, bell «4»; back to Quba: no read (cache),
«44». «Bütün bağlar» (teskilat@): one read `farmId=all` with no `belowNormDays` (BR-92), bell «2»; Sezon Bağı start read
`farmId=f4` (B-bell-b). Logout: path `/login`, 0 summary reads in the next 70 s (`queryClient.clear()`,
`useLogoutMutation.ts`); the next user yeni@ in the same tab: bell never shows the old «2», «no bell» then «(no badge)» for
1.2 s and settled, one read `farmId=f3`. Failed read (500 stub from load): no badge, no toast, 1 read in 15 s (500 is not
retried, `queryClient.ts:9-12`); after the stub is lifted the next poll brings «44» back at +50 s (B-bell-d). Roles
(B-bell-c): operator@ and aqronom@ no bell and no summary read; muhasib@, baxis@, menecer@ bell «43» (the lock row is the
Sahib's, `src/mocks/alerts.ts:552`); sezonbaxis@ «2»; bos@ read `farmId=f3`, no badge. 390 (B-app-390): head «44 aktiv
siqnal» = bell = chip «Hamısı · 44», bell 36 × 36 badge rgb(239, 68, 68), rows 360 wide, overflow 0; prototype 390 rows
360 wide, overflow false. Empty farm (yeni@): green card «Aktiv xəbərdarlıq yoxdur — hər şey qaydasındadır», no badge.
Baxış reads `/alerts` (43); Operator → `/field-work`, no nav item. Seen toggle shows only with a seen row or in the seen
view (`AlertsView.tsx:115`), as P:14784 `alSeenHas`. List head hint «— sətrə klik aid səhifəyə aparır · həll olunan özü
itir» in `az.json:5592`, as P:2343.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| B-1 | risk | The bell count and the list head stay unchanged after a cause is solved in the app: the bell shows a count the screen's own hint denies («həll olunan özü itir»). Booking the November salary from the alert's own dialog (toast «2 maaş qeydi yaradıldı (2026-11) · ödənişlər ÖD-005, ÖD-006», the mock's `/finance/salaries/pending` then lists only 2026-10) leaves the `salary_pending` 2026-11 row and the bell at «44». Root cause is the mock's fixed finance set (see B-3 under bf2b); it is listed here because S-7 / S-13 count those rows. | P:14765 «həll olunan özü itir», P:2343, P:16879 `bellCount` = the derived rows | `B-stale.txt` «3 toast», «3 salaries pending after», «3 alerts after booking» (row still there), «3 bell: 44»; `src/mocks/alerts.ts:169-391` |
| B-2 | nit | Duplicate reads on opening `/alerts`: `summary?…&seen=true` twice and `/v1/alerts?…&page=1&limit=20` twice in one mount (1280 and 390). Not a loop; one extra round trip per open. | - | `B-app-390.txt` «S reads», `B-bell-a.txt` «/alerts … reads» (seen=true ×2); `AlertsView.tsx:46` |
| B-3 | nit | Owner risk 2, AN-6 row: S-13 is `built` but its ref is `src/app/layout/TopBar.tsx, useAlertBellCount (AN-6 answered)` with no line (brief: a built row cites `file.tsx:line`; the bell is `TopBar.tsx:30-31`, `:62-78`, `alertsApi.ts:80-87`). AN-6 exists (`docs/API_NEEDS.md:19`, «Unread alert count endpoint», «answered by the contract (BF2a …) `GET /v1/alerts/summary` `total` (openapi:31831), polled every 60 s») and says what the row claims, but its status column is still `open` and its prototype cite «L16667» is a stale line (P:16667 is `_ekThou`; the bell binding is P:16879). `wiki/api/API Needs.md:37` still says «grey «–» placeholder, «tezliklə» (Q17) · open» (wiki ingest pending). Same missing-line ref on S-1, S-2, S-3, S-6, S-7, S-8, S-12, S-14, S-20. | P:16879, P:226-229 | `docs/API_NEEDS.md:19`, `docs/inventory/drafts/bf2a-alerts-screen.md:50` |
| B-4 | nit | S-14 is `built`, yet the app differs from the prototype (prototype: bell shown, inert, no badge for Operator / Aqronom; app: no bell). The row cites a «shell precedent», not the owner answer that decides it: N3 a (`MORNING_QUESTIONS.md:83`, «the bell is hidden for Operator / Aqronom»). Status should cite N3 a. | P:14785, P:16879 `bellHas` | `B-bell-c.txt` operator@ / aqronom@ «no bell», no read; `TopBar.tsx:30` |

Owner questions: none (S-14 is covered by N3 a; the bell-polling interval by vault 3.13.10.4 №6 as cited at
`alertsApi.ts:8`).

Not verified:

- The prototype screen live at 1280 by my own run (I re-ran only the builder's prototype script at 390; the 1280
  elements were checked against the markup P:2312-2359 and the builder's `bf0-alerts-proto-1280.txt`).
- A network failure (code NETWORK, retried twice) on the bell read; only a 500 was stubbed.
- Period chips and the seen flow (S-4, S-5, S-18, B-5 .. B-10) by my own run; not re-run (the builder's out
  `bf2a-app-1280.txt` shows them).
- Hover / double click on the bell link.

## bf2b-alerts-finance.md

Checked: prototype P:14655-14675, P:14713-14721, P:7887, P:9255-9265 (code read), prototype live 390 rows 1-4
(`B-proto-390.txt`, my run of `bf0b-alerts-proto.mjs`); app `/alerts` at 1280 and 390, every «Maliyyə» row clicked
(`B-app-k.txt`: K Maliyyə 1-14), «Bütün bağlar» rows (A), muhasib@ (M); the ledger reads of the same mock at the same
moment (`B-stale.txt`: `/finance/salaries/pending`, `/balances/today`, `/balances/nisye`, `/finance/payroll-today`); one
cause solved in the app (salary booked) and the lock row's own dialog. Code `src/mocks/alerts.ts`,
`src/mocks/handlers/alerts.ts`, `src/mocks/handlers/finance.ts:582-610`, `:3330-3360`, `src/mocks/finance.ts`,
`src/mocks/fixtures.ts:254-266`.
Result: fail

Holds (measured): every «Maliyyə» row opens where its row says (K 1 salary dialog over `/alerts`; K 2, 3, 8
`section=payable`; K 4, 9 `section=receivable`; K 5 «Dövr kilidi» on `/finance`; K 6 `/registry/staff`; K 7
`/finance?tab=cash`; K 10 `tab=cost-price`; K 11 `tab=income`; K 12 the GS-001 card on `tab=shipments`; K 13 / 14 the LT-002 /
LT-001 cards on `tab=storage-lots`). «Bütün bağlar» appends « · Quba Bağı» to the salary title and «Quba Bağı · » before the
debt subs (A rows 1-4). Mühasib sees 13 «Maliyyə» (no lock row, OWNER only). Row texts follow the P:14660 / P:14666 /
P:14667 templates (title and sub wording equal to prototype 390 rows 1-4).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| B-5 | risk | Owner risk 1 confirmed: the «Maliyyə» alerts are a fixed demo set in the seed, not derived from the mock's own ledger, and they contradict the reads the same mock serves at the same moment (2026-12-02, Quba Bağı): (a) `salary_pending` «Noyabr 2026 … 3 işçi · 1 900 ₼» while `/finance/salaries/pending` gives 2026-11 = 2 employees, 160 000 qəpik (1 600 ₼), and the dialog the row opens says «2 işçi · 1 600 ₼»; the pending 2026-10 month (31 days late) has no row at all, where the prototype shows one row per month (live 390 row 1 «Oktyabr 2026 …», row 2 «Noyabr 2026 …»); (b) `debt_overdue_out` «AgroKimya MMC — 92 gün, 1 200 ₼» while `/balances/today` gives AgroKimya 250 ₼, 17 days; «Kamran Əliyev — 31 gün, 1 600 ₼» and «Yara Azerbaijan — BU GÜN, 450 ₼» are not in `/balances/today` at all; (c) `debt_overdue_in` «Aaf Meyvə MMC … alacaq: 8 200 ₼» while `/balances/nisye` gives GS-002 open 1 300 ₼ (12 days); (d) `wage_payday_today` «BU GÜN … 450 ₼» while `/finance/payroll-today` gives both wage groups `today:false` (61 and 38 days late, 535 ₼ + 100 ₼); (e) `period_lock_changed` «Leyla Məmmədova … 2026-09-30 → 2026-10-31» while the lock dialog it opens says «Hazırkı kilid: Quba Bağı — yoxdur» with no «Gördüm» line (seed `lockDate: null`, no `lockNotice`, `fixtures.ts:259`), so the row can never be solved; (f) `shipment_open_long` «GS-001 — 40 gündür» while GS-001 is dated 2026-09-20 (73 days, `finance.ts:523`); (g) `lot_open_long` «LT-002 — 75 gündür (hədd 60)» while the lot card the row opens says «Tarix 05.10.» (58 days, under the 60-day limit, so no alert is due). Solving a cause does not drop its row: after the salary month was booked the 2026-11 row stayed with the same figures (B-1). The figures copy the prototype's owner data (1 900 ₼ / 3 işçi, 92 days / 1 200 ₼, 1 600 ₼ in prototype live rows 1-4), not the app's seed. The mock comment `src/mocks/alerts.ts:9-12` («the mock keeps no salary drafts, debts by due day …») is untrue: the same mock derives pending salaries (`handlers/finance.ts:3330-3360` `salaryGroups`), due debts (`:582-610` `dueRows`), lock notices (`handlers/farmSettings.ts:448-491`), shipments and storage lots (`db.storageLots`, `db.shipmentClosures`). Rows F-2 and F-5 .. F-13 rest on these fixed rows (inventory «Now» column, «live S row …»). | P:14765 («every alert is derived on render from live data; a solved cause drops its row by itself», map §3), P:14660 per farm × month, P:9113-9125, P:7887 | `B-stale.txt` lines «1 finance 1-11», «2 read …», «3 …», «4 lock dialog»; `B-app-k.txt` K 12, K 13; `src/mocks/alerts.ts:169-391` |
| B-6 | nit | Inventory claims under «Live» / «now» describe the fixed rows as live measurements (F-6 «live K 2, 3», F-9 «live S row 12 qalıq borc: 12 400 ₼ (balans)»: the balance is the alert's own `balance: 1_240_000` extra, `alerts.ts:254`, not a read of the party's balance). Rewrite once B-5 is fixed. | - | `docs/inventory/drafts/bf2b-alerts-finance.md:39-42` |

Owner questions: none (the prototype rule P:14765 and the brief's mock rule decide B-5).

Not verified:

- `maya_incomplete`, `sales_exceed_harvest`, `payday_missing`, `salary_start_missing` (Şamaxı), `lot_maya_incomplete`
  against the mock's maya / income / staff reads (they are in the same fixed block `alerts.ts:169-391`, so the same
  staleness is likely; I did not compare their figures).
- Each row at 390 apart from S rows 1-2 (salary 360 × 212, AgroKimya 360 × 196, the prototype's 212 / 196 for the same
  rows).
- A1 lock row and A3 / A4 / A9 / A10 / A25-A27 live in the prototype (no such state in the owner data, as the
  inventory says).
- The salary dialog's «Tapşırıq verən» / «Ödəyən» prefill (prototype P:14660: the Sahib's name; app: empty, I picked the
  first option to book). That dialog belongs to the finance slices, not BF2b.
