# Owner questions - 2026-11-03

Source: `docs/AUDIT_2026-11-03.md` group «C. Owner decision needed» (53 findings). Each finding was first checked
against the prototype, the product wiki (`sources/wiki/Decisions.md`, module pages), the backend vault
(`sources/uploads/`), the frontend wiki working rules and the earlier owner answers (`MORNING_QUESTIONS.md`,
`wiki/questions/Open Questions.md`). Result: **13 questions** cover 25 findings; **28 findings are answered by the
sources** (list at the end) and are not asked.

How to answer: one line per question, e.g. «OQ-1 a, OQ-2 a, OQ-3 b …». The first choice is the recommended one.

**Owner answers (2026-11-03):** OQ-1 a, OQ-2 **c** (Bütün bağlar stays view-only), OQ-3 a, OQ-4 a, OQ-5 a, OQ-6 a,
OQ-7 a, OQ-8 a, OQ-9 a, OQ-10 a, OQ-11 a, OQ-12 a, OQ-13 a.

**Follow-up answers (2026-11-03, from the plantings inventory):**

- OQ-14 planting «Sil» (Q18 said wait for AN-39): **a**, build it now against the mock (OQ-1 a wins), with ConfirmDialog.
- OQ-15 weight format: owner: «bağlarda kq az istifadə olunur, əsasən ton; böyük rəqəmlərdə ton olmalıdır, böyük
  tonlarda ayrılsa yaxşıdır». Rule: from 1 000 kq show tons (`formatTons`, up to two decimals, thousands grouped,
  e.g. «13,1 t», «1 250 t»); below that kq, grouped. Threshold 1 000 kq as in the prototype (F2-07). Applies app-wide
  (audit pattern 8).
- OQ-16 loss dialog date: **a**, no future date (same rule as Ziyan, OQ-5 a / F2-15).
- OQ-18 drawer dismiss: owner «qırağa basanda bağlansın» — the kvartal wizard and every other drawer close on a click
  outside, unlike the prototype (P:4976). Escape (asked again 2026-11-03, answer **b**): the wizard does not close on
  Escape, only on a click outside, X and «Ləğv et».
- OQ-19 numeric wizard fields: **a**, keep the text input that takes a decimal comma or point («2,2» / «2.2»), not the
  prototype `type=number`.
- OQ-17 remaining Əkmələr screens (Kvartallar list + KPIs, planting drawer, close / reopen season, sort modal,
  replant, loss void): **a**, an inventory for each and the same fix process.
- OQ-20 row-sort split (2026-11-04): the owner data stores `rowSorts` on «Şaftalı bağı · 2-ci kvartal» and f1k1, and a
  section change on such a kvartal shows the prototype's red block item (P:13141-13142); no current prototype code
  writes `rowSorts`. Answer **a**: build per-row sort splits with the Əkmələr sort modal (OQ-17); the wizard block
  item is added then, deferred until that phase.
- OQ-21 invalid primary button on hover (2026-11-04): the prototype turns it dark green on hover through the global
  `.agri-btn:hover` rule (P:33) while it stays inert (P:16662). Answer **a**: it stays grey on hover in the app.
- OQ-22 half-filled row group (2026-11-04): the prototype drops a group with only «Cərgə sayı» and moves on
  (P:12941-12943). Answer **b**: the step stays blocked and the group shows «Bu sahə məcburidir» on the missing field.
- OQ-23 empty or 0 spacing (2026-11-04): the prototype saves the fallback 2,2 / 3 m (P:13095). Answer **a**: both
  spacings stay required and above 0 (LAND_SPEC `rowSpacingCm` >= 1).
- OQ-34 planting drawer ranges the prototype saves (2026-11-05, gate plantings-drawer-ranges G-3 / G-4): an empty
  range added with «İnterval əlavə et» (prototype skips it), a half range «56»–«» (saved as row 56) and «ağac/cərgə» 0
  (read as automatic), P:13320-13325. Answer **a**: as the prototype; the live calculation, the strip and the save read
  the same rule; with every range empty nothing is saved.
- OQ-24 impact modal on a click outside (owner 2026-11-04: «bunu danışmışıq», already answered by OQ-18): it closes
  like «Geri qayıt», nothing is saved and the wizard stays open; Escape does the same (the wizard itself stays open on
  Escape, OQ-18 b).
- OQ-25 view role write buttons in Əkmələr (asked 2026-11-04, gate plantings-parcel-panel G-9; owner 2026-11-04:
  **a**, hide them): the prototype
  shows «Redaktə», «İtki / köçür», «Sil», «+ Əkmə bu kvartala», «+ Əkmə», «Avtomatik», «Bu sezondan məhsuldar» to a
  view role and stops the save with a toast, although its callout says «yazı düymələri gizlədilib» (P:286, P:7580).
  a) hide them, as the callout says (the app today, recommended); b) show them inert, as the prototype does.
- OQ-26 base variety edit (asked 2026-11-04 after A3-sys; owner 2026-11-04: **a**): backend PLAN-registry R-m and the
  prototype (P:10046, base variety «isEd») let the owner change ripening and storage months on a base variety, while
  the system-row rule says seed data is never edited. a) name locked, ripening and storage editable (backend and
  prototype); b) no edit at all. Applies when Sortlar (audit AR-02) is built.
- OQ-27 archived kvartal in Əkmələr (asked 2026-11-04, gate plantings-parcel-list G-4; owner 2026-11-04: **b**): the
  prototype lists and counts an archived kvartal in «Kvartallar» and the KPI cards (P:16680 has no `kvArch` filter),
  against its own rule P:7884. a) active parcels only; b) list and count archived ones as the prototype does.
