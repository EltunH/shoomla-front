# Finance (Maliyyə) - frontend spec

Status: derived from the prototype and backend docs on 2026-10-30. Read-only analysis; no app code. Sister spec of
`MATERIALS_SPEC.md` and `FIELD_WORK_SPEC.md` (same conventions: **not specified**, **(inferred)**, citation keys).

## 0. Sources and citation keys

| Key           | File                                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `P:<line>`    | `C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html` (prototype, 16 946 lines)                               |
| `S8:<line>`   | `...\uploads\agri\texniki-hesabat\03-modullar\3.08-finance.md` (backend spec + «Kodda» blocks)                             |
| `S9:<line>`   | `...\texniki-hesabat\03-modullar\3.09-accounts.md` (Kassa & Balanslar, payments)                                           |
| `S0:<line>`   | `...\texniki-hesabat\03-modullar\3.00-evrensel-qaydalar.md` (error registry, idempotency)                                  |
| `S16:<line>`  | `...\texniki-hesabat\03-modullar\3.16-cross-cutting.md` (§3.16.10 period lock R-52, exports)                               |
| `S14:<line>`  | `...\texniki-hesabat\03-modullar\3.14-dashboard.md` (finance figures on the dashboard)                                     |
| `PFn:<line>`  | `...\uploads\agri\code-sessions\PLAN-finance.md` (as built FN-1..FN-10, `main` `87a1cae`)                                  |
| `PAc:<line>`  | `...\code-sessions\PLAN-accounts.md` (ÖD- payments, balances AC-1..AC-11)                                                  |
| `PSl:<line>`  | `...\code-sessions\PLAN-sales.md` (GS- sales SL-1..SL-5)                                                                   |
| `PM:<line>`   | `...\code-sessions\PLAN-mvp2.md` (W2 aging, M0.4b cashbook `q`, W4a salary, W4b maya, R-52)                                |
| `PRg:<line>`  | `...\code-sessions\PLAN-registry.md` (finance category seed)                                                               |
| `SST:<line>`  | `...\code-sessions\SESSION-STATE.md` (what is on `main`)                                                                   |
| `OQ2:<line>`  | `...\code-sessions\OWNER-QERARLAR-2.md` (owner answers §27-§44)                                                            |
| `CV:<line>`   | `...\uploads\agri\CONVENTIONS.md` (K-10 envelope and money masking, K-20.2 finance)                                        |
| `BH:<line>`   | `...\wiki\Backend Handoff.md` (R-rules); `PO:<line>` = `...\wiki\Product Overview.md`                                      |
| `SSL:<line>`  | `...\wiki\concepts\Shipments and Storage Lots.md`; `DEC:<line>` = `...\wiki\Decisions.md`                                  |
| `GR2b:<line>` | `...\hesabat\Backend vault analizi - Hissə 2b - anbar maliyyə kassa - 2026-10-17.md`                                       |
| `RP §n`       | frontend wiki `domain\Roles and Permissions.md`; `PT §n` = `docs/design/PATTERNS.md`                                       |
| `MS §n`       | `docs/design/MATERIALS_SPEC.md`; `FW §n` = `FIELD_WORK_SPEC.md`; `PLS` = `PLANTINGS_SPEC.md`; `AN-n` = `docs/API_NEEDS.md` |
| `src/...`     | repo files                                                                                                                 |

New API needs are proposed here from AN-93 (section 9) and owner questions from Q50 (section 11); neither
`docs/API_NEEDS.md` nor `MORNING_QUESTIONS.md` is edited from this spec.

Framing:

- **Backend state.** `main` = `62ba099` (2026-10-14, W6 closed, no open branch, SST:5, SST:21). On `main`:
  manual Məsrəf `MS-` / Sərmayə `SR-` events, per-farm kassa (derived view), `KS-` cash operations incl. `OPENING`,
  R-01 `OVERDRAFT` on every cash out, cashbook (PFn:89-96, S8:202, S9:170); auto events from purchases `MA-`, field
  work `Sİ-` (wage «Əmək»), fuel `YN-` (S8:200, S8:202); ÖD- payments to parties, wage payments, employee payments,
  balances, nisyə list, party history, aging on the receivable side (PAc:36-49, S9:173, S9:176, S9:180); sales `GS-`
  (`kind = INCOME`, PSl:24, S8:205); monthly salary `MW-` (W4a, `main` `55e641b`, S8:212-216, SST:63); maya + seasons
  (W4b, `43ab4d2`, S8:206-211, SST:64); cashbook text search `q` (M0.4b, SST:43, S9:177); R-52 period lock on every
  money write (S16:180-214, S8:190, S9:155); party `FOR SHARE` / deleted-party rules (S8:199, S9:168). **Not built:**
  kassa count (S9:172), owner equity, inter-farm debt `/v1/inter-farm` (S9:172), aged payables (№49, S9:145), beh /
  avans, «Digər mədaxil», finance export (S8:204), Ziyan journal, storage lots, shipments (S8:178-180), maya forecast
  (S8:187), period-lock delegation, money-record date edit (S16:178).
- **The prototype has moved past the backend.** After the backend specs it added Göndərmələr (owner 01.10), storage
  lots N8, Ziyan journal D-23, kassa count (19.10 ☐ 8, P:6586), «Bu gün» due lists with a wage pay schedule (R-38),
  «İlkin sərmayə» (N2 19.10, P:10805), Yerli / İxrac instead of sales channels (BH:183), past-due nisyə with a reason
  (QS-057, P:15371-15377), lock delegation (R-54, P:7777). None of these is in PLAN-finance / PLAN-accounts /
  PLAN-sales - section 5.
- **Scope.** Göndərmələr and Saxlama lotları are **in scope**: owner 11.10 «Saxlama lotları və tara uçotu
  soyuducu/çeşidləmə modulu deyil, saxlama xərcinin maya dəyərinə yığılmasıdır — scope daxilindədir» (DEC:42, PO:18,
  SSL:17); cold-room places / chambers / temperature stay out (PO:18). Sales of harvest are in scope (PSl:24, S8:205,
  built). The frontend repo states the same (`wiki/domain/Product Map.md` §1). The backend has no table design for
  lots, shipments or Ziyan (S8:178-180) - they are built against mocks (owner rule FW §8.1) in iteration 2 (§8).
- **Names.** Backend tables `financial_events` (`kind EXPENSE · CAPEX · INCOME`, `payment PAID · OWED · RETRO`,
  status `CONFIRMED · VOID`, `source_module/source_id`), `financial_event_lines` (target lines), `cash_operations`
  (`op OPENING · CASH_IN · CASH_OUT · OWNER_WITHDRAWAL · TRANSFER`), `payments` + `payment_targets` (payee `PARTY ·
WAGE · EMPLOYEE`), views `farm_cash_balances`, `party_balances`, `employee_balances` (S8:25-26, PFn:73, S9:26,
  S9:174, S9:180-181, PSl:24). Prototype ops `transfer · cixis · medaxil · mexaric · sayim` = `TRANSFER ·
OWNER_WITHDRAWAL · CASH_IN · CASH_OUT · (count, not built)` (S9:26, P:15708). Prototype `pay` «ödənilib · borc ·
  retro» = `PAID · OWED · RETRO`. Doc series `GS- MS- SR- MW- KS- ÖD-` (S8:95, S9:78); auto rows carry the source
  number `MA-` / `Sİ-` / `YN-` (S8:25).
- **Units.** Money = integer qəpik (S8:30); sale weight `quantityGram`, price qəpik per kg, amount
  `div(quantity_gram × price + 500, 1000)` in a CHECK (PSl:25, CV:512); maya `costPerKgE4` (S8:207). The frontend
  formats with `formatMoney` and never adds, splits, allocates or nets.

## 1. Screens, navigation, roles

### 1.1 Entry

- Nav `maliyye` «Maliyyə»; repo module `finance`, path `/finance` (`src/shared/config/routes.ts:9`, `:26`), icon
  `Wallet` (`src/app/layout/navItems.ts:25`). Module status: placeholder.
- Page title «Maliyyə», subtitle = the active sub-tab's subtitle (P:8556): Gəlir «Yerli / İxrac satış və məhsul
  gəliri» (P:8539), Sərmayə «Bağa qoyulan birdəfəlik investisiya (capex)» (P:8541), Məsrəf «İllik təkrarlanan
  işlətmə xərci + maya dəyəri» (P:8542), Kassa «Kassa, alacaq/verəcək, nisyə və sahibkar çıxışı» (P:8543), Maya «Sezon
  xərcləri ÷ yığım çəkisi — qeyd-qeyd izahatla» (P:8557), Göndərmələr «Hər satış = bir göndərmə — yükün tam mayası,
  açıq / sonlandırılmış» (P:8558), Saxlama lotları «Satışsız saxlanılan məhsul partiyaları — xərc lota yığılır, satış
  lotdan götürür» (P:8559). Ziyan has no `titleMap` entry - **not verified** (shows «Maliyyə» only).
- Header primary per sub-tab (P:8562): «Yeni gəlir» · «Yeni məsrəf» · «Sərmayə əlavə et» · «Kassa əməliyyatı» · Maya
  «İxrac» (opens export type `maya`, P:16430) · «Yeni satış (göndərmə)» (opens the sale drawer, P:16434) · «Yeni lot»
  (P:16433); Ziyan opens the Ziyan modal (P:16432), label **not verified**. Maya gets no create (P:16579).
  Header «İxrac» is shown on all finance sub-tabs (P:16910), type `ziyan` / `maya` / else `fin` (P:16912).

### 1.2 Views and overlays

| #   | View / overlay                                  | Shown when                       | Prototype ref                    |
| --- | ----------------------------------------------- | -------------------------------- | -------------------------------- |
| V0  | Sticky sub-tab strip + period-lock chip         | always                           | P:1389-1398, logic P:16743-16747 |
| V1  | Gəlir                                           | tab `gelir` (default)            | P:1400-1519                      |
| V2  | Məsrəf                                          | tab `xerc`                       | P:1706-1832                      |
| V3  | Kassa & Balanslar                               | tab `odenisler` («Kassa»)        | P:2014-2190                      |
| V4  | Maya dəyəri                                     | tab `maya`                       | P:1521-1704                      |
| V5  | Sərmayə                                         | tab `sermaye` (under «Daha çox») | P:3122-3180                      |
| V6  | Göndərmələr                                     | tab `gonderme`                   | P:1834-1885, logic P:12330-12371 |
| V7  | Saxlama lotları                                 | tab `lotlar`                     | P:1887-1938, modals P:4180-4410  |
| V8  | Ziyan jurnalı                                   | tab `ziyan`                      | P:1940-2012, logic P:13575-13633 |
| F1  | Gəlir drawer «Yeni gəlir»                       | header on V1 / V6                | P:5664-5832, logic P:15342-15485 |
| F2  | Məsrəf drawer «Yeni məsrəf»                     | header on V2                     | P:5834-5944, logic P:15600-15664 |
| F3  | Sərmayə drawer «Yeni sərmayə»                   | header on V5                     | P:5946-5991, logic P:15700-15706 |
| F4  | Kassa drawer «Kassa əməliyyatı»                 | header on V3                     | P:5993-6044, logic P:15708-15750 |
| F5  | Payment modal «Ödə — {tərəf}» / «Ödəniş al — …» | row «Ödə» / «Ödəniş al»          | P:3219-3270, logic P:15752-15790 |
| F6  | Record detail modal                             | row eye / row click              | P:3355-3443, logic P:15843-15896 |
| F7  | Void modal «Maliyyə qeydini ləğv et?»           | row ×                            | P:3906-3925, logic P:16060-16110 |
| F8  | Kassa count «Kassa sayımı — {bağ}»              | kassa card «Kassanı say»         | P:6586-6608, logic P:12540-12563 |
| F9  | Period lock «Dövr kilidi»                       | lock chip                        | P:3329-3352, logic P:15897-15940 |
| F10 | Monthly salary «Maaş hesabla»                   | Məsrəf banner                    | P:3956-4020                      |
| F11 | Detail modals: nisyə, alacaq party, movement    | Kassa rows                       | P:3270-3326                      |
| F12 | Ziyan record / value / detail modals            | V8                               | P:6528-6551, P:6627-6730         |
| F13 | Lot new / card / close / reopen modals          | V7                               | P:4180-4410                      |

