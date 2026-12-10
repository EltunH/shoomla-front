# Gate: SA-B - Super Admin customer profile and its modals (group gate, round 1)

Date: 2026-12-10
Checked: one fresh checker on `scripts/parity/gates/agv/R1-BRIEF.md` (GROUP = SA-B), 14:13 - 14:23 AST (wall time about 10 min). Inventories
`docs/inventory/drafts/sa-profile.md` (PR-1 .. PR-76) and `sa-profile-modals.md` (MS-1 .. MS-7, EN-1 .. EN-13, LI-1 ..
LI-19, ST-1 .. ST-9, ED-1 .. ED-7), every row walked. Prototype `sources/Super Admin.dc.html` P:202-328, P:437-511,
P:719-800, P:944-990, P:1052-1121 read; live at `http://127.0.0.1:8090` with the owner data
(`agri-data-2026-11-03.json`) through my own `scripts/parity/gates/agv/sa-b/proto.mjs` (1280 x 900, 390 x 844, customer
«Quba Meyvə Bağları» and «AgroŞəfa MMC»). App `/platform/customers/:id` (MSW mock, `admin@shoomla.az`) through my own
`scripts/parity/gates/agv/sa-b/app.mjs` at 1280 x 900 and 390 x 844 (new browser context per width; org-1 .. org-4 and a
customer created with «Yeni müştəri»); outputs `scripts/parity/gates/agv/sa-b/out/{app,proto}-<w>.json`, read with
`node scripts/parity/gates/agv/sa-b/dump.mjs <file> [prefix]`. Code read: `PlatformCustomerProfileView.tsx` (PV),
`ProfileModals.tsx` (PM), `src/shared/ui/Modal.tsx`, `platformFormat.ts`, `platformApi.ts`, mock
`src/mocks/handlers/platform.ts:771-1008`. Owner answers: `docs/questions/sa.md` Q723 c, Q724 a, Q727 c, Z-30.1 a;
`MORNING_QUESTIONS.md` Q731 / Q732 (defaults a). Roles: single platform admin (Z-30.1 a), so one role.
Result: pass

No bug and no risk found. Every behaviour of the profile and the four dialogs that the inventories mark built held live
on both widths, including the four the inventories list as «not checked live» (history read failure, clipboard refusal,
null-licence dialog, busy dialogs). The findings below are nits: inventory rows whose text or reference is wrong, rows the
inventory misses, and the visual differences the inventories keep open. Round 2 only needs to re-check the inventory
fixes of G-1 .. G-6 (no app behaviour is in question).

