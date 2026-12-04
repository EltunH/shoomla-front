# Inventory: alerts - «Anbar», «Texnika» and «Aqronom» alert kinds (group BF, slice BF2d)

Status: draft (built 2026-12-02; group gate `docs/inventory/gates/bf-group.md` closed 2026-12-02 by round 2 and
`docs/inventory/gates/bf-group.closeout.md`)
Scope: group BF, BF2: the title, sub, icon, severity and click of the stock, tara, machinery, fuel and agronomy alerts;
the frame is BF2a. Owns gate BG5 G-6 (the min-stock alert, `task_plan.md` «BG5» BG-follow; row F-6 in
`docs/inventory/drafts/bw8h-materials-tara.md` §15).
Prototype: P:14699-14701 (agronomy, service), P:14702-14712 (min stock), P:14722-14738 (fuel, inspection),
P:14739-14750 (tara out long); inputs P:11070-11106 (machinery rows), P:11826-11846 (agronomy texts).
Map: `wiki/prototype/Alerts Logic.md` §3.1 rows A20-A23, A28-A33; `wiki/prototype/Materials Stock Logic.md`.
Gate: docs/inventory/gates/bf-group.md
API: codes `stock_below_min` (`materialId`, `inStockMilli`, `minMilli`, `api/openapi.json:54197-54231`),
`machine_service_due`, `machine_inspection_due`, `fuel_tank_low`, `fuel_count_variance`, `fuel_count_shortage_streak`,
`fuel_norm_exceeded`, `fuel_recount_due` (`:53947-53953`, figures `:54233-54362`). Filed: A33 tara out long (BR-95,
`tara_out_long`), the names (AN-326: `materialName` + `unitName`, `machineName`, `tankName`, `partyName`, `names`), the
machinery figures (AN-329: `dueDate` of the inspection, `diffMilli`, `pctE1`, `tolPct`, `lossAmount`, the count's
`docNo`, `lphMilli`). A20 / A21 agronomy: no code, no category, no route (Q634 a: with the Aqronomluq module).
Owner answers used: BG5 G-39 (no frontend rule over the stock row's `belowMinimum`; the feed reads the backend's
`stock_below_min`), owner 07-09 (only farms that hold a batch of the material, vault `3.13-alerts.md:66`), owner §37
(`fuel_recount_due`), AN-272 (tara warning days `taraWarnDays`, BR-52), Q611 a (the fuel loss value follows money
read), Q634 a (no «Aqronom» chip, no agronomy rows), Q17 (Texnika not built: its placeholder page).
Live: prototype `scripts/parity/bf/out/bf0-alerts-proto-1280.txt`, `bf0b-alerts-proto-1280.txt`; app
`scripts/parity/bf/out/bf2d-app-k.txt` (every «Anbar», «Texnika» row click at 1280, «Bütün bağlar» rows).
Tests: `src/test/bf2dAlertsStockMachinery.test.tsx` (8; seen red 7 / 8 before the code, the derived min-stock mock test
passed with BF2a).

Code: `src/features/alerts/alertText.ts` (`stockMachineWords`), `alertRoutes.ts`,
`src/features/materials/components/MaterialsView.tsx` (`{ materialsTab: 'tara' }`), mock `src/mocks/alerts.ts`
(`stockAlerts` derived from the stock rows, `taraAlerts` :598 from the Tara balances, `fuelAlerts` :618 from the tank
balances; the Texnika kinds whose data the mock does not keep - machine counters, inspection dates, fuel counts and
norms - stay a fixed demo set (`demoAlerts` :173, header :27-29): rows D-3, D-4, D-6 .. D-9 are fixed until Texnika
is built, an accepted residual (Q17, gate BF G-21); a Sezon Bağı inspection 10 days ahead).

Element rows: 12.