### 1.3 Sub-tab strip (P:1392-1396, P:16743-16747)

Sticky bar `position:sticky;top:60px;z-index:25;background:#f8fafc;box-shadow:0 8px 8px -8px rgba(15,23,42,.08)`
(P:1392). Row `display:flex;gap:9px;overflow-x:auto;padding:6px 0 8px` (P:1393). Daily four «Gəlir · Məsrəf · Kassa ·
Maya» always; «Sərmayə · Göndərmələr · Saxlama lotları · Ziyan» behind «Daha çox ▾» / «Daha az ▴»; an active hidden
tab is shown in the main row (owner 16.10 M2 D4, P:16742-16747). Tab `padding:8px 15px;border-radius:9px;
font-size:13px;font-weight:600;min-height:36px`, active `#16a34a/#fff`, idle `#fff/#475569` + `1px solid #e2e8f0`;
«Daha çox» adds `border-style:dashed` (P:16744, P:16747). Lock chip right (`margin-left:auto`), `lock` 12px; text
«Dövr kilidi» (dashed `#cbd5e1`, `#64748b`), «Kilid: {dd.mm.yyyy}» (`#fffbeb/#b45309`, border `#fde68a`) or «Kilid:
bağ-bağ» when farms differ in «Bütün bağlar»; `padding:8px 13px;border-radius:9px;font-size:12px;font-weight:700`
(P:15937-15938). Title tooltip «Dövr kilidi — bağlanmış aya qeyd yazılmır» (P:1395).

### 1.4 Roles

| Role     | Prototype `maliyye` (P:7755-7760)       | Backend (S8:52-68, S9:40-57, PFn:81, PAc:30, S16:165)                                                                                             |
| -------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sahib    | full (2)                                | all reads; events, sales, cash ops, payments, voids, salaries; period lock (only Sahib); season close / reopen                                    |
| Menecer  | no built-in role (repo = Sahib nav, Q3) | FINANCE READ; writes **only** wage / employee payments (`finance:wage-payments`, AC-7, S9:57, S9:180); no overpay (403); no payment void (S9:174) |
| Mühasib  | full (2, QS-065, P:7759)                | full write incl. cancel and salaries; lock 403 (S16:166); kassa count S·Mü in the spec (S9:53, not built)                                         |
| Aqronom  | none                                    | none (S8:50, S9:38)                                                                                                                               |
| Operator | none (P:7757)                           | none - module hidden (R-21, S8:50)                                                                                                                |
| Baxış    | view (1, P:7760)                        | read + export                                                                                                                                     |

Repo matrix: Maliyyə Sahib F, Menecer F, Mühasib F, Aqronom –, Operator –, Baxış V (RP §3). Q3 (answered
2026-10-27): Menecer sees what Sahib sees, «feature write rules follow backend RBAC» - so on finance Menecer gets the
read views plus «Ödə» only on wage / employee debts (no «Yeni gəlir / məsrəf», no ×, no lock save). Every finance
reader sees money (FINANCE READ); the masking of CV:206 does not apply inside this module.

## 2. Per view

Page container `agri-view`. Cards `background:#fff;border:1px solid #e2e8f0`. Numbers `class="tnum"`. Tables scroll
horizontally on phones (PT §3 «All other screens keep the scrolling table on mobile», P:63); the finance tables use the
`transform:scaleY(-1)` wrapper so the scrollbar sits on top (P:1491, P:1797, P:3158). Touch targets ≥ 44px on coarse
pointers (P:65-72).

### 2.1 V1 Gəlir (P:1400-1519)

1. **Satış xülasəsi** card `border-radius:14px;padding:18px;margin-bottom:16px`; title `receipt` 16px `#16a34a` 14px/600
   «Satış xülasəsi (təsdiqlənmiş)» (P:1404). Row `flex-wrap:wrap;gap:12px 16px`: labels 11px `#94a3b8`, values 18px/700:
   «Satış gəliri» `#15803d`, «Miqdar», «Orta qiymət» `#0f172a`, «−», «Maya dəyəri» `#dc2626`, «=», right box `#f0fdf4`
   border `#dcfce7` radius 10 «Xalis marja» `#15803d` (P:1405-1413). Note 11px `#94a3b8` (P:1414); amber «məxrəc şübhəli»
   box `#fffbeb/#fde68a` (P:1415-1420); Ziyan chip «Ziyan — bu il: {X} · məlumat üçün — mənfəətə/mayaya daxil deyil ·
   Ətraflı bax →» → tab Ziyan (P:1421-1423). Figures: `GET /v1/finance/income-summary` (built, S8:208) - totals Q50.
2. **Yerli / İxrac satış** «— seçilmiş bağın satışlarından canlı»; empty «Seçilmiş bağda hələ təsdiqlənmiş satış
   yoxdur.»; grid `repeat(auto-fill,minmax(240px,1fr));gap:14px`; card `border:1px solid #f1f5f9;border-radius:12px;
padding:14px`: name 13px/600, price 14px/700 `#15803d`, bar 8px, note «{note} · satışın {share}-i» (P:1425-1437).
   Backend channel cards are SEASON / OFF_SEASON / EXPORT (S8:208, PRg:58) - AN-98, AN-100.
3. **Xidmət / Digər gəlir** (only when rows exist): `hand-coins`, 14px/700, sum right; note «Satış cədvəlinə və maya
   hesabına GİRMİR — məhsul satışından ayrı gəlir axını.»; rows «{GS-№} · {tarix}», «{kateqoriya} — {tərəf}», pay chip
   «nisyə» `#fee2e2/#b91c1c` / «ödənilib» `#dcfce7/#15803d`, amount, × void 24px (P:1438-1457, P:10030-10033). No
   backend - AN-97.
4. **Məhsul qalığı — bu sezon**: `scale` 15px; note «Törəmə hesab: tamamlanmış yığım faktları − satışlar (bağ + sort,
   sezon başlanğıcından). Stok modeli deyil — qeydlərdən canlı.»; empty «Bu sezon hələ yığım/satış qeydi yoxdur.»; rows
   «{bağ} · {sort}», «yığılıb {X}», «satılıb {Y}», «qalıq {Z}» (red when negative), amber over-line (P:1458-1474).
   Backend `GET /v1/finance/product-balance` (built, S8:208).
5. **Filter bar** `border-radius:14px;padding:12px 16px;margin-bottom:14px`: search «axtar: məhsul, müştəri, partiya,
   məbləğ…», selects «Yerli + İxrac», «Ödəniş — hamısı», «Status — hamısı», two dates, count chip `#f0fdf4/#15803d`,
   «Təmizlə» (P:1475-1490). Backend list filters `farmId, kind, payment, status, categoryId, from, to`; no text, party,
   channel filter (S8:54) - AN-93.
6. **Table** `min-width:1000px;table-layout:fixed` (P:1491); head (sortable) «Müştəri / Sənəd · Tarix · Məhsul ·
   Miqdar · Qiymət/kq · Satış növü · Ödəniş · Məbləğ» + sticky «Əməliyyat» 96px (P:8937, P:1493-1495). Row: party 13px +
   `GS-№` 10.5px, date 12px, product + lot `LT-№`, qty, price, channel chip, pay chip, amount 13px/600; actions eye
   32px `#eff6ff/#bfdbfe` + × 32px `#fecaca` (P:1497-1512). Void rows struck through and kept (S8:90).

### 2.2 V2 Məsrəf (P:1706-1832)

1. **Ümumi məsrəf** card `border-left:4px solid #ea580c;border-radius:12px;padding:16px 18px`: label 12.5px `#64748b`,
   value 22px/700 `#ea580c`, sub «{il} il · işçilik, dərman, gübrə, yanacaq, su»; year select (`min-height:44px`,
   options = years with records + «Bütün illər», default current calendar year, owner 19.10) (P:1709-1714,
   P:10797-10803). Total = server - AN-94.
2. **Aylıq maaşlar** card: `users` 16px, 14px/600, sub «{N} aylıq işçi · {ay}: {k} hesablanıb, {m} qalır» or «Aylıq
   maaşlı işçi hələ yoxdur — «İşçi əlavə et» ilə yaradın; qeydlər Reyestr → İşçilər tabında saxlanır.» (P:11923);
   button «Maaş hesabla» green (or «İşçi əlavə et» outline) (P:1715-1722). Opens F10; backend `GET
/v1/finance/salaries?farmId&month` (S8:215).
3. **Veriləcəklər** strip (only when debts exist): card `border:1px solid #fecaca;border-radius:14px;padding:14px 18px`,
   `alert-circle` red, «Ödənilməmiş borclar (tərəf üzrə canlı balans, {scope}) — cəmi {X}»; chips `#fef9f9/#fee2e2`:
   party, type 10.5px, amount `#b91c1c`, «gecikib N gün» `alarm-clock` chip, green «Ödə» (write roles) (P:1723-1747);
   «{N} daha — hamısına bax» dashed opens the full-list modal `max-width:640px;max-height:85vh` «Veriləcəklər — tam
   siyahı» with search «Tərəf adı ilə axtar...», empty «Axtarışa uyğun borc tapılmadı» (P:1748-1773). Rows = payable
   balances (`GET /v1/balances?farmId&side=…`, S9:176) + wage debts (`/balances/wages`) + employees
   (`/balances/employees`) merged - AN-104.
4. **Filter bar**: «axtar: tərəf, sənəd №, təsvir, məbləğ…», «Status — hamısı» (veriləcək · qismən · ödənilib · ləğv ·
   köhnə qeyd), «Kateqoriya — hamısı», two dates, count «{N} nəticə», «Təmizlə» (P:1774-1792, P:9036).
5. **Category groups**: card per category, header `padding:13px 20px` name 14px/600 + total 14px/700 `#ea580c`; table
   `min-width:900px` «Tərəf / Sənəd · Tarix · Kateqoriya · Təsvir · Status · Məbləğ · Əməliyyat» (P:1794-1808). Row click
   = detail F6; row actions «Ödə» (`#f0fdf4/#bbf7d0`, only owed rows with remaining > 0), eye, × (P:1809-1826,
   P:9000-9016). Status badge colours: ödənilib `#dcfce7/#15803d`, qismən `#ffedd5/#c2410c`, borc `#fee2e2/#b91c1c`, ləğv
   `#fee2e2/#b91c1c`, other grey (P:8229-8246). Partial rows show the **remaining** amount (P:9008). Rows include auto
   rows (`MA-` purchases, `Sİ-` labour, `YN-` fuel, `MW-` salary) - read-only, void via the source (S8:89, Q45 a).
   Paging: 25 rows overall, 10 per group, «Daha {N} göstər ({M} qalıb)» / «Göstər — {N} qeyd» (QS-064, P:9037-9040).

### 2.3 V3 Kassa & Balanslar (P:2014-2190)

1. **Section cards** grid `repeat(auto-fit,minmax(185px,1fr));gap:12px` (P:2017): «Bu gün» («{out} / {in}», sub
   «verəcəyik N · alacağıq M»), «Alacaq — kənar», «Alacaq — bağlararası», «Verəcək — kənar», «Verəcək — bağlararası»
   (P:12692-12693). Card `border-radius:14px;padding:13px 16px`, active `#f0fdf4` + `1.5px solid #4ade80`; a zero
   inter-farm card is muted `padding:9px 14px;#f8fafc;1px dashed #e2e8f0`, value 14px/600 `#64748b`; else value
   19px/700 (blue `#0369a1` / red `#dc2626`) (P:12688-12691). Default section «Bu gün» (Task 21, P:12686). Totals = AN-104.
2. **Bu gün** (P:2026-2070): two cards `repeat(auto-fit,minmax(min(100%,340px),1fr))`: «Verəcəyik — bu gün» (`arrow-up-right`
   red, note «Ödəniş günü bu gün olan və ya keçmiş açıq borclar: işçi/briqada (kateqoriyanın qrafiki ilə) və
   təchizatçı.») with amber salary rows «{bağ} maaşları · N işçi» chip «Maaş · təsdiq gözləyir» + «Təsdiqlə» (opens
   F10) and debt rows (type chip, «bu gün» amber / «gecikib N gün» red chip, amount, «Ödə» `wallet`); «Alacağıq — bu gün»
   (`arrow-down-left` green, «Ödəniş tarixi bu gün olan və ya keçmiş açıq nisyə qeydləri.», «Ödəniş al»). Empty «Bu gün
   heç nə yoxdur.»; footer «İşçi ödəniş qrafiki: Reyestr → Günəmuzd kateqoriyaları → kateqoriyanı redaktə et → «Ödəniş
   qrafiki».» (P:2069, logic P:9108-9121). Due of wage debts is derived from the category schedule (R-38, BH:299) - AN-103.
