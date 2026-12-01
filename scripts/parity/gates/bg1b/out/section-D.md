## registry-roles-rs3b.md

Checked: prototype P:2721-2731, P:4145-4179, P:7858-7878, P:10090-10120, P:16331, P:16344, P:16591-16593 (code) and
live with owner data `agri-data-2026-11-03.json` at 1280 and 390 (Sahib `sahib@agroshefa.az`, Mühasib
`test@agroshefa.az`, Operator `kamran@agroshefa.az`; `out/D-proto-{1280,390}.txt`); app `/registry/users` at 1280 and
390 as sahib@ on Quba / Şamaxı / «Bütün bağlar» (`out/D-app-matrix-{1280,390}.txt`, `out/D-app-copy-1280.txt`), non-owners
menecer@, muhasib@, baxis@, aqronom@ and owners yeni@, sezon@, teskilat@, bos@ (`out/D-app-who-1280.txt`), effects as
operator@ after the Sahib's changes in the same page (`out/D-app-effects-1280.txt`, `out/D-app-effects2-1280.txt`,
`out/D-app-export-1280.txt`). Code `src/features/registry/components/RoleMatrixCard.tsx`, `RolePermissionsDialog.tsx`,
`src/shared/i18n/locales/az.json:489-540`. Scripts `scripts/parity/gates/bg1b/D-*.mjs`.
Result: fail

Holds (measured): card 984×644 at 1280 on both sides, radius 14, border #e2e8f0; head padding 15px 20px, title 15px / 600;
legend 11.5px #94a3b8 with the click clause dropped (Q334 a); «Yeni rol» 90×31, 12px / 600 #334155, radius 9, padding
7px 13px on both sides; th 11.5px / 600 #94a3b8 upper case, «Modul» padding 12px 20px, role th 12px 6px nowrap centred;
header row 41, body rows 45, row border #f1f5f9 1px; row label 13px / 500 #334155 padding 11px 20px; cells 15px / 700
padding 12px 0 centred, ✓ #16a34a / ◐ #d97706 / · #cbd5e1; tooltips «{role} · {module}: tam | baxır (yalnız oxu) |
görmür» (Operator label per RE1-D4); the 12 modules in prototype order; pencil 16×16 #64748b title «Rolun icazələrini
redaktə et», none on the Sahib column (P:10096); a cell click opens nothing and sends nothing (P:10094-10095); 390: the
table scrolls inside a 360 card (app 621 wide, prototype 520), no page overflow. Columns are the six app roles (Q335 a),
the prototype's custom roles absent by design. Non-owners: menecer@, muhasib@, baxis@ land on `/registry/customers`,
aqronom@ on `/orchards`; no card (Q322 a; the prototype shows the Mühasib a read-only card without pencils, P5). J-20
(module-less sign-in) is now reachable and built by RE4-14: refusal text verbatim (see RE). J-21: nav, landing, banner
follow the levels (see RE, E1).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| D-1 | nit | Superseded row text: J-9 and J-16 `coming-soon` (AN-268, Q333 a) and J-10 .. J-19 `deferred` (Dəq 5 a) are built by group RE (owner Q458 b); B-20 «Bütün bağlar: the same matrix» is now the note «Rol icazələrini dəyişmək üçün yuxarıda bağ seçin» (Q481 a); «Counts: 8 built, 2 coming-soon, 9 deferred» is stale. `docs/API_NEEDS.md:281` AN-268 still reads «Role editing, after MVP-1 (owner Dəq 5 a)». | P:2728, P:4145-4179 live P2-P4 | `out/D-app-matrix-1280.txt` A1 (pencils enabled), A7; inventory lines 220-234 |
| D-2 | nit | At 390 the «Modul» column is 128 wide (prototype 177), so «Bağlar & Torpaq» wraps: row 2 is 55 high (prototype 45). Cause: six wider role columns with pencils (table 621 vs 520). | `out/D-proto-390.txt` P1 rowH [45,45], th0 177 | `out/D-app-matrix-390.txt` A1 rowH [45,55], th0 128 |
| D-3 | nit | Upper-case labels «SAHİB», «MÜHASİB» (az locale upper case of i) vs prototype «SAHIB», «MÜHASIB»; already listed in the RS3b build «Differences left». | P1 th | A1 th |