- OQ-28 «+ Əkmə» on an archived empty kvartal (asked 2026-11-04 after OQ-27; owner 2026-11-04: **a**, hide it): the
  prototype shows it and opens the drawer on that kvartal (P:16678, P:7766), but the backend refuses a planting on an
  archived parcel (PLAN-registry R-f, 422 `3.10.5-fk`). a) hide the button; b) show it and let the 422 show.
- OQ-29 write buttons in the panel of an archived kvartal (asked 2026-11-04, gate plantings-parcel-list round 2 G-14;
  owner 2026-11-04: **a**, hide them): the prototype offers «Redaktə», «İtki / köçür», «Sil» there (live on QA-SEZON
  «Albalı · 1-ci kvartal»), the backend refuses the edit with 422 «Parcel is archived». a) hide them (view only);
  b) show them as the prototype does.
- OQ-30 planting drawer draft (asked 2026-11-05, A3-PD; owner 2026-11-05: **a**): the prototype keeps the drawer form
  between opens (P:16651-16652 header entry keeps `plantForm` when the farm and kvartal still fit; P:16678 row entry
  and the panel entry keep date, age and lifespan, set the kvartal and its first sort; P:13544 a save clears only the
  ranges and the custom sort name), and a cancelled «Redaktə» leaks its rows and date into the next «Yeni əkmə» (live,
  owner data: date 2020-03-15 after a cancelled edit). a) keep the create draft as the prototype does, but values of an
  edit never carry into a new planting; b) exactly as the prototype; c) every open starts empty.
- OQ-31 «Bağ» / «Kvartal» on edit (asked 2026-11-05, A3-PD; owner 2026-11-05: «özün araşdır, ola bilər ki alma 3-cü
  kvartalda əkilib sonra 1-ci kvartala köçürürlər; mənbələri və səbəbləri qeyd et»). Decision after research:
  **read-only on edit** (as the backend). Reasons: (1) the physical move the owner describes is already its own flow,
  «İtki / köçür» -> «Başqa yerə köçürmə» (prototype P:6576-6584, P:13612-13647; app `LossDialog.tsx` move mode,
  AN-36): the source keeps a «köçürülüb» record and the target gets a new planting, so both kvartals keep their
  history and cost («Köçürmə ziyan deyil … köhnə kvartalın xərci orada qalır», P:6582); (2) the backend PATCH never
  changes `parcelId` because the prototype's edit move leaves the losses on the old rows (PLAN-plantings P-l, bug #7,
  `sources/uploads/agri/code-sessions/PLAN-plantings.md:47`); (3) good-practice record keeping keeps a permanent
  record of what grew on each location and traces by block (BC tree fruit GAP guide
  https://bac-lac.wayback.archive-it.org/web/20061229041928/http://www.agf.gov.bc.ca/treefrt/product/bcgap.pdf ,
  GRAS2P tips https://www.aginfo.net/report/22479/Fruit-Grower-Report/More-GRAS2P-Tips , GLOBALG.A.P. IFA fruit
  control points https://documents.globalgap.org/documents/220929_IFA_Smart_PCs_FO_v6_0_Sep22_en.pdf); rewriting the
  location of an existing record erases that. No source found that names a block move by record edit as practice.
  A planting typed on the wrong kvartal is corrected by «Sil» and a new record (the delete guard keeps work entries).
- OQ-32 Escape in a drawer (asked 2026-11-05, A3-PD; owner 2026-11-05: **a**): the prototype ignores Escape. Escape
  first closes an open search list, a second Escape closes the drawer (every app drawer except the kvartal wizard,
  OQ-18 b); before this an Escape in an open list closed the whole drawer (bug).
- OQ-33 decimal row number in the planting drawer (asked 2026-11-05, A3-PD D2 gate G-6; owner 2026-11-05: **b**): the
  prototype reads «1.5» as row 1 without a word (`type=number` + `parseInt`, P:5027, P:13321) and saves it. b) refuse
  it at once with the field error, the live calculation counts that range as nothing, no save; a) read it as row 1 like
  the prototype; c) refuse on save only.
- Data start (owner 2026-11-04): the backend starts empty; there is no legacy data to migrate. Mock data only shows
  how screens work; real data is entered once the orchards are integrated. Prototype states built for legacy data
  (free-text owners, stored row-sort splits) are not app states.
  Exception: the system seed data (units such as kq, ha, metr; the system materials; system categories) ships with
  the backend. It is never deleted or edited, only deactivated and activated again.

Citations: `P:n` = `sources/agri FMS.dc.html` (export of 2026-11-03); «29.10 P:n» = the version the app was built
from (`git show 4111b59~1:"sources/agri FMS.dc.html"`); app paths are repo paths; `az.json` =
`src/shared/i18n/locales/az.json`; «Working Rules» = `wiki/overview/Working Rules.md`; «3.0x-…md» =
`sources/uploads/agri/texniki-hesabat/03-modullar/`. Every line cited here was opened for this document. Two audit
line cites were wrong and are corrected below: `TenureFields.tsx` has 123 lines (audit: :217, :244-270) and
`VoidMovementDialog.tsx` has 147 lines (audit: :196, :284).

## Cross-cutting

### OQ-1 - Prototype features with no backend endpoint yet: build now against mocks, or keep «Tezliklə»?

Covers the build timing of: F-15, F-16, Y-10, D-8, M-13, M-16 (finance), Y-8, PL-16, AR-29, AR-30 (all answered
below as to _what_ to build) and audit pattern 2.

- Screens: buttons across Maliyyə, Əkmələr and the shell that the prototype makes work.
- Prototype: they work, e.g. «TARİXİ DÜZƏLT» with «Tarixi saxla» (P:3454-3456), header «İxrac» with export type
  `fin` / `maya` (P:17127-17129), «Tam qeydə bax» on every Maya line (P:3252), lock delegate text «Sizə həvalə
  edilib: kilidi yalnız irəli çəkə bilərsiniz …» (P:3429), «Mayaya bax» (P:992, P:14455).
