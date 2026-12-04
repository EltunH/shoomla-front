# Gate: TX - Texnika `/machinery` with Yanacaq (group gate, round 1)

Date: 2026-12-04
Checked: one fresh checker on `scripts/parity/gates/tx/BRIEF.md`, 16:55 - 17:10 AST (wall time about 15 min); script
`scripts/parity/gates/tx/r1-gate.mjs` (parts `mock-roles`, `mock-flows`, `term`, `regress`, `backend`), outputs
`scripts/parity/gates/tx/out/r1-*.txt`. Inventories `docs/inventory/drafts/tx1-machinery-shell.md` (TX1-1 .. TX1-55),
`tx2-machinery-card.md` (TX2-1 .. TX2-49), `tx3-machinery-history.md` (TX3-1 .. TX3-30), `tx4-machinery-form.md` (TX4-1 ..
TX4-41), `tx5-machinery-service-delete.md` (TX5-1 .. TX5-34), `tx6-fuel-layout.md` (TX6-1 .. TX6-53),
`tx7-fuel-tank-purchase.md` (TX7-1 .. TX7-47), `tx8-fuel-issue-count-return.md` (TX8-1 .. TX8-52); questions
`docs/questions/tx.md` Q704 .. Q706 and its decisions list. Commits TX1 `36324745` .. TX8 `bd0effcf`. App mock 5173 at 1280
and 390 as `sahib@`, `menecer@`, `muhasib@`, `baxis@`, `aqronom@`, `operator@`, `yeni@`, `sezon@`, `sezonbaxis@`,
`teskilat@`, «Bütün bağlar» as `sahib@`, `menecer@`, `muhasib@`, `teskilat@` (`r1-mock-roles-1280.txt`, `-390.txt`); card,
service, delete, add form, fuel detail, issue, count, return and purchase dialogs as `sahib@` (`r1-mock-flows-1280.txt`,
`-390.txt`, closed with «İmtina» / «Bağla», nothing saved); the orchard term on «Sezon Bağı» and «Böyük Bağ» as `sezon@`
(`r1-term-1280.txt`); the Materiallar mirror (`sahib@`, `operator@`) and «Xərc yaz» → expense drawer (`r1-regress-1280.txt`).
Real backend 5180 / API 5000: one `sahib@shoomla.az` login, 1280 then 390 in the same session, in-app navigation only, no
write (`r1-backend.txt`). Prototype source read: P:11368 (kvartal picker sort). Code read: `src/features/machinery/`
(permissions, mutations, dialogs named below), `SearchSelect.tsx`, `ConfirmDialog.tsx`, `MachineMirror.tsx` and
`ExpenseDrawer.tsx` TX diffs, `src/mocks/fuel.ts:76-130` against backend `machinery/utils/fuel-value.helper.ts`,
`services/fuel-ledger.service.ts`, `auth/models/rbac/rbac-matrix.ts` MANAGER block. Tests run: `npx vitest run src/test/tx1
.. tx8` 13 files / 172 passed (`r1-vitest.txt`); `npm run i18n:check` ok, 5417 keys (`r1-i18n.txt`); `scripts/check-rtl.mjs`
ok (`r1-rtl.txt`). Builder outputs read: `scripts/parity/tx/out/tx8-full-vitest.txt` (314 files / 4919 passed),
`tx-e2e.txt` (42 passed), `tx8-bundle.txt`, `tx6-red.txt`.
Result: pass (round 2; round 1 was fail with G-1 and G-2, see «Round 2»)

Overall: 2 bug, 0 risk, 5 nit, 0 q.

## Findings

