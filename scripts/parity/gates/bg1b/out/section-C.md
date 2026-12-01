## registry-users-rs3a.md

Checked: prototype `sources/agri FMS.dc.html` live at 127.0.0.1:8090, owner data `agri-data-2026-11-03.json`: P:2706-2720
(banner, users card, footer), P:4411-4443 (kassa modal), P:9594-9614 (kassa summary, toggles, lock delegation),
P:10070-10089 (rows, switch, pencil, link), P:16331-16332, P:16343, P:16424-16432, P:16478-16480, P:16585-16590 (form),
P:16629, P:16719-16734 (sign-in); roles Sahib (`sahib@agroshefa.az`), Mühasib reader (`test@agroshefa.az`), a non-Sahib
Reyestr writer, «Bütün bağlar»; 1280 and 390 (`out/C-proto-{1280,390}-*.txt`, the slice script
`scripts/parity/s3-rs/rs3-proto.mjs` run under the lock through `C-run.mjs`; the 390 `scroll` part timed out on the lock,
the 2026-11-18 run `scripts/parity/s3-rs/out/rs3-proto-390-scroll.txt` is cited for it). App http://localhost:5173
`/registry/users`, `/registry/staff` (kassa cell), `/login` (deactivated account), `/finance` «Dövr kilidi» (delegate
effect); widths 1280 / 390; roles sahib, muhasib, menecer, aqronom, operator, baxis, sezonbaxis (URL), teskilat, bos,
yeni, sezon (owners of the other organisations, partial scope), sahib under «Bütün bağlar»
(`out/C-users-app-{1280,390}.txt`, `out/C-kassa-app-{1280,390}.txt` = slice scripts `rs3a-users-app.mjs` /
`rs3a-kassa-app.mjs` re-run; own scripts `C-edges-app.mjs` → `out/C-edges-app-{1280,390}-*.txt`, `C-delegate-app.mjs` →
`out/C-delegate-app-1280.txt`). Decisions read: owner Q322-Q335 (`MORNING_QUESTIONS.md`), the open file
`docs/questions/open-2026-11-23.md` (rule at :10 «Boş qalan sual = «Tövsiyəm» qəbul olunub»), RE4 / BW8c4 / BW8d4 / OA11
rows that read the users tab.
Result: fail