- App now: disabled with «Tezliklə» or hidden: `src/features/finance/components/ExpenseDetailDialog.tsx:117`
  («PATCH …/business-date is not built (AN-108)»), `FinanceView.tsx:197-203` (export, AN-115),
  `ExpenseDrawer.tsx:517-518` (category add), `ExpenseCards.tsx:102-108` (worker add), `MayaExplain.tsx:521-531`
  (AN-124), `PeriodLockDialog.tsx:49-50` (delegation AN-107), `src/features/plantings/components/SeasonsPanel.tsx:203-212`.
  Audit pattern 2 also lists 36 findings cut with no placeholder at all; their timing follows the same answer.
- The two owner rules point different ways: Working Rules:98-101 (owner 2026-10-27 «əsas prototipdir amma bütün
  hesablamalar backend-də aparılacaq»: «Do not cut a prototype feature because the backend lacks it: add an API need,
  mock it in MSW») and Working Rules:142 (owner 2026-10-30 «prototip necədirsə proqram elə olmalıdır») versus
  Working Rules:128 (Q17: «Elements with no backend data are shown disabled with a «tezliklə» hint»). Precedents:
  the Q25 default (driver pay built against the mock) and the owner answers Q42 / Q49 («tezliklə» now, built in
  iteration 3 against mocks).
- Why it matters: it decides the next weeks of work. Building against mocks means each feature is usable in the
  demo now, but its inferred API shape may need rework when `openapi.json` arrives (Q2: not available yet).

Choices:

- **a) (recommended)** Build them now against MSW mocks, module by module, each with its API need; features that need
  a missing Registry section (F-15 worker form, D-8 category form) are built together with that section (AR-02).
  Reason: matches the two newer owner rules and the Q25 / Q42 / Q49 practice; a «Tezliklə» button is a feature the
  user cannot use.
- b) Keep «Tezliklə» until the real backend endpoint exists (strict Q17). Less rework later, but the app stays behind
  the prototype for months.
- c) Build now only what needs no new Registry section (M-13, F-16 / Y-10, Y-8, M-16, PL-16); the rest waits.

### OQ-2 - «Bütün bağlar»: may the user write, or is it view only? (re-ask of Q47)

Covers: M-15 (materials), F-11, M-8 (finance). Related: F2-14 (see OQ-3).

- Why re-asked: Q47 (answered 2026-10-29, `MORNING_QUESTIONS.md:474-480`) recorded «org total, view only; writes ask
  for one farm (P:9374)». In the 29.10 file P:9374 is the Registry _import_ toast «Əvvəl bağ seçin — kataloqlar bağa
  məxsusdur («Bütün bağlar» yalnız baxışdır).» (same text now at P:9525), not the Materials screen. Q47's chosen
  option (b) itself was only «backend adds an org-wide summary (prototype sums all farms)». The org total stays; the
  write part rested on a wrong citation and is asked here.
- Prototype in «Bütün bağlar»:
  - Materiallar & Anbar: «Transfer» on «Anbarda» rows has no active-farm check (P:10302 `canXfer:(_cwCur &&
st.id==='anbarda' && !isOperator && this.farms.length>1 …)`); «Alış» opens the drawer (P:16648) and writes to
    the first farm (P:13924 `const matFarm=(s.activeFarm==='all'?'f1':s.activeFarm);`); «Toplu qiymət» shown
    (audit live check, not re-run).
  - Məsrəf «Maaş hesabla»: lists every farm's monthly staff (P:11974) and shows one «X kassası qalıq …» per farm
    (P:12032).
  - «Ödə» / «Ödəniş al»: the kassa is locked only when one farm is active (P:16812 `payKassaLocked:(s.activeFarm!=='all')`,
    label «Kassa — aktiv bağa bağlıdır» P:3289); in «Bütün bağlar» it is a select.
  - The prototype does require one farm for catalogue import and quick-add (P:9525, P:16523) and for the opening debt
    (P:15913 «Əvvəl yuxarıdan bağ seçin — ilkin qalıq bağa yazılır.»).
- App now: Materials view only with the notice «Bütün bağlar seçilib — bütün bağların cəmi, yalnız baxış. Alış
  yazmaq üçün yuxarıdan bir bağ seçin.» (`src/features/materials/components/MaterialsView.tsx:25-27, 65-69`,
  `az.json:1235`; no actions `StockView.tsx:425, 491`); salary disabled «Maaş bir bağ üzrə hesablanır — yuxarıdan bağ
  seçin.» (`src/features/finance/components/ExpenseCards.tsx:118-120`, `az.json:2264`); payment kassa fixed to the
  payee's farm (`PaymentDialog.tsx:327-333`).
- Why it matters: «Bütün bağlar» is the default scope (`Decisions.md:14` QS-020 «defolt «Bütün bağlar»»), so a user
  meets this case first after sign-in.

Choices:

- **a) (recommended)** Allow the writes the prototype allows, but every such form asks for the farm (or kassa)
  explicitly; no silent first farm. Catalogue and opening-debt writes keep asking for one farm, as in the prototype.
  Reason: keeps the prototype features and removes the hard-coded `'f1'` of P:13924, which would put a purchase on
  the wrong farm.
- b) Exactly the prototype, including «Alış» into the first farm.
- c) View only in «Bütün bağlar» on every screen (the app today); writes after picking one farm.

### OQ-3 - Actions that touch two farms when the user's farm scope does not cover both

Covers: F2-14, M-18 (materials).

- Screens: Maliyyə -> Kassa «Bağlararası» rows («Qaytar»); Materiallar «Transfer».
- Prototype: «Qaytar» is on every inter-farm row; when the active farm is a third farm it switches the active farm to
  the debtor and opens the drawer (P:12744-12748, last branch `set({ activeFarm:from, … })`). Material «Transfer» is
  shown when the organisation has more than one farm (P:10302 `this.farms.length>1`). Users have a farm scope
  (users table column «Bağ əhatəsi», P:2716).