| G-n  | severity | inventory row                                     | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | evidence                                                                                                                                                                                                   |
| ---- | -------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1  | nit      | MS-3 (built, «× close 44 px»)                     | The row's claim is false: the shared `Modal` close button is `size-7` = 28 x 28 in all four dialogs on both widths; the prototype's is 44 x 44 (P:442). The inventory's own measurement table and SI-B2 gap line say «× 28 vs 44 left», so MS-3 contradicts its own file. Row must say 28 with the gap (or the button grows).                                                                                                                                                                                                     | app `Modal.tsx:349` `size-7`; live app:lic.open / enter.open / status.open / edit.open `close.w 28 h 28` (1280 and 390); proto:modal.* `close 44 x 44`                                                     |
| G-2  | nit      | missing row (modal footer, under MS-5)            | Footer buttons sit at the start of the footer in the app; the prototype puts them at the end (`justify-content:flex-end`, P:500).                                                                                                                                                                                                                                                                                                                                                                                                 | live 1280: app ok button 256 px from the dialog's right edge (licence), 230 (entry); proto 18 px. 390: app 136 / 110, proto 18. `Modal.tsx:381` adds `justify-end` only for confirm / list / card variants |
| G-3  | nit      | missing row (LI-9, ST-4 field type)               | The licence and status «Səbəb *» fields are single-line inputs 44 px high in the prototype (P:482, P:489); the app uses textareas (65 px, rows 2; 85 px, rows 3). The entry reason is a textarea on both sides (P:453).                                                                                                                                                                                                                                                                                                           | PM:400-408, PM:508-517; live app:lic.open textarea h 65, app:status.open textarea h 85; proto:modal.Lisenziya / modal.Dondur field INPUT h 44                                                              |
| G-4  | nit      | LI-15 (status `open`, ref «—»)                    | `open` is not an allowed end state (INVENTORY: built / coming-soon / api-need / deferred / n-a). The journal detail is built and holds live: «limit 2 → 3 · başlama 25.12.2025 → 01.01.2026 · bitmə 25.12.2026 → 01.03.2027 · səbəb: kifayət səbəb» in the Lisenziya tab and in Platforma tarixçəsi. Plan («tarif X → Y») is in the code (`platformFormat.ts:68`), not run live. Row should be `built`.                                                                                                                           | app:lic.tabAfter, app:status.histTab (1280, 390)                                                                                                                                                           |
| G-5  | nit      | refs of most rows (PV:n / PM:n)                   | Line references are stale after B2 / SI-4: e.g. PR-2 «PV:187» (h1 is PV:226), PR-38 «PV:349-374» (farms table PV:438-463), PR-44 «PV:418-428» (scope PV:513-517), PR-59 «PV:527-528» (PV:662), PR-64 «PV:137-139» (PV:168-170), EN-1 «PM:65» (PM:129), LI-1 «PM:218» (PM:311), LI-14 «PM:192-198» (PM:290), LI-16 «PM:159-162» (PM:223-226), ST-9 «PM:348-350» (PM:457-459), ED-1 «PM:462» (PM:586), ED-3 «PM:436-439» (PM:552-554). The text of each row is still true; the pointer is not.                                      | current files at HEAD cbc53dff                                                                                                                                                                             |
| G-6  | nit      | sa-profile.md gap SA-15; evidence lines           | (a) SA-15 «₼/kq kept at 4 decimals» contradicts PR-29 / PR-35 and the live app «orta 1,54 ₼/kq», «1,20 ₼/kq» (2 decimals since SI-4). (b) The B2 live evidence («b2-live») is a scratchpad script, not in `scripts/parity/`; the saved `scripts/parity/agv/sa/b-app.mjs` still clicks «Status dəyiş» (gone), so the B2 rows cannot be re-run from the repo (the inventory says so itself). (c) `MORNING_QUESTIONS.md:4855` still says Q731 «Built: b … a pending» while a is built (LI-17, live below).                           | app:o1.tab.sum; `sa-profile-modals.md:232`; `MORNING_QUESTIONS.md:4855`                                                                                                                                    |
| G-7  | nit      | missing row (PR-6 on a customer without licence)  | A customer made with «Yeni müştəri» (null licence, Q731) shows the meta line «Müştəri —-dən · tarif —». The prototype has no such state (every customer has a start, P:959); the «—-dən» text reads as a glitch. After a licence is set it reads «Müştəri 01.12.2026-dən · tarif Başlanğıc».                                                                                                                                                                                                                                      | live app:nullLic.head (1280, 390); PV:232-237                                                                                                                                                              |
| G-8  | nit      | PR-22 (tabs)                                      | Tab text 14 px weight 500, active colour rgb(21,128,61) in the app vs 13 px, inactive 600, active 700 rgb(22,101,52) in the prototype (P:967). Height 44 and the green underline rgb(22,163,74) are equal.                                                                                                                                                                                                                                                                                                                        | live app tabs `fw 500`, back.tabFs 14px; proto:tabs `fs 13px fw 700/600 color rgb(22,101,52)`                                                                                                              |
| G-9  | nit      | LI-4 (hint words)                                 | Hint «Hazırda 2 aktiv bağ var» vs the prototype's «aktiv bağ: 2» beside the stepper (P:469). Not noted in the row.                                                                                                                                                                                                                                                                                                                                                                                                                | app:lic.open text; P:469                                                                                                                                                                                   |
| G-10 | nit      | PR-14 (head layout)                               | Open by the inventory, still true: with the extra «Redaktə et» (Q727 c) the head buttons wrap. 390: two rows (y 327 / 379) vs one row of three (proto y 346). 1280: on a SUSPENDED customer «Aktivləşdir» drops to a second row (y 218 vs 166); the prototype's three buttons stay in one row (y 155).                                                                                                                                                                                                                            | app:head.org-4 (1280), app:head.org-1 (390); proto:head, proto:head.real                                                                                                                                   |
| G-11 | nit      | MS-1, MS-2, MS-4, select height                   | Kept open by the inventory, still true: dialog 480 / 350 px vs 540 / 366 (P:439); title and customer on one line «Lisenziya və tarif · Xaçmaz Aqro» vs title + sub line (P:441); error box above the fields vs above the footer (P:499); plan / status select 42 px vs 44 (P:462).                                                                                                                                                                                                                                                | app:lic.open m.dialog, fields SELECT h 42; proto:modal.Lisenziya dialog w 540 / 366                                                                                                                        |
| G-12 | nit      | PR-34, PR-38, PR-48, PR-73, PR-45, PR-64 .. PR-68 | Kept open by the inventory, still true: crop / farm / user rows are tables in sideways scroll boxes at 390 (prototype rows wrap; page has no overflow on either side, doc scrollWidth 390); history reads 50 rows vs the prototype's 60 (P:987, no pager either side); «son giriş» date vs date + time; note errors inline instead of the toast «Qeyd çox qısadır» (and the inline error stays while typing until the next submit, PV:698); toast and empty-state words differ; «who · when» above the note text. h1 20 vs 21 px. | app:o1.tab.* 390, o1.tab.hist; app:notes.typeAfterError; P:244, P:271, P:312-314, P:322, P:987, P:1107-1109                                                                                                |