| id  | severity | inventory row                                         | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | evidence                                                                                                                                                                                                                   |
| --- | -------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug      | TX8-11, TX8-12, TX8-20 (field error), TX6-36 (footer) | The issue dialog's fixed texts say «Kvartal» literally on every orchard: the picker label «Kvartal — seçilsə maya bu kvartala düşür, seçilməsə bağ üzrə bölünür», the placeholder «kvartal axtar…», the work-link box «Kvartal: {parcel} — … maya bu kvartala düşür.», the 422 text «Kvartal bu bağın aktiv kvartalı olmalıdır.» and the fuel footer «(kvartal seçilibsə ora)». On «Böyük Bağ» (term «parsel») the same picker lists «Alma bağı · 1-ci parsel …» under the label «Kvartal — …», so one dialog uses two terms. The owner decided the orchard's own term in texts (Q132 b, Q128), and the same group already follows it in the fuel detail (`FuelMoveDetail.tsx:105` `useTerm(move.farmId).level2`) and the card (`MachineCard.tsx:558`). The builder's note «like the prototype» does not overrule an owner answer. Fix: the term variables (`termVars` / `useTerm(farmId).level2`) in these keys, az and en, with a red / green test on a «parsel» orchard. | `r1-term-1280.txt` «T /Böyük Bağ/ issue object» labels vs «kvartal options» «Alma bağı · 1-ci parsel»; `az.json:6153`, `:6200-6202`, `:6219`; `FuelIssueDialog.tsx:192`, `:202`; `tx8-fuel-issue-count-return.md:235-237`. |
| G-2 | bug      | TX8-12                                                | The kvartal picker sorts its labels as plain text (`localeCompare(b.label, 'az')`), so an orchard with 10+ kvartals lists «1-ci, 10-cu, 11-ci, 12-ci …, 2-ci». The prototype sorts with `{numeric:true}` and its comment names it an owner tour fix («27.08 tur-2 #3: bağ→kvartal № sırası»). Live on «Böyük Bağ» (43 parsels) the first four options are «1-ci, 10-cu, 11-ci, 12-ci parsel». Fix: `localeCompare(…, 'az', { numeric: true })` with a test.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | P:11368 `.sort((a,b)=>a.label.localeCompare(b.label,'az',{numeric:true}))`; `FuelIssueDialog.tsx:111`; `r1-term-1280.txt` «T /Böyük Bağ/ kvartal options».                                                                 |
| G-3 | nit      | TX4-5, TX7-38, TX8-21 (shared `SearchSelect`)         | Forward Tab from a picker with an add row leaves the field order: from «Sürücü» (the last field of the add form) Tab goes to the dialog card, then wraps to the class chips, so «İmtina» / «Əlavə et» are not reached forward (Shift+Tab still reaches them). Cause: the list opens on focus (`SearchSelect.tsx:148-151`), the add row is a focusable button (`:239-249`) and the input's blur closes the list (`:163`), unmounting the row that takes the Tab. `SearchSelect.tsx` is not in the TX diff, so TX did not make the component worse; it adds three more forms that use it (machine add «Sürücü», purchase pickers, issue «Kənar şəxs»). A shared fix (`tabIndex={-1}` on the add row or keeping the list for the Tab) belongs to its own slice.                                                                                                                                                                                                                | `r1-mock-flows-1280.txt` / `-390.txt` «M add walk from Sürücü»: `DIV                                                                                                                                                       | Yeni özügedən texnika`, `BUTTON | Özügedən`, `BUTTON | Aqreqat`. |
| G-4 | nit      | TX1-25 / TX1-35, TX2-5, TX4-2, TX5-27, TX8-37, TX8-51 | Recorded size differences stay: delete confirm 380×290 at 1280 and 350×270 at 390 (prototype 380×211 / 350×191) from the reason field Q547 a needs; return 880×270 at 1280 (prototype 880×337, three fields on one row); at 390 issue 350×762 mock / 350×676 real (prototype 350×627), count 350×577 (437), return 350×407 (355), the app's one column with labels above; add form 880×595 (589); KPI tile 100 / 86 px (104) and list row / empty box 4 px off (builder measurements, not re-measured). Widths match everywhere; no overflow (docW 1280 / 390 in every run).                                                                                                                                                                                                                                                                                                                                                                                                | `r1-mock-flows-1280.txt`, `-390.txt` «M delete», «F return», «F issue», «F count open»; `r1-backend.txt` «B 390 Verilmə / Sayım / Qayıdış yaz»; `tx2-machinery-card.md:199-201`; `tx1-machinery-shell.md:238-239`.         |
| G-5 | nit      | TX6 tests, TX7 T6, TX8 T11, TX5 T7                    | Red-first order not met in places. TX6 UI tests were written after the code; read: they render the route and fail on UI assertions without the TX6 code (`tx6-red.txt`: 11 / 11 failed, e.g. «Unable to find role="heading" and name "Əsas çən"»), so they are sound tests. TX7 T6, TX8 T11 and the three TX5 T7 rows passed before their slice because TX2 / TX6 had already built the button gating; the roles are covered by TX6 T8 and TX2 T7 and measured live in this round for every role (see Holds).                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `tx6-red.txt`; `tx8-fuel-issue-count-return.md:213-215`; `tx5-machinery-service-delete.md:158-159`; `r1-mock-roles-*.txt`.                                                                                                 |
| G-6 | nit      | TX1-14 (Materiallar mirror link)                      | For the Operator the mirror rows still end in «Reyestrdə bax» linking to `/machinery`, which the Operator may not open (typed `/machinery` → `/field-work` with «Bu modul rolunuza açıq deyil.»). The link predates TX (`MachineMirror.tsx:61-63`) and the prototype's view guard does the same (P:8591-8593), so it is parity, but a dead end; `readsMachines` (`permissions.ts:9-10`) could hide the chevron and link for a role without the read. Q706 a itself holds (row «Traktor · Quba Bağı», no model).                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `r1-regress-1280.txt` «R operator mirror», «R operator machinery reads» (`/machines/options` only); `r1-mock-roles-1280.txt` «operator typed /machinery».                                                                  |
| G-7 | nit      | TX4-37 (bundle)                                       | The finance chunk is at 244.4 of its 245 KB limit: `ExpenseDrawer.tsx` imports `MachineFormDialog` statically for «+ Yeni texnika əlavə et…», so the next change to finance or the machine form will break `bundle:check`. A lazy import of the dialog (as `MachineCard.tsx:34-38` does for its dialogs) would free it. The fuel code itself is out of the finance chunk (holds).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `scripts/parity/tx/out/tx8-bundle.txt` «largest finance-… 244.4/245 KB»; `ExpenseDrawer.tsx` TX diff (`import { MachineFormDialog, machineryPermissions } from '@/features/machinery'`).                                   |

## Holds (measured)

- Roles, mock 5173 at 1280 and 390 (`r1-mock-roles-1280.txt`, `-390.txt`): Sahib on Quba: chips «Özügedən · 2», «Aqreqat ·
  1», «Yanacaq», «Özügedən əlavə et», card «Baxım yaz, Redaktə, Xərc yaz, Texnikanı sil», fuel «Alış (mədaxil), Verilmə,
  Sayım, Çən», tank pencil + ×, «Qayıdış yaz», 13 journal rows. Menecer: card «Baxım yaz, Redaktə» (no «Xərc yaz»: backend
  MANAGER FINANCE READ_ONLY, `rbac-matrix.ts:237`; no delete), fuel actions, pencil, no ×. Mühasib: banner, card «Xərc yaz»
  only, no fuel write. Baxış, `sezonbaxis@`: banner, no write anywhere. Aqronom → `/orchards`, Operator → `/field-work`, both
  with «Bu modul rolunuza açıq deyil.» and no `/v1/machines` or fuel read. `yeni@`: «Özügedən · 0», «+ Özügedən əlavə et»,
  fuel «+ Çən yarat», no debts / journal read. `sezon@` / `teskilat@` on Sezon Bağı: full writes. No write request in any role
  run.
- «Bütün bağlar» live (was test-only in TX6): `teskilat@` reads f4 and f5 (`Özügedən · 3`, `Aqreqat · 2`, rows Kamaz 5511,
  QA-Traktor, Belarus MTZ-1221, fuel journal 3 rows), no add button, no card button, no fuel action / pencil / × / «Qayıdış
  yaz», the notice «Bütün bağlar seçilib — … yalnız baxış …»; the same for `sahib@` and `menecer@` (f1 + f2); `muhasib@` keeps
  only the read-only banner there (same rule as AG round 2). OQ-2 c holds at 1280 and 390.
- TX5 delete through `Modal`, not `ConfirmDialog`: judged acceptable. It is a separate confirm step (not one click) with the
  danger button off until a 3+ reason, busy + in-flight guard, toast from `mutateAsync` (`MachineDeleteDialog.tsx:36-51`,
  `:67-75`), Escape keeps it (live «M delete after Escape: true»), focus on the reason. `ConfirmDialog` always adds an icon
  tile, which the prototype's «Texnikanı sil?» lacks (TX5-27), and the reason-field precedent of Q547 a (`TaraView.tsx:271`)
  uses `Modal` the same way.
- TX5 counter prefill: «3206,5» is right for its data: it equals the mock card's own served counter «3 206,5 saat» (base +
  6,5 h of mock work rows); the prototype's 3208.5 comes from the owner export's 8,5 h. The comma is the app's input format
  (`fromScaled`, `field-work/format.ts:100`), and `isDecimal` accepts «,» and «.» (`field-work/schemas.ts:921`). Service card
  880×403 / 350×415 (= prototype), focus on «Tarix».