- App now: «Qaytar» only when both farms are in the user's scope (`src/features/finance/components/InterFarmSection.tsx:103`);
  «Transfer» when `farms.length > 1` (`src/features/materials/components/StockView.tsx:256`); whether `farms` is the
  org list or the user's farms: not verified.
- Nearest owner rule: `Decisions.md:22` ⑪ «Köçürmə ləğvi — hər iki bağ scope-da (A14; iki bağın kassasını dəyişir)»
  (cancel of a kassa transfer needs both farms in scope).
- Why it matters: a repayment changes two kassas; a material transfer creates a debt in the receiving farm. A user
  limited to one farm could write into a farm they cannot see.

Choices:

- **a) (recommended)** A write that changes two farms needs both farms in the user's scope (the app's «Qaytar» rule;
  the material transfer offers only destination farms in scope). Reason: same logic as the owner's ⑪ rule.
- b) Prototype: offer it on every row and to every farm; the backend must then accept a write into a farm outside
  the user's scope.

### OQ-4 - Prototype slips: copy them, or keep the corrected app behaviour?

Covers: F-8, F-9, Y-7, Y-13, D-13, Y-9.

These are places where the prototype output looks unintended (a code-order or data slip). The app currently differs
in all but F-9.

| id   | Screen                    | Prototype                                                                                                                                                                                                                        | App now                                                                                   |
| ---- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| F-8  | Gəlir table               | `_rawIncomeL` builds no `date` / `docNo` (P:8223-8225), so «Tarix» and the line under the party print «—» (P:9064 `dateStr:(r.date?…:'—'), docNo:(r.docNo\|\|'—')`); date and doc № appear only in the product sub-line (P:8224) | fills both (`src/features/finance/components/IncomeView.tsx:268-273`)                     |
| F-9  | Gəlir «Xalis marja»       | fixed green `#15803d` on `#f0fdf4` (P:1453), also for a negative margin (audit measured «−892 286,50 ₼» in green)                                                                                                                | same green (`IncomeCards.tsx:78-82`)                                                      |
| Y-7  | Maya page subtitle        | empty: P:8678 reads `titleMap[_finTab]` before P:8679 defines `titleMap.maya=['Maya dəyəri','Sezon xərcləri ÷ yığım çəkisi — qeyd-qeyd izahatla']`                                                                               | shows that text (`FinanceView.tsx:79`)                                                    |
| Y-13 | Uppercase table heads     | page has no `lang` (P:2 `<html>`), so «XƏRCI», «KATEQORIYA»                                                                                                                                                                      | `lang="az"` (`index.html:2`): «XƏRCİ» (correct Azerbaijani)                               |
| D-13 | Sərmayə «Obyekt» list     | the list starts with «Bütün bağ — {bağ}» at value `''` (P:15864), but the picker drops empty values (P:7770 `.filter(x=>x&&x.v…)`), so it never shows; groups and kvartals are sorted together alphabetically (P:7765-7766)      | «Bütün bağ — {bağ}» first, then product groups, then kvartals (`CapexDrawer.tsx:134-162`) |
| Y-9  | Maya «Sezonları idarə et» | shown for every role (P:1577) and opens Əkmələr (P:12089 `view:'ekmeler'`), which the Mühasib cannot open (P:7867, owner Q19)                                                                                                    | hidden without Əkmələr access (`CostPriceView.tsx:89-98`)                                 |

Choices:

- **a) (recommended)** Keep the corrected app behaviour for all six, and for F-9 show a negative margin in red. Reason:
  each prototype result is a side effect (missing field, statement order, missing `lang`, filter), not a design
  choice; copying them would show «—» dates and a dead button.
- b) Copy the prototype exactly, slips included.
- c) Per item (write which ids follow the prototype).

### OQ-5 - Small app deviations with a stated reason: keep or follow the prototype?

Covers: F-17, M-10, C-1, F2-15, and the «Müqavilə nömrəsi» part of LND-26.

| id     | Screen                     | Prototype                                                                                             | App now and its reason                                                                                                                                                |
| ------ | -------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-17   | Maliyyə lock chip          | always rendered (P:1436)                                                                              | hidden when the lock read fails: «an unlocked look would be a wrong claim» (`src/features/finance/components/FinanceView.tsx:225-226`)                                |
| M-10   | Payment amount             | `<input type="number" min="0" step="0.01">` (P:3288)                                                  | text input with `inputMode="decimal"` (`PaymentDialog.tsx:317`); audit reason: a number input drops «1,2»                                                             |
| C-1    | Sərmayə list               | every row in one list (P:3210 loop over `sermayeRows`)                                                | first 100 rows from the backend, then «Daha N göstər» by 25 (`CapexView.tsx:25, 33, 114-123`; `src/features/finance/api/financeApi.ts:86, 89`)                        |
| F2-15  | Ziyan date                 | no max (P:6722); the save check has no future-date test (P:13860 `zyOk`)                              | `max={todayIso()}` (`WriteOffRecordDialog.tsx:191`); no source for «≤ today» found                                                                                    |
| LND-26 | Kvartal wizard lease panel | no contract-number field in the wizard; only the old demo detail rows list «Müqavilə №» (P:7164-7180) | adds optional «Müqavilə nömrəsi» (`src/features/land/components/wizard/TenureFields.tsx:98-106`, `az.json:400`); backend has optional `Müqavilə№` (3.04-tenure.md:53) |

Choices:

- **a) (recommended)** Keep all five app behaviours. Reason: each avoids a wrong or lost value (a claim of «not
  locked» after an error, a lost decimal comma, loading thousands of rows at once, a loss dated in the future) or
  keeps a backend field the paper contract has. [Subyektiv] for F2-15 and the contract number.
