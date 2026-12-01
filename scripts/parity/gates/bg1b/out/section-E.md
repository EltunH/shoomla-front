## registry-settings-rs4a.md

Checked: prototype P:2750-2826, P:7593, P:7756, P:7925, P:8440-8450, P:9959-10024, P:10055-10064, P:10678, P:11275,
P:12312, P:14739-14755 (code) and live with owner data `agri-data-2026-11-03.json` (Sahib Quba / Şamaxı, Mühasib
`test@agroshefa.az`; `out/E-proto-1280.txt`, `out/E-proto-390.txt`); app `/registry/config` 1280 / 390 (Sahib f1 / f2,
muhasib, menecer, baxis, sezonbaxis, aqronom, operator, teskilat «Bütün bağlar», sahib «Bütün bağlar», bos, yeni, sezon;
`out/E-app-layout-1280.txt`, `-390.txt`), edge set on every typed row (`out/E-app-edges-1280.txt`, `-390.txt`), readers
`/orchards`, `/orchards/f2k2`, the new kvartal form, `/field-work`, `/plantings`, `/materials` tara, lot options and tara
balances answers (`out/E-app-readers-1280.txt`). Code `SettingsView.tsx`, `SettingControls.tsx`,
`farm-scope/api/farmSettings.ts`, `mocks/handlers/farmSettings.ts`, `registry/permissions.ts:24-29`. Scripts
`scripts/parity/gates/bg1b/E-*.mjs`.
Result: fail