- TX6 detail: focus lands on «Bağla» now (1280, 390, mock and real); Escape closes it, an outside click keeps it (as
  planned, TX6-42); purchase detail «Pul sənədi YN-013 — nisyə …», «Yazan Elçin Şəfa · …» on the mock, time only on the real
  backend (AN-374).
- TX6 FIFO mock vs backend: the mock's take value is the backend formula (`proportionalValue` / `takeValue`, `mocks/fuel.ts:76-83`
  = `fuel-value.helper.ts`), batches ordered by business day, written, id with `CONFIRMED` only (`mocks/fuel.ts:89-112`), the
  split oldest first (`:116-130` as `allocateFifo`). e2e `fieldWork.spec.ts` changed only the YN number (YN-002 → YN-014), the
  FIFO value 22 ₼ is unchanged; 42 passed.
- TX7: the fuel code is lazy and out of the finance chunk (`MachineryView.tsx:16`; built `FuelTab-*.js` holds every
  `fuel-moves` path, the finance chunk none). Purchase 880×550 / 350×565 (prototype 880×548 / 350×563), «CƏM 0 ₼», kassa line;
  on the real backend the preview is 404 (AN-375) and the dialog still opens. Tank form / delete rules rest on T1 .. T5 and
  the builder's live run.
- TX8: issue machine list is self-propelled only («Belarus MTZ-82», «MTZ-80»; no aqreqat); work link list «Sİ-014 ·
  Dərmanlama · 27.10.2026 …»; count «-1» → «Mənfi ola bilməz.», save off; fact ≠ expected → «Səbəb / qeyd *» and save off
  without a reason; empty fact off; return title «Kənardan qayıdış — Aaf Meyvə MMC», «kənarda: 40 L», litres default the
  debt; journal kvartal labels carry the product («Alma bağı · 1-ci kvartal»). The return limit `≤ openMilli` (30.004 of 30 L
  refused) agrees with the backend 409 R-48: kept. Q705 a: quick add as `CUSTOMER` (`FuelIssueDialog.tsx:120`, T4 asserts
  `type: 'CUSTOMER'`; az «+ «{{name}}» — yeni müştəri kimi əlavə et»); the Menecer may create parties (backend Registry
  READ_WRITE). Return 423 goes through `useWriteErrorText` (`FuelReturnDialog.tsx:32`, `:67`). Real backend card «Xərclər»
  «Yanacaq 12,65 ₼ · 11 L» with no work hours: a direct issue counts.