- b) Follow the prototype for all five.
- c) Per item (write which ids follow the prototype).

## Auth

### OQ-6 - Login page: show the customer's company name and farm count?

Covers: AR-23, AR-24.

- Screen: the green brand panel and footer of the sign-in page.
- Prototype: «{{ loginFarmsStr }} · {{ loginModsStr }} · AZ / EN» (P:99) = «2 bağ · 12 modul · AZ / EN» (P:17022
  `loginFarmsStr:(this.farms.length+' bağ')`); «Çox-bağ, tək təşkilat. … AgroŞəfa MMC üçün operasiya platforması.»
  (P:96); footer «© 2026 AgroŞəfa MMC · agri FMS» (P:157).
- App now: «12 modul · AZ / EN» (`src/features/auth/components/AuthLayout.tsx:27-31`, `az.json:92-93`); brand text
  without the company (`az.json:73`); footer «© {{year}} Shoomla» (`az.json:90`).
- Settled by the sources: the brand is «Shoomla» (`Decisions.md:36` «Brend «Shoomla» qəti»), so the footer brand is
  right. Open: the company name and farm count. Before sign-in the app does not know the customer: the backend reads
  the organisation only from the token (3.01-auth.md:32 «`org_id` yalnız buradan oxunur»), and the platform serves
  many customers (`Decisions.md:8` ①).

Choices:

- **a) (recommended)** One generic login page for all customers: no company name, no farm count; footer «© 2026
  Shoomla». Reason: the page cannot know who signs in; a public farm count would need a public, per-customer endpoint.
- b) A per-customer login address (subdomain or link) that shows the company name and farm count; needs hosting and a
  public backend read.
- c) Generic login page; show company name and farm count after sign-in (in the shell).

### OQ-7 - Login error messages: one message, or a message per reason?

Covers: AR-26 (AR-29 frozen account is settled, see the answered list).

- Prototype (P:16722-16731): deactivated account «Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə
  saxlayın.»; frozen «Hesabınız dondurulub — davam etmək üçün lisenziyanı yeniləyin.»; unknown e-mail «Bu e-poçtla
  hesab tapılmadı — Reyestr → Sistem girişi bölməsində istifadəçi yaradılmalıdır.»; role without modules ««X» roluna
  hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.».
- Backend: every rejection returns «eyni generic 401 (hesab-mövcudluq/lockout sızdırılmır)» (3.01-auth.md:51).
- App now: one message for every 401 (`src/features/auth/components/LoginForm.tsx:17-20, 46-49`).
- Why it matters: «hesab tapılmadı» tells anyone which e-mail addresses have accounts (an attacker can test
  addresses); the other three help a real user who typed the right password.

Choices:

- **a) (recommended)** Wrong e-mail or wrong password: one message. After a correct password: own messages for
  deactivated, frozen and «no module». Reason: keeps the backend's protection and still tells the real account
  holder why they cannot enter; the backend needs distinct codes after the password check (API need).
- b) Prototype: all four messages, including «hesab tapılmadı».
- c) One generic message for everything (backend as is; conflicts with the frozen-account decision `Decisions.md:8` ⑥).

## Bağlar & Torpaq

### OQ-8 - Lease form: is the landowner required, and does «İcarə (pai)» have a fee?

Covers: LND-25, LND-26 (fee and schedule part). Prototype and backend vault contradict each other.

- Screen: Kvartal wizard, step 1, «Torpaq sahibi» and the «İCARƏ ŞƏRTLƏRİ» panel.
- Prototype: «Torpaq sahibi» (P:5418, no asterisk) sits outside the lease block (P:5427), so it shows for every tenure
  including «Mülkiyyət»; the step check tests only date order and start point (P:13057 `kvLeaseBad`, P:13060);
  new kvartals start with the landowner empty (QS-011, wiki `sources/wiki/log.md:239`). «İcarə (pai)» gets the same
  panel as «İcarə» (P:13073 `kvIsLease = (kvf.tenure||'')!=='Mülkiyyət'`): «Haqq (₼/ha/il)», «Müqavilə sahəsi (ha)»,
  schedule, dates.
- Backend vault: landowner «İcarə/İcarə(pai)/Subicarə-də **məcburi**, Mülkiyyət-də NULL» (3.04-tenure.md:27, :53,
  :70); «İcarə(pai) = YALNIZ ETİKET (owner 2026‑07‑04 …)», fee or schedule on pai is refused with 422 (3.04-tenure.md:53-54, :71).
- Product wiki: the landowner is a Registry party (`Decisions.md:24`) and «icarə haqqı Məsrəf kimi ona yazılır»
  (`Decisions.md:341`, 19.10); «icarə haqqı müqavilədəki ha ilə» (`Decisions.md:24`, 18.10), no pai exception.
- App now: landowner required for any lease (`src/features/land/schemas.ts:148-150`), hidden for «Mülkiyyət»
  (`src/features/land/components/wizard/TenureFields.tsx:44`); fee and schedule hidden for pai (`TenureFields.tsx:71`).
- Why it matters: without a landowner the lease fee has nobody to be written to; without a fee on pai the owner
  cannot record what a pai lease costs.

Choices:

- **a) (recommended)** Landowner required on «İcarə» and «İcarə (pai)», not shown on «Mülkiyyət»; pai gets the full
  lease panel like «İcarə». Reason: the fee is an expense to the landowner (`Decisions.md:341`); the pai fee follows the
  current prototype and the 18.10 rule, both newer than the 2026-07-04 «pai = label» note. Backend changes for pai
  become an API need.
- b) Prototype exactly: landowner optional and shown on every tenure; pai full panel.
- c) Backend exactly (the app today): landowner required on leases, hidden on «Mülkiyyət»; pai without fee and
  schedule.

## Əkmələr