Holds (measured): title «Tənzimləmələr» / «Reyestr · Sistem», no header button, no search, no table; four cards at x 266
w 984, gaps 14 / 14 / 14 (no «Brauzer yaddaşı», Q344 a); card border #e2e8f0 radius 14; head padding 13px 20px, bottom
#f1f5f9, title 14 / 700, icon 16 #16a34a; row padding 14px 20px, bottom #f8fafc, label 13 / 600 #0f172a, description
11.5 #94a3b8 line 17.25 max 460 mt 3, control column min 240 max 420 at x 989; inputs 240×33 12.5px r8 8px 10px tnum
(level inputs 150×33, no tnum); segments border #e2e8f0 r9, buttons 7px 12px 11.5 / 700, on #16a34a white, 28 high,
same widths as the prototype (Kvartal 64, Parsel 59, B.e 42 … B. 35); hints «default: Kvartal / Seksiya» 10.5 / 600
#cbd5e1; the sub-nav ends «Sistem girişi & Rollar», «Tənzimləmələr» (aria-current page); no sideways scroll. At 390 (`E-app-layout-390.txt`): cards x 14 w 362 as the prototype (`E-proto-390.txt`), controls under the text at x 35, rows 118-171 high (prototype 123-175), the phone select ends «config=Tənzimləmələr» (selected), scroll 390 / 390; the keys / busy / Escape edge set gives the same results as 1280 (`E-app-edges-390.txt`). Edge set
(1280): '' / spaces «Bu sahə məcburidir»; 0, -5, 1,5, 1.5, 12abc, 99999999999, 367 on lease «1–366 arası tam ədəd
yazın.», 0 / -1 / 2,5 / 7.5 / 1e3 on tara / lot «1 və ya daha böyük tam ədəd yazın.», dose 0 / 1001 / 12,5 and norm 0 /
100 / 9,5 range errors, row spacing 0 / -1 / 2,255 / abc metre error; each error sends nothing; 366, « 45 », 1000, 99,
3.8 → 380 cm shown «3,8», «3,80» again nothing sent; start point '' → null → «Kənd tərəfi» (pending default, Q337 a);
the same value again, focus + Tab ×2: no request, no toast; Escape keeps the typed value and the ✓ (prototype the
same, `E-proto-1280.txt`); Enter saves; ✓ double click one PATCH; while a PATCH runs the ✓ is disabled with a spinner
and a second click + Enter add nothing; chips are disabled while their PATCH runs; the current chip again sends
nothing; fuel input disabled under «Tezliklə» (Q339 b), typing changes nothing; window segment disabled (Q339 b); an
invalid draft is gone after an orchard switch. Per orchard: Şamaxı keeps Parsel / Blok, «Yol tərəfi», 2, its own dose /
norm / lease after Quba's writes. Readers live: Parsel / Blok rename the settings labels («Parsel başlanğıc nöqtəsi»,
«Yeni parsel formasına …»), `/orchards`, `/field-work`, `/plantings`; «Sahə» typed renames `/orchards`, Şamaxı keeps
its own; start point «Çay tərəfi» and «3,5» prefill the new kvartal form; Şamaxı lease 40 → no banner on f2k2 (40 days
left), 41 → «İcarə müqaviləsi 40 günə bitir (10 Yanvar 2027)» (prototype `days < leaseDays`, P:10678); tara 1 → every
party row `isWarn` and the tara screen in warning colour; lot 45 → `defaultWarnDays` 45 on f1, f2 stays 90. Roles:
Mühasib, Menecer, Baxış, sezonbaxis: callout, 0 inputs / groups / buttons, values as 13 / 600 #334155 text, window «Son
7 gün» (Q341 a); Aqronom / Operator have no Reyestr link and land on their own module; «Bütün bağlar» (teskilat, sahib,
bos): no callout, 0 inputs, every per-orchard row «Bağ seçin — hər bağın öz dəyəri» (Q336 a); yeni@ / sezon@ write
their own orchard.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| E-1 | risk | Two rows saved one right after the other: the second PATCH carries the token read before the first save and is refused 409, so the field shows «Qeyd başqa istifadəçi tərəfindən dəyişdirilib — siyahını yeniləyib yenidən cəhd edin.» though nobody else wrote. The mutation only invalidates after a save (no cache write of the PATCH answer's `updatedAt`), so any row (typed or chip) saved before the refetch lands fails. Measured with lease «100» then tara typed and left at once. | every blur persists locally, no conflict (P:9972-9978) | `out/E-app-edges-1280.txt` «two quick saves»: both PATCH bodies `updatedAt 2026-09-24T08:00:00.000Z`, tara error; `farmSettings.ts:226-245` (`onSettled` invalidate only), `SettingsView.tsx:160-163` (`data.updatedAt`) |
| E-2 | risk | The read-only callout tells every non-Sahib reader «Tənzimləmələri Sahib yazır; Sahib bu bağda sizə aça bilər.» (en «the Owner can open them to you on this orchard»), but no control opens the settings to anyone: owner Q578 a (later than Q468 a) «Tənzimləmələr yalnız Sahibdə; açmaq üçün sonra ayrıca qərar», Built a (RE5), `permissions.ts:24-29` «No toggle opens it yet». The text promises a path that does not exist. | banner «Bu modulda rolunuz yalnız baxışdır — …» (P:285-287) | `az.json` `registry.settings.readOnly`; live Mühasib / Menecer / Baxış / sezonbaxis (`out/E-app-layout-1280.txt` roles); `MORNING_QUESTIONS.md:1949-1956` (Q468), `:3211-3220` (Q578) |
| E-3 | nit | Empty rule differs between the settings the backend does not store: start point '' sends null and shows the default, row spacing, tara and lot '' give «Bu sahə məcburidir»; `SettingControls.tsx:81-84` says empty is «the default for a pending one, Q337 a» and the Q516 Built line says the pending settings keep null = default. The behaviour follows Q516 a for the number rows; the comment / Built text and the start point differ. | '' stored, default after a reload (P:7593, P:8440-8450) | `out/E-app-edges-1280.txt` («Kvartal başlanğıc nöqtəsi «»», «Cərgə arası «»», tara / lot «»); `SettingsView.tsx:297-322`, `:364`, `:373` |
| E-4 | nit | Superseded row texts (the app follows the newer answers): build row S-11 «empty = null = the default shown at once (live «» + ✓ → «180»)» (now «Bu sahə məcburidir», nothing sent, Q516 a, BW8d3); S-24 «lease days whole ≥ 1» (now 1-366, `SettingsView.tsx:361`); the header still names «AN-new-RS4-1 .. AN-new-RS4-6» and the S-14 plan cell «Q340 … Sahib and Menecer write» (Q340 b, Q578 a); «Differences left» says the prototype difference is «saves '' / 0 / abc and audits every blur (Q337 a, Q338 a)» without the Q516 a change. | — | inventory lines 30, 138, 361, 374, 394-396 |
| E-5 | nit | Accepted residual heights: number rows 65 (prototype 67), segment rows 64 (65), dose row 83 (100, shorter text Q358 a); row spacing shown «2,2» (Q359 a). Listed in the inventory. | `out/E-proto-1280.txt` ROW h67 / h65 / h100 | `out/E-app-layout-1280.txt` ROW h65 / h64 / h83 |

Owner questions: none. E-2 maps onto Q578 a (no new question; the text should follow it, or the owner re-opens Q468).

Not verified: the dose and norm limits in the complete dialog on screen (mock unit tests only:
`registrySettingsRs4a.test.tsx:356-370`); the Xəbərdarlıqlar window chips (module not built, Q339 b); a real backend
409 / 422 text per field; the 390 edge set beyond keys / busy / Escape (`out/E-app-edges-390.txt`).

## registry-settings-pay-rs4b.md

Checked: prototype P:2798-2803, P:4042-4047, P:7799-7828, P:9993-9995, P:10007-10016, P:16875-16877 (code) and live
(Şamaxı month row and confirm 1280 / 390, Mühasib `test@agroshefa.az`; `out/E-proto-1280.txt`, `out/E-proto-390.txt`);
app `/registry/config` «Əmək & Ödəniş» 1280 / 390 (`out/E-app-pay-1280.txt`, `out/E-app-pay-seg-1280.txt`,
`out/E-app-pay-390.txt`), Kassa «Bu gün» salary groups and the crew schedule chips after a pick; roles muhasib (f1, f2),
menecer f2, baxis, teskilat / sahib «Bütün bağlar», yeni, sezon; the 409 of another tab (simulated by a PUT sent just
before the app's own). Code `SalaryStartRow.tsx`, `SettingsView.tsx:334-358`, `mocks/handlers/farmSettings.ts:265-305`,
`mocks/handlers/finance.ts:484-501`.
Result: fail

Holds (measured): period pick «2 həftəlik» → one PATCH `wagePayPeriod BIWEEKLY`, toast «İşçi ödəniş dövrü: 2 həftəlik»; day «B.» → `wagePayWeekday 0`, toast «İşçi ödəniş günü: B.» (P:10015 label); Şamaxı keeps «Həftəlik» / «C.» (`E-app-pay-seg-1280.txt`). Rows «İşçi ödəniş dövrü» h83, «Maaş uçotunun başlanğıc ayı» h100, «Ödəniş günü (həftəlik dövrdə)»
h64 (prototype 83 / 100 / 65), descriptions verbatim P:10008, P:10009, P:10015; segments Həftəlik 68 / 2 həftəlik 76 /
Aylıq 52, B.e 42 … B. 35, all 28 high; the current option again sends nothing; Quba text «Oktyabr 2026-dən · Elçin Şəfa
· 26.10.2026 14:25» + «dəyişdirilmir» (seed October, owner data July: listed); Şamaxı month input 170×44 13px r8, `max`
2026-12; «Təsdiqlə…» 93×44 12.5 / 700 #cbd5e1 not-allowed and disabled while empty (no dialog), #16a34a pointer for
2026-12 / 2019-01 / 2026-08, 2027-01 disabled (same at 390, `E-app-pay-390.txt`) with «Cari aydan sonrakı ay seçilə bilməz.» (Q342 a); 2019-01 confirmed →
one PUT, 422, dialog closes, «Dekabr 2023 – Dekabr 2026 arası ay seçin.» under the field; «Geri» closes and keeps the
month; an orchard switch empties the input (Q343 a); confirm busy (disabled, spinner), a second click adds no PUT; toast
«Maaş uçotu Avqust 2026-dən başlayır», row turns to «Avqust 2026-dən · Elçin Şəfa · 01.12.2026 21:13» + «dəyişdirilmir»;
Kassa «Bu gün» then lists «Avqust / Sentyabr / Oktyabr / Noyabr 2026 maaşları»; another tab's month first → toast «Bu
bağın başlanğıc ayı artıq yazılıb.», dialog closed, the row reads the other month (P-16). Readers: Mühasib / Menecer /
Baxış see «Həftəlik», «C.» (Q341 a), the set month text, on Şamaxı «yazılmayıb — yalnız Sahib yazır» (P:10012);
«Bütün bağlar» «Bağ seçin — hər bağın öz dəyəri» / «… öz ayı» (Q336 a, P:10010); no storage card (Q344 a).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| E-6 | risk | Archived orchard (owner decision 6a, 2026-11-30; newer than the inventory): `canWriteSettings` turns the page read-only for the Sahib there, so the Sahib gets the callout «Tənzimləmələri Sahib yazır; Sahib bu bağda sizə aça bilər …» about himself, while the salary start row still offers him the month input and «Təsdiqlə…» because it keys on `role === 'OWNER'`, not on the write right; the salary start is not in the archived farm's allowed writes. No row of either inventory covers the archived state, and the mock seeds no archived farm, so it is not reachable live (code only). | n-a (no archive in the settings tab) | `registry/permissions.ts:24-29`, `auth/permissions.ts:266-284`; `SettingsView.tsx:108`, `:117`, `:130`; `SalaryStartRow.tsx:90-118`; `mocks/handlers/farmSettings.ts:271-281` (no archive check); `mocks/fixtures.ts` (no farm with status ARCHIVED) |
| E-7 | nit | The month input has `max` but no lower bound: 2019-01 opens the irreversible-worded confirm («Tarix sonra DƏYİŞDİRİLMİR»), and only after «Təsdiq edirəm» the backend's 36-month window refuses it. Within Q342 a (the window is the backend's, the app shows it), listed as UX residual. | no limit (P:10013) | `out/E-app-pay-1280.txt` «2019-01 confirm»; `SalaryStartRow.tsx:95-106` |
| E-8 | nit | Confirm frame residuals (RC1 I-29 / shared ConfirmDialog, listed in the inventory): 440×242 r16 padding 26px 34px with the icon tile (prototype 440×187 r14 padding 20), at 390 350×222 (350×187), title 16 / 700 (15), text 13.5 (13), buttons 39 high (44), overlay z 60 (90); Escape and an outside click close it (prototype keeps it open). | `out/E-proto-1280.txt` «2019-01 modal», after Escape / outside click still open | `out/E-app-pay-1280.txt`, `-390.txt` «dialog box», «dialog buttons», «overlay», «Escape», «outside click»; `out/E-proto-390.txt` |

Owner questions: none.

Not verified: the Kassa crew schedule chip after a period pick (my read of the Kassa view found no «həftəlik · növbəti …» line before or after, `out/E-app-pay-seg-1280.txt`; the chip sits on another finance view; the due-date rule itself matches P:7799-7807 in `mocks/handlers/finance.ts:484-501`); the staff form hire-date label and the salary dialog months against the start month (RS1 / finance
inventories); the alert P:14661 (Xəbərdarlıqlar not built, AN-109 / AN-272); the archived-farm state (E-6, no seed).