Owner questions: none new. The prototype accepts a role named «Menecer» (not in `roleNamesAll`, P:7858; live P4 toast
«Yadda saxlanıldı»), the app refuses it as a duplicate of its system role Menecer: consistent with Q335 a (Menecer is a
column), no question.

Not verified: the sign-in refusal toast on the prototype side (as the inventory says); the 390 run of the Şamaxı /
«Bütün bağlar» part of `D-app-matrix.mjs` (the farm switch timed out at 390 after A5; checked at 1280 only).

## registry-role-editor-re.md

Checked: same prototype runs (modal P2, delete P3, form P4) plus the builder's `scripts/parity/s3-re/out/re-proto-1280-effect.txt`
E2-E5 for the effect parity; app RE1 (`out/D-app-matrix-{1280,390}.txt`), RE2 (same, A4), RE3 (`out/D-app-newrole-{1280,390}.txt`),
RE4 (`out/D-app-copy-1280.txt`), RE5 (`out/D-app-effects-1280.txt`, `out/D-app-effects2-1280.txt`, `out/D-app-export-1280.txt`,
`out/D-app-who-1280.txt`); answers Q458 b (`docs/questions/backend-w9.md`), Q481-Q492, Q575-Q580, Q352, Q588, Q589
(`MORNING_QUESTIONS.md`, `docs/questions/open-2026-11-23.md`); AN-12, AN-267, AN-268, AN-271, AN-308 .. AN-314 exist in
`docs/API_NEEDS.md:25`, `:280-284`, `:316-322`.
Result: fail