3. **Alacaq — kənar tərəflər** «— müştəri balansları + nisyə, bizə borcludurlar» (P:2074); aging chips (`0-30 / 31-60 /
61-90 / 90+`, click filters, «Hamısı ×», P:9175-9179); empty «Seçilmiş bağda açıq alacaq yoxdur.»; row click / eye →
   party detail F11, «Ödəniş al» (P:2071-2090). Backend `GET /v1/balances` (aging on receivables, S9:176).
4. **Verəcək — kənar tərəflər** «— təchizatçı və işçi/briqada, biz borcluyuq» (P:2093); chips: type («Hamısı»,
   Təchizatçı, İşçi / briqada …), sort «Məbləğ ↓ / Tarix ↓», date range «Bu tarixdən / Bu tarixə» + «təmizlə», amber
   range sum (P:2094-2106, P:9092-9103); empty «Seçilmiş bağda açıq verəcək yoxdur.»; row «Ödə»; schedule chip on wage
   rows cycles weekly → 2 weeks → monthly (P:2111). Filters / sort / payable aging = AN-104.
5. **Alacaq / Verəcək — bağlararası** «— NET qalıq: digər bağlar bu bağa borcludur» / «… bu bağ digər bağlara
   borcludur»; rows desc + tag, «son hərəkət {tarix} · {gross}», amount 14px/700, «Qaytar» (prefilled reverse transfer);
   footer «Kassa köçürmələri + material transferləri (TR-№) birlikdə, cüt-cüt NET hesablanır. …»; empty «Seçilmiş bağın
   bağlararası alacağı yoxdur.» / «… verəcəyi yoxdur.» (P:2120-2153). No backend - AN-102.
6. **Kassa cards** grid `repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-top:18px` (P:2162): in «Bütün bağlar» first
   «Ümumi kassa qalığı» `border-left:4px solid #16a34a`, 22px/700 `#15803d`, «Hər bağın hesabı ayrı» (P:2163); per farm
   «{bağ} — kassa qalığı» 20px/700, «indi kassada olan real pul», «son sayım: {tarix} · uyğun / ±X» or «sayım
   aparılmayıb», button «Kassanı say» `calculator` (Sahib / Maliyyə full, P:12541-12545) (P:2164). Backend `GET
/v1/accounts/cash` (built, S9:170); last count + total = AN-101, AN-117.
7. **Kassa hərəkətləri** (P:2166-2187): header `book-open` 15px/600 + «— TƏK jurnal: seçilmiş bağın BÜTÜN pul giriş-çıxışları
   - ödəniş qəbzləri (ləğv də burada), ən yenisi üstdə · sətrə klik → ətraflı»; search «hərəkətlərdə axtar…» 180px;
     kind chips «Hamısı · Satış · Məsrəf & Sərmayə · Anbar alışı · Köçürmə · Mədaxil/Məxaric · Sahibkar çıxışı · ÖD —
     alınan · ÖD — verilən» (P:9207); hints for Satış / Anbar alışı «Burada yalnız NAĞD satışlar görünür …» (P:9210);
     ÖD sum strip «Cəmi alınan: +X · N qəbz» (P:9220); empty «Hələ kassa hərəkəti yoxdur — satış, məsrəf, köçürmə və
     ödənişlər burada xronoloji görünəcək.»; table «Tarix · Təsvir · Kassa · Mədaxil · Məxaric» (P:2180); void ÖD rows
     struck with «LƏĞV · {səbəb}»; × on live ÖD rows (P:9218); 25 rows then «+N daha köhnə hərəkət göstərilmir — …»
     (P:9225). Backend `GET /v1/accounts/cashbook?farmId&q&from&to&page` with `description` + `what` (S9:43, S9:177);
     kind filter, void rows, sum = AN-105; offset paging replaces the 25 cut (S9:131).

### 2.4 V4 Maya dəyəri (P:1521-1704)

Built in the backend (W4b): `GET /v1/finance/maya`, `/maya/categories`, `/maya/explain` (paged), all with `seasonId`
(S8:208); the repo already reads `/finance/maya` (`src/features/plantings/api/plantingsApi.ts:68`, AN-45) and the
season modals (PLS). Layout: card title `calculator` «Maya dəyəri — canlı, sezon üzrə»; season chips with «ARXİV» +
«Cari sezon» back, «Sezonları idarə et» `calendar-range` (P:1524-1538); attention accordion (P:1539-1555); empty
«Hələ sezon daxilində kvartala bağlı xərc və ya yığım faktı yoxdur. Axın: Məsrəf qeydində kvartal bölgüsü → Sahə
işlərində «Məhsul yığımı» tamamlananda sort bölgüsü → maya burada avtomatik çıxır.» (P:1557); «Bağ üzrə meyvə mayası —
sortlar üçün meyvəyə klikləyin» green table «Meyvə / sort · Yığım · Sezon xərci · Maya · Satış · Marja» (P:1559-1570);
«Kvartallar üzrə — {N} · sətrə bas, sort-sort açılışı gör» with product select and «Proqnoz» toggle (forecast columns
«Gözlənilən · Proqnoz maya · Gözlənilən gəlir», violet `#f5f3ff`, P:1574-1590), sortable heads «Kvartal · Sortlar ·
Yığım · Sezon xərci · Maya» (P:12042), sort rows (P:1610-1625); amber unallocated / «maya NATAMAM» notes (P:1633-1638);
«Xərc-izahat — qeyd-qeyd» with kvartal select, sort search, tip select, «axtar: tərəf, sənəd №, təsvir», strip
«SEÇİM ÜZRƏ XƏRC · YIĞIM · ORTA MAYA», «PUL HARA GEDİB» bars, rows with parts, «Daha …» (P:1640-1702). Average maya only
for a picked variety, never a blend (S8:80). Forecast, attention list and explain `q` / tip filters = AN-114.

### 2.5 V5 Sərmayə (P:3122-3180)

Cards grid `repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-bottom:18px`: «İlkin sərmayə» `border-left:4px solid
#0f172a`, 22px/700 or grey «yazılmayıb», sub «bağa indiyədək qoyulmuş pul — kassaya və mayaya toxunmur» / «bütün
bağların cəmi — dəyişmək üçün yuxarıdan bağ seçin», inline edit (Sahib, one farm, audit; P:3126-3131, P:10805-10815);
«Qeyd olunan sərmayə» `border-left:4px solid #0ea5e9` 22px/700 `#0369a1` + sub; «Niyə ayrılır?» `#f0fdf4` «Sərmayə bir
dəfə qoyulur (capex). Məsrəf hər il təkrarlanır və maya dəyərinə girir.» (P:3132-3140). Filter bar «axtar: kateqoriya,
tərəf, sənəd №, məbləğ…», status (veriləcək · qismən · ödənilib · ləğv · «köhnə qeyd (ödəniş izlənmir)», P:10792),
category, dates (P:3142-3155). Table «Sərmayə qalemləri» `landmark`, `min-width:920px` «Kateqoriya / Sənəd · Tarix ·
Tərəf · Təsvir · Status · Məbləğ · Əməliyyat» (132px), amount `#0369a1`, actions «Ödə» / eye / × (P:3156-3178). Rows
= `kind CAPEX` events + CAPEX purchases (`MA-`). «İlkin sərmayə», totals and «Sərmayə itkisi» = AN-113, AN-94.

### 2.6 V6 Göndərmələr (P:1834-1885) - iteration 2

Card «Göndərmələr — partiya mayası» `truck`; stat tiles `repeat(auto-fit,minmax(150px,1fr))` «Göndərmə · Gəlir · Net
mənfəət» (+ «{ok} tam-mayalı · {n} natamam») (P:12364-12370); tabs «Açıq · N / Sonlandırılmış · N / Hamısı · N»
(`#0f172a` active, P:12359), season select «Bütün sezonlar» / «Sezon {il}», search «axtar: sənəd, alıcı, məhsul…»;
table `min-width:780px` «Sənəd · Alıcı · Məhsul · Çəki · Gəlir · Tam maya · Net mənfəət» (+ «marja X%» / «maya
natamam»), amber «{N} gündür açıqdır · hədd {M}»; empty «Bu filtrdə göndərmə yoxdur.» / «Hələ göndərmə yoxdur — məhsul
satışı (Gəlir) yazılanda burada avtomatik görünür.»; 20 per page (P:1837-1882, P:12349-12354). Row → F6 with the
shipment cost card, «Göndərməni sonlandır» / «Yenidən aç» (Sahib) (P:3392-3441). One sale = one shipment (SSL:20).
No backend - AN-112.

### 2.7 V7 Saxlama lotları (P:1887-1938) - iteration 2

Bar: search «axtar: LT-№, məhsul, sort, yer…», chips «Hamısı · Açıq · Yekun» (P:12235), count; blue note «Lot =
SATIŞSIZ göndərilən məhsul partiyası (soyuducu, kənar anbar və ya elə bağda). …» (P:1896); empty text (P:12232);
table `min-width:900px` «LT-№ (+ «ALIŞ» chip) · Tarix · Məhsul · sortlar · Yer · İlkin · Qalıq · Tam maya · ₼/kq · Yaş ·
Status» (P:1902-1934). Modals: «Yeni saxlama lotu» (source «Öz yığımı / Alış (ticarət malı)», date, farm, product, sort
lines, place «Öz yerimizdə / Kənar tərəfdə», warn days, alış payment «Nağd (kassadan) / Nisyə»), lot card (sort
balances, cost card, «+ Xərc əlavə et», «Yekunlaşdır» / «Yenidən aç (səbəblə)» Sahib) (P:4180-4410). R-40..R-45 (BH:555-560).
No backend - AN-111.

### 2.8 V8 Ziyan jurnalı (P:1940-2012) - iteration 2

Stat cards `repeat(auto-fit,minmax(185px,1fr))`: «ÜMUMİ ZİYAN DƏYƏRİ» (sub «dəyəri yazılmış N/M qeyd — maya/mənfəətə
GİRMİR»), «AĞAC İTKİSİ», «QEYDLƏR» («N əl · M avto (ağac itkisi + sayım fərqi)») (P:13613-13616). Blue note «Ziyan
MƏSRƏF DEYİL — …» (P:1964); category chips «Hamısı · Ağac itkisi · Məhsul · Material · Sayım fərqi · Texnika ·
İnfrastruktur · Digər» (P:13578); search «axtar: obyekt, səbəb, kim…», dates (+ «Aralıq tərsdir»), «Təmizlə», «CSV»
(P:1968-1980); empty (P:13606); months with rows (date, kind chip, object, reason, qty red, value or «₼ dəyər» dashed
button, × delete) (P:1985-2008). Sources: tree losses (plantings), stocktake shortages and disposals (materials, MS
§6), lot close remainder (R-42), zero-harvest season (R-07d, but owner Q5 c «Ziyan adı yox», OQ2:144). No backend
table (S8:178) - AN-110.

## 3. Forms

Drawers (PT §10): width `min(80vw,840px)` for gəlir / xərc / sərmayə, `700px` for kassa, full width on phones
(P:8450); titles «Yeni gəlir · Yeni məsrəf · Yeni sərmayə · Kassa əməliyyatı» (P:16411); subtitles «Nağd satış kassaya
düşür; nisyə satış müştəri borcunu yaradır» · «Kvartal bölgüsü maya dəyərinə gedir; «veriləcək» təchizatçı borcu
yaradır» · «Birdəfəlik qoyuluş (capex) — maya dəyərinə girmir» · «Köçürmə, mədaxil-məxaric və sahibkar çıxışı kassa
balansını dəyişir» (P:16455); footer «Ləğv et» / «Gəliri qeyd et · Məsrəfi qeyd et · Sərmayəni qeyd et · Əməliyyatı qeyd
et», grey `#cbd5e1` while invalid (P:6049-6050, P:16452). Labels 12px/600 `#334155` mb 6px, controls `border-radius:9px;
padding:10px 12px;font-size:13.5px`. Persons pickers «işçi axtar…» are the shared `SearchSelect` (MS / task_plan 16
picker parity). Every write sends `clientUuid` (S0:133); every date is checked against R-52 (423) and the prototype
lock toast «Dövr bağlıdır ({bağ}): {tarix} və əvvəli kilidlidir. Yalnız Sahib Maliyyədəki kilid çipindən aça bilər.»
(P:7649) maps `details.lockDate` (S16:176). Past-date chip «Keçmiş tarixə yazırsınız: {tarix} (dünən / N gün əvvəl)»
(P:7651-7652) is a date-format display only **(inferred - allowed formatting)**.

