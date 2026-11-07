---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, capex, logic-map]
---
# Finance investment (Sərmayə sub-tab and drawer) - prototype logic map

The exact logic of the Sərmayə sub-tab and the drawer «Yeni sərmayə» in the canonical prototype `sources/agri
FMS.dc.html` (owner export 2026-11-03): «İlkin sərmayə» with the Sahib's inline edit, «Qeyd olunan sərmayə», «Niyə
ayrılır?», filter bar, «Sərmayə qalemləri» table, and the capex drawer. Owner rule [[Working Rules]] «Prototype logic
map» (2026-11-05): a slice reads this page, not the prototype code; the live check stays. Every line names its P:line.
Re-check the P:lines after a new owner export.

Covered: markup P:3163-3234, P:6033-6078; logic P:8235-8240 (`sermayeL`), P:10912-10972, P:15852-15888, pickers
P:16154-16155, P:16167-16168, P:16197, values P:16806, P:17017, entry P:16643. Only referenced: drawer frame and helpers
([[Finance Tabs Logic]]), FIFO statuses ([[Finance Expenses Logic]] §1), payment / detail / void modals ([[Finance
Payment Logic]], [[Finance Record Detail Logic]]), kassa drawer opened by «Sahibkar qoyuluşu yaz» ([[Finance Kassa Drawer
Logic]]), purchases typed «Sərmayə» (Materials pages).

## 1. Rows (P:8235-8240)

`sermayeL`: every `userFin` `kind 'sermaye'` (void kept) `{finId, farm, cat, amount, party, date, paid, retro, docNo,
tapsiran, status, year, note = «{party} · {note} · {object name} · {SR} [· ləğv: reason] [· qeyddə köhnə ad: …]» (empty
parts dropped)}` + every material purchase typed «Sərmayə» `{buyMatId, cat «{name} — anbar alışı», amount, status (void →
'ləğv'), date, party, docNo MA-…, matNisye = pay «Nisyə», note «{qty} {unit} × {mny unit price} ₼[ · ləğv: …]»}`.
Shown farms only; sorted by date desc (P:10921).

## 2. Cards (markup P:3166-3181, logic P:10912-10915, P:10959-10969)

Grid `repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-bottom:18px`.
- «İlkin sərmayə»: card `border-left:4px solid #0f172a;radius 12;padding 16px 18px;column`; label 12.5px / 500
  `#64748b`; value `tnum` 22px / 700 = `fmt(userFarmCapital[farm])` when > 0 (`#0f172a`), else «yazılmayıb» (`#94a3b8`);
  «Bütün bağlar» = Σ over the shown farms. Sub 11.5px `#64748b`: one farm «bağa indiyədək qoyulmuş pul — kassaya və
  mayaya toxunmur»; all farms «bütün bağların cəmi — dəyişmək üçün yuxarıdan bağ seçin».
  - «Dəyiş» (icon `pencil` 12px, outline radius 8, min-height 32, 12px / 600) only for Sahib with one farm active.
  - Edit: `type=number min=0` input placeholder «məs. 2000000» (border `#16a34a`, min-height 44, 16px / 600; prefilled
    with the current value or ''), «Saxla» (green), «Ləğv» (outline); Enter saves, Escape cancels (only this field).
  - Save `capSave` (P:10963-10965): n = max(0, round(nn(value), 2)); unchanged (< 0.005) → closes silently; else writes
    `userFarmCapital[farm] = n`, audit «Sərmayə · ilkin sərmayə · {farm}: {fmt old} → {fmt n}», toast «İlkin sərmayə
    yadda saxlandı». Empty or 0 saves 0 at once (shows «yazılmayıb»; no confirm: audit C-4); a negative becomes 0.
- «Qeyd olunan sərmayə»: `border-left:4px solid #0ea5e9`; value 22px / 700 `#0369a1` = `fmt(Σ amount of non-void rows)`
  (records + purchases, any pay state); sub 11.5px: «ilkin sərmayə ilə cəmi {fmt(sum + ilkin)}» when ilkin > 0, else
  «qeyd olunan qoyuluşlar: ağac, dirək, məftil, suvarma…».
- «Niyə ayrılır?» `#f0fdf4` border `#dcfce7`: 12.5px / 600 `#15803d` + 12.5px `#475569` «Sərmayə bir dəfə qoyulur (capex).
  Məsrəf hər il təkrarlanır və maya dəyərinə girir.»