### OQ-9 - Where does «Yenidən əkin» (replant) live?

Covers: PL-24.

- Prototype: in Bağlar & Torpaq, row detail, «İTKİ TARİXÇƏSİ — bu cərgəyə düşən qeydlər», button titled «Bu itkinin
  yerinə eyni sortla yenidən əkin — köhnə qeyd tarixçədə qalır» (P:716-723). The Əkmələr «Tarixçə» (P:1166-1187) has
  no replant.
- App now: only in the Əkmələr «Tarixçə» (`src/features/plantings/components/PlantingHistory.tsx:53-64`); the land
  row detail is not built (LND-14, needs AN-19).
- Why it matters: moving it now leaves no way to replant until the land row detail exists.

Choices:

- **a) (recommended)** Keep it in Əkmələr now; add it to the land row detail when that is built, then remove it from
  Əkmələr. Reason: no loss of function, ends at the prototype.
- b) Both places permanently.
- c) Move it now; replant is unavailable until the land row detail exists.

## Maliyyə

### OQ-10 - Məsrəf «Texnika»: this farm's machines or every farm's?

Covers: D-7.

- Prototype: the list holds every farm's machines with the farm in brackets (P:15798 `m.ad+' ('+_farmLabelOf(m.farm||'f1')+')'`
  over `machinesAll`) plus «+ Yeni texnika əlavə et…» (P:16800).
- App now: this farm's machines only, no add row (`src/features/finance/components/ExpenseDrawer.tsx:174`
  `useMachineOptionsQuery(farmId)`, :830-856).
- Sources: a machine is stamped to one farm «kassa=bağ ilə simmetrik» (`sources/wiki/modules/Texnika.md:15`); a work
  entry uses «yalnız öz bağının texnikası» (Texnika.md:19); the Məsrəf link has no farm rule (Texnika.md:21); backend
  machines are farm-bound (3.12-machinery.md:18, :174 `farm_id … dəyişmir`).
- Why it matters: a cost booked by farm A on farm B's machine lands in farm A's kassa and maya but on farm B's machine
  card.
- Related, settled by Texnika.md:19: Q28 (machine busy check) stays «same farm», since entries can only use their own
  farm's machines.

Choices:

- **a) (recommended)** This farm's machines only; «+ Yeni texnika əlavə et…» once the Texnika module exists. Reason:
  matches Texnika.md:15 / :19; cross-farm costs go through the inter-farm transfer. [Subyektiv]
- b) Prototype: every farm's machines with the farm label.

### OQ-11 - One payment that closes several picked records: one receipt or one per record?

Covers: M-9. Prototype and backend vault contradict each other.

- Screen: «Ödə» / «Ödəniş al» with several records ticked.
- Prototype: «… saxlamada hər seçilmiş qeydə AYRICA hədəfli ödəniş yazılır (köhnədən-yeniyə), artıq qalsa ümumi
  (FIFO) gedər.» (P:16034): N receipts.
- Backend vault: «Bir ÖD, çox hədəf … prototipin «hədəf başına ÖD»-u rədd (§24 Q2)»
  (`sources/uploads/agri/code-sessions/PLAN-accounts-0c64f2e3.md:24`); the owner kept that default on 2026-09-26
  («kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»), with option b «Hər borca ayrıca ÖD (prototip kimi)»
  shown (`sources/uploads/agri/code-sessions/CAVAB-GOZLEYIR.md:76-81`). Later general rules favour the prototype
  (`Decisions.md:26`, 2026-10-17; Working Rules:142, 2026-10-30), so the 09-26 answer is no longer clearly in force.
- App now: one receipt with targets, note «… ödəniş əvvəl seçilmiş qeydləri bağlayır (köhnədən-yeniyə) …»
  (`az.json:1860`; `docs/design/FINANCE_SPEC.md:407`).
- Why it matters: the kassa book shows one row or N rows for one cash handover; it is a backend contract choice.

Choices:

- **a) (recommended)** One receipt that closes the picked records oldest first (the app today). Reason: one cash
  handover = one receipt in the book; the backend is built this way; the same records end up closed. [Subyektiv]
- b) Prototype: one receipt per picked record (backend change).

### OQ-12 - Kassa opening balance: a fifth operation «Açılış qalığı»? (Q52, default applied)

Covers: M-19 (finance).

- Prototype: four operations only, «Bağlararası köçürmə», «Sahibkar çıxışı», «Mədaxil (digər)», «Məxaric (digər)»
  (P:15916); no opening-balance operation found (the only «açılış» text is a hint, P:9350 «Köhnə demo satışlar kassa
  açılış balansının içindədir»).
- App now: «Açılış qalığı» offered until the farm's kassa has one (`src/features/finance/components/CashOperationDrawer.tsx:22-23, 130-132`).
  Q52 default reason: the backend has `OPENING` once per farm (PFn:80, not re-verified) and a pilot farm starts with
  real cash (`MORNING_QUESTIONS.md:514-520`).
- Why it matters: with the prototype's four operations the starting cash is written as «Mədaxil (digər)» and is mixed
  with ordinary cash-in.

Choices:

- **a) (recommended)** Keep «Açılış qalığı» as a fifth operation until used. Reason: the start cash is not income of
  that day; the backend already has the type.
- b) Prototype: four operations; start cash as «Mədaxil (digər)».

### OQ-13 - Void (×) of a kassa operation (KS) in «Kassa hərəkətləri» (Q53, default applied)

Covers: M-17 (finance).

- Prototype: the × is only on rows with a payment id (P:9358 `canCancel:!!(m.canCancel&&m.payId!=null)`), i.e. ÖD
  receipts; text «Qeyd jurnalda üstüxətli qalır (kağız dəftər prinsipi); kassa və balans təsiri avtomatik geri
  qayıdır.» (P:4001). The Q53 default cited «same as ÖD rows (P:9218)»: 29.10 P:9218 is that same ÖD-only line, so the
  KS void is an addition, not a prototype feature.