- Mutations: every machinery / fuel `onSettled` invalidates without `await` except the machine-type create, whose refetch the
  form needs to select the new type (`useMachineryMutations.ts:35-36`); success toasts come from `mutateAsync(...).then` in
  all dialogs (grep of `src/features/machinery/components`); the one per-call `onSuccess` in `ExpenseDrawer.tsx:482` predates
  TX.
- Q704 a / Q706 a: built on the Default (blank «Cavab:» = Default; Tövsiyəm = Default = Built). Q706: Operator mirror
  «Traktor · Quba Bağı», reads only `/machines/options`.
- Other readers of the changed mocks / helpers: Materiallar mirror (Sahib «Traktor · Trl-45 · Quba Bağı», aqreqat
  «Çiləyici · Quba Bağı»), «Xərc yaz» → `/finance?tab=opex`, drawer «Yeni məsrəf» with «Belarus MTZ-82 (Quba Bağı)» picked
  and «+ Yeni texnika əlavə et…» offered; mock alerts read tanks from the new fuel store (`mocks/alerts.ts` diff). Builder's
  full vitest after the last shared-mock change: 314 files / 4919 passed.
- Real backend (`r1-backend.txt`, 1280 then 390): list «TX0 MTZ-82», card tabs Xərclər («Cəmi —», AN-371), Dəyər (19 875 ₼
  accumulated, half-year convention), Baxım (one row), İş tarixçəsi «—» (AN-372 route 404); fuel tank card, kənar row «DS3
  Təchizatçı 2,50 L», 9 journal rows, detail, all four dialogs open and close; docW 1280 / 390; no contract or Zod error.
  Writes: only `POST /v1/auth/login` and `/auth/refresh`. The 422 `POST /v1/auth/refresh` and 422 `GET /v1/balances/summary`
  come right after the login, before `/machinery` is opened («B bad after login»): app-wide, not TX. The 404s are the two
  mock-only routes (`/machines/{id}/work-entries`, `/fuel-moves/purchases/preview`), both filed (AN-372, AN-375).
