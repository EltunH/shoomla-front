## bf2c-alerts-field-land.md

Checked: P:14648-14686 (attendance, work rows, PHI), P:14687-14698 (irrigation, REI, wash), P:10355-10361 (irrigation
alert rules), P:14751-14759 (lease, rows), P:14765 («xəbərdarlıqlar CANLI törəmədir — həll olunan özü itir»), P:7864-7869
(role views). Code: `src/mocks/alerts.ts`, `src/mocks/handlers/alerts.ts`, `src/features/alerts/alertRoutes.ts`,
`src/mocks/attendance.ts`, `src/mocks/plantings.ts`, `src/mocks/fixtures.ts`, `src/mocks/finance.ts`. Routes `/alerts`
→ `/field-work`, `/orchards/:id`, `/irrigation?tab=schedule`. Widths 1280 and 390. Roles: sahib@ (Quba Bağı and «Bütün
bağlar»), muhasib@, aqronom@, baxis@, teskilat@ («Bütün bağlar» f4 + f5), yeni@ (empty Test Bağı), bos@ («Bütün bağlar»
over the empty orchard); prototype qa-aqronom. Scripts / out: `C-1-derived.mjs` → `out/C-1.txt` (feed + module reads +
writes), `C-2-links.mjs` → `out/C-2-{sahib,sahib-390,sahib-all,sahib-all-sahe,muhasib,aqronom,baxis,teskilat,yeni,bos}.txt`,
`C-3-data.mjs` → `out/C-3.txt`, `C-4-proto-roles.mjs` → `out/C-4.txt`, `C-5-rows-all.mjs` →
`out/C-5-{sahib,teskilat,yeni}.txt`, `C-6-season.mjs` → `out/C-6.txt`.

Result: fail

Holds (measured): the irrigation rows are derived: ending both f1 schedules through the mock API dropped
`irrigation_due_today` (ip-f1-due) and `irrigation_overdue` (ip-f1-late) from the next read (`out/C-1.txt` «W1»;
`handlers/alerts.ts:34-80`, «ended by other» `<= 7` days as P:10360). The norma-altı, plan-overdue and lease rows are
derived from `db.workEntries` / `tenureCard` (`alerts.ts:429-491`); the lease rows match the parcels (f1k3 expired, f2k2
39 days, `out/C-5-sahib.txt`). Every «Sahə» / «Torpaq» / «Suvarma» row click lands as the prototype click: work rows open
the entry detail (Sİ-019 / Sİ-011 .. Sİ-031 dialogs), PHI / REI / wash rows `/field-work` (P:14686 / P:14698 `view
emeliyyatlar` only), attendance rows the «Davamiyyət tabeli» on the row's month, lease / rows `/orchards/f1k3`,
`/orchards/f1k4`, `/orchards/f2k2` (also under «Bütün bağlar»), irrigation `/irrigation?tab=schedule` tab «Suvarma qrafiki»
(`out/C-2-sahib.txt`, `out/C-2-sahib-all*.txt`); same at 390, overflow 0 (`out/C-2-sahib-390.txt`). Roles: aqronom@ and
baxis@ land like sahib@ on «Sahə», «Torpaq», «Suvarma»; muhasib@ (no Sahə işləri / Suvarma, `permissions.ts:28`, P:7867)
clicking a «Suvarma» row lands on İdarə paneli, as the prototype sends a role without the view to its first view (live
qa-aqronom, `out/C-4.txt`). yeni@ and bos@: every chip 0, no parcel, no row (`out/C-2-yeni.txt`, `out/C-2-bos.txt`,
`out/C-5-yeni.txt`). The cited AN-326, AN-328, AN-272 exist in `docs/API_NEEDS.md`; Q633, Q635 in `docs/questions/bf.md`;
Q407 in `MORNING_QUESTIONS.md:1830`.