## 3. Filter bar (markup P:3182-3197, logic P:10918-10919, P:10939-10951)

As in Gəlir ([[Finance Income Logic]] §6): search placeholder «axtar: kateqoriya, tərəf, sənəd №, məbləğ…» over «{cat}
{note} {year} {amount raw} {party} {docNo}»; status «Status — hamısı» + «veriləcək, qismən, ödənilib, ləğv» + «köhnə qeyd
(ödəniş izlənmir)» (value `təsdiqlənmiş`, only when some row has no status chip); category = categories of the shown
rows sorted; dates on `date`; chip «{shown} / {all} qeyd» + «Təmizlə» when on.

## 4. Table «Sərmayə qalemləri» (markup P:3198-3231, logic P:10922-10937)

Card radius 14; head padding 15px 20px, icon `landmark` 17px `#0ea5e9`, 15px / 600. Wrapper `scaleY(-1)`, `min-width:920px;
table-layout:fixed`; heads «Kateqoriya / Sənəd» 230 (+20 left) · «Tarix» 96 · «Tərəf» 150 · «Təsvir» · «Status» 110 centre
· «Məbləğ» 110 centre · «Əməliyyat» 132 sticky. Row (`agri-row`, no click): cat 13px / 500 + doc 10.5px; date «{dmy}» or
the year or «—»; party 12px or «—»; description 12px or «—»; void row `opacity:.55;line-through`; amount 13px / 600
`#0369a1`.

Status chip (`statusBadge`): void «ləğv»; purchase: cash «ödənilib», credit by FIFO «ödənilib» / «qismən» / «veriləcək»;
record: retro «köhnə qeyd», paid «ödənilib», else FIFO «ödənilib» / «qismən» + « qalıq {fmt}» / «veriləcək». Records
without a finance id show no chip.

Actions: «Ödə» (border `#bbf7d0`, title «Borcu ödə») for records: write permission ∧ not paid ∧ remaining > 0.004 ∧ the
party owes → payment modal targeted at the record (no «Ödə» on purchase rows); eye «Ətraflı bax» for records and
purchases; × «Ləğv et» when not void (no role check). No paging (every row; audit C-1). No empty text (audit C-3).

## 5. Drawer «Yeni sərmayə» (markup P:6033-6078, logic P:15852-15888)

Entry (P:16643): `{farm, kassa: active or f1, cat:'', catOther:'', party:'', amount:'', kvId:'', paid:true, date: today,
note:''}`.

| element | P:line | markup | value / rule |
|---|---|---|---|
| info | P:6035 | `#eff6ff` border `#bfdbfe` radius 10, icon `info` `#2563eb`, 12px `#1e40af` | «Bura yalnız **miqdarsız qoyuluşlar** yazılır: quyu, torpaq işləri, podratçı xidməti, texnika, tikili. Mal alışı (ting, parsinka, məftil…) **Materiallar & Anbar**-dan qeyd olunur — miqdar + qiymət + «Sərmayə» təsnifatı ilə; oradan bu siyahıya özü düşür.» |
| «Bağ» / «Tarix *» | P:6037-6038 | as the expense drawer | farm change clears the object |
| «Kateqoriya *» | P:6041, P:15855-15857 | `mkSel('srCat')` «kateqoriya axtar və seçin…» | registry `tip 'Sərmayə'`; quick add «+ «{q}» — yeni kateqoriya kimi əlavə et» / «+ Yeni kateqoriya əlavə et…» (`srcat` form) |
| «Obyekt» | P:6042, P:15860, P:16197 | `mkSel('srK')` «obyekt/kvartal axtar…» | options: «Bütün bağ — {farm}» (`''`, dropped by `mkSel`, so «whole farm» = clear), group options and kvartals sorted together (`kvOptsSorted`; audit D-13) |
| «Tərəf» | P:6045-6058, P:16154 | `mkSel('sr')` «təchizatçı axtar və ya yeni ad yaz…», none «Uyğun tərəf tapılmadı.» | suppliers of the farm; quick add / full form like the expense party |
| «Məbləğ (₼) *» | P:6059 | `type=number min=0 step=0.01` | `nn` |
| «Ödəniş» | P:6062 | `finSeg` «Ödənildi» / «Veriləcək (borc)» | no «Köhnə qeyd» button (handler `paidRetro` exists, unreachable: spec D-15); retro would hide persons and require the note «Qeyd — nə idi, nə vaxt qoyulub» «(məcburi)» |
| «Kassa — bağa bağlıdır» | P:6063 | read-only | «{farm} kassası · qalıq {fmt}» |
| persons | P:6065-6071 | «Tapşırıq verən *» always (not retro); «Ödəyən *» when paid; note «Sistemə yazan: {user} (profildən — iz).» | lists as the expense drawer (farm context, ödəyən with kassa-out) |
| overdraft | P:6072-6074, P:15864-15870 | red box + «Sahibkar qoyuluşu yaz (mədaxil)» | paid ∧ amount > balance: same text as the expense drawer; the button opens the kassa drawer with `medaxil`, need amount, note «Sahibkar qoyuluşu» |
| «Qeyd (istəyə görə)» | P:6075 | placeholder «məs. 3 270 ağac, damla xətti 4 kvartal» | |