- `npm run i18n:check` ok (5417 keys); RTL guard ok; the 172 TX tests pass.

## Not verified

- Step 1 completeness against the live prototype: this round read only P:11368; the other rows rest on the builders'
  prototype outputs (`scripts/parity/tx/out/tx*-proto-*.txt`).
- Q704 «traktor: …» on the phone row live (test tx3 T6 only); the amber «Növbəti baxım» band and the ≥ 20 h «Xərc / saat»
  sub live; the empty-driver hint live (`yeni@` was not opened in the add form); «+ daha n partiya» live.
- The kənar quick-add row live (the script reached the input «məs. Qonşu Rasim» but read options only, not the add button;
  T4 covers it).
- 423 R-52 / 409 / 422 answers of every fuel write live (unit tests only); any real-backend write (none allowed).
- «Bütün bağlar» kənar debts grouped by orchard (no debt in f4 / f5).
- en texts live; wiki / doc «matches» claims of the group (not audited this round).

Checker note: one shell command contained `node -e 0` (a no-op appended to a grep line); it ran nothing, but the brief
forbids `node -e`. No other rule of the brief was broken: no repo file edited except this report, no server started or
stopped, one real-backend login.

## Round 2

Date: 2026-12-04, 17:38 - 17:50 AST (wall time about 12 min). Scope: the round 1 fixes `0814db92` (budget `71c6f473`)
for G-1, G-2, G-4, G-7 and the controls that read the changed code. Builder evidence read:
`docs/inventory/drafts/txf-fixes.md`, `scripts/parity/tx/out/txf-red.txt` (5 / 5 red), `txf-red-g2.txt`,
`txf-red-fromentry.txt`, `txf-return-proto-1280.txt`, `txf-bundle-check.txt`, `txf-full-vitest.txt` (315 files / 4924
passed), `txf-lint.txt`, `txf-typecheck.txt`. Code read: the `src/` diff of `0814db92` (`FuelIssueDialog.tsx`,
`FuelTab.tsx`, `FuelReturnDialog.tsx`, `MachineCard.tsx` comment, `machinery/index.ts`, `router.tsx`, `ExpenseDrawer.tsx`,
`MachineryPage.tsx` removed, az / en), `farm-scope/hooks/useTerm.ts:17-48` (`termVars`), `router.tsx:14-33`
(`moduleRoute`), `features/alerts/index.ts` (the loader pattern), `finance/damageRows.ts:6`, `:44`, `:84-85`, owner
Q137 a (`docs/questions/followups-f1.md:113`). Readers of the machinery index (grep `features/machinery`): `router.tsx:98`,
`ExpenseDrawer.tsx:13`, `damageRows.ts:6`, `MachineMirror.tsx:6`; no other reference to `MachineryPage`,
`MachineryView` or `MachineFormDialog` outside the feature. Script `scripts/parity/gates/tx/r2-gate.mjs` (parts `term`,
`worklink`, `return`, `regress`, `writeoffs`, `backend`), outputs `scripts/parity/gates/tx/out/r2-*.txt`. Tests:
`npx vitest run` txfTermSort, tx1, tx4, tx5, tx6, tx7, tx8, bg4GateFixes: 8 files / 135 passed (`r2-vitest.txt`);
`npm run build` ok (`r2-build.txt`), `npm run bundle:check` ok (`r2-bundle-check.txt`); `npm run lint` exit 0
(`r2-lint.txt`); `npm run i18n:check` ok, 5417 keys (`r2-i18n.txt`). The uncommitted `src/` entries in `git status` are
line endings only (`git diff --stat` shows content changes in `docs/process/PARITY_GATE.md` and `progress.md` alone), so
the build and the live runs are the committed code.
Result: pass

