# Gate: bg2-auth-shell-settings (group gate BG2, round 1)

Date: 2026-12-01
Checked: prototype `sources/agri FMS.dc.html` live at 127.0.0.1:8090 with owner data `agri-data-2026-11-03.json`
(farm switcher and «Yeni bağ» form, login / forgot / sent, sign-in refusals, the period-lock delegate and the Sahib's
notice), 1280; app http://localhost:5173 (`npx vite`, MSW mock) `/login`, `/forgot-password`, `/parol-teyin-et`, the
shell (farm switcher incl. «Bütün bağlar», search box, «Çıxış»), `/registry/config`, `/registry/users` (users, kassa /
delegate modal, role matrix in the per-farm and the backend `/me` shape), `/registry/staff`, `/registry/tasks`,
`/registry/customers`, `/finance` (lock modal, Kassa, Sərmayə), `/orchards` (term row), `/field-work`, an archived farm
(Şamaxı Bağı archived in the page's mock), widths 1280 / 390, roles sahib, menecer, muhasib, aqronom, operator, baxis,
yeni, sezon, sezonbaxis, teskilat, bos (+ sebuhi, elsen, aysel for the refusals, aysel for the invite link).
Contract `api/openapi.json`; backend facts re-read in the read-only clone of `main` `cdf45683` where named (`BE:`).
Scripts `scripts/parity/gates/bg2/` (A shell, B auth, C settings / staff / capex / archived, D users / delegate / roles /
FX1, E pre-gate readers / FX3b, F status / BW4 leftovers, `lib.mjs`), outputs in `scripts/parity/gates/bg2/out/`; the
prototype side re-ran the builder's `scripts/parity/s3-au/au3-proto.mjs`, `au4-proto.mjs` and
`scripts/parity/s3-z20/z20-proto.mjs` unchanged (outputs `out/au3-proto-1280.txt`, `out/au4-proto-1280.txt`,
`out/z20-proto-1280.txt`). No output has a `RELOAD` line.
Wall time: 20:53 - 21:33 (about 40 min), one headless browser at a time.
Result: fail
Overall: fail (1 bug, 3 risk, 5 nit, 0 q)

Every measurement below is from a live run unless it says «code». «not verified» marks what no script ran.

## 1. shell-farm-switcher-au3.md

Checked: prototype menu, rows, form, save, used name, limit, scoped users (`out/au3-proto-1280.txt`); app every role at
1280 / 390 (`out/A-shell-app-*.txt`), the form edge set, the save, the limit, the readers of a new farm
(`out/A-shell-app-*.txt`, `out/E-readers-*.txt` R3), BW8d5 D5-1 .. D5-5 bodies.
Result: fail

Holds (measured): rows one line 34 h, kind on the right, «Təşkilat» (Q423 a), one dot colour (Q424 a), the checked tint
`rgb(240,253,244)` (Q423 a); menu 248 wide; Escape / outside click close it (OQ-18 / OQ-24); «Yeni bağ yarat» only for
sahib, menecer, teskilat, bos (`allFarms` + Owner / Manager), not for muhasib, aqronom, operator, baxis, yeni, sezon,
sezonbaxis (Q426 a; BE `farm.service.ts:76-78`); operator one row, no «Bütün bağlar»; form gate grey / not-allowed at «»,
«A», « A », green at «AB», « A B »; Enter at «A» sends nothing; reopen empty; double click save one POST with
`{clientUuid, name, location}` trimmed; toast «Yadda saxlanıldı», label «AU Xaçmaz Bağı», `/orchards` «Bu bağda hələ
kvartal yoxdur»; the second new farm: the R-51 callout in the form, cleared by the next edit (Q425 a); archived row
«Şamaxı Bağı | arxiv» with the muted dot (S-9); readers of the new farm: lock modal «Bütün bağlara eyni (3)» 880x370 /
350x473, kassa modal and user form list «AU Xaçmaz Bağı»; no page overflow.

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | prototype                                                                           | app                                                                                                                                                                                             |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | risk     | A farm name that differs from a used one only by accents, ə / e, spaces or punctuation is refused as a duplicate: «Quba Bagi» next to «Quba Bağı» gets «Bu adda bağ artıq var.». The owner answered Q451 b (`docs/questions/backend-w9.md:197-212`, «Cavab:b»): ə and e are different letters, a similar name is an amber warning, never a block; the changed Q435 recommendation (`docs/questions/OPEN-2026-11-19.md:1232-1248`) asks the backend key (case and İ/I/ı only). AN-155 (`docs/API_NEEDS.md:168`) still says «folded as Q9», which Q451 b replaced. | P:8641-8646 (no check at all; live «quba bağı» created, `out/au3-proto-1280.txt` D) | mock `src/mocks/handlers/land.ts:621` compares `similarKey` (`src/mocks/names.ts:11-17`: strips accents, ə→e, every non a-z0-9); `out/A-shell-app-1280.txt` «Quba Bagi (no ğ)», `-390.txt` same |
| G-2 | nit      | Residual geometry, listed by the builder, still there: menu top y 52 at 1280 (prototype 59; 390: 56 = 56); form 880x354 at 1280 and 350x352 at 390 (prototype 880x338 / 350x336); «Yeni bağ yarat» row 34 h (prototype 35 h).                                                                                                                                                                                                                                                                                                                                    | `out/au3-proto-1280.txt` M, F                                                       | `out/A-shell-app-1280.txt`, `-390.txt`; `FarmSwitcher.tsx` `sideOffset={6}`                                                                                                                     |
| G-3 | nit      | The AU3, AU4 and AU5 drafts name `Gate: docs/inventory/gates/auth-shell-au.md`, a file that does not exist (this report is their gate).                                                                                                                                                                                                                                                                                                                                                                                                                          | —                                                                                   | `shell-farm-switcher-au3.md:20`, `auth-forgot-refusals-au4.md:20`, `shell-global-search-au5.md:14`                                                                                              |

## 2. auth-forgot-refusals-au4.md

Checked: prototype login / forgot / sent / refusals (`out/au4-proto-1280.txt`); app at 1280 / 390 (`out/B-auth-app-*.txt`,
`out/F-status-*.txt` R4-4).
Result: pass

Holds (measured): forgot prefilled from the login e-mail, emptied → back → login keeps «qa@shoomla.az» → forgot filled
again (P-1, P-2); empty or «yox@» refused by the format check before any request (P-6 n-a, OQ-6 a placeholder
«ad@sirket.az»); double click «Bərpa linki göndər» one POST, the body trimmed; «Yenidən göndər» double click one more POST,
the sent screen stays (Q428 a); back from the sent screen keeps the e-mail; one generic red callout «E-poçt və ya parol
yanlışdır.» for an unknown e-mail, a wrong password, deactivated + wrong password, locked + right password, invite pending;
deactivated + right password «Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə saxlayın.» (403 `3.1-deactivated`,
AN-279) in the same box (Q429 a); no toast; double click «Daxil ol» one POST; upper-case and padded e-mails sign in; a
user the Sahib deactivates gets the deactivated text (R4-4). Prototype differences are the owner's: unknown e-mail text
(OQ-7 a), no password check, the red toast in the next shell (Q429 a), the frozen card (Q431, Phase SA).

No finding of its own (G-3 covers its stale «Gate:» line).

## 3. shell-global-search-au5.md

Checked: app header at every role, 1280 / 390 (`out/A-shell-app-*.txt` «search»); code `src/app/layout/TopBar.tsx:54-66`;
owner answers Q17, Q421.
Result: fail

Holds: the box is the disabled `ComingSoon` input with title «Tezliklə» and the term placeholder «Axtarış: müştəri,
kvartal, sənəd №…» (Q17, Q128); hidden at 390 (`md` = 820 px, `src/app/styles.css:13`, as P:8539 `M`).

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                              | prototype                                          | app                                                                                                            |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| G-4 | risk     | The slice is not built, yet rows G-1, G-4, G-6, G-13, G-14 say `built` (their «now / plan» cells are plans) and the `api-need` rows describe a request the app never sends. Q421 has no «Cavab:» and its default b puts AU5 in a later group with its own gate (`docs/questions/OPEN-2026-11-19.md:1427-1440`; `task_plan.md:762`). As written, the inventory claims a search the app does not have. | P:205-219, P:14323-14344 (results for six sources) | `TopBar.tsx:54-66` disabled input inside `ComingSoon`; live `disabled: true`, `title: Tezliklə` for every role |

## 4. au-pregate-readers.md

Checked: `out/E-readers-*.txt`, `out/A-shell-app-*.txt`, `out/B-auth-app-*.txt`, `out/F-status-*.txt`.
Result: pass

Holds (measured): X-1 Gəlir full form «fermer kooperativi» → toast ««Fermer Kooperativi» söndürülüb — Reyestrdə aktiv
edin», form stays, nothing picked; Q-1 inline the same text, nothing picked; Q-2 inline «AgroKimya MMC» → the clash text
«… bu bağda artıq təchizatçı kimi var … (məs. «AgroKimya MMC (müştəri)»).»; X-3 Reyestr «FERMER KOOPERATIVI» the same
toast, form open; R1-3 «Bütün bağlar» customer detail without edit / delete (1280); R3-2 / R3-4 / R3-5 (section 1);
R4-1 deep link `/finance` → forgot → back → sign-in lands on `/finance`; R4-2, R4-4 (section 2); R4-3 / BW6 (section 6);
U-1 the Agronomist's `GET /v1/units` 200, FAKT units shown; U-5 no «Yeni iş qeydi» / «Tamamla». Not verified: R1-3 at
390 (the script's card selector timed out), R2-6 .. R2-8 and Q-4 .. Q-6 (Məsrəf, Sərmayə, lot forms) were not re-run.

No finding.

## 5. bw4-manager-defaults.md

Checked: `out/C-roles-*.txt`, `out/C-staff-*.txt`, `out/F-status-*.txt`; no prototype run (the prototype has no Menecer,
P:7858, P:7864-7869, as the draft says).
Result: pass

Holds (measured): menecer on Tənzimləmələr: the settings callout «Tənzimləmələri Sahib yazır; Sahib bu bağda sizə aça
bilər. …», no input, no button, also under «Bütün bağlar» (M-1, M-5); muhasib, baxis, sezonbaxis the same text (M-4,
Q468 a); `/orchards` term row as plain text for the menecer, buttons for the sahib (M-7, M-8); Elşən Quliyev: salary 800
and «1-5» disabled with «Maaşı və ödəniş gününü Sahib və ya Mühasib dəyişir.» (M-9); Tural Həsənov: pay-mode select
disabled on «Aylıq maaş» (M-11); Kamran Əliyev: «Günəmuzd / Saatlıq» only, day rate enabled (M-12); the Mühasib edits all
of it (M-14); «Yeni işçi» keeps salary and pay day enabled (M-13); back-dated leave 2026-01-10 → 403
`3.10.5-pending-salary`, text under the date field (M-15, Q470 a); «Bütün bağlar» staff list has no write control
(M-19); 390 no overflow (M-20). Not verified live: M-2 text, M-6 / M-16 / M-17 (mock rows, tests only).

No finding.

## 6. bw6-password-set.md

Checked: `out/B-auth-app-1280.txt`, `-390.txt`; prototype n-a (no password-set screen, as the draft says).
Result: pass

Holds (measured): no token / empty token → the invalid-link state with «Yeni bərpa linki istə» and «Girişə qayıt», no
reset request (P-2); the open page: title, text, «Yeni parol» + hint «Ən azı 8 simvol», «Parolu təkrarla», block button
(P-1); both inputs `type=password`, `autocomplete=new-password` (P-21); Tab without typing shows nothing (P-4); empty →
«Bu sahə məcburidir» twice, 7 characters → «Ən azı 8 simvol yazın», mismatch → «Parollar uyğun gəlmir», no request
(P-3, P-5, P-6); 37 × «ə» (74 bytes) → 422 → «Parol çox uzundur.» under the field (P-15); EN keeps the URL token and the
typed value (P-19); double click + Enter twice → one POST with exactly `{token, password}` (P-7, P-8); «Parol təyin
edildi» + «Daxil ol» → `/login` replaced (Back leaves the app), e-mail empty (P-9); aysel signs in with the new
password, not with demo1234 (P-10); the spent link → the invalid state, no refresh / logout after the 401 (P-11, P-14);
`demo-expired`, `abc`, « demo-reset-sahib» (leading space, sent as read) → the invalid state (P-12, P-13, P-21); a
signed-in visitor sees the page (P-20); 390 no overflow, button 350 wide (P-23). Seen, no rule against it: a password of
eight spaces is accepted (the policy is the length only, `3.01-auth.md:57`).

| id  | severity | finding                                                                                                                                                                                                                                                      | prototype | app                                                                    |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ---------------------------------------------------------------------- |
| G-5 | nit      | P-1 says «no request on open»; every load of `/parol-teyin-et` sends the app's session probe `POST /v1/auth/refresh` (401 when signed out). It is the shell's probe, not a token check, and P-14 holds (nothing after the refusal); the row text overstates. | n-a       | `out/B-auth-app-1280.txt` «P-1 open» `reqs: ["POST /v1/auth/refresh"]` |

## 7. bw8d-farm-settings-users.md

Checked: D1 / D3 `out/C-roles-*.txt`, `out/C-writes-*.txt`, `out/C-salary-*.txt`; D2 section 8; D4 `out/D-users-*.txt`,
`out/F-status-*.txt`; D5 `out/A-shell-app-*.txt`, `out/C-capex-*.txt`.
Result: pass

Holds (measured, both widths): lock chip «Kilid: 30.09.2026» (D1-3); «Norma» 75 + Enter → `PATCH {farmId, updatedAt,
normPct: 75}` (D3-1); empty «Bu sahə məcburidir», 0 / 100 / 12.5 / abc «1–99 arası tam ədəd yazın.», no request (D3-7,
D3-9); Enter twice one PATCH; Tab out of an unchanged field no request (D3-12); «Doza» 1001 / 0 refused, 15 saved; lease
367 / 0 refused, 366 saved; fuel row disabled (Q339 b); «Aylıq» → `wagePayPeriod: MONTHLY`, «B.e» → `wagePayWeekday: 1`,
«Parsel» → `terminologyL2` alone (pending key), the same chip again nothing (D3-2 .. D3-5); salary start: next month
refused in the app «Cari aydan sonrakı ay seçilə bilməz.», 2023-01 → 422 → «Dekabr 2023 – Dekabr 2026 arası ay seçin.»
under the field, the current month → PUT once on a double click, row locked «dəyişdirilmir» (D3-13 .. D3-15); users: list
`GET /v1/users?page=1&limit=100`, newest first, status texts, scope «Quba Bağı · Şamaxı Bağı» (D4-1 .. D4-3); create body
`{name, role: ACCOUNTANT, scope: {allFarms: false, farmIds: [f1]}, note, email, clientUuid}`, taken e-mail → field text,
«qa.gate@» → format text, double click one POST (D4-5, D4-7 .. D4-9); edit body `{name, role, scope, note,
updatedAt}` without `email` (D4-12); deactivate asks, Escape keeps it, double click one POST, activate without confirm, own
row has no switch (D4-15); unlock, resend, 429 on the second resend, reset for an active account (D4-16 .. D4-18; the
deactivated account has no reset button); new farm body (D5-1); Sərmayə: GET `initial-investment?farmId=f1`, «abc» / «-5»
«Məbləğ düzgün deyil.», 50 000 → `PUT {farmId, updatedAt, amount: 5000000}`, the same amount no request, empty → the
confirm «İlkin sərmayə silinsin?»; «Bütün bağlar» `farmId=all`, no pencil; Mühasib, Menecer, Baxış no pencil (D5-6 ..
D5-13). Not verified live: D1-7 / D1-11 (the mock always sends the extras), D3-10 / D3-14 / D4-13 / D4-14 / D5-10 (stale
answers need two tabs), D4-10 (needs a value past the app's check).

No finding of its own (the archived-farm write is G-7 in section 11).

## 8. z20-lock-delegate-notice.md

Checked: prototype `out/z20-proto-1280.txt` (re-run today); app `out/D-delegate-1280.txt`, `-390.txt`.
Result: pass

Holds (measured): grant `PUT /v1/users/u-acc/period-lock-delegate {"enabled":true}` once on a double click, toast
«Leyla Məmmədova — dövr kilidi həvaləsi verildi», summary «… · dövr kilidi» (row 21, Z-23); revoke asks «… həvaləsi
alınsın?» then `{"enabled":false}` (owner rule; the prototype toggles at once, K1); the delegate modal: the slate note
«Sizə həvalə edilib: …», no «Kilidi götür», no reason field, «Saxla» disabled on the same date (rows 1, 2, 7); earlier or
emptied date → the red box, «Saxla» disabled, nothing sent (row 5); 2099-01-01 → `/forward` → 422 `R-52-date` toast,
modal stays (row 8); 31.10 double click → one `PUT /lock-date/forward {farmId, lockDate, updatedAt}`, toast «Dövr
bağlandı (Quba Bağı): 31.10.2026 və əvvəli», chip «Kilid: 31.10.2026» (rows 3, 9); «Bütün bağlara eyni (2)» → one PUT
with `alsoFarms` (row 4); the delegate under «Bütün bağlar» read only (row 19); the Sahib's line «Leyla Məmmədova dövr
kilidini dəyişdi: dövr kilidi · Quba Bağı: 30.09.2026 → 31.10.2026 · 01.12.2026 21:17» + «Gördüm» 73x36 amber on white
(prototype 73x36, P:3432); «Gördüm» double click one PUT, toast «Bildiriş bağlandı», modal stays (rows 12, 14, 15);
under «Bütün bağlar» one line per farm (Şamaxı «— → 15.11.2026»), each «Gördüm» clears its own (Q503 a); 390 no
overflow. Not verified live: rows 6, 10, 11, 16 (need a second writer), 13 (the Sahib's own move with an unseen notice).

| id  | severity | finding                                                                                                                                                                                                                                                                                 | prototype                            | app                                                                          |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------- |
| G-6 | nit      | A click on the grey «Saxla» with an earlier date toasts «Bağlı dövrü açmaq (kilidi geri çəkmək) yalnız Sahibin səlahiyyətidir.» in the prototype; the app's button is disabled, so the toast never shows (the red box says the same). Row 5 of the table chose «disabled»; listed only. | P:16139; `out/z20-proto-1280.txt` D3 | `out/D-delegate-1280.txt` «date «2026-08-31»» `saveDisabled: true`, no toast |

## 9. fx1-me-permissions.md

Checked: `out/D-fx1-1280.txt`, `-390.txt` (backend `/me` shape through `shoomla.mock.meShape`).
Result: pass

Holds (measured, both widths): sahib, menecer, baxis all 12 modules, landing «/»; muhasib dashboard, orchards, materials,
finance, machinery, registry, alerts, audit (plantings / field work hidden, anchored); aqronom orchards, field work,
agronomy, irrigation, alerts, landing `/orchards`; operator field work, materials, irrigation, landing `/field-work`;
no `/v1` answer ≥ 400 but the session probe (FX1-1 .. FX1-6). FX1-7 .. FX1-12 not verified live (tests only).

No finding.

## 10. fx3a-role-editor-contract.md

Checked: `out/D-roles-1280.txt`, `-390.txt`.
Result: pass

Holds (measured): both shapes read `GET /v1/roles?farmId=f1` and `GET /v1/roles`, no `/v1/custom-roles` (FX3a-3); per
farm: three levels on every module, eleven toggles, «Aqronomluq → Tam» `PUT /v1/roles/OPERATOR/modules/agronomy {farmId,
level: FULL, updatedAt}` (FX3a-4); backend shape: İdarə paneli, Xəbərdarlıqlar, Audit jurnalı «Görmür / Baxır» only,
only «Günlük haqqı dəyişə bilər» and «Maaşı dəyişə bilər» (FX3a-5, FX3a-9); «Aqronomluq → Tam» `PUT
/v1/roles/OPERATOR/permissions {"cells":[{"subject":"agronomy","level":"FULL"}]}` (FX3a-6); the same level again no request
(FX3a-7); «Materiallar → Tam» 422 `4.3-money` → «Əvvəlcə «Maliyyə» modulunu açın — bu icazə onsuz işləmir.», segment back
on Baxır (FX3a-8); modal 880x774 / 350x774, no sideways scroll (FX3a-25). Not verified live: FX3a-10 .. FX3a-22.

No finding.

## 11. fx3b-p1-fixes.md (archived farm and the other P1 rows)

Checked: `out/A-shell-app-*.txt` «archived», `out/C-archived-*.txt`, `out/E-readers-*.txt` (FX3b rows); BE controller
read in the clone `cdf45683`.
Result: fail

Holds (measured): a write on the archived farm → 422 `F09-1` toast «Bu bağ arxivdədir — yalnız hesablaşma yazıları qəbul
olunur …» (FX3b-13); the shell notice on every module, none on an active farm, no «rolunuz yalnız baxışdır» (FX3b-7);
no create button / switch on Reyestr tabs, Bağlar, Əkmələr, Materiallar, Sahə işləri (no «Yeni iş qeydi», no «Tamamla»)
(FX3b-8, FX3b-11); Kassa keeps «Kassa əməliyyatı» and «Ödəniş al» (FX3b-9); the Sahib's lock modal saves there
(FX3b-12); no Sərmayə pencil on the archived farm; «Fertiqasiya» row «həmişə (fertiqasiya) · sistem qeydi — söndürülmür»,
no switch, like «Məhsul yığımı» (FX3b-1, FX3b-2). Not verified: FX3b-17 task options (the script opened the wrong
combobox), FX3b-10, FX3b-19.

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | prototype                               | app                                                                                                                                                                                                                                                                                                                                             |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-7 | bug      | On an archived farm the Sahib is still offered «Maaş uçotunun başlanğıc ayı» (month input + «Təsdiqlə…»), and the save goes through on the mock («Maaş uçotu Dekabr 2026-dən başlayır»). The backend refuses it there: `PUT /farm-settings/salary-start` is `@FarmScoped(body)` without `@AllowsArchivedFarm` (BE `src/modules/settings/controllers/farm-settings.controller.ts:136-138`; only `lock-date` `:63-66` and `lock-notice` `:93-96` carry it), so the real answer is 422 `F09-1`. Decision 6a (deny by default, `MORNING_QUESTIONS.md:3364`). The mock's farm-settings writes (PATCH, salary-start, initial-investment) do not run the archived gate at all, so the mock hides the refusal. | n-a (no archived farm in the prototype) | `SalaryStartRow.tsx:90` gates on `isOwner` only (`SettingsView.tsx:130` `role === 'OWNER'`), not on `canWriteSettings` (`registry/permissions.ts:29`, which has `!isArchived`); mock `handlers/farmSettings.ts:271` (no `guard`, so `session.ts:247-252` F09-1 never runs); `out/C-archived-1280.txt`, `-390.txt` «archived salary start write» |
| G-8 | nit      | On an archived farm the Sahib's Tənzimləmələr shows, next to the archive notice, the role callout «Tənzimləmələri Sahib yazır; Sahib bu bağda sizə aça bilər. Dəyişiklik lazımdırsa Sahibə müraciət edin.», which tells the Sahib to ask the Sahib. FX3b's design: the role notice is not shown on an archived farm, the farm notice says it.                                                                                                                                                                                                                                                                                                                                                          | n-a                                     | `SettingsView.tsx` `{!canWrite && <Callout …readOnly>}`; `out/C-archived-1280.txt` «config dump» callouts                                                                                                                                                                                                                                       |

## 12. oa-small-slices.md - OA11 (user note)

Checked: `out/D-users-1280.txt`, `-390.txt`; `MORNING_QUESTIONS.md:2461-2469`; BW8d Q-BW8d-5.
Result: fail

Holds (measured): «Qeyd» is a live textarea, `maxlength` 500, 501 typed keeps 500 (S11-1, S11-5); « Kassaya baxır »
sent trimmed on the POST, the row shows it (S11-2, S11-4); edit sends the changed note, clearing it sends `note: null`
and the row loses the line (S11-6, S11-8); an edit of a row without a note sends no `note` (S11-7); double click one POST
(S11-16); other roles have no users tab (S11-14); 390 no overflow (S11-15). Not verified live: S11-9 .. S11-12 (tests).

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | prototype | app                                                       |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------- |
| G-9 | risk     | The slice header says «owner Q519 re-decided b». Q519 has no «Cavab:» (`MORNING_QUESTIONS.md:2461-2469`): only the builder's recommendation changed on 2026-11-30. And option b of the question as first asked (BW8d Q-BW8d-5, `bw8d-farm-settings-users.md:525-528`) was «drop it from the form and the row (Q353 b)», the opposite of what OA11 built under the same letter. The behaviour itself rests on Q353 default a and the 2026-11-30 «frontend logic first» rule; the owner attribution is unsupported (PARITY_GATE point 4). | —         | `oa-small-slices.md:99`; `MORNING_QUESTIONS.md:2465-2469` |

## Owner questions

None new. Each would-be question maps onto an existing one:

- AU5 scope (G-4): Q421 (open, default b: a later group with its own gate).
- Farm name folding (G-1): answered by Q451 b (Cavab b); Q435 (open) carries the matching recommendation.
- User note wording (G-9): Q519 (open, no «Cavab:»), Q353 (default a).
- Salary start on an archived farm (G-7): decided by 6a (2026-11-30); no question.

## Withdrawn while checking

- «The forgot / login e-mail hint names ad@agroshefa.az in the user form»: the text is the prototype's own (P:16586).
- «The search box is visible at 768 .. 819 px»: the app's `md` is 820 px (`src/app/styles.css:13`), as P:8539.
- «Resend 429 carries rule 3.2.4-9»: mock detail only, the app shows the rate text; not a row of these inventories.

## Round 2

Date: 2026-12-02. Fresh agent, scope = the round 1 fixes and the controls that read their data or helper (PARITY_GATE
«Round limit» 2). Commits checked: `452c42c2` (G-1), `7dd433bb` (the shared `src/shared/lib/nameKeys.ts` taken by
`SearchSelect` and `systemLabels.looksLike`), `5c70c145` (G-7, G-8), `a8bcff23` (G-4, G-9 doc fixes). App
http://localhost:5173 (the running `npx vite`, MSW mock; the working tree also carried someone else's uncommitted
irrigation / plantings edits, outside this scope), prototype 127.0.0.1:8090 with owner data `agri-data-2026-11-03.json`.
Scripts `scripts/parity/gates/bg2/r2/` (`g1-farm-app.mjs`, `g1-farm-proto.mjs`, `g1-readers-app.mjs`,
`g7-archived-app.mjs`; `lock.mjs` takes both browser locks of the machine, BG1b's and BG3's, so one headless browser ran
at a time next to BG1b round 2), outputs `scripts/parity/gates/bg2/r2/out/`. No output has a `RELOAD` or `FAILED` line.
Wall time: 00:22 - 00:40 (about 18 min), scripts one at a time.

| id          | verdict       | evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1         | fixed         | `out/g1-farm-app-1280.txt`, `-390.txt` (sahib): «Quba Bagi» → amber `rgb(146, 64, 14)` «Oxşar ad var: «Quba Bağı». Eyni şeydirsə, mövcudu istifadə edin.», save → `POST /v1/farms {clientUuid, name: "Quba Bagi"}` created, dialog closed, switcher «Quba Bagi» (B-17); «QUBA BAĞI» and «quba bağı » (trailing space, sent trimmed) → no note, 422 «Bu adda bağ artıq var.» under the field, dialog stays (B-18); «Quba Bağı.», «quba bağı» (two spaces), «Samaxi Bagi» → the note names «Quba Bağı» / «Şamaxı Bağı»; «A», «Qu» no note; reopen empty, no note; with «Quba Bagi» created, «quba bagı» → note «Quba Bağı» only and 422 (equal under the key to «Quba Bagi»). teskilat (another organisation): «Sezon Bagi» → note «Sezon Bağı»; «Quba Bagi» no note; «Quba Bağı» created (the key is per organisation). menecer: the same note / no note. Dialog 880x354 → 880x380 with the note (390: 350x352 → 350x394), no page overflow. Prototype `out/g1-farm-proto-1280.txt`: «Quba Bagi» and «QUBA BAĞI» both created, no check, menu «… Quba Bagi \| Bağ», «QUBA BAĞI \| Bağ» (P:8641-8646): the difference is the owner's (Q451 b answered; Q435 default a, no «Cavab:», `docs/questions/open-2026-11-23.md:3622-3642`). AN-155 (`docs/API_NEEDS.md`) now names the backend key (case and İ/I/ı) and the `?similarTo=` look-alike, no «folded as Q9». Prototype at 390 not run (the rows are owner-decided, not geometry). |
| G-1 readers | no regression | `out/g1-readers-app-1280.txt`, `-390.txt`. `SearchSelect` quick add (Gəlir «Müştəri»): «Aaf Meyve MMC» → option «Aaf Meyvə MMC» + note + «+ «Aaf Meyve MMC» — yeni müştəri kimi əlavə et»; «AAF MEYVƏ MMC» and « aaf meyvə mmc » → the option, no note, no add (equal under the key); «Aaf Meyvə MMC.», «Aaf-Meyvə MMC» → note + add; «Zz» → add only. `systemLabels.looksLike` (Reyestr › Vahidlər form, system rows by shown label): «Ədəd.», «edəd» → «Oxşar ad var: «Ədəd».»; «kq.», «KQ», «Kq» (the shown label is «Kiloqram», short «kq») and «litr » (equal) → no note. Code: `looksLike = looksAlike` keeps the removed local `fold` (trim, İ/I/ı, lower case) and `similarKey` letter for letter (diff of `7dd433bb`), so `useSimilarNames` and `useQuickFinCategory` read the same answers as before.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| G-7         | fixed         | `out/g7-archived-app-1280.txt`, `-390.txt`: Sahib, Şamaxı active → month input 1, «Təsdiqlə…» 1; Şamaxı archived in the page's mock → month input 0, «Təsdiqlə…» 0, the row «yazılmayıb — arxivdəki bağa yazılmır», only the section select enabled (P-G41); the mock refuses the archived farm's writes: `PUT /farm-settings/salary-start`, `PATCH /farm-settings`, `PUT /farm-settings/initial-investment` → `422 VALIDATION F09-1`; the active farm still writes: `PATCH` f1 → 200, a fresh page on active Şamaxı: month 2026-12, «Təsdiq edirəm» double click → one `PUT /v1/farm-settings/salary-start {"farmId":"f2","month":"2026-12"}`, toast «Maaş uçotu Dekabr 2026-dən başlayır», row «dəyişdirilmir» (P-G41b). Reader of the initial-investment write: Maliyyə › Sərmayə on the archived farm shows the card «İlkin sərmayə \| yazılmayıb …» without the «Dəyiş» pencil; active Quba shows «Dəyiş» (pencil 1). Round 1's own «archived capex pencil: 0» was counted without opening the Sərmayə tab (the card was not on the page); this run opens it.                                                                                                                                                                                                                                                                                                                                                                  |
| G-8         | fixed         | same outputs: on the archived farm the Sahib, the Menecer and the Mühasib see the shell notice once (`archivedNotice: 1`) and no role note (S-G8); on active Quba the Menecer and the Mühasib keep «Tənzimləmələri yalnız Sahib yazır. Dəyişiklik lazımdırsa Sahibə müraciət edin.», the Sahib none. No page overflow at either width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| G-4         | fixed         | `docs/inventory/drafts/shell-global-search-au5.md:29-47`: G-1, G-4, G-6, G-13, G-14 now `deferred` to Q421 («default b: AU5 is its own later slice, task_plan BG2-follow; today the box is disabled»); Q421 has no «Cavab:», default b, «Tövsiyəm: b (dəyişməyib)», `Built: n-a` (`docs/questions/open-2026-11-23.md:3379-3395`), and the file rule «Boş qalan sual = «Tövsiyəm» qəbul olunub» (`:10`) gives b; `task_plan.md` «BG2-follow: AU5 global search (gate BG2 G-4) … Status: pending». No row says `built` for an unbuilt part; G-2 and G-19 (the hidden-at-820 box and the term placeholder) are built (round 1 measured). See G-11.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| G-9         | not fixed     | `docs/inventory/drafts/oa-small-slices.md:99-107`. Fixed part: the header no longer says «owner Q519 re-decided b»; it says Q519 has no «Cavab:», names the options as in `MORNING_QUESTIONS.md:2461-2469`, and says the 2026-11-30 re-check under «frontend logic first» (CLAUDE.md, owner 2026-11-30) changed «Tövsiyəm» to b. Open part: it then says «an empty «Cavab:» accepts «Tövsiyəm» (owner rule 2026-11-25)», which reads as the owner accepting b. The file the owner answers from still shows Q519 «Tövsiyəm: a. Built: a (BW8d4 …)» (`docs/questions/open-2026-11-23.md:3130-3139`; `progress.md:148`: the owner answers in that file and its phone page, «An unanswered question = «Tövsiyəm» accepted»), so under that rule an empty answer accepts a, not b. The phone page was not opened (not verified). The «Before: BW8d4 (owner Q519 a)» line keeps the same owner attribution for a. The behaviour b rests on the 2026-11-30 rule and Q353 default a, not on an owner answer (PARITY_GATE point 4). Severity stays risk.                                                                                                                                                                                                                                                                                                                                                                                     |

Not fixed by design (nits stay listed): G-2 (geometry; the note now adds 26 px at 1280, 42 px at 390, the prototype has
no note), G-3 (the AU3, AU4, AU5 drafts still name `Gate: docs/inventory/gates/auth-shell-au.md`,
`shell-farm-switcher-au3.md:20`, `auth-forgot-refusals-au4.md:20`, `shell-global-search-au5.md:14`), G-5 (BW6 P-1 still
says «no request on open», `bw6-password-set.md` row P-1), G-6 (disabled «Saxla», no toast). Not re-run: G-2, G-3, G-5,
G-6 live (no fix claimed); the Sahib's lock modal on the archived farm (FX3b-12; its handler
`src/mocks/handlers/farmSettings.ts:397-405` did not change in `5c70c145`).

### New findings

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | source                                                                                        |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| G-10 | risk     | The two question files disagree on Q519: `MORNING_QUESTIONS.md:2467-2468` «Tövsiyəm (yenilənib 2026-11-30) … b», «Built: b (OA11, 2026-11-30)»; the owner-facing `docs/questions/open-2026-11-23.md:3130-3139` (and, per `progress.md:148`, its phone page) still «Tövsiyəm: a. Built: a» with an empty «Cavab:». An owner who leaves it empty there accepts a while the code is b; the next answer pass will read it wrong. This is what keeps G-9 open; one fix closes both (sync the owner file, or drop the «empty Cavab» clause from the OA11 header and the «owner Q519 a» from its «Before:» line). | `open-2026-11-23.md:3130-3139`; `MORNING_QUESTIONS.md:2461-2469`; `oa-small-slices.md:99-107` |
| G-11 | nit      | The AU5 rows G-3, G-5, G-7 .. G-12, G-20 still read `api-need` AN-25 with «plan:» cells, as if the backend alone held them back; the reason they are not built is Q421 b (AU5 later, own gate) and `task_plan.md` BG2-follow says build them against the mock (frontend logic first). Not a false `built` claim, so G-4 is fixed; the status reads more exactly as `deferred` (Q421) with AN-25 in the ref.                                                                                                                                                                                                | `shell-global-search-au5.md:31-46`; `task_plan.md` BG2-follow                                 |

Seen, no rule against it: when a typed name equals one farm under the key and only looks like another («quba bagı» with
«Quba Bagi» and «Quba Bağı» present) the form shows both the amber note (naming «Quba Bağı») and the refusal (for «Quba
Bagi»); both texts are true. The same open form keeps one `clientUuid` across a refused and a later accepted save
(`FarmCreateDialog.tsx:32`); the refused one created nothing, so the retry key is harmless.

Round 2 result: G-1, G-4, G-7, G-8 fixed, no regression in the readers of `nameKeys.ts` or of the changed mock writes;
G-9 not fixed (risk), new G-10 risk and G-11 nit. Closeout per PARITY_GATE «Round limit» 3 (doc-only).

Overall: fail