### 3.1 F1 Gəlir drawer (P:5664-5832)

Defaults: farm = active farm, kind `sale`, pay «ödənilib», ship days 30, date today (P:16435).

| #   | Field                           | Prototype                                                                                                                                                            | Backend `POST /v1/finance/sales` (PSl:16-31, S8:205, S8:209)                                                               |
| --- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1   | Bağ / Tarix *                   | select + date (P:5667-5670)                                                                                                                                          | `farmId`, `businessDate` (R-52 423)                                                                                        |
| 2   | Gəlir növü                      | «Məhsul satışı» / «Xidmət / Digər gəlir» (P:5671-5677); other: «Kateqoriya *» (registry Gəlir cats + «+ Yeni gəlir kateqoriyası…», P:15342), «Məbləğ (₼) *»          | sale only; other income **not built** - AN-97                                                                              |
| 3   | Məhsul & sort *                 | «— bağın əkmə qeydlərindən», «sort axtar…», «Digər məhsul…» → «məhsul adı — məs. Gala alma» (P:5685-5687); no-planting amber (P:15485)                               | `varietyId` or `productName` (one), «Digər məhsul» out of maya (S8:86, PSl:25)                                             |
| 4   | Miqdar (kq) * / Qiymət (₼/kq) * | numbers (P:5690-5691)                                                                                                                                                | `quantityGram`, `price` qəpik/kq                                                                                           |
| 5   | Məbləğ                          | green read-only box (P:5692)                                                                                                                                         | amount in SQL (PSl:25) - preview AN-96                                                                                     |
| 6   | Stock line                      | «Bu sezon: yığılıb X kq · satılıb Y kq · qalıq Z kq» + amber over text (P:5695-5704, P:15352)                                                                        | `GET /v1/finance/product-balance` (S8:59, S8:208); over = amber, no block (S8:86)                                          |
| 7   | PHI sale gate                   | amber «PHI POZULMUŞ YIĞIM: …» + «Səbəb (məcburi)» (P:5707-5712, P:15469)                                                                                             | **not built** - AN-98                                                                                                      |
| 8   | Source / lots                   | «Öz yığımı / Lotdan»; «Lotdan götür (saxlama lotu) …» lines (P:5713-5754)                                                                                            | lots not built - AN-111 (iteration 2)                                                                                      |
| 9   | Satış növü                      | «Yerli / İxrac» (P:5756); İxrac → «Təyinat — HARA ixrac olunur *», «Bazar / qeyd» (P:5772-5777)                                                                      | `channelId` (SEASON · OFF_SEASON · EXPORT); `dest` R-44 not built - AN-98                                                  |
| 10  | Müştəri *                       | «— Reyestrdən», «müştəri axtar və ya yeni ad yaz…», «Uyğun müştəri tapılmadı.» (P:5757-5770)                                                                         | `partyId` CUSTOMER; owner 2026-09-30: required for nisyə, optional for cash (S8:103) - prototype requires always (P:15472) |
| 11  | Ödəniş                          | «Ödənildi · Nisyə (borc) · Köhnə qeyd»; «Kassa — bağa bağlıdır» (P:5779-5780)                                                                                        | `payment PAID · OWED · RETRO`                                                                                              |
| 12  | Göndərmə xatırlatması (gün)     | default 30 (P:5783)                                                                                                                                                  | **not built** - AN-112                                                                                                     |
| 13  | Gözlənilən ödəniş tarixi *      | nisyə only; < sale date → «Gözlənilən ödəniş tarixi satış tarixindən əvvəl ola bilməz.»; past but ≥ sale → amber + «Səbəb (ən azı 5 simvol)» (P:5786, P:15370-15378) | `dueDate` required on OWED, ≥ today else 422 (PSl:26, S8:85) - conflict, AN-98                                             |
| 14  | Beh (₼)                         | nisyə; «Beh dərhal kassaya girir və MƏHZ bu satışın borcunu azaldır (avto ÖD qəbzi); qalıq nisyədə qalır.» (P:5789)                                                  | **not built** - AN-99                                                                                                      |
| 15  | Qəbul edən *                    | cash, or beh; «Nağdda satışın pulunu, nisyə+behdə BEHİ qəbul edəndir; …» (P:5792)                                                                                    | `receivedById` required on PAID (PSl:26)                                                                                   |
| 16  | Tara on sale                    | toggle «Yüklə qayıdan tara getdi …» lines «Qayıdır / Qayıtmır» (P:5797-5828)                                                                                         | tara not built (MS AN-90)                                                                                                  |
| 17  | Qeyd                            | «məs. LOT nömrəsi, çatdırılma şərti» (P:5830)                                                                                                                        | `note`; `seasonId?` server default (S8:209)                                                                                |

### 3.2 F2 Məsrəf drawer (P:5834-5944)

Defaults: category «Əməliyyat», scope «bag», one empty line, paid, today (P:16436).

| #   | Field                       | Prototype                                                                                                                                                                                                        | Backend `POST /v1/finance/events` `kind EXPENSE` (PFn:78, S8:202, S8:201)              |
| --- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 1   | Bağ / Tarix *               | select + date; past-date chip (P:5838-5839)                                                                                                                                                                      | `farmId`, `businessDate`; R-52; R-07f `lateReason` for a closed season (S8:210)        |
| 2   | Kateqoriya *                | «— Reyestrdən», «kateqoriya axtar…» (P:5842)                                                                                                                                                                     | `categoryId` of type EXPENSE (R-06)                                                    |
| 3   | Tərəf                       | «— «veriləcək»də məcburi», «təchizatçı axtar və ya yeni ad yaz…» (P:5843-5856)                                                                                                                                   | `partyId?`, required on OWED; deleted → 422 `3.10.5-fk` (S8:199)                       |
| 4   | Xərcin əhatəsi              | «Ümumi bağ xərci / Kvartal üzrə bölgü», note «Kvartala düşən xərc sort mayasına gedir; …» (P:5858-5863)                                                                                                          | no lines = farm-level; lines = target (S8:26)                                          |
| 5   | Məbləğ (₼) * or lines       | single amount; or lines «kvartal axtar…», «₼ *», «sort axtar… (boş = hamısı)», «cərgə — məs. 1-15 (istəyə görə)», group note, errors «Cərgə intervalı xətalıdır — …», «+ Kvartal əlavə et», «CƏMİ» (P:5864-5888) | `amount > 0`; `lines[{parcelId, varietyId?, rowRanges?, amount}]`, Σ = amount (PFn:78) |
| 6   | Göndərməyə / Lota bağla     | shipment chips, lot chips, «Lota bağla …» (P:5890-5923)                                                                                                                                                          | `gsLinks` / `lotLinks` not built - AN-112, AN-111                                      |
| 7   | Ödəniş                      | «Ödənildi · Veriləcək (borc) · Köhnə qeyd»; «Kassa — bağa bağlıdır» `{bağ} kassası · qalıq X` (P:5925-5926, P:15604)                                                                                             | `payment PAID · OWED · RETRO`; no due date in the prototype form (PFn:51)              |
| 8   | Tapşırıq verən * / Ödəyən * | pickers; note «Sistemə yazan: {ad} (profildən — iz). «Ödəyən» yalnız pul çıxanda; …» (P:5928-5935)                                                                                                               | `assignedById` (not RETRO), `paidById` (PAID) (R-26, S8:105)                           |
| 9   | Texnika                     | «— yanacaq/təmir xərcini texnikaya bağla (istəyə bağlı)» (P:5936)                                                                                                                                                | `machineId?` EXPENSE only (422 `3.8.5-machine`, S8:201)                                |
| 10  | Overdraft box               | `octagon-alert`, «Kassada bu məbləğ yoxdur (qalıq X) — nağd ödəniş BLOKLANIB, …» + «Sahibkar qoyuluşu yaz (mədaxil)» → F4 prefilled (P:5938-5940, P:15606-15607)                                                 | 409 `OVERDRAFT` (R-01); live box = preview AN-96                                       |
| 11  | Late-season amber           | «Bu tarix BAĞLI sezona düşür ({sezon}) — arxivdəki maya dəyişəcək. Qeyd sahəsində səbəb yazın (məcburi).» (P:5941, P:15664)                                                                                      | 422 `R-07f` without `lateReason` (S8:210) - gate in preview AN-96                      |
| 12  | Qeyd                        | «məs. hansı iş üçün» (P:5942)                                                                                                                                                                                    | `note`                                                                                 |

### 3.3 F3 Sərmayə drawer (P:5946-5991)

Info `#eff6ff` «Bura yalnız **miqdarsız qoyuluşlar** yazılır: quyu, torpaq işləri, podratçı xidməti, texnika, tikili.
Mal alışı (ting, parsinka, məftil…) **Materiallar & Anbar**-dan qeyd olunur — …» (P:5949). Fields: Bağ, Tarix *,
«Kateqoriya *» (CAPEX cats, «kateqoriya axtar və seçin…»), «Obyekt» («obyekt/kvartal axtar…», one parcel), «Tərəf» («—
«veriləcək»də məcburi»), «Məbləğ (₼) *», «Ödəniş» «Ödənildi / Veriləcək (borc)» (no «Köhnə qeyd» button, though the
handler exists, P:15700), «Kassa — bağa bağlıdır», Tapşırıq verən / Ödəyən, overdraft box + «Sahibkar qoyuluşu yaz
(mədaxil)», note «məs. 3 270 ağac, damla xətti 4 kvartal» (P:5950-5990). Backend: same `POST /v1/finance/events` with
`kind CAPEX`, category of type CAPEX, `lines` with the object parcel (PFn:78); RETRO is allowed for CAPEX (S8:202).

### 3.4 F4 Kassa drawer (P:5993-6044)

Defaults: op `transfer`, dir `in`, debt true, today (P:16438). «Əməliyyat növü» «Bağlararası köçürmə · Sahibkar
çıxışı · Mədaxil (digər) · Məxaric (digər)» (P:15708) + description per op (P:15729-15734).

- Transfer, one farm active: «Bağ — yuxarıda seçilmiş aktiv bağ» box «{bağ} kassası · qalıq X», «İstiqamət» «Pul gətir
  — digər bağdan / Pul göndər — digər bağa», «Digər bağ» select «— bağ seçin *» (QS-025) (P:5997-6003); «Bütün bağlar»:
  «Haradan» / «Haraya» selects with balances (P:6004-6009); checkbox «Borc münasibəti yaradır — alan bağ verəcəkli
  olur (bağlar-arası alacaq/verəcək)» (P:6011).
- Other ops: «Kassa — aktiv bağa bağlıdır» or a select (P:6013-6020); «Tərəf (istəyə görə)» «pul kimdən gəlir / kimə
  gedir» for mədaxil / məxaric (P:6021-6023).
- «Məbləğ (₼) *», «Tarix *»; overdraft box «{bağ} kassasında qalıq X — bundan artıq köçürmək / çıxarmaq olmaz, kassa
  mənfiyə düşə bilməz.» (P:6024-6030, P:15726); «Qeyd — məxaricdə məcburi» «məs. bank kreditinin qaytarılması», error
  «Məxaric üçün səbəb qeydi məcburidir — xərcdirsə, Məsrəf modulunda yazın.» (P:6031); persons: transfer / çıxış /
  məxaric → Tapşırıq verən * + Ödəyən * (F-6, P:15741); mədaxil → «Qəbul edən * — pul kassaya girir» (P:6039-6042).

Backend `POST /v1/cash-operations` (built, PFn:89, S9:44, S9:170): `op`, `farmId`, `counterFarmId` (transfer),
`amount`, `businessDate`, `partyId?` **(inferred name)**, persons, `note` (CASH_OUT ≥ 3, S9:90), `clientUuid`; R-01 on
every out; R-52 on both farms of a transfer (S16:194). «Pul gətir» maps to `farmId` = other farm, `counterFarmId` =
active farm **(inferred)**. No `debt` flag (S9:145 №49) - Q51, AN-102. `OPENING` exists in the backend (once per farm,
PFn:80) but not in the prototype - Q52.