- App now: KS rows are voidable too (`src/features/finance/components/VoidMovementDialog.tsx:19-21, 41`).
- Why it matters: without it a wrong KS transfer is corrected by a second, opposite operation.

Choices:

- **a) (recommended)** Keep the KS void. Reason: the backend already voids KS (FN-5 per Q53); one struck row with a
  reason is clearer than two opposite rows. [Subyektiv]: it is an app-only addition; if the rule «prototip necədirsə»
  is meant strictly, choose b.
- b) Prototype: × only on ÖD rows; a wrong KS is corrected by a reverse operation.

## Answered by the sources

Not asked. Each row gives the decision that follows from the sources; «timing: OQ-1» marks items whose build date
depends on OQ-1.

| id               | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                        | Citation                                                                                                                                                                             |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AR-27            | Not a product feature: the desktop / phone preview toggle stays in the prototype until the owner orders its removal at the end; the app does not build it.                                                                                                                                                                                                                                                                                    | `Decisions.md:338` «[monitor]/[phone] düyməsi: qalır; layihə sonunda sahibin əmri ilə silinir.» (icons written as words); `sources/wiki/log.md:557-558`; P:221-224, P:8521           |
| AR-29            | Build the frozen state: sign-in fully blocked with the red card «Hesabınız dondurulub» and reason; open sessions signed out. The owner decision (2026-10-28) is newer than the backend's generic 401 for `SUSPENDED` (3.01-auth.md:51): a distinct backend code + reason is an API need. Timing: OQ-1.                                                                                                                                        | `Decisions.md:8` ⑥ «Dondurma = giriş TAM bağlanır (sahib: «lisenziya lazımdır yazsın»)»; P:123-129, P:16726, P:8391                                                                  |
| AR-30            | The support banner belongs to this (customer) app: the Super Admin panel is a separate product that opens the customer app as the Sahib (A auditli / B səssiz); the customer app shows the amber frame and bar. Backend P-01..P-10 (Backend Handoff). Timing: OQ-1.                                                                                                                                                                           | `Decisions.md:8` ① ③ ④; P:77-84, P:8386-8391, P:16714-16716                                                                                                                          |
| AR-31            | Already decided: nav follows the effective permissions from the API (AN-12); the Sahib edits the role matrix. Not an owner choice; done when AN-12 exists.                                                                                                                                                                                                                                                                                    | `wiki/questions/Open Questions.md:171` (Q8); `Decisions.md:22` ⑧; P:7878 `cfgRolePerms`                                                                                              |
| AR-32            | Opening debt changes only the party balance and FIFO (oldest first), never kassa, income, expense or maya; so the Registry balance and the delete block include it. Backend confirmation of AN-2 (API need).                                                                                                                                                                                                                                  | `Decisions.md:10`; P:8296-8297 comment «kassaya/gəlirə/xərcə/mayaya DÜŞMÜR, yalnız tərəf balansı»                                                                                    |
| LND-03           | Who restores: Sahib and Menecer (Q15, 2026-10-27, newer than «geri yalnız Sahib» of 2026-10-01). Texts follow the prototype with the role list changed: a note for the others (prototype «geri qaytarma — yalnız Sahib», P:872) and the dialog sentence (prototype «Geri qaytarmağı yalnız Sahib edə bilər.», P:13232) with «Sahib və Menecer» (wording inferred); the app's «İstədiyiniz vaxt geri qaytara bilərsiniz» (`az.json:337`) goes. | `MORNING_QUESTIONS.md:206-208`; `Decisions.md:91` ①; P:866-873, P:13255-13257                                                                                                        |
| LND-27           | Aqronom reads Bağlar & Torpaq fully (list and detail), view only; the backend's list-only / 403 is an API need. OPERATOR in `LIST_ONLY` (`src/features/land/permissions.ts:7`) is dead code (cleanup, per audit).                                                                                                                                                                                                                             | `Decisions.md:14` QS-022/065 «Aqronom Bağlar & Torpaq + Sahə işləri BAXIR»; P:7866; Working Rules:142                                                                                |
| PL-16            | «Mayaya bax» becomes a working link to Maliyyə -> Maya with that archived season; the Maya tab exists (`src/features/finance/tabs.ts:3`); the archived-season view is Y-3 (group B). The comment «The maya page belongs to the finance module, not built yet» (`SeasonsPanel.tsx:203`) is stale. Timing: OQ-1.                                                                                                                                | P:992, P:14455 `viewGo:()=>set({ mayaSzView:…, view:'maliyye', finTab:'maya' })`                                                                                                     |
| PL-35            | Offer «Digər sort…» with a typed name; the new variety belongs to the farm and must be unique within its product. Endpoint AN-33 (API need).                                                                                                                                                                                                                                                                                                  | P:13283, P:5016-5018 «Sortun adını yazın — məs. Qırmızı Gala»; `Decisions.md:14` QS-004, QS-005                                                                                      |
| FW-10            | Show the prototype summary «N daimi işçi · günəmuzd N nəfər» (heads, not lines); the figure comes from the backend like every live figure.                                                                                                                                                                                                                                                                                                    | P:16891; `wiki/questions/Open Questions.md:183` (Q22); Working Rules:98-101                                                                                                          |
| FW-11            | Day-over is soft as in the prototype: amber «Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *», save allowed with a reason of at least 5 characters. The backend's hard 422 N2 (`docs/design/FIELD_WORK_SPEC.md:258` F-27) is an API need.                                                                                                                                                                                                | P:5237, P:13987, P:14180; Working Rules:142                                                                                                                                          |
| FW-19            | Aqronom sees Sahə işləri (view). Operator may cancel a pending plan (write on `emeliyyatlar`; app limits it to Sahib / Menecer in `src/features/field-work/permissions.ts:14-15`, backend source for that limit not found). Baxış sees the attendance tab. Backend gaps are API needs; this replaces the Q21 default (`MORNING_QUESTIONS.md:265-271`).                                                                                        | `Decisions.md:14` QS-022; P:7865-7866; P:11049 `pending:(pending&&_cwCur)`; P:1410; `Decisions.md:22` ⑦ «Baxış rolu davamiyyət kartını görür (A25; backend RƏDD)»; Working Rules:142 |
| M-14 (materials) | Q40 (a) stands: one row per batch («MA-№ · tarix», price, qty). Q40 named the prototype merge as the alternative, so the answer rests on correct input; the place is not part of the chosen row.                                                                                                                                                                                                                                              | `MORNING_QUESTIONS.md:418-424`; P:10285-10288                                                                                                                                        |
| M-16 (materials) | Q41 (a) stands: no «Vəziyyət» in the purchase drawer; purchases go to «Anbarda», unusable stock is a Ziyan record.                                                                                                                                                                                                                                                                                                                            | `MORNING_QUESTIONS.md:426-432`; P:5163-5166                                                                                                                                          |
| M-17 (materials) | Fully spent unpriced batches stay in the bulk-price list (Q46 a; «tam sərf olunub» is inferred text; Q46 named the prototype rule `m.qty>0` as the alternative). The meta line follows the prototype: record place + quantity, not «{bağ} anbarı»; the place comes from the backend.                                                                                                                                                          | `MORNING_QUESTIONS.md:466-472`; P:11941, P:11947 `meta:(m.loc+' · '+…+' '+m.unit…)`                                                                                                  |
| F-15             | Both «İşçi əlavə et» buttons open the Registry worker form preset «Aylıq maaşlı». Needs the Registry «İşçilər» section (AR-02). Timing: OQ-1.                                                                                                                                                                                                                                                                                                 | P:1760, P:4088, P:12054 `catAdd:{ kind:'worker', f:{ ptype:'Aylıq maaşlı' } }`                                                                                                       |
| F-16             | Finance «İxrac» is built: the owner's export list excludes only «İdarə paneli» and «Xəbərdarlıqlar». Export type `fin`, `ziyan` or `maya` by tab; backend AN-115. Timing: OQ-1.                                                                                                                                                                                                                                                               | `Decisions.md:12`; P:17127-17129                                                                                                                                                     |
| Y-10             | Same as F-16 (Maya export `maya`).                                                                                                                                                                                                                                                                                                                                                                                                            | `Decisions.md:12`; P:17129                                                                                                                                                           |
| D-1              | Build the income lot block as the prototype («Öz yığımı», «Lotdan götür (saxlama lotu) — maya lotdan gəlir, qalıq lotdan düşür (R-43)», lot rows); already planned as 17r-4. Not an owner choice.                                                                                                                                                                                                                                             | P:5790-5840; `task_plan.md:304`                                                                                                                                                      |
| D-2              | List purchase-lot varieties the farm does not grow, labelled «… · alış lotu (bağda əkilmir)»; with 17r-4.                                                                                                                                                                                                                                                                                                                                     | P:15514-15516                                                                                                                                                                        |
| D-8              | Quick and full category add in the three drawers as the prototype: Gəlir «+ Yeni gəlir kateqoriyası…», Məsrəf and Sərmayə quick add + «+ Yeni kateqoriya əlavə et…». Categories are farm-owned Registry catalogues; the full form needs Registry «Maliyyə kateqoriyaları» (AR-02). Timing: OQ-1.                                                                                                                                              | P:15524-15526, P:15759-15760, P:15860-15861; `Decisions.md:89`                                                                                                                       |
| D-10             | Q49 (a): Tara is built in iteration 3 against mocks, «tezliklə» until then.                                                                                                                                                                                                                                                                                                                                                                   | `MORNING_QUESTIONS.md:490-496`; P:5883-5915                                                                                                                                          |
| D-18             | No decision needed: the wiki claim «no demo lots in the prototype» is wrong (owner data shows LT-008, LT-007, LT-001 in these drawers, audit live check); fix the wiki text.                                                                                                                                                                                                                                                                  | `wiki/modules/Finance.md:109`, `wiki/log.md:458`; audit finance-1 D-18                                                                                                               |
| M-13             | Build «TARİXİ DÜZƏLT» as the prototype; endpoint AN-108 (API need). Timing: OQ-1.                                                                                                                                                                                                                                                                                                                                                             | P:3454-3456; `src/features/finance/components/ExpenseDetailDialog.tsx:117`                                                                                                           |
| M-16 (finance)   | Lock delegation as decided in Task 25: the delegate may only move the lock forward; the Sahib gets a notice with «Gördüm». Backend AN-107. Timing: OQ-1.                                                                                                                                                                                                                                                                                      | `Decisions.md:81`; P:3429, P:3432                                                                                                                                                    |
| M-18 (finance)   | «Pulu artıq xərclənib» blocks before save, as in the prototype; the kassa figure comes from a backend preview (no frontend formula), AN-93 per the code comment.                                                                                                                                                                                                                                                                              | P:16281 `_fcPayOver`; Working Rules:98-101; `src/features/finance/components/VoidMovementDialog.tsx:22-23`                                                                           |
| Y-8              | «Tam qeydə bax» is always shown (the prototype button has no condition); every Maya line needs its record id from the backend (AN-124).                                                                                                                                                                                                                                                                                                       | P:3252; `src/features/finance/components/MayaExplain.tsx:521-531`                                                                                                                    |
| C-4              | Keep the ConfirmDialog before emptying «İlkin sərmayə»: the owner's confirm rule (2026-10-29) overrides the prototype's one-click save.                                                                                                                                                                                                                                                                                                       | Working Rules:146-149; P:10964                                                                                                                                                       |