## Holds (measured)

Profile (both widths unless named):

- Head: name, status pill, «owner · region · e-mail · phone», «Müştəri <start>-dən · tarif <plan>» on org-1 .. org-4;
  missing region / phone print «—» (nullLic). Buttons 44 px: «Redaktə et», «Profilə daxil ol» green, «Lisenziya»,
  «Dondur» red outline (border rgb(254,202,202), text rgb(185,28,28)) on ACTIVE / TRIAL, «Aktivləşdir» green outline
  (rgb(187,247,208) / rgb(22,101,52)) on SUSPENDED (P:961-962). Back link «Müştərilər» 44 px green rgb(22,163,74).
- Alerts (PR-15 .. PR-21): org-2 amber «Lisenziya bitir · 15 gün qalıb · 25.12.2026» + blue «Bağ limiti dolub · 2 / 2 —
  əlavə bağ təklif edin»; org-3 amber «Sınaq müddəti bitir · 10 gün qalıb · 20.12.2026», amber «Aktivlik yoxdur · 16 gündür
  heç kim daxil olmayıb», blue limit; org-4 red «Hesab dondurulub · Ödəniş gecikməsi — …», red «Lisenziya bitib · 15 gün
  əvvəl · 25.11.2026». Prototype amber expiring wording reached live by me (Quba expiry set to 25.12.2026 in the licence
  modal): «Lisenziya bitir · 15 gün qalıb · 25.12.2026», same text and colour rgb(146,64,14) on rgb(255,251,235)
  (proto:alert.expiring) - closes the inventory's «Not checked live» line 1.
- Tabs: 7, 44 px, 390 scroll 647 / 358; tab and note reset on a route change (PR-24) and the invite box is gone after
  org-3 → org-1 → org-3 (app:invite.switchOrg false).
- Xülasə: 5 KPIs auto-fit (1280 five 190 px tracks + one 0 px track; 390 two columns), subs «2 bağ», «90,1%», «satılıb
  515 t», «orta 1,54 ₼/kq», «son aktivlik 09.12.2026»; crop table with «1,20 ₼/kq». Bağlar «2 / 5 lisenziya»;
  İstifadəçilər «2 nəfər», role words «Sahib», «Aqronom», «Dəvət gözləyir» + «Linki yenilə» only on the pending owner of
  org-3. Aktivlik «… son 40 qeyd (cəmi 1)», «Maliyyə · yaradıldı», «— → Məbləğ: 12 500 ₼» (app reads limit 40,
  `platformApi.ts:202`); empty «cəmi 0» + «Aktivlik qeydi yoxdur». Lisenziya «Qalan 185 gün». Platforma tarixçəsi hint,
  pills, mode, detail + reason. Doc scrollWidth equals the viewport on every tab at 390 and 1280.
- Reads: history read forced to 500 on a customer not yet opened on that tab → «Məlumat yüklənmədi … Yenidən cəhd et»
  inside the tab (app:o3.histFail) - closes «Not checked live» line 2.
- Notes: empty and «ab» → «Qeyd ən azı 3 simvol olmalıdır», no POST; two lines + double click → one POST, field
  cleared, toast «Daxili qeyd əlavə edildi», text in two lines (pre-wrap); forced 500 → «Qeyd əlavə etmək mümkün
  olmadı», text kept; slow answer: the button is `disabled` + `aria-busy`, a second click sends nothing (1 POST).
- Invite (PR-46 / PR-47): forced 500 → toast «Dəvət linki yaratmaq mümkün olmadı»; ok → link box + toast; clipboard
  refused → toast «Kopyalamaq alınmadı — linki seçib əl ilə kopyalayın», link still shown in full - closes the SA-32
  «not run» line.
- Entry: the other customer keeps «Profilə daxil ol»; with a session live the click toasts «Artıq aktiv sessiya var —
  əvvəl onu bitirin» and opens nothing; the session's own customer shows the amber 44 px span «Sessiya aktivdir».

Dialogs (both widths):

- Q717 a: a changed form asks «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?» on Escape, outside click and «Ləğv et»
  (edit, status with only the select changed, status after a failed save); «Formaya qayıt» keeps the typed text;
  untouched edit closes on Escape without asking; while a save runs (answer delayed 1.8 s) Escape and an outside click
  close nothing and ask nothing, «Ləğv et» is disabled, and a double click sends one request (edit 1 PATCH, licence 1
  PUT). Footer buttons 44 px.