### 3.5 F5 Payment modal (P:3219-3270)

Modal `max-width:440px;padding:22px`, overlay `rgba(15,23,42,.44)`; title `wallet` «Ödə — {tərəf} · {№}» / «Ödəniş al
— …» (P:15790). Intro: «Qeydin qalığı: X — bu ödəniş məhz {№} qeydinə bağlanır; qismən ödəniş mümkündür.» / «Qalıq
borc: X — … Müştəri ödənişi əvvəlcə ən köhnə nisyəni bağlayır, artığı balansa gedir.» / «Qalıq borcunuz: X — …»
(P:16050-16055). Breakdown «BU BORC HANSI QEYDLƏRDƏN İBARƏTDİR — AÇIQ QALIQLAR» rows (№, date, desc, remaining,
«SEÇİLİB», pick) + note (P:3226-3240, P:15826). Over-max amber «… Artıq X tərəfin balansına avans kimi düşəcək …»
(P:16057). Fields «Məbləğ (₼) *», «Kassa — aktiv bağa bağlıdır», «Ödənişi tapşıran *» (out only), «Ödəyən * / Qəbul
edən *» (P:16603), note «… (öhdəlik təsdiqi ≠ ödəniş təsdiqi).», overdraft «{bağ} kassasında qalıq X — bundan artıq
ödəmək olmaz.», «Tarix *» `min` = debt date, error «Ödəniş tarixi borcun yaranma tarixindən ({tarix}) əvvəl ola
bilməz — …» (targeted only, B10), «Qeyd», «İmtina» / «Ödənişi qeyd et» (P:3243-3268, P:15761-15768).

Backend: party → `POST /v1/payments` `{farmId, partyId, direction, amount, businessDate, targets[], persons, note,
clientUuid}` (names **(inferred)** except `direction`, `targets[]`, PAc:24, S9:174); one ÖD with many targets
(owner §24 Q2 a) - the prototype writes one ÖD per picked record (P:15775-15786); wage (party-less brigade) →
`POST /v1/payments/wages` line by line (AC-c, AC-7); monthly employee → `POST /v1/payments/employees` `eventIds?`
(S9:180). Open items: `GET /v1/balances/{partyId}?farmId` (receivables / payables with `remaining`, `ageDays`,
`dueDate`, `overdueDays`), `/balances/wages`, `/balances/employees/{id}` (S9:176, S9:180). Errors: 409 `OVERDRAFT`, 422
`3.9.5-target` (wrong side / other farm), 422 `3.9.5-payee` (deleted party), 403 Menecer over the debt
(`details.owed`, S9:180), 423 R-52.

### 3.6 F7 Void modal (P:3906-3925)

Modal `max-width:430px`; tile 38px `#fee2e2` `x-circle`; title «Maliyyə qeydini ləğv et?»; meta «{№} · {növ} ·
{məbləğ}»; text «Qeyd jurnalda üstüxətli qalır (kağız dəftər prinsipi); kassa və balans təsiri avtomatik geri
qayıdır.»; textarea «Ləğv səbəbi (məcburi) — məs. səhv məbləğ yazıldı» (≥ 3, P:16069); amber FIFO-cover warning «Bu
qeydə ödənişlərdən … pay düşüb — ləğv etsən həmin məbləğ … üçün avansa çevriləcək …» (F-S3, P:16071-16072); red blocks:
spent cash income / spent incoming ÖD, debt with payments, touched purchase batch (P:16078-16079); «İmtina» / «Ləğv et»
red. Prototype extra blocks: transfer needs both farms in scope; deleted / inactive party (P:16087-16096).

Backend: events `POST /v1/finance/events/{id}/cancel` (manual, sales, MW-; auto rows 422 - void the source), cash ops
`POST /v1/cash-operations/{id}/cancel`, payments `POST /v1/payments/{id}/cancel`, purchases `POST
/v1/purchases/{id}/void` (MS §4.1) (S8:57, PFn:91, S9:45, S9:52). Answer order 409 → 423 → 422 (S8:199): 409
`OVERDRAFT` (spent cash), 409 `STALE_UPDATE` (second void), 423 `3.9.5-named` (named payment alive), 423 R-52, 422
`3.8.5-party` / `3.9.5-payee` / `3.9.5-employee` (deleted party / employee), 403 `FORBIDDEN_SCOPE` (transfer with one
farm out of scope, S9:45). The FIFO-cover warning and the «spent» pre-checks are server figures - AN-93 flags.

### 3.7 F8 Kassa count (P:6586-6608) - backend not built

Modal `max-width:430px`; title «Kassa sayımı — {bağ}»; «Tarix: {bu gün} · kassadakı nağd pulu sayıb yazın»; grid
«Sistem qalığı» read-only `#f8fafc` 14px/700 · «Sayılan məbləğ (₼) *» «məs. 5 230,50»; diff line «Sayılan məbləği
yazın» / «Fərq yoxdur — kassa uyğundur» / «Artıq: +X» green / «Əskik: −X» amber `#b45309`; «Fərqin səbəbi *» «məs.
qəbzsiz xırda xərc, sayım səhvi» (≥ 5, P:12554); note «Fərq «sayım» kassa qeydi kimi yazılır … səhv sayım Maliyyədə ləğv
edilə bilər.»; «İmtina» / «Sayımı qeyd et». Toasts «Sayım qeyd edildi — kassa uyğundur» / «… qalıq X-a düzəldi»
(P:12560). Spec `POST /v1/cash-counts` S·Mü, adjustment event out of maya, reason ≥ 3 when diff ≠ 0 (S9:31-32, S9:53,
S9:74, S9:97) - AN-101.

### 3.8 F9 Period lock (P:3329-3352)

Modal `max-width:540px;padding:22px 24px`; tile `lock` `#fffbeb`; «Dövr kilidi»; text «Seçilən tarix və ondan əvvəlki
günlər **bağlanır**: o dövrə yeni qeyd yazılmır, tarix dəyişilmir, ləğv olunmur — … Ayın hesabatı veriləndən sonra
bağlayın — hesabat sabah da eyni rəqəmi göstərsin.» (P:3333); info «Hazırkı kilid: …» (P:15939); scope «Yalnız {bağ} /
Bütün bağlara eyni (N)» (P:15920-15924); date + «Keçən ayın sonu» + «Kilidi götür (tarixi boşalt)» (Sahib); amber open
items «Bağlanan dövrdə açıq işlər: N gözləyən plan … · M qiymətsiz material partiyası (Toplu qiymət ver). …»
(P:15918-15919); non-Sahib notice «Dövr kilidini yalnız Sahib və ona həvalə edilən şəxs dəyişə bilər — …»; delegate
note; pull-back block «… Bunu yalnız Sahib edə bilər.»; «Səbəb * — bağlı dövr açılır» «məs. sentyabr satışı gec gəldi»
(≥ 5, P:15911); lock-change notice + «Gördüm»; «Bağla» / «Saxla» `#b45309` (P:3335-3349, P:15936).

Backend `PUT /v1/farm-settings/lock-date` `{farmId, lockDate|null, updatedAt, reason?, alsoFarms[{farmId, updatedAt}]}`
Sahib only; `lockDate` < farm today (422 `R-52-date`), pull back / clear needs reason ≥ 3 (422 `R-52-reason`), 409
`STALE_UPDATE`, others 403; answer `{farms:[… + openItems{pendingWorkRows, pendingAttendanceDays, unpricedBatches}]}`
after the save; read `lockDate` on `GET /v1/farm-settings?farmId` (S16:164-169, S16:238-243). Delegation (R-54) and
the pre-save open-items warning = AN-107. Frontend keeps the stricter reason ≥ 5 (prototype).

### 3.9 F10 Monthly salary (P:3956-4020)

Start-month confirm «Maaş uçotunun başlanğıc ayı» (P:3957-3961); modal title + «{bağ} · məsrəf (Əmək)», «ⓘ necə
işləyir», month input, early-month reason, per employee checkbox, amount, «Ödənildi / Veriləcək», reason when the amount
differs («Səbəb (məcburi) — məs. 15.10-dan işə girib»), advance note, «İndi ödənilən», done line «✓ hesablanıb — …» +
«Ödə — qalıq X», «+ İşçi əlavə et (aylıq maaşlı)», persons, over-kassa error, footer «{N} işçi · X» + kassa line,
«İmtina» / «Təsdiqlə» (P:3962-4018). Backend (W4a, on `main`): `GET /v1/finance/salaries?farmId&month`, `POST
/v1/finance/salaries/calculate` (S·Mü), 409 `DUPLICATE`, 422 `3.8.5-salary`, ≤ 100 rows, `paidNow` → employee ÖD,
advance netting, R-01 on the paid sum (S8:213-216). Start month, early reason, «Bu gün» pending groups = AN-109.

### 3.10 F6 Record detail (P:3355-3443)

Modal `max-width:700px;max-height:85vh`; `receipt` + «{№} · {kateqoriya | məhsul}» (P:15843); lines «Tərəf · Yaranma
tarixi · Qeydin məbləği · Status (ödənilib — … / qismən ödənilib / veriləcək / köhnə qeyd (pul hərəkətsiz) / ləğv
edilib) · Təsvir · Texnika · Qeyd · Tapşırıq verən · Ödəyən» (P:15840-15856); «TARİXİ DÜZƏLT» (user rows, not void;
blocked by lock and by a later targeted payment) + «Məbləğ, tərəf və kateqoriya dəyişmir — …» (P:3368-3378,
P:15882-15896); auto rows «Bu qeyd redaktə olunmur: avto-yaranan … mənbədən idarə olunur.»; «TƏRƏFİN AÇILIŞI — hansı
briqada · neçə nəfər · qiymət» for labour rows; shipment cost card (V6); «BU QEYDİN ÖDƏNİŞLƏRİ»; «Bağla»
(P:3379-3442). Backend `GET /v1/finance/events/{id}` (built FN-4, content per S8:55) - field names AN-95; date edit has
no endpoint (S16:178) - AN-108.

### 3.11 Computed live in the prototype - frontend must NOT compute

| #   | Figure                                                                             | Prototype                          | Backend                                                                              |
| --- | ---------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------ |
| C1  | Kassa balance per farm (opening + income − paid costs ± KS ± ÖD − cash purchases)  | P:8166-8180                        | `GET /v1/accounts/cash` (view `farm_cash_balances`, S9:170)                          |
| C2  | «Ümumi kassa qalığı» (Σ farms)                                                     | P:12566                            | AN-117                                                                               |
| C3  | Cashbook rows, kind filter, text search, ÖD sums, 25-row cut                       | P:9187-9225                        | `/accounts/cashbook` + `q` (S9:177); kind / sum AN-105                               |
| C4  | Party balances, R-24 FIFO allocation, paid / partial / remaining per record        | P:8949-8998, P:9008                | `GET /v1/balances*` (`allocateDebts`, PAc:38); per-row status AN-93                  |
| C5  | Section totals (Bu gün, Alacaq / Verəcək kənar / bağlararası)                      | P:12692                            | AN-104 (+ AN-102)                                                                    |
| C6  | Aging buckets, «gecikib N gün», «bu gün» chips                                     | P:9112, P:9175                     | receivables `ageDays`, `bucket`, `overdueDays`, `dueToday` (S9:176); payables AN-104 |
| C7  | Wage due dates from the pay schedule (R-38), «Bu gün» lists, pending salary groups | P:9108-9121                        | AN-103, AN-109                                                                       |
| C8  | Inter-farm NET pairs (kassa + TR-)                                                 | P:8142-8150                        | AN-102                                                                               |
| C9  | Expense group totals, «Ümumi məsrəf» per year, «Qeyd olunan sərmayə»               | P:8999-9001, P:10795-10803         | AN-94                                                                                |
| C10 | Sales summary (sales, qty, avg price, maya, margin), channel shares                | P:10040, P:10832                   | `income-summary` (S8:208); totals Q50, AN-100                                        |
| C11 | Product balance «yığılıb − satılıb = qalıq», over-harvest amber                    | P:14218, P:15352                   | `GET /v1/finance/product-balance` (S8:208)                                           |
| C12 | Sale amount kq × ₼/kq                                                              | P:5693 (PSl:17)                    | SQL CHECK (PSl:25); preview AN-96                                                    |
| C13 | Expense line «CƏMİ», remaining to split                                            | P:5887                             | server Σ check; preview AN-96                                                        |
| C14 | Overdraft decision (expense, capex, cash op, payment, salary, void of cash income) | P:15605, P:15725, P:15761, P:16078 | 409 `OVERDRAFT`; preview AN-96                                                       |
| C15 | Payment open items, over-max avans amount, min date                                | P:15761-15768, P:16057             | `/balances/{partyId}` items; preview AN-96                                           |
| C16 | Void pre-checks (FIFO cover → avans, spent cash, named payment)                    | P:16071-16079                      | server at cancel; flags AN-93                                                        |
| C17 | Kassa count system figure, difference, direction                                   | P:12547-12551                      | AN-101                                                                               |
| C18 | Maya tables, shares, «PUL HARA GEDİB», explain sums, forecast maya / revenue       | P:12008-12094                      | `/finance/maya*` (S8:208); forecast AN-114                                           |
| C19 | Shipment full maya, net, margin %, age / overdue days, stats                       | P:12330-12371                      | AN-112                                                                               |
| C20 | Lot remainder, maya, ₼/kq, age                                                     | P:12232-12266                      | AN-111                                                                               |
| C21 | Ziyan totals, tree count, manual / auto counts, «bu il» line                       | P:13613-13619                      | AN-110                                                                               |
| C22 | Lock open items (pending plans, unpriced batches), «Kilid: bağ-bağ»                | P:15914-15919, P:15901             | `openItems` after save (S16:169); pre-save AN-107                                    |
| C23 | Salary rows: card amount, advance netting, paid-now cap, totals                    | P:3962-4016                        | `GET /v1/finance/salaries` + calculate (S8:214-215)                                  |
| C24 | Dashboard hero / Borclar (Əldə olan, Olacaq, Alacaq, Verəcək)                      | P:8590-8620                        | `GET /v1/dashboard/summary` (S14:46, S14:60-61)                                      |