Gate `srOk` (P:15877): persons ok ∧ category ∧ amount > 0 ∧ farm ∧ date ∧ no overdraft ∧ retro note ok ∧ (paid ∨ party ≥
2). Save `srSave` (P:15884-15888): lock check (date, farm) → toast; record `{id 'fs{ms}', kind 'sermaye', docNo «SR-…»,
farm, kassa, cat, party, amount (2 decimals), kvId | null, paid, retro?, tapsiran, odeyen, date, note}` prepended;
audit «Sərmayə · yaradıldı · — → {SR} {cat} {fmt}[ · party][ · veriləcək][ · tapşırıq verən: …][ · ödəyən: …] · kassa:
{farm}»; toast «Yadda saxlanıldı»; closes. No past-season check here (capex is out of maya).

## Live checks
2026-11-07, `node scripts/parity/fin-a/capex-pay.mjs 1280 capex` (owner data):
- Quba Bağı: «İlkin sərmayə · Dəyiş · 1 250 000 ₼ · bağa indiyədək qoyulmuş pul — …», «Qeyd olunan sərmayə 120 676 ₼ ·
  ilkin sərmayə ilə cəmi 1 370 676 ₼», «Niyə ayrılır?»; status options «veriləcək, qismən, ödənilib, ləğv»; 9 rows, e.g.
  «salam — anbar alışı · MA-012 · 17.10.2026 · Damla Suvarma MMC · 2 litr × 60000 ₼ · ödənilib · 120 000 ₼», «Tara —
  Plastik yeşik · SR-002 · … · ləğv: Test ucun legv · ləğv · 300 ₼» (struck).
- Edit prefilled «1250000»; «1500.75» → «1 500,75 ₼» + toast «İlkin sərmayə yadda saxlandı»; «0» → «yazılmayıb»; '' again
  → stays «yazılmayıb» (no change). Search «SR-» → «3 / 9 qeyd».
- Drawer: panel 840; categories «Quyu / su infrastrukturu, Torpaq işləri (hamarlama, yol), Trellis quraşdırma —
  podratçı, Bağ salınma işçiliyi — podratçı, Texnika (traktor, çiləyici…), Tikili (anbar, hasar…), + Yeni kateqoriya
  əlavə et…»; objects as the expense kvartal list (no «Bütün bağ — …» row); 100 ₼ grey without persons; owed → only
  «Tapşırıq verən», grey without a party; 99999999 → the overdraft text + «Sahibkar qoyuluşu yaz (mədaxil)».
- «Bütün bağlar»: «İlkin sərmayə 1 500 000 ₼ · bütün bağların cəmi — …» (no «Dəyiş»), «Qeyd olunan sərmayə 174 476 ₼», 16
  rows, «QA-S Ting Alma M9 — anbar alışı · MA-018 · … · veriləcək · 9 000 ₼».
- Not verified live: the save toast of a capex record, «Ödə» on a capex row (none owed on Quba), 390 px.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: «İlkin sərmayə» per farm and the org sum (AN-113), «Qeyd olunan
sərmayə» total and its sub (AN-94), row status / remaining from FIFO incl. CAPEX purchases (AN-93), list filters /
search (AN-93), overdraft (R-01, preview AN-96), CAPEX categories (R-06), object parcels. Pure input checks stay: amount
> 0, persons per payment state, party when owed, category picked, the capital input ≥ 0 (the app adds a confirm before
saving 0, owner rule «confirm destructive actions»).