Holds (measured): «Sistem» head 10px / 700 #94a3b8 upper case after «Kataloq» with «Sistem girişi & Rollar» and
«Tənzimləmələr» (sahib, 1280); phone «Bölmə» ends «Maliyyə kateqoriyaları, Sistem girişi & Rollar, Tənzimləmələr»;
muhasib / menecer / baxis / sezonbaxis on `/registry/users` land on `/registry/customers` with no item, aqronom on
`/orchards`, operator on `/field-work` (Q322 a); header «Sistem girişi & Rollar» / «Reyestr · Sistem» / «Yeni
istifadəçi», no search; banner with the Q329 a invite sentence; card head 15px / 600 15px 20px 982×50; th 11px / 600
#94a3b8 10px 20px / 10px 12px; rows 55 high; avatar 30×30 11px / 700 #15803d on #f0fdf4; note 11px #b45309 cut at 45 +
«…» (63-letter seed and a 46-letter create); role pill 11.5px / 600 2px 10px; own badge «aktiv» #dcfce7 3px 10px;
switch titles verbatim P:10080-10084, row not dimmed after the switch-off; kassa button 12.5px / 600 6px 0 min-height
32, #94a3b8 «İcazə yoxdur» / #15803d; «qeydə bax» 12.5px / 600 #0369a1 → `/registry/staff?open=emp-f1-1` and the
staff detail; «—» 12.5px #64748b; pencil 32×32 on every row but the signed-in user's own (Q324 a). Form: «— seçin —» +
six roles Sahib last (Q331 a, Q335 a), save gate (« Q » / «QA» without a role off, with Baxış on), «qamap», «@x.az»,
«a@», «ab@c» refused with the field error (Q332 a), « SAHIB@shoomla.az » / «yeni@shoomla.az» the generic taken text,
«zaur eliyev» / «ELÇİN ŞƏFA» the name error (AN-263), one POST on a double click (1280 and 390), invite toast and row
«dəvət gözləyir» (Q323 b), note max 500 (OA11), edit e-mail read-only, edit actions «Kilidi aç» + time / «Reset linki
göndər» / «Dəvəti yenidən göndər» with their toasts. Switch-off asks ««Tural Quliyev» deaktiv edilsin?», toast verbatim,
switch-on one click, double click one toast. Sign-in of a deactivated account (baxis@ after the switch-off): stays on
`/login`, red box «Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə saxlayın.» (OQ-7 a, Q429 a); a wrong password
for it «E-poçt və ya parol yanlışdır.». Kassa: Sahib row toast «Sahib həmişə icazəlidir — dəyişdirilmir.», no dialog;
user modal 880 wide (350 at 390) with a box per scope orchard (Tural 2, Rəşad «Quba Bağı» also under «Bütün bağlar»),
lead, user note, amber lock box #fffbeb / #fde68a radius 12; grant one click with toast verbatim, take-away confirm
«… pul vermə icazəsi alınsın?» (Q328 b), double click one PUT (1280 and 390); a deactivated person's grant «Deaktiv
şəxsə kassa icazəsi verilmir.», switch stays off; summary «Quba: verir, qəbul edir · Şamaxı: verir · dövr kilidi». Staff
kassa cell for the Sahib a button 12.5px / 600, the modal 880×343 one orchard + staff note, no lock box; muhasib /
menecer read it as text (Q327 a); phone staff card «verir» 28×32 opens a 350 modal. Lock delegate effect live: Leyla
(muhasib@) after the grant sees «Sizə həvalə edilib: kilidi yalnız irəli çəkə bilərsiniz …» in «Dövr kilidi», baxis@ the
read-only notice. «Bütün bağlar» (sahib): same 9 rows, primary, 8 switches (prototype B1-B2 same). 390: the users table
scrolls inside the card 360 / 826, page 390 / 390 (prototype 360 / 826, page 390 / 390). Other organisations: teskilat@
3 rows, bos@ / yeni@ 2 rows, own row badge, other Sahib rows switch + «Sahib — hər yerdə».

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| C-1 | bug | The footer still says «Rollar sabitdir (altı rol); …» (en «The roles are fixed (six roles)») on the same page that shows «Yeni rol» and the per-farm role editor. Q352 Tövsiyəm a (open-2026-11-23.md:2526-2545, left unanswered = accepted by the file's rule :10) and Q329 Tövsiyəm a (:2212-2230) replace it with «Rol icazələri hər bağda ayrıca seçilir; giriş nəzarətini backend icra edir.»; the file itself calls the built sentence «artıq səhvdir». | P:2719 (demo sentence, replaced under Q329 a) | `src/shared/i18n/locales/az.json:433`, en.json same key; `UsersView.tsx:224-226`; live `out/C-edges-app-1280-frame.txt` «N «Yeni rol» on the page: 1», «N footer: "Rollar sabitdir (altı rol) …"»; `out/C-users-app-390.txt` U footer |
| C-2 | bug | «Yeni istifadəçi» opens with «Bütün bağlar» ticked, so a role picked at the top silently covers every farm. Q354 Tövsiyəm b (open-2026-11-23.md:2569-2589, unanswered = accepted): nothing ticked, save only with at least one farm + role. The open file says «Built: yoxlanmayıb»; the MORNING_QUESTIONS copy (:1645-1652) still shows only «Default: a», so the two question files disagree. | P:16332 (prototype starts at «Bütün bağlar») | `UserFormDialog.tsx:53` `useState(row?.allFarms ?? true)`; live `out/C-edges-app-1280-form.txt` and `-390-form.txt` «F scope «Bütün bağlar» ticked on open: true»; `out/C-users-app-1280.txt` F create `input:checkbox=true` |
| C-3 | bug | No «Son giriş» column on the desktop users table. Q355 Tövsiyəm b (open-2026-11-23.md:2591-2610, unanswered = accepted): add it on desktop from `lastLoginAt` (3.02-users.md:39, :120), which the row already parses and drops. No inventory row covers the column (missing row). Same two-file mismatch as C-2 (MORNING_QUESTIONS.md:1654-1660 Default a). | P:2712-2717 (no column in the prototype) | `UsersView.tsx:115-126` (seven columns); `usersApi.ts:40`, `:57` («parsed and not shown»); live `out/C-edges-app-1280-frame.txt` «N columns: AD, ROL, BAĞ ƏHATƏSİ, STATUS, KASSA İCAZƏSİ, İŞÇİ QEYDİ, ƏMƏLİYYATLAR» |
| C-4 | bug | «Dövr kilidini idarə edir» for a deactivated user (Səbuhi Nəsirov) answers the generic «Xəta baş verdi. Yenidən cəhd edin.»: the mock refuses with 422 `3.2.5-inactive`, which the kassa switches of the same dialog translate to «Deaktiv şəxsə kassa icazəsi verilmir.» but the lock box does not; «yenidən cəhd edin» invites a retry that can never pass. | P:9612-9613 (prototype toggles for anyone, no refusal) | `UserKassaCell.tsx:35` `toast.error(t(errorMessageKey(error)))` vs `KassaPermissionDialog.tsx:78-85`; mock `src/mocks/handlers/users.ts` period-lock-delegate `3.2.5-inactive`; live `out/C-edges-app-1280-kassa.txt` and `-390-kassa.txt` «K Səbuhi lock toast: ["!","Xəta baş verdi. Yenidən cəhd edin."]» |
| C-5 | nit | Superseded row texts: I-13 says «generic 401» for a deactivated sign-in (now 403 `3.1-deactivated` with its own text, OQ-7 a / Q429 a, `mocks/handlers/auth.ts:38-40`, `LoginForm.tsx:27`); I-7 «rows in the backend order» and B-3 «no paging» (now newest first, every page, BW8d4 D4-1); I-9 / I-27 «six roles» and one role select (RE3-10 created roles, RE4-9 a «{farm} — rol» per picked farm, RE4-12 role on the header farm, «—» off scope, e.g. a new Şamaxı-only user on Quba); I-31 / I-30 omit the OA11 note write (Q519 b); «Not verified live» items 1-2 are now verified (sign-in box, delegate dialog). | — | inventory lines 158, 152, 188, 154, 172, 176, 406, 452-455; live `out/C-users-app-1280.txt` F row «— · Şamaxı Bağı», `out/C-edges-app-1280-signin.txt`, `out/C-delegate-app-1280.txt` |
| C-6 | nit | Accepted frame residuals, listed only: Escape and an outside click close the user form, the edit and the kassa modal (prototype keeps them open, F2 / A6); the form opens with focus on «Bağla» (prototype keeps it on the page button, F1b); kassa overlay z 60 and no card shadow (prototype z 65, `0 24px 70px rgba(15,23,42,.28)`); double clicks write once (owner request-button rule; prototype twice, F7 / S4 / A5); the deactivation asks first (owner rule). RC1 I-29 / OQ-18 / OQ-24. | P:4228, P:4413, live `out/C-proto-1280-userform.txt` F1b-F2, `-kassa.txt` A2b, A6 | `out/C-edges-app-1280-form.txt`, `-kassa.txt` «after Escape open: []», «after outside click open: []»; `out/C-kassa-app-1280.txt` M overlay «z 60», card shadow «none»; `out/C-users-app-1280.txt` «F focus: "Bağla"» |
| C-7 | nit | The edit's read-only e-mail field looks editable (white background, same border as the live fields); only typing shows it is locked (Q332 a makes it read-only; no visual cue). | P:16478 (prototype edits it) | `UserFormDialog.tsx:189`; live `out/C-edges-app-1280-form.txt` «F edit e-mail readonly: [true, "menecer@shoomla.az", "rgb(255, 255, 255)"]» |

Owner questions: none new. C-1 maps onto Q352 / Q329 (Tövsiyəm a), C-2 onto Q354 (Tövsiyəm b), C-3 onto Q355 (Tövsiyəm
b): each is already answered by the open file's rule, so they are findings, not questions. If the gate agent reads
the MORNING_QUESTIONS copies (Default a, no Tövsiyəm line) as the binding text instead, C-2 and C-3 drop to nits of
doc drift between the two question files; C-1 stays a bug either way (the sentence is false since RE3).

Not verified: the users-tab kassa modal's read failure state (`registry.kassa.errors.read`; no way to fail one GET
live); the request-button spinner while a POST / PUT is in flight (one request per double click was measured, the
spinner frame was not); the «Bütün bağlar» «qeydə bax» farm switch (the script's farm-button locator timed out after
the navigation, `out/C-edges-app-1280-allfarms.txt` ERROR; the 1280 Quba run lands on the staff detail); the staff
cell texts for baxis@ / teskilat@ (my `staff` part read 0 texts, likely a load wait; muhasib / menecer text-only from
`out/C-kassa-app-1280.txt`, code `StaffKassaCell.tsx:24-26`); a kassa change reaching a finance payer picker
(API test only); a signed-in user whose own e-mail changes (e-mail is read-only now, Q332 a); the prototype 390 table
scroll re-run (lock timeout; 2026-11-18 output cited).