Holds (measured): RE1 modal 880 wide at 1280 (200,63) and 350 at 390, overlay rgba(15,23,42,.5), title «Rol icazələri —
Operator» 17px / 700, farm «Quba Bağı» under it (RE1-D1), note verbatim 12px #64748b line-height 18px; 12 rows with the
Operator levels equal to the prototype/owner screenshot (Sahə işləri Tam, Materiallar Baxır, Suvarma Tam, rest Görmür);
segment border #e2e8f0 radius 9 170×30, buttons 67/53/48×28 11.5px / 700 padding 7px 12px, filled #64748b / white
others #64748b, equal on both sides at both widths; hover leaves colours unchanged on both sides; same level → no request;
one PUT per pick with `{farmId, level, updatedAt}`; double click → one PUT; two rows clicked in one tick → one PUT; at 390
all 36 segment buttons disabled, `aria-busy` and a spinner on the clicked one 40 ms after the click (at 1280 the answer
came before 40 ms); Space on a segment picks; Escape and an outside click keep the modal (prototype the same, P2); ×
closes; toast «Yadda saxlanıldı»; cell then «◐ Operator · Texnika: baxır (yalnız oxu)»; Şamaxı keeps its own «·»
(RE4-1); «Bütün bağlar»: note, no table, «Yeni rol» and «Başqa bağdan köçür» disabled (Q481 a). RE2: 11 toggle rows
796×48 / 286×48, padding 8px 12px, border #e2e8f0, radius 10, 13px / 600, switch 40×22 #cbd5e1; Operator defaults
(day rate off, cancel on, PHI off, money off, lock off locked); double click on a switch → one PUT; Sahə işləri → Baxır
sends one PUT and locks the three Sahə işləri switches off, back to Tam unlocks them off (RE2-9 / RE2-10, Q484 a);
Reyestr salary / delete not locked below Tam (Q575 c). RE3: form 420×238 / 350×218 (C-4 note left out, Q576),
input max 120, 130 typed → 120, placeholder «məs. Mühasib», focus in the field (RE3-D6); «» / «a» / « » / « a » disabled
grey, «ab» enabled green #16a34a after the transition; «aqronom», «SAHIB», «Operator-(briqadir)», «Operator (briqadir)»,
«mühasib», «Menecer», «baxis», «MENECER » refused under the field ««{name}» adlı rol artıq var.», form open (RE3-D2; the
backend answers 422 `3.10.5-unique` per FX3a); Escape / outside keep the form (prototype the same); « QA D Rol » double
click → one POST with the trimmed name, toast, new last column of 12 «·», user form option before «Sahib»; new role
modal all Görmür, write toggles locked; «Rolu sil» 93×33 12.5px / 600 #dc2626 border #fecaca radius 9 padding 8px 14px
(equal to P3); ConfirmDialog «««QA D Rol» rolu silinsin?» (RE3-D3); İmtina back; given to Nigar → note «Bu rolda 1
istifadəçi var — …» 11.5px #94a3b8 and no «Rolu sil»; moved back → «Rolu sil»; «Bəli, sil» double click → one DELETE,
toast «QA D Rol rolu silindi», column and user-form option gone; system roles (Baxış, Mühasib, Menecer) neither delete nor
note (Q485 c). RE4: copy dialog «Hansı bağdan? *», «Köçür» disabled grey until a pick then #dc2626, text names both farms;
double click → one `POST /v1/roles/copy {"sourceFarmId":"f2","farmId":"f1"}`, toast, Quba Operator · Texnika ✓; user
form: unticking «Bütün bağlar» shows «{farm} — rol» per ticked farm, «Sahib» on a farm ticks «Bütün bağlar» back (RE4-10).
RE5 (operator@ after Operator · Texnika Tam, Sahə işləri Baxır, Maliyyə Baxır on Quba): landing `/field-work` (= E2b),
nav «Sahə işləri, Materiallar & Anbar, Maliyyə, Suvarma & Göllər, Texnika» (= E2), Sahə işləri banner verbatim and no
plan / complete button (= E3), Texnika reachable, `/registry` and `/audit` redirect to `/field-work` (RE5-4); money
toggle on → Materiallar shows amounts (5 «₼» lines, 0 before) (RE5-8); all modules Görmür → sign-in refused with
«««Operator» roluna hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.» (RE4-14, toast per RE4-D6).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| D-4 | bug | A level the Sahib grants does not open the module's screen: after Operator · Maliyyə → «Baxır» on Quba, operator@ opens Maliyyə and gets «Bu əməliyyat üçün icazəniz yoxdur.» with «Yenidən cəhd et»; the reads the screen needs answer 403 (`GET /v1/seasons`, `/v1/fin-categories`, `/v1/parties`). The prototype opens Maliyyə with the read-only banner and «İxrac» (E4); RE5-2 / RE5-3 and Q579 a (a raised level gives the role the reads / writes of that level). The builder's RE5 run had no 4xx (`scripts/parity/s3-bw/out/re5-app-1280.txt:86`), so this came with a later slice (the guards take a role list and no `module` option). | P:8586, P:7871; `scripts/parity/s3-re/out/re-proto-1280-effect.txt:6` E4 | `out/D-app-effects2-1280.txt` F1 (errors, bad403); `out/D-app-effects-1280.txt` E1 Maliyyə `writes:["Yenidən cəhd et"]`; `src/mocks/handlers/plantings.ts:1215`, `src/mocks/handlers/finCategories.ts:165` (`guard(request, READERS)` without `module`) |
| D-5 | bug | «Pul məbləğlərini görür» off does not keep the money files away: the finance «İxrac» drawer offers «Maliyyə qeydləri», «Maya dəyəri cədvəli», «Maya izahatı», «Audit jurnalı» to the Operator with Maliyyə «Baxır» and money off; «İxrac et» then fails «Fayl hazırlanmadı — yenidən cəhd edin.» (403 `/v1/exports/preview`, `/v1/exports`). `FinanceView` passes `seesMoney` as a constant `true`. Against RE5-7, Müzakirə 1f (no finance export without money, R-63), Q488 a «Built: … pul faylları ixracı yalnız bu düymə açıq olanda». The finance page itself also shows amounts (19 «₼» lines) to that role with money off, which Q488 a's built text does not cover (not decided whether the finance screen follows the toggle). | P:14231 (`_exM`: a role without money gets no finance / maya / audit CSV) | `src/features/finance/components/FinanceView.tsx:281`; `out/D-app-export-1280.txt` X1; `out/D-app-effects-1280.txt` E1 Maliyyə money 19 |
| D-6 | bug | The users card footer still says «Rollar sabitdir (altı rol); giriş nəzarətini backend icra edir.» under a working role editor with created roles. Q352's revised default a (2026-11-19, after Q458 b) changes it to «Rol icazələri hər bağda ayrıca seçilir; giriş nəzarətini backend icra edir.»; the question file itself says «Bu alt qeyd artıq səhvdir». (Text of the RS3a users card; listed here because RE made it false.) | P:2719 (prototype footer) | `src/shared/i18n/locales/az.json:432`, `en.json:433`, `UsersView.tsx:225`; live `out/D-app-who-1280.txt` W2 footer; `docs/questions/open-2026-11-23.md:2525-2545` |
| D-7 | risk | Owners whose scope is not every farm (yeni@ «Test Bağı», sezon@ Sezon / Böyük Bağ) see «Yeni rol», «Başqa bağdan köçür» (sezon@) and pencils enabled; a level pick saves, but «Yeni rol» is refused 403 with «Rolları yalnız bütün bağları əhatə edən Sahib dəyişə bilər.» and the form stays. The control is shown to a caller who can never use it (same pattern as BG1a G-3), and the refusal text contradicts the level pick that just saved. Copy / delete for these owners not run. | n-a (no farm scope in the prototype) | `out/D-app-who-1280.txt` W2 yeni@ / sezon@; `RoleMatrixCard.tsx:142-167` (enabled whenever a farm is picked) |
| D-8 | risk | The four «Silə bilər» toggles under Bağlar & Torpaq, Əkmələr, Materiallar and Maliyyə are shown and writable but change nothing (RE5-D3). Q580 default a («növbəti dilimdə hər modulun silmələrinə bağlansın», «düymə görünür, Sahib onun işlədiyini gözləyir») is «Built: hələ yox» with no planned slice named. | n-a (no toggles in the prototype, P:4153-4159) | `out/D-app-matrix-1280.txt` A2 switches; `MORNING_QUESTIONS.md` Q580 |
| D-9 | nit | Superseded / stale inventory text after FX3a (`bb4cf8e`, 2026-11-30): RE3 built says `GET /v1/custom-roles` and 409 `DUPLICATE` (now created roles come from `GET /v1/roles` and a taken name is 422 `3.10.5-unique`, live N4); the create body now carries `baseRole: VIEWER` (Q588 a); `docs/API_NEEDS.md:318` AN-310 keeps the old shape; «Not verified live: Everything on the app side (nothing built)» (line 759) is stale. | — | `out/D-app-newrole-1280.txt` N4 / N6; `git show --stat bb4cf8e` |
| D-10 | nit | After × the focus goes to `BODY`, not back to the column pencil that opened the role modal (keyboard users lose their place; RE1-16 covers focus on open only). | prototype leaves focus on the page (no move) | `out/D-app-matrix-1280.txt` A5 «focus after close: BODY» |
| D-11 | nit | operator@ on Materiallar & Anbar (default Baxır) gets a silent 403 on `GET /v1/materials/catalog?farmId=f1` at every visit, also before any role change (console error, screen fine). | — | `out/D-app-effects2-1280.txt` F0 / F1 bad403 |
| D-12 | nit | Role modal overlay z-index 60 vs prototype 80 (shared modal frame), and the modal is 774 high (86vh cap, toggle rows) vs 673 (RE2-D2 accepted). | P2 z 80, 880×673 | A2 `z=60`, 880×774 |

Owner questions: none new. Mapped: the 60-character name limit and system-name check of the real backend are Q589
(default a, «Built: hələ yox»; the form still keeps 120, `NewRoleDialog.tsx:9`) — open, not asked again; the four
non-Reyestr delete toggles are Q580 (D-8); the money of the finance screen itself for a role with Maliyyə ≥ Baxır and the
toggle off falls under Q488 a (D-5 second sentence) — the builder should say which screens follow the toggle rather than
ask again.

Not verified: RE1-9 (409 stale from another session), RE1-8 / RE2-8 / RE3-8 / RE4-7 failure paths (no way to force a
500 in the mock from the page); RE4-8 (a newly created farm's seeded matrix); RE4-12 «Rol» column per farm and RE4-15
per-farm sign-in (builder's run only); RE5-10 .. RE5-15 toggle effects (day rate, cancel, PHI, salary, lock forward,
Reyestr delete) live; RE5-17 re-read on window focus; copy / delete as yeni@ / sezon@; the 390 widths of RE4 (copy,
user form) and RE5.