Allowed in the frontend: qəpik ↔ manat formatting, date formatting incl. the «N gün əvvəl» chip **(inferred)**,
joining rows by id, sorting returned rows, equality checks that only decide whether a field shows (typed count ≠ shown
system value → reason field, as MS Q43 a), comparing a picked date with the server `lockDate` to pre-warn (the server
still answers 423).

## 4. Backend contract

### 4.1 Endpoints

| Method | Path                                                                                                              | State                     | Notes                                                        | Roles           |
| ------ | ----------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------ | --------------- |
| GET    | `/v1/finance/events?farmId&kind&payment&status&categoryId&from&to`, `/{id}`                                       | built (S8:54-55)          | no text / party / target filter (S8:54)                      | S Mü Me B       |
| POST   | `/v1/finance/events`                                                                                              | built (FN-4)              | EXPENSE / CAPEX, lines, `machineId?`, `lateReason?`          | S Mü            |
| POST   | `/v1/finance/events/{id}/cancel`                                                                                  | built (FN-5)              | manual events, sales, MW-                                    | S Mü            |
| POST   | `/v1/finance/sales`                                                                                               | built (SL-3, S8:205)      | spec path was `/finance/events` (PSl:29)                     | S Mü            |
| GET    | `/v1/finance/income-summary`, `/product-balance`                                                                  | built (W4b)               | `seasonId`                                                   | S Mü Me B       |
| GET    | `/v1/finance/maya`, `/maya/categories`, `/maya/explain`                                                           | built (W4b)               | explain paged; `q` / tip filter ⏳                           | S Mü Me B       |
| GET    | `/v1/finance/salaries`; POST `/salaries/calculate`                                                                | built (W4a)               | 409 `DUPLICATE`                                              | S Mü            |
| POST   | `/v1/seasons/{id}/close`, `/reopen`; PATCH `/{id}`                                                                | built (W4b)               | Sahib only (PLS)                                             | S               |
| GET    | `/v1/accounts/cash`, `/v1/accounts/cashbook?farmId&q&from&to&page`                                                | built (FN-8, M0.4b)       | cashbook `description`, `what`                               | S Mü Me B       |
| POST   | `/v1/cash-operations`, `/{id}/cancel`; GET `/v1/cash-operations`                                                  | built (FN-3, FN-5)        | `OPENING · CASH_IN · CASH_OUT · OWNER_WITHDRAWAL · TRANSFER` | write S Mü      |
| POST   | `/v1/payments`, `/payments/wages`, `/payments/employees`, `/{id}/cancel`; GET `/v1/payments`                      | built (AC-4..AC-9a, W4a)  | wages / employees also Me                                    | S Mü (Me wages) |
| GET    | `/v1/balances?farmId&side`, `/{partyId}`, `/{partyId}/history`, `/nisye`, `/wages`, `/employees[/{id}[/history]]` | built (AC-9, W2, W4a)     | `farmId` required (S9:38)                                    | S Mü Me B       |
| GET    | `/v1/farm-settings?farmId` (`lockDate`); PUT `/farm-settings/lock-date`                                           | built (R-52)              | `alsoFarms[]`, `openItems`                                   | GET all; PUT S  |
| GET    | `/v1/dashboard/summary` …                                                                                         | built (W6b)               | dashboard, not this module                                   | S Mü Me B       |
| POST   | `/v1/cash-counts`                                                                                                 | spec only (S9:53)         | AN-101                                                       | S Mü            |
| GET    | `/v1/inter-farm`, `/v1/accounts/owner-equity`                                                                     | spec only (S9:49, S9:54)  | AN-102                                                       | S Mü Me B       |
| POST   | `/v1/finance/export`; GET `/v1/exports?type=` (`fin · maya · mayaiz`)                                             | spec only (S8:68, S16:42) | AN-115                                                       | S Mü B          |
| -      | lots, shipments, Ziyan, beh, «Digər gəlir», forecast, date edit, lock delegation                                  | missing                   | AN-97..AN-114                                                | -               |

Query names other than those quoted are **(inferred)**. Every list answers `meta {page, limit, total, totalCapped}`
(CV:201).

### 4.2 Fields (request names quoted where the sources name them; others **(inferred)**)

- Event create: `kind`, `farmId`, `businessDate`, `categoryId`, `partyId?`, `amount`, `payment`, `lines[{parcelId,
varietyId?, rowRanges?, amount}]`, `assignedById?`, `paidById?`, `machineId?`, `note?`, `lateReason?`, `clientUuid`
  (S8:25-26, PFn:73, PFn:78, S8:201, S8:210). Response: `id`, `docNo`, `status`, void stamps, `sourceModule`,
  `sourceId`, `machineId` **(inferred beyond `machineId`)**.
- Sale create: `farmId`, `businessDate`, `varietyId` or `productName`, `quantityGram`, `price`, `channelId`, `partyId?`,
  `payment`, `dueDate?`, `receivedById?`, `seasonId?`, `note?`, `clientUuid` (PSl:25-26, S8:209; camelCase **(inferred)**).
- Cash op: `op`, `farmId`, `counterFarmId?`, `amount`, `businessDate`, persons, `note?` (S9:26, S16:194).
- Payment: `direction`, `targets[]` (PAc:24, S9:174); wage payment lines with amount (AC-c′); employee payment
  `eventIds?` (S9:180).
- Cashbook row: `description`, `what` (S9:177); kind values besides `PURCHASE`, `EMPLOYEE` **not specified**.
- Balances: party item `aging`, max overdue, «bu gün» (S9:176); party detail `receivables[] / payables[]` with
  `remaining`, `ageDays`, `bucket` (`AGE_0_30 · AGE_31_60 · AGE_61_90 · AGE_OVER_90`), `dueDate`, `overdueDays`,
  `dueToday` (S9:176); `side` filter instead of `type` (S9:176).
- Period lock: `lockDate`, `updatedAt`, `reason?`, `alsoFarms[]`, answer `openItems{pendingWorkRows,
pendingAttendanceDays, unpricedBatches}` (S16:165-169).

### 4.3 Rules and errors

| HTTP | code / rule                                                 | When                                                                                             | Source                 |
| ---- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------- |
| 409  | `OVERDRAFT` R-01                                            | any cash out over the live farm balance; void of spent cash income / incoming ÖD                 | S9:64, S0:90           |
| 409  | `STALE_UPDATE`                                              | second void; lock `updatedAt` mismatch; stale retro price                                        | S0:89, S16:242         |
| 409  | `DUPLICATE`                                                 | salary month already calculated for the employee                                                 | S8:213, S0:94          |
| 423  | `LOCKED` R-52                                               | effective date ≤ farm `lockDate` (events, sales, salaries, payments, cash ops, voids, purchases) | S16:180-214, S16:238   |
| 423  | `3.9.5-named`                                               | void of a debt / sale with a live named (targeted) payment                                       | S9:173, S8:205         |
| 422  | `VALIDATION` R-26                                           | persons missing / extra for the payment state                                                    | S8:105, S9:91          |
| 422  | R-28                                                        | sale nisyə without due date or due in the past                                                   | S8:106, PSl:26         |
| 422  | R-06                                                        | category type ≠ event kind                                                                       | PFn:78                 |
| 422  | R-05                                                        | Σ lines ≠ amount; sort × row mismatch; parcel of another farm                                    | S8:108                 |
| 422  | `R-07f`                                                     | expense / completion in a closed season without `lateReason`                                     | S8:210                 |
| 422  | `3.8.5-machine`, `3.8.5-season`, `3.8.5-salary`             | machine not of the farm / CAPEX; sale season; salary limits                                      | S8:201, S8:209, S8:214 |
| 422  | `3.10.5-fk`, `3.8.5-party`, `3.9.5-payee`, `3.9.5-employee` | deleted / inactive party, employee                                                               | S8:199, S9:168, S8:216 |
| 422  | `3.9.5-target`                                              | payment target of the wrong side / other farm                                                    | PSl:42, S9:94          |
| 422  | `R-52-date`, `R-52-reason`                                  | lock date ≥ today; pull back without reason                                                      | S16:239-241            |
| 403  | `FORBIDDEN_SCOPE`                                           | role (e.g. Menecer on events, lock), transfer void with one farm out of scope, Menecer overpay   | S9:45, S16:243, S9:180 |
| 503  | `UNAVAILABLE`                                               | DB busy; retry                                                                                   | CV:200                 |

Envelope `{error:{code, message, details, requestId, rule?}}` (CV:192). Auto events cannot be voided directly (PFn:79).

## 5. Diff: prototype vs backend