Overall round 2: pass - 0 bug, 0 risk, 0 nit, 0 q. G-1, G-2, G-4 and G-7 hold; no new finding. Round 1 nits G-3
(shared `SearchSelect`, its own slice), G-5 and G-6 stay as recorded (not in this fix set).

### Holds (measured, round 2)

- G-1 on the mock, `sezon@`, 1280 and 390 (`r2-term-1280.txt`, `-390.txt`): «Böyük Bağ» (term «Parsel») footer «… maya
  hovuzuna düşür (parsel seçilibsə ora). …»; the issue dialog, both the Texnika and the Digər obyekt target, label «Parsel
  — seçilsə maya bu parsel üzrə düşür, seçilməsə bağ üzrə bölünür», placeholder «parsel axtar… (boş = ümumi bağ xərci)»,
  no «kvartal» word anywhere in the dialog. «Sezon Bağı» (no custom term) the base «Kvartal — … bu kvartal üzrə düşür …»,
  «kvartal axtar…», footer «(kvartal seçilibsə ora)». `teskilat@` «Bütün bağlar» footer in the base term «kvartal» (owner
  Q137 a: the base term under «Bütün bağlar», as `ParcelPlantingList.tsx`), no «Verilmə»; switched to «Böyük Bağ» the
  footer reads «parsel». docW 1280 / 390; no write in these runs.
- G-1 work-link box, reached live this round (round 1 / the builder had it by test only): `sahib@` on «Şamaxı Bağı» (f2,
  term «Parsel», the seed's PENDING Sİ-013 with «Belarus MTZ-892»); f2 has no tank in the seed, so one mock tank was
  created in-page with «+ Çən yarat» → «Yarat» (`201 POST /v1/fuel-tanks`, in-memory MSW, gone with the context).
  «Verilmə» → link «Sİ-013 · Budama · 27.10.2026» → box «Parsel: Üzüm bağı · 1-ci parsel — iş qeydindən avtomatik
  götürülür, maya bu parsel üzrə düşür.», and the parcel picker leaves the dialog (as TX8-11); 1280 880×539, 390 350×753
  (`r2-worklink-1280.txt`, `-390.txt`).
- G-1 az grammar: «bu parsel üzrə düşür», «Seçilən parsel bu bağda aktiv olmalıdır.», «parsel axtar…», «(parsel seçilibsə
  ora)» read correctly with no case ending after the term (owner Q128 suffix-free rule; `termVars` lower-cases `term`
  with the `az` locale, `useTerm.ts:44`). en twins carry the same variables: base en term «Quarter» (`en.json:1561`)
  gives «Quarter — if chosen …», «search a quarter…», «… goes to this quarter.», «The chosen quarter must be active in
  this orchard.» (the old en said «block», which was not the en base term). Only these five keys changed; a grep of the
  az `machinery` block (lines 5813-6253) finds no other «kvartal» text, of en no other «block» text in it.
- G-1 422 text «Seçilən parsel bu bağda aktiv olmalıdır.»: by test (txfTermSort, red in `txf-red.txt`); the message is
  built with `terms` at error time (`FuelIssueDialog.tsx:154`).
- G-2: «Böyük Bağ» 43 options in numeric order (the script compares the list with `localeCompare(…, 'az', {numeric:
true})`: true), «Alma bağı · 1-ci, 2-ci, 3-cü … 9-cu, 10-cu, 11-ci, 12-ci parsel»; «Sezon Bağı» 38 options, «Albalı bağı ·
  1-ci … 4-cü kvartal», then «Alma bağı · 1-ci …» (by orchard product, then number, as P:11368); 1280 and 390.
- G-4: return «Kənardan qayıdış — Aaf Meyvə MMC» at 1280 880×339 (prototype 880×337), Çən 400 wide at x 234 and Tarix
  400 wide at x 646 on one row (y 366), Litr 812 wide below (y 437) = the prototype's 400 / 400 / 812 and x / y within
  3 px (`txf-return-proto-1280.txt`); controls 38 / 38 / 36 high against the prototype's 40 / 40 / 38 (the app's compact
  `Field` size, the 2 px of the card height). 390 unchanged: 350×407, one column (`r2-return-1280.txt`, `-390.txt`). The
  same layout on the real backend at both widths (`r2-backend.txt`).