- Entry: two cards A / B 201 x 128 side by side (1280), stacked 302 wide (390), selected card border rgb(22,163,74) on
  rgb(240,253,244); placeholder, hint, 30-minute note; empty and « abc » → «Auditli girişdə səbəb məcburidir (ən azı
  10 simvol).»; picking B clears the error and hides the reason; back to A keeps the typed text; arrow key moves the
  radio; forced 500 → «Sessiyanı başlatmaq mümkün olmadı», stays open; double click → 1 POST, toast «Sessiya başladı:
  Xaçmaz Aqro · auditli», page stays on the profile with the pill (as P:754-760).
- Licence: prefilled plan / limit / start / end; empty reason → «Səbəb məcburidir (ən azı 5 simvol).»; limit «», «0»,
  «100», «2.5», «-1», «e» → «Bağ limiti 1 ilə 99 arasında tam ədəd olmalıdır.», 0 PUT; nothing changed (also «02») →
  «Heç nə dəyişməyib.», stays, 0 PUT; limit 1 → server R-51 «R-51: limit aktiv bağ sayından (2) az ola bilməz. Əvvəl
  müştəri bağı bağlamalıdır.»; reason 4 → reason error; expiry emptied → «Bitmə tarixini seçin.»; reversed dates →
  «Bitmə tarixi başlama tarixindən əvvəl ola bilməz»; forced 500 → «Lisenziyanı yeniləmək mümkün olmadı», stays; saved
  → toast «Lisenziya yeniləndi», alerts recomputed (expiring and limit alerts gone), tab «2 / 3», «81 gün», history row;
  reopen shows the saved values and an empty reason.
- Null licence (LI-17, Q731 a), customer created live with «Yeni müştəri»: plan «Tarifi seçin» (empty), dates empty;
  saving asks in turn «Tarifi seçin.», «Başlama tarixini seçin.», «Bitmə tarixini seçin.», then saves (toast, head
  «tarif Başlanğıc») - closes «Not checked live» line 3.
- Status: ACTIVE → «Hesabı dondur · Xaçmaz Aqro», Q732 a consequence text, options [Dondurulub, Sınaq], ok «Dondur»
  rgb(220,38,38); empty / spaces → reason error; Sınaq → title «Hesabı sınağa keçir», TRIAL text, green «Sınağa keçir»;
  freeze double click → 1 PATCH, toast «Hesab donduruldu», red alert «Hesab dondurulub · 2 aydır ödəniş yoxdur», button
  «Aktivləşdir»; SUSPENDED → «Hesabı aktivləşdir», options [Aktiv, Sınaq]; forced 500 → «Statusu dəyişmək mümkün
  olmadı», stays; activate → «Hesab aktivləşdirildi»; history «Aktiv → Dondurulub · səbəb: …», «Dondurulub → Aktiv ·
  səbəb: …». Same status cannot be chosen (ST-8).
- Edit: prefilled; untouched save → «Heç nə dəyişməyib.», 0 PATCH; name « » → «Təsərrüfat adı boş ola bilməz»; phone
  «+994 50 abc» → phone error; 40 typed digits stop at 32; forced 500 → «Məlumatları yeniləmək mümkün olmadı»; saved →
  toast «Məlumatlar yeniləndi», head phone updated, history «telefon … → …».
- Deferred rows PR-7, PR-31, PR-54, LI-3, LI-8 cite Q723 c, which says price and monthly payment wait for approved prices
  (`docs/questions/sa.md:27-33`). n-a rows PR-3, PR-25 (Z-30.1 a), PR-39, LI-5, EN-8 hold on their stated reasons.
- Claims: the phase's «not in the prototype» (PR-12) holds (P:205-216 has no edit button); «no demo customer in range
  live» holds on the seeded data (my proto run showed no expiring alert before I changed the expiry).

## Not verified

- Escape inside an open list: every list in these dialogs is a native `<select>`; Playwright cannot hold its popup open,
  so «Escape closes only the list» was not run (code: `Modal.tsx:285` `keepOpenOnListEscape`).
- Busy close attempts on the entry and status dialogs live (edit and licence were run; the other two by the builder's
  tests only).
- Entry 409 «already active» answer and the 422 `platform-session-reason` mapping (PM:100-104): source only.
- Plan change in the journal detail («tarif Standart → Pro»): code only (`platformFormat.ts:68`).
- SA-7 crop labels outside the mock's crops: no customer has one.
- Prototype side of the notes / invite / edit edge cases: those are app-only or toast-only in the prototype (P:1107), read
  from source.