| #    | Item                           | Prototype                                                   | Backend                                                 | Status                                        |
| ---- | ------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------- |
| D-1  | Kassa balance                  | JS ledger with hard-coded openings (P:8168)                 | view + `OPENING` KS (PFn:80)                            | follow backend; Q52                           |
| D-2  | Payment receipt                | one ÖD per picked record (P:15775-15786)                    | one ÖD, many targets (PAc:24, owner §24 Q2 a)           | follow backend                                |
| D-3  | Cashbook vs ÖD list            | one journal + kind chips (D-22, P:9197)                     | S9:50 «AYRI»; cashbook counts ÖD (AC-2); ⏳ C1 (S9:161) | prototype layout, AN-105                      |
| D-4  | Transfer «Borc münasibəti»     | toggle, default on (P:6011)                                 | no flag; SRS «always debt» ⏳ №49 (S9:145)              | Q51, AN-102                                   |
| D-5  | Transfer void                  | modal allows, both farms in scope (P:16087)                 | code voids (owner §21 default), 409 when spent (S9:45)  | ok; entry point Q53                           |
| D-6  | Opening balance                | none (PFn:49)                                               | `OPENING` once per farm (PFn:80)                        | Q52                                           |
| D-7  | Kassa count                    | built 19.10 (P:6586)                                        | spec only (S9:31, S9:172); GR2b:9 is stale (pre-19.10)  | AN-101, mocked                                |
| D-8  | Sale channel                   | Yerli / İxrac `isExport` + dest (BH:183, P:5756)            | `channelId` SEASON · OFF_SEASON · EXPORT (PRg:58)       | AN-98                                         |
| D-9  | Past-due sale nisyə            | allowed with reason ≥ 5 (QS-057, owner 21.10, P:15371)      | 422 (PSl:26, S8:85)                                     | AN-98 (owner rule is newer)                   |
| D-10 | Customer on cash sale          | always required (P:15472)                                   | optional on cash (owner 2026-09-30, S8:103)             | prototype (required) - stricter, no conflict  |
| D-11 | «Xidmət / Digər gəlir»         | income kind other (P:5671-5683)                             | not built (S8:188 ⏳)                                   | AN-97                                         |
| D-12 | Beh                            | sale and purchase (R-37)                                    | not built (S8:204)                                      | AN-99, MS AN-83                               |
| D-13 | Sales summary totals           | maya / margin totals strip (P:1405-1414)                    | per-sort margin, no overall average (OQ2:151)           | Q50                                           |
| D-14 | Expense due date               | none on xərc (PFn:51); wage due from schedule R-38          | optional due on OWED (S8:85)                            | prototype (no field); AN-103 for derived dues |
| D-15 | Capex «Köhnə qeyd»             | no button (P:5976)                                          | RETRO allowed (S8:202)                                  | prototype (hidden)                            |
| D-16 | Auto «Əmək» date               | today (PFn:54)                                              | work day (S8:27)                                        | follow backend                                |
| D-17 | Lock delegation, reason length | delegate forward only, reason ≥ 5 (P:7777, P:15911, BH:303) | Sahib only, reason ≥ 3 (S16:166-167)                    | AN-107; UI keeps ≥ 5                          |
| D-18 | Lock open items                | before save (P:15913-15918)                                 | after save `openItems` (S16:169)                        | AN-107                                        |
| D-19 | Record date edit               | «TARİXİ DÜZƏLT» (P:3370)                                    | no endpoint (S16:178)                                   | AN-108                                        |
| D-20 | Payable aging                  | not shown (aging chips on Alacaq only)                      | ⏳ №49                                                  | ok                                            |
| D-21 | Party key                      | name strings (P:8949)                                       | ids, (party, farm) (S9:71, R-55)                        | follow backend                                |
| D-22 | Doc numbering                  | count + 1 per kind (P:8104)                                 | per-org sequence, never reused (S8:95)                  | follow backend                                |
| D-23 | Ziyan / lots / shipments       | built                                                       | no table design (S8:178-180)                            | AN-110..AN-112, iteration 2                   |
| D-24 | Shipment finalise              | freezes full / net / pct (P:12336-12339)                    | «snapshot YOX» for seasons (S8:44)                      | AN-112 (server stores or derives)             |
| D-25 | Zero-harvest season            | auto Ziyan (R-07d, S8:78)                                   | owner Q5 c «maya —, Ziyan adı yox» (OQ2:144)            | follow owner; Ziyan source later              |
| D-26 | Menecer                        | no role                                                     | read + wage / employee pay only (S9:57)                 | Q3 answered                                   |
| D-27 | «Bütün bağlar»                 | sums, cross-farm lists with farm prefix (P:12566, P:9083)   | balances need `farmId` (S9:38); №46 open (S9:142)       | AN-117 (as MS Q47 b)                          |
| D-28 | Maya forecast                  | per parcel ton + price (P:1574-1590)                        | spec ⏳ (S8:187)                                        | AN-114                                        |
| D-29 | Export                         | fin / ziyan / maya / mayaiz (P:14062)                       | not built (S16:42)                                      | AN-115                                        |
| D-30 | Cash permission (R-53)         | payer / receiver must hold it (BH:301)                      | not in finance DTO checks **not verified**              | AN-116                                        |

## 6. What this module feeds / is fed by

- **Materials** (MS §6): purchases write auto `EXPENSE` / `CAPEX` events (`MA-`, FN-e) and cash out; credit purchases
  are supplier debts paid by ÖD; purchase void is offered from the Məsrəf / Sərmayə rows (Q45 a) through `POST
/v1/purchases/{id}/void`; disposals and stocktake shortages are Ziyan sources; beh on purchases (16i, MS AN-83) and
  transfer debt TR- (16h, MS AN-86) land in Kassa & Balanslar. The mock `cashBalances` (`src/mocks/materials.ts:342`)
  must become a read of the finance mock ledger (§7).
- **Field work** (FW §6): completion writes the auto «Əmək» event (LABOUR / ORCHARD_PLANTING_LABOUR, `Sİ-`), «verildi»
  = cash out (R-01), «veriləcək» = party-less wage debt paid by `POST /v1/payments/wages`; driver pay (FW AN-64) and fuel
  `YN-` follow. Harvest facts feed maya and product balance.
- **Plantings**: seasons and their modals (PLS) are reused on Maya; tree losses are Ziyan rows.
- **Registry**: finance categories (19 seeded, PRg:58, + `FUEL`, `MONTHLY_SALARY`), parties, employees (monthly salary),
  worker categories with the pay schedule (R-38).
- **Dashboard / Alerts**: hero and Borclar figures and overdue signals read the same views (S14:60-63); links deep-link
  into Kassa sections (`kbSec`, P:8614-8617).
- **R-52** lock set here guards every money write in all modules (S16:180-214).

## 7. Mock data (MSW, backend shape)

Keep every existing id and figure: farms `f1` Quba Bağı, `f2` Şamaxı Bağı (`src/mocks/fixtures.ts:10-11`); parties
`pty-c-01..06`, `pty-s-01..03`, `pty-l-01..03` with their registry `balance` (`src/mocks/fixtures.ts:75-164`);
employees `emp-f1-1` Elşən Quliyev, `emp-f1-2` Rauf Hüseynov, `emp-f1-3` Elnur Məmmədov, `emp-f1-4` Kamran Əliyev,
`emp-f2-1` Vasif Məmmədov, `emp-f2-2` Tural Həsənov (MONTHLY) (`src/mocks/fieldWork.ts:72-125`); purchases `MA-001..009`
(`src/mocks/materials.ts:134-235`); varieties `var-f1-golden`, `var-f2-medrese` …, parcels `f1k1`, `f2k1`
(`src/mocks/plantings.ts`). New ids are **(inferred)**.

- **Categories** per farm from PRg:58: `fc-f1-operations` «Əməliyyat», `fc-f1-utilities` «Kommunal», `fc-f1-labour`
  «Əmək» (locked), `fc-f1-repairs` «Təmir», `fc-f1-transport`, `fc-f1-packaging` «Qablaşdırma», `fc-f1-logistics`,
  `fc-f1-material-purchase`, `fc-f1-fuel`, `fc-f1-monthly-salary`; CAPEX `fc-f1-well-water`, `fc-f1-earthworks`,
  `fc-f1-trellis-install`, `fc-f1-orchard-planting-labour`, `fc-f1-machinery`, `fc-f1-buildings`; INCOME
  `fc-f1-crop-sales`, `fc-f1-services`; CHANNEL `fc-f1-season`, `fc-f1-off-season`, `fc-f1-export`; same for `f2`.
- **Kassa = derived.** Replace the stored `cashBalances` map by a ledger read (like `farm_cash_balances`): `KS-001`
  OPENING f1 and `KS-002` OPENING f2 (2026-01-01), amounts computed at seed time so the derived balance starts at
  **1 250 000 / 300 000 qəpik** after all seeded cash movements below and the seeded cash purchases - materials and
  field-work tests keep their figures (MS §7).
- **Cash ops:** `KS-003` CASH_IN f2 200 000 «Sahibkar qoyuluşu» receivedBy `emp-f2-1`; `KS-004` TRANSFER f1 → f2 100 000
  (persons `emp-f1-1` / `emp-f1-2`); `KS-005` OWNER_WITHDRAWAL f1 50 000; `KS-006` CASH_OUT f1 20 000 note «bank
  kreditinin faizi»; one VOID `KS-007` (reason «səhv məbləğ»).
- **Events:** `MS-001` EXPENSE «Kommunal» f1 45 000 PAID (assigned `emp-f1-1`, paid `emp-f1-2`), no lines; `MS-002`
  «Qablaşdırma» f1 120 000 OWED `pty-s-03` Box Pak MMC; `MS-003` «Təmir» f1 30 000 PAID `machineId` `mc-f1-mtz82`;
  `MS-004` «Əməliyyat» f1 60 000 OWED `pty-s-02` with two lines (`f1k1` Golden 1-15 = 40 000, `f1k2` 20 000); `MS-005`
  RETRO «Kommunal» f1 15 000 (2026-03-10); `SR-001` CAPEX «Quyu / su infrastrukturu» f1 350 000 PAID, line `f1k1`;
  `SR-002` «Trellis quraşdırma — podratçı» f2 180 000 OWED `pty-s-03`; `MW-001` salary `emp-f2-2` 2026-09 OWED **(amount
  from the employee card)**; auto rows from purchases (`MA-` CASH / CREDIT / RETRO per FN-6) and from the field-work
  mock entries with wage PAID / PAYABLE (`Sİ-`, LABOUR); one VOID `MS-006` reason «səhv kateqoriya».
- **Sales:** `GS-001` PAID f1 `var-f1-golden` 1 200 000 g × 80 = 96 000, `pty-c-01`, receivedBy `emp-f1-1`, SEASON;
  `GS-002` OWED f1 `pty-c-02` 2 000 000 g × 75 = 150 000, due 2026-11-20; `GS-003` OWED f2 `var-f2-medrese` `pty-c-04`
  5 000 000 g × 60 = 300 000, due 2026-10-15 (overdue); `GS-004` RETRO f1 «Digər məhsul» `productName` «Armud»
  300 000 g × 70 = 21 000; VOID `GS-005` reason «səhv müştəri».
- **Payments:** `ÖD-001` OUT f1 `pty-s-01` 200 000 targets [MA-002 event] (partial); `ÖD-002` IN f1 `pty-c-02` 50 000
  targets [GS-002]; `ÖD-003` WAGE f1 lines on one PAYABLE field-work wage; `ÖD-004` EMPLOYEE f2 `emp-f2-2` 40 000 on
  `MW-001`; VOID `ÖD-005` IN f1 reason «ikiqat yazılıb».
- **Party openings** (`party_opening_balances`, S9:156): computed so that `party_balances` equals the fixture
  `balance` of each party (e.g. `pty-c-01` 1 240 000, `pty-s-01` −640 000) - registry AN-2 then reads the finance mock.
- **Lock:** `f1` `lockDate` 2026-09-30, `f2` null; R-52 423 with `details{farmId, lockDate, field, date}` on every write
  handler (the materials mock already does it for price overrides).
- Iteration 2 mocks (kassa count, inter-farm, Ziyan, lots, shipments) only when their sub-phases start.

## 8. Iteration split

Owner rule (2026-10-27, FW §8.1): prototype = feature reference, every figure from the backend, missing backend parts
mocked and listed as API needs. 17a = this spec. Order: what the backend has on `main` first (Kassa, Məsrəf, Sərmayə,
Gəlir sales, Maya, salary, lock), then mocked parts.

### 8.1 Iteration 1 - built backend