- G-7 build: `bundle:check` «largest finance-DYsMBXEN.js 237/245 KB, app 800/800.1 KB, mock 342.8/342.9 KB» (exit 0);
  own chunks `MachineryView-*.js` 6.51 KB gzip and `MachineFormDialog-*.js` 3.64 KB gzip; the finance chunk holds no
  `machine-card-` id (the card's code is in `MachineryView-*.js` only) and no `fuel-moves` path. The app total sits at its
  new 800.1 limit, raised in its own `chore(budget)` commit as the rule asks.
- G-7 readers, mock 1280 (`r2-regress-1280.txt`): in-app nav «Texnika» → `/machinery` with 2 rows; the card's «Xərc yaz» →
  drawer «Yeni məsrəf», select «Belarus MTZ-82 (Quba Bağı)» with «+ Yeni texnika əlavə et…»; picking it loads
  `MachineFormDialog` lazily (chunk request 200) and opens «Yeni özügedən texnika» 880×595 (= round 1); a machine «R2 Gate
  Traktor» saved there (`201 POST /v1/machines`, in-memory mock) closes the form, and the drawer select then holds «R2
  Gate Traktor (Quba Bağı)» selected (P:11173 `mxFromXc`). Deep link: `goto /machinery` renders the screen (2 rows).
  Materiallar mirror «Belarus MTZ-82 / Traktor · Trl-45 · Quba Bağı», «MTZ-80 / Traktor · Quba Bağı»; its «Reyestrdə bax»
  → `/machinery` (2 rows). Operator: no «Texnika» nav item, mirror «Traktor · Quba Bağı» (Q706 a, no model), typed
  `/machinery` → `/field-work`; its only 403 is `GET /v1/materials/catalog` (also in round 1, `r1-regress-1280.txt:15`).
  Damage journal `/finance?tab=write-offs` renders («ÜMUMİ ZİYAN DƏYƏRİ —», `r2-writeoffs-1280.txt`), no console error.
- G-7 on the real backend (`r2-backend.txt`, ONE `sahib@shoomla.az` login, 1280 then 390 by viewport resize, in-app
  navigation only): «Texnika» 1 row, footer and issue texts in the base «Kvartal» (the real orchard has no custom term),
  picker 1 option; the drawer's «+ Yeni texnika əlavə et…» opens «Yeni özügedən texnika» 880×595 through the lazy chunk
  (closed with «İmtina», nothing saved). Writes: only `POST /v1/auth/login` (+ the 422 `auth/refresh` before it). The
  other errors are app-wide and listed in `docs/process/REAL_BACKEND.md` «Known failures» (422 `auth/refresh`, 422
  `finance/events` `group`, 422 `balances/summary`, 404 `finance/summary`, `balances/wages/categories`,
  `finance/storage-lots`), the mock-only `machines/{id}/work-entries` (AN-372), and `POST /v1/finance/events/preview` 404
  from the finance drawer itself (not TX code).
- Changed tests, read: `txfTermSort.test.tsx` 5 tests, each fails without its fix (`txf-red.txt` 5 / 5 failed: the footer
  and label texts, the 422 text, `sm:grid-cols-2` and Litr outside the grid, the order `['1','10','11']`); the work-link
  assertion was added after the code and shown red with the old az text (`txf-red-fromentry.txt`), so its red is by
  text revert, not by order. `tx8` T3 now expects «maya bu kvartal üzrə düşür» on the base orchard: it fails with the old
  az text. `tx6` T1 calls `t('machinery.fuel.footer', { term: 'kvartal' })`: with the new key and without the `FuelTab`
  change the screen would show «({{term}} seçilibsə ora)», so it fails without the code fix.

### Not verified (round 2)

- The 422 `parcelId` text live (no mock path answers it without a forced error; test only).
- en texts live (keys and variables read; i18n parity ok).
- A «Parsel» orchard on the real backend (none exists there; G-1 / G-2 rest on the mock runs and the tests).
- The damage journal's machine-name cell live: the seed has no write-off row with a machine (`needs('machineId')` false),
  so only the render of the tab was seen.
- A failed lazy chunk load in the drawer (no network fault injected); `<Suspense fallback={null}>` with the route's
  error boundary is the pattern of `MachineCard.tsx:33-38`, `:227`.
- The full `npm run verify` / `npm run e2e` were not re-run by this checker (builder `txf-full-vitest.txt` 315 / 4924
  passed; e2e is the slice's pre-push hook).