| id | severity | finding | prototype | app |
| --- | --- | --- | --- | --- |
| C-1 | bug | «N cərgə sortsuz» (C-15) is a fixed demo row, not derived from the rows the mock keeps: the feed says f1k4 has 14 unplanted rows while the mock's own rows card read says 0 empty rows (f1k4 has 40 rows, plantings rows 1-24 + 25-40); f2k4 has 20 empty rows and no alert; teskilat@'s 38 + 44 parcels (f4, f5) all have empty rows and the feed has no rows row at all. Planting or clearing rows never changes the alert. | P:14758-14759 `emptyN = kv.rows - plantedRowsOf(kv).length` per kvartal; live qa-aqronom Q rows 17-23 (`scripts/parity/bf/out/bf0b-alerts-proto-1280.txt`) | `src/mocks/alerts.ts:386-389` (literal `rowsUnplanted: 14`); `fixtures.ts:673-680`, `plantings.ts:297-298`; `out/C-3.txt` «row-list f1k4 emptyRowCount 0», «f2k4 20», feed `f1k4:14`; `out/C-5-teskilat.txt` «parcelsWithEmptyRows 38 / 44, feedRowsUnplanted []»; `parcelRowList` (`plantings.ts:1109-1152`) already gives `emptyRowCount` |
| C-2 | bug | Both attendance rows are fixed: (a) `attendance_pending` names 29.11.2026 by «Tural Quliyev» (today − 3), a day with no attendance record; the mock's only PENDING record is 26.10.2026 (by the Operator) and it has no alert. The row click opens «Davamiyyət tabeli» on November with nothing to approve; approving the real 26.10 record leaves the row unchanged. (b) `attendance_unassigned_today` lists 2 names (Elşən Quliyev, Rauf Hüseynov) while the mock's own attendance read gives 4 unassigned staff today (emp-f1-1 .. emp-f1-4). | P:14648-14650 (`_attTodayUn` from today's records minus today's work attendees), P:14672-14673 (`_attPendAll`, click `attDate` = the first pending day) | `alerts.ts:263-271`; `attendance.ts:112-118` (PENDING 26.10), `attendance.ts:413` (`unassignedStaffIds` already derived); `out/C-1.txt` «attendance-day 2026-10-26 PENDING», «unassignedStaffIds [emp-f1-1 .. emp-f1-4]», «W2 approve 2026-10-26: 200» then the same `attendance_pending` 2026-11-29 row; click `out/C-2-sahib.txt` Sahə 2 → `month=2026-11` |
| C-3 | risk | The PHI family is fixed and contradicts the work and sales data the mock keeps: `phi_window` (f1k1, Topaz, safe 07.12), `rei_hand_window` (f1k1, 04.12) and `wash_window` (f1k2, Mis kuporosu, 03.12) have no spray behind them (the f1 work entries of the last 40 days carry the last Topaz PHI on f1k3, safe from 04.11.2026; no completed spray on f1k1 / f1k2 in the window); `phi_sold` shows GS-002 on 28.11.2026 on f1k1, but GS-002 is a sale of 25.09.2026, before the 21.10 spray (the mock's `phiOfSale` derives PHI sales). The rows never go away when the window ends or the cause is resolved. | P:14680-14686, P:14689-14698 (windows from completed sprays × the preparation's days, only while `dl > today`) | `alerts.ts:279-298` (`safeOn: dayOf(5)`, `dayOf(2)`, `dayOf(1)`, `businessDate: dayOf(-4)`); `out/C-1.txt` «we Sİ-027 / Sİ-035 phi safeOn 2026-11-04», feed rows F1 5, 6, 9, 10; `finance.ts:526-537` (GS-002 2026-09-25); `handlers/finance.ts:2839` |
| C-4 | risk | `dose_deviation` stays after the work's season is closed: closing sz-f1-alma through the mock API (200, CLOSED) leaves «Sİ-019 · Dərmanlama — doza kənarı» (21.10.2026, f1k3 Alma) in the feed. The inventory's B-2 «the mock keeps no season close» is not so: the mock closes seasons (`handlers/plantings.ts:1294-1341`). | P:14677-14678 (owner 18.10 ☐ 7i: the dose row only while the work's season is open) | `alerts.ts:474-485` (no season check); `out/C-6.txt` «dose rows after: Sİ-019» |

Owner questions: none (C-1 .. C-4 are covered by the prototype rule and the owner's «canlı törəmə» decision, P:14765; the
mock header `alerts.ts:9-12` says solved causes drop their rows by themselves).

Not verified: the «ended by another user» irrigation row live (no seeded ended plan; code `handlers/alerts.ts:47-59` and
test B-9 only); C-2 / C-3 rows live in the prototype (the builder's «Not verified» too); menecer@, sezon@, sezonbaxis@ link
runs (menecer@ has the Sahib's levels, `permissions.ts:27`; sezon@'s farms f4 / f5 are covered by teskilat@'s read in
`out/C-5-teskilat.txt`); the attendance farm under «Bütün bağlar» beyond the path (the inventory's own note, Q407).

## bf2d-alerts-stock-machinery.md

Checked: P:14699-14712 (agronomy, service, min stock), P:14722-14738 (fuel, inspection), P:14739-14750 (tara out long),
P:7864-7869. Code: `src/mocks/alerts.ts:340-426`, `src/mocks/machinery.ts:100-135`, `src/mocks/tara.ts:98-160`,
`src/features/alerts/alertRoutes.ts:97-115`. Routes `/alerts` → `/materials` (Anbar «Anbarda», Tara), `/machinery`.
Widths 1280 and 390. Roles as above plus prototype qa-aqronom. Out: `out/C-1.txt`, `out/C-3.txt`, `out/C-2-*.txt`,
`out/C-4.txt`.

Result: fail

Holds (measured): the min-stock row is derived: f2 «Topaz 100 EC» 1 L < min 2 L is in the feed, a purchase of 5 L through
the mock API (201) drops it on the next read (`out/C-3.txt` «W3 before / after []»; `alerts.ts:416-426` over
`stockRows`, batch-only as owner 07-09). Clicks: the stock row lands on Materiallar & Anbar with «Anbar» and «Anbarda»
pressed, the tara row on the Tara tab (`out/C-2-sahib-all.txt`, `out/C-2-sahib.txt`), every Texnika row on the `/machinery`
placeholder (Q17); same at 390 (overflow 0). Roles: muhasib@ and baxis@ land like sahib@; aqronom@ (no Materiallar /
Texnika, P:7866) clicking an Anbar or Texnika row stays on Bağlar & Torpaq, as the prototype does live for qa-aqronom
(`out/C-2-aqronom.txt`, `out/C-4.txt` ANBAR / TEXNIKA → «Bağlar & Torpaq»). Money: aqronom@ sees «tolerans 2% — YN-005»
without the loss value, muhasib@ / sahib@ with «itki dəyəri 13 ₼» (Q611 a). teskilat@ «Bütün bağlar»: one Texnika row
(Böyük Bağ inspection 10 days ahead, amber) → `/machinery` (`out/C-2-teskilat.txt`). yeni@ / bos@: no row. AN-329, AN-326
and BR-95 exist; Q634 a stands (`docs/questions/bf.md:63-77`).

| id | severity | finding | prototype | app |
| --- | --- | --- | --- | --- |
| C-5 | bug | `tara_out_long` (D-2) is a fixed demo row that contradicts the mock's own tara balances: the feed says «Bakı Marketləri ASC — tara 111 gündür kənarda / 20 Plastik yeşik», while the Tara read gives Bakı 35 Plastik yeşik, oldest batch 05.08.2026 (119 days, `isWarn: true`) and «Fermer Kooperativi» 8 Taxta palet 112 days (`isWarn: true`) with no alert at all. The numbers are the prototype owner data's (live S row 22), copied. A return or «onlarda qaldı» receipt never clears it. | P:14739-14750 (per party from `taraCalc` balances and the oldest batch, `days > cfgTaraDays`) | `alerts.ts:381-385` (literal `ageDays: 111`, `names: ['20 Plastik yeşik']`); `tara.ts` seed moves 4, 5, 7, 14, 15; `out/C-3.txt` «tara at party» rows vs «feed f1 tara_out_long» |
| C-6 | risk | `fuel_tank_low` is fixed at 40 L for «Ehtiyat çən» while the mock's tank read gives 1 780 L for the same tank (and 500 L for «Əsas çən»); a reader sees «qalıq 40 L · hədd 100 L» next to a fuel select that offers 1 780 L. Texnika is not built (Q17), so the tank minimum has no screen, but the balance does. | P:14725 (`b = fuelCalc.bal[t.id]` < `t.minL`) | `alerts.ts:340-344`; `machinery.ts:128-135` (`tankBalance`); `out/C-1.txt` «fuel-tanks/options f1 … tk-f1-reserve leftMilli 1780000» vs F1 12 `leftMilli 40000` |
| C-7 | nit | Superseded / inaccurate row text: D-2 «mock demo row» and the mock header «the mock keeps no … fuel counts or machine counters» hide that the tara balances and tank balances are kept (C-5, C-6); the machine counters, inspection dates and fuel counts are not kept (Texnika not built), so D-3 / D-4 / D-6 / D-7 / D-8 / D-9 fixed rows are an accepted residual until Texnika (Q17), and should say so. | — | `alerts.ts:9-12`, `bf2d-alerts-stock-machinery.md` D-2 «now» |

Owner questions: none (C-5 / C-6 follow P:14739-14750 / P:14725 and the «canlı törəmə» rule P:14765).

Not verified: the stock row's «the material row open» part of D-1 (the DOM shows «Anbarda» pressed and the «Anbarda»
section; the opened row was not measured); the Texnika tab («Texnika» / «Yanacaq») of D-12 (placeholder page, Q17); D-9
live in the prototype (backend only); menecer@, sezon@, sezonbaxis@ link runs.