| Sub | Scope                                                                                                                                                                                                                                              | Verify                                                                                                                                                                                                               |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 17b | Skeleton `features/finance` (schemas, api, permissions), sub-tab strip with «Daha çox», tab in the URL, lock chip read (`GET /v1/farm-settings` `lockDate`), mocks per §7 (derived kassa replacing `cashBalances`), tabs not built show «tezliklə» | typecheck / lint / i18n green; MSW handler tests: envelope, 409 `OVERDRAFT`, 423 R-52, `meta`; materials and field-work suites unchanged (kassa 1 250 000 / 300 000); nav: Operator / Aqronom no Maliyyə, Baxış view |
| 17c | V3 Kassa read: section cards, kassa cards (`/accounts/cash`), cashbook (`q`, kind chips AN-105 mocked, 25 → paging), movement detail                                                                                                               | RTL: card values equal mock answers (no sums in code), search sends `q`, kind chip filters via the API, void ÖD rows struck; screenshot 1280 / 390 vs prototype                                                      |
| 17d | V3 balance sections: «Bu gün» (AN-103 mocked), Alacaq kənar + aging chips, Verəcək kənar (type / sort / range AN-104), party and nisyə detail modals; bağlararası sections empty «tezliklə»                                                        | RTL: aging chip filters, «gecikib N gün» from `overdueDays`, wage and supplier rows from three endpoints merged by the mock answer only                                                                              |
| 17e | F5 payment modal: party / wage / employee endpoints, open-item breakdown, overpay and overdraft from preview AN-96; ÖD void from the cashbook; Menecer only wage / employee rows                                                                   | RTL: one POST with `targets[]` for several picks; 409 / 422 `3.9.5-*` / 423 mapped; Menecer sees «Ödə» only on wage rows; e2e Sahib pays a supplier, balance drops                                                   |
| 17f | F4 Kassa drawer (4 ops; Q52 default), KS void entry (Q53 default), `counterFarmId` mapping, overdraft preview                                                                                                                                      | RTL: transfer «Pul gətir / göndər» sends the right farms, CASH_OUT note ≥ 3, persons per op; 409 / 403 scope mapped                                                                                                  |
| 17g | V2 Məsrəf read: total card (AN-94), salary banner, Veriləcəklər strip + modal, filters, category groups with auto rows, row actions, F6 detail (AN-95), F7 void (events, purchases, payments)                                                      | RTL: group totals and remaining from the API; auto rows have no ×; void error order 409 → 423 → 422; Baxış sees no actions                                                                                           |
| 17h | F2 Məsrəf drawer: lines, machine, persons, RETRO, late-season reason, preview AN-96, «Sahibkar qoyuluşu yaz» → F4 prefill                                                                                                                          | RTL: Σ lines from preview, `lateReason` asked on preview gate, R-26 persons per payment; e2e Sahib writes a split expense                                                                                            |
| 17i | V5 Sərmayə + F3 drawer (CAPEX, object parcel), «İlkin sərmayə» (AN-113 mocked, Sahib edit)                                                                                                                                                         | RTL: CAPEX category list only, no «Köhnə qeyd» button, card figures from the API                                                                                                                                     |
| 17j | V1 Gəlir read: summary strip (Q50), channel cards (AN-100), product balance, «Xidmət / Digər gəlir» list (AN-97 mocked), sales list + filters                                                                                                      | RTL: strip shows only server figures, list filters sent to the API; screenshot vs prototype                                                                                                                          |
| 17k | F1 Gəlir drawer: sale (`/finance/sales`), stock line, Yerli / İxrac + dest, due + late reason, receivedBy, PHI reason (AN-98), other income (AN-97), beh (AN-99); lot / tara parts hidden                                                          | RTL: amount from preview, R-28 / R-26 errors mapped, OWED needs due; e2e cash sale raises the kassa card                                                                                                             |
| 17l | V4 Maya: reuse plantings maya reads and season modals, explain filters, attention list (AN-114)                                                                                                                                                    | RTL: average maya only with a variety picked; no blend figure anywhere                                                                                                                                               |
| 17m | F10 salary modal (W4a)                                                                                                                                                                                                                             | RTL: 409 `DUPLICATE` row error, `paidNow` cap from the server, R-01 mapped                                                                                                                                           |
| 17n | F9 lock modal: PUT lock-date, `alsoFarms`, reason, open items (AN-107); shared 423 R-52 mapper used by every finance form                                                                                                                          | RTL: non-Sahib read-only notice, pull back needs reason ≥ 5, 409 stale re-reads; e2e lock then a write gets the lock toast                                                                                           |

### 8.2 Iteration 2 - mocked backend

| Sub | Scope                                                                                            | Verify                                                                                 |
| --- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| 17o | F8 kassa count (AN-101) + bağlararası sections, transfer `debt` (Q51), «Qaytar» prefill (AN-102) | diff text from the preview; count row in the cashbook; NET pairs from the mock only    |
| 17p | V8 Ziyan journal + modals (AN-110), Gəlir «Ziyan — bu il» chip                                   | auto rows from materials / plantings mocks; delete keeps an audit copy; CSV via AN-115 |
| 17q | V6 Göndərmələr + shipment card + expense `gsLinks` (AN-112)                                      | finalise Sahib only; frozen figures read from the mock; reminder signal                |
| 17r | V7 Saxlama lotları + modals, expense `lotLinks`, sale `lotTake` (AN-111)                         | R-41a exclusive links 422; lot close Sahib + auto Ziyan row                            |
| 17s | Export (AN-115), «Tarixi düzəlt» (AN-108), Maya forecast (AN-114)                                | export respects role (R-63); date edit 423 / 422 mapped                                |

Dependencies: 17d-17e need field-work wage debts (FW, on `main`); 17g needs materials purchase void (MS 16b-16d, done);
16h transfer and 16i beh (Phase 16) slot into 17o and 17k when picked up. Each sub-phase: one commit, green `npm run
verify`, visual check at 1280 / 390, wiki ingest.

## 9. Proposed API needs (from AN-93; do not edit `API_NEEDS.md` from here)

| ID     | Need                                                                                                                                                                                                                                                                                                                    | Ref               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| AN-93  | Finance event list: `q` (docNo, party, description, amount), `partyId`, target filters; row joins `categoryName`, `partyName`, `sourceModule`, `sourceDocNo`; derived `paymentState` (PAID · OWED · PARTIAL · SETTLED · RETRO) + `remaining`; void-guard flags (`namedPaymentAlive`, `fifoCovered` amount, `cashSpent`) | 2.1, 2.2, C4, C16 |
| AN-94  | Summaries: Məsrəf total per calendar year + per-category totals + year list; Sərmayə total and sub; «Sərmayə itkisi» line (S8:77)                                                                                                                                                                                       | C9, 2.2, 2.5      |
| AN-95  | `GET /v1/finance/events/{id}` field names: paid / remaining, targeted payments, person names, labour breakdown («TƏRƏFİN AÇILIŞI»), source chip, machine name                                                                                                                                                           | 3.10              |
| AN-96  | Write previews `POST …/preview` for events, sales, cash ops, payments, salaries: amount, line Σ / rest, farm cash balance(s), `overdraft` (incl. the low point after a past date, `HARD_CAP_RETRO` ⏳ S8:111), late-season gate, overpay → avans amount, open-item remaining                                            | C12-C15           |
| AN-97  | «Xidmət / Digər gəlir»: INCOME without product (category INCOME, amount, party, PAID / OWED / RETRO), list + sum, out of sales and maya                                                                                                                                                                                 | D-11, 2.1         |
| AN-98  | Sale extras: `isExport` + `dest{country, market?}` (R-44) instead of / beside `channelId`; past-but-≥-sale due date with `dueLateReason` ≥ 5 (QS-057); PHI-violating harvest reason on sale                                                                                                                             | D-8, D-9, 3.1     |
| AN-99  | Beh on a nisyə sale (R-37): `advance{amount, receivedById}` → auto targeted ÖD in; 422 when ≥ amount                                                                                                                                                                                                                    | D-12              |
| AN-100 | Gəlir reads: `income-summary` field names and farm totals (sales, qty, avg price, maya of sold, margin per Q50), Yerli / İxrac cards, «Ziyan — bu il» line; `product-balance` field names incl. lot share                                                                                                               | C10, C11          |
| AN-101 | Kassa count R-60: `POST /v1/cash-counts {farmId, countedAmount, reason}` (+ preview diff), `lastCount{date, diff}` on `/accounts/cash`, count rows in the cashbook, void                                                                                                                                                | D-7, C17          |
| AN-102 | Inter-farm: transfer `debt` flag (Q51), `GET /v1/inter-farm?farmId` NET pairs (kassa + TR-) with last movement and gross, «Qaytar» prefill amount                                                                                                                                                                       | D-4, C8           |
| AN-103 | «Bu gün» lists: payables due today / overdue incl. wage debts with due derived from the category pay schedule (R-38), nisyə due today / overdue, pending salary groups                                                                                                                                                  | C7                |
| AN-104 | Balance sections: one payables list (supplier + wage + employee) with type label, type filter, sort amount / date, due range, last movement, section totals for the five cards; payable aging (№49)                                                                                                                     | C5, C6, 2.3       |
| AN-105 | Cashbook: `kind` filter (sale · cost · purchase · transfer · cash in / out · owner withdrawal · payment in / out), voided ÖD rows with reason and payment id, sum for payment kinds, `what` enum published                                                                                                              | C3, D-3           |
| AN-106 | `hasOpening` per farm on `/accounts/cash` (hide «Açılış qalığı» once used, Q52)                                                                                                                                                                                                                                         | D-6               |
| AN-107 | Period lock: delegates (`lock_managers`, R-54: forward only), pre-save `openItems` dry run, lock-change notice for the Sahib, reason ≥ 5 server side                                                                                                                                                                    | D-17, D-18, C22   |
| AN-108 | Money record date edit (`PATCH …/business-date`): old and new date under R-52, not after the earliest targeted payment, audit                                                                                                                                                                                           | D-19              |
| AN-109 | Salary extras: salary start month per farm, early-month reason, pending groups for «Bu gün»                                                                                                                                                                                                                             | 3.9, C7           |
| AN-110 | Ziyan journal: rows (manual + auto: tree loss, stocktake shortage, disposal, lot remainder), categories, value set later, delete with audit copy, stat cards                                                                                                                                                            | D-23, C21         |
| AN-111 | Storage lots N8 (R-40..R-45): `LT-` CRUD, lines, purchase lots with payment, lot card figures, close / reopen (Sahib), expense `lotLinks`, sale `lotTake`                                                                                                                                                               | D-23, C20         |
| AN-112 | Shipments: per sale card (production maya + linked costs + tara), `gsLinks` on expenses, open / finalised status (Sahib, frozen figures), reminder days, stats                                                                                                                                                          | D-23, D-24, C19   |
| AN-113 | Sərmayə: «İlkin sərmayə» per farm (Sahib, audit), org sum for «Bütün bağlar»                                                                                                                                                                                                                                            | 2.5               |
| AN-114 | Maya extras: forecast per parcel (ton, price) and its figures, attention list, explain `q` / tip filters, product filter                                                                                                                                                                                                | D-28, C18         |
| AN-115 | Finance exports `fin · ziyan · maya · mayaiz` (R-63 role rules)                                                                                                                                                                                                                                                         | D-29              |
| AN-116 | Person options for finance forms with the cash permission flag (R-53) per direction (extends AN-91)                                                                                                                                                                                                                     | D-30              |
| AN-117 | «Bütün bağlar» finance aggregates: kassa total, cross-farm balances with farm label, totals; netting rule №46                                                                                                                                                                                                           | D-27, C2          |

## 10. Not found / not verified

- Response field names of events, sales, cash ops, payments, cashbook `what` values (AN-0, AN-95, AN-105).
- The Ziyan sub-tab title and header button label (no `titleMap` / `actionMap` entry, P:8556-8562).
- The prototype entry point for voiding a KS operation (the void modal supports it, P:16087; no × found on KS rows) - Q53.
- Whether R-53 cash permission is checked on finance writes (D-30).
- «Sahibkar çıxışı» register (`divRegOpen`, P:12682) - no card links to it in the current Kassa markup.
- Owner equity screen: spec only (S9:54); no prototype card.
- Lot and shipment modals were skimmed for titles and labels only (P:4180-4410, P:3394-3438).
- Mobile: no finance-specific card layout found; tables scroll (PT §4); drawers full width (P:8450).

## 11. Owner questions (from Q50; recommended default first)

### Q50 - Gəlir «Satış xülasəsi» totals strip

(a) **keep the strip with server totals in ₼ (sales, maya of what was sold, margin) and no average maya** - owner Q12 a
forbids the blend average, not ₼ sums; the prototype strip is the owner's design (P:1405-1414); figures via AN-100 ·
(b) drop the totals and show margin only per variety (strict reading of Q12 a, OQ2:151).

### Q51 - Transfer «Borc münasibəti» toggle

(a) **keep the toggle, default on** (prototype P:6011); the backend adds a `debt` flag (AN-102); off = a gift between
farms without debt · (b) always debt (SRS, backend №49 ⏳), hide the toggle.

### Q52 - Kassa opening balance in the Kassa drawer

(a) **offer «Açılış qalığı» as a fifth operation until the farm has one** - the backend has `OPENING` once per farm
(PFn:80) and a pilot farm starts with real cash; «Mədaxil (digər)» would label it as owner money · (b) prototype only:
four operations, opening written as «Mədaxil (digər)».

### Q53 - Void of a kassa operation

(a) **× on KS rows in «Kassa hərəkətləri», same as ÖD rows (P:9218), into the void modal** - the backend voids KS
(FN-5) and the modal already handles the two-farm rule (P:16087); otherwise a wrong transfer needs a reverse one · (b) no
KS void in the UI; correct by a reverse operation (S9:79).