| id   | element (title / sub)                                                                                                                                      | prototype                                | status   | ref                                       | now                                                                                                                                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-1  | A23 `package-open` «{material} — anbar qalığı minimumdan aşağı» / «{farm}: qalıq {cur} {unit} < min {minQ} — alış planla»; click → Anbar, filter «Anbarda» | P:14702-14712; live S row 18             | built    | alertText.ts; names AN-326                | test D-1, B-2, B-3 (derived on read: a stock above the minimum drops the row); click opens Anbar «Anbarda» with the material row open (as the header search)                                         |
| D-2  | A33 `package` «{party} — tara {N} gündür kənarda» / «{qty type, …} — qaytarma və ya «onlarda qaldı» qəbzi yazın»; click → Materiallar Tara                 | P:14739-14750; live S rows 22-24         | api-need | BR-95 (`tara_out_long`), AN-326 (`names`) | mock derives it from the Tara balances (`taraAlerts`, `src/mocks/alerts.ts:598`, `eb39c89c`, gate BF G-19); test D-2, B-6; live K Anbar 1 → /materials, Tara tab                                     |
| D-3  | A22 `wrench` «{machine} — BAXIM VAXTIDIR» / «BAXIM VAXTIDIR — hədəf {target} h, cari {hours} h»; click → Texnika                                           | P:11106, P:14701                         | built    | alertText.ts                              | fixed demo row until Texnika (Q17, G-21); `counterMilli`, `targetMilli`; test D-3; live K Texnika 3                                                                                                  |
| D-4  | A32 `tractor` red «… VAXTI KEÇİB» / «{dmy} — {N} gün əvvəl bitib»; amber «… vaxtı yaxınlaşır» / «{dmy} — {N} gün qalıb» (≤ 14)                             | P:14733-14738; live Q row 1              | api-need | AN-329 (`dueDate`)                        | fixed demo row until Texnika (Q17, G-21); `inspectionDays` < 0 = past; test D-4; live K Texnika 2                                                                                                    |
| D-5  | A28 `fuel` «{tank} — yanacaq minimum həddən aşağıdır» / «qalıq {b} L · hədd {min} L — alış planlaşdırın»                                                   | P:14725; live S row 20                   | built    | alertText.ts                              | test D-5; live K Texnika 4                                                                                                                                                                           |
| D-6  | A29 `fuel` red «{tank} — 2+ ardıcıl sayım ƏSKİK çıxır» / «itki/oğurluq/kalibr araşdırın — …»                                                               | P:14726; live S row 10                   | built    | alertText.ts                              | fixed demo row until Texnika (Q17, G-21); test D-6; live K Texnika 1 (red, first among Texnika)                                                                                                      |
| D-7  | A30 `fuel` «{tank} — sayım fərqi {diff} L ({pct}%)» / «tolerans {tol}%[ · itki dəyəri {sum}] — {YN-n}»                                                     | P:14727-14731; live S row 21             | api-need | AN-329                                    | fixed demo row until Texnika (Q17, G-21); the app's number style («−10 L (5,4%)»; the prototype prints «-10 L (5.4%)»); the loss value only when sent (money read); test D-7, B-10; live K Texnika 5 |
| D-8  | A31 `fuel` «{machine} — yanacaq sərfi normadan yuxarı» / «{lph} L/m-saat · norma {norm} L/m-saat (…)»                                                      | P:11083, P:14732; live Q row 14          | api-need | AN-329 (`lphMilli`)                       | fixed demo row until Texnika (Q17, G-21); test D-8; live K Texnika 6                                                                                                                                 |
| D-9  | `fuel_recount_due` (no prototype alert): «{tank} — yenidən sayılmalıdır» / «sayımın saydığı alış ləğv olunub — yeni sayım yazın»                           | owner §37; vault `3.12-machinery.md:364` | built    | alertText.ts                              | fixed demo row until Texnika (Q17, G-21); builder text (the owner may correct); test D-9; live K Texnika 7                                                                                           |
| D-10 | A20 `leaf` «{AQ-n} — tövsiyə gecikib {N} gün» / «{farm} · {kv} · {sorts} · {target} · son tarix {dmy}»; click → Aqronomluq                                 | P:11836, P:14699                         | deferred | Q634 a (with the Aqronomluq module)       | no code, no category, no route on the contract; no chip (BF2a test B-1)                                                                                                                              |
| D-11 | A21 `clipboard-check` «{AQ-n} — nəticə qiymətləndirilməyib ({N} gün)» / «{where} · {target} · təsirli oldu, yoxsa təkrar lazımdır?»                        | P:11846, P:14700                         | deferred | Q634 a                                    | as D-10                                                                                                                                                                                              |
| D-12 | Texnika rows click → Texnika (service, inspection: tab «Texnika»; fuel: tab «Yanacaq»)                                                                     | P:14701, P:14723, P:14734; live K fuel   | built    | alertRoutes.ts                            | `/machinery` placeholder until Texnika is built (Q17); test B-11; live K Texnika 1-7                                                                                                                 |

## Behaviour table

| row  | input / action                                                       | prototype result                                                                           | P:line / live               | app (test / live)                                                         |
| ---- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------- |
| B-1  | a material with min 50 and 2 in stock                                | «salam — anbar qalığı minimumdan aşağı» / «Quba Bağı: qalıq 2 litr < min 50 — alış planla» | live S row 18               | test D-1                                                                  |
| B-2  | min-stock click                                                      | Materiallar & Anbar, state filter «Anbarda»                                                | live K                      | test B-2 (Şamaxı «Topaz 100 EC»)                                          |
| B-3  | a farm without a batch of the material; stock back above the minimum | no alert                                                                                   | P:14707-14708               | test B-3 (mock derives from the stock rows: `belowMinimum` and a batch)   |
| B-4  | «Bütün bağlar», a material low on two farms                          | one row per farm                                                                           | P:14711                     | one row per `farmId` (mock per farm)                                      |
| B-5  | tara 111 days at a party                                             | «Bakı Marketləri ASC — tara 111 gündür kənarda» / «20 Plastik yeşik — …»                   | live S row 22               | test D-2                                                                  |
| B-6  | tara click                                                           | Materiallar › Tara                                                                         | live K                      | test B-6; live K Anbar 1                                                  |
| B-7  | inspection past / in 10 days                                         | red / amber                                                                                | P:14736-14738               | test D-4; mock Sezon Bağı row 10 days ahead                               |
| B-8  | two short counts in a row                                            | red row                                                                                    | live S row 10               | test D-6                                                                  |
| B-9  | count short 5.4 % over 2 %                                           | «sayım fərqi -10 L (5.4%)»                                                                 | live S row 21               | test D-7 («−10 L (5,4%)»)                                                 |
| B-10 | role without money read, A30                                         | the « · itki dəyəri …» part dropped                                                        | P:14731                     | test D-7 (`lossAmount` absent → no part; the mock nulls it without money) |
| B-11 | Texnika row click                                                    | Texnika › Yanacaq / Texnika                                                                | live K                      | test B-11 (placeholder page)                                              |
| B-12 | agronomy rows                                                        | listed under «Aqronom»                                                                     | live S row 17, Q rows 12-13 | Q634 a: none until the module                                             |

## Not verified

- Live in the prototype: A22 (no machine at its service counter in the data), A32 amber, D-9 (backend only).
