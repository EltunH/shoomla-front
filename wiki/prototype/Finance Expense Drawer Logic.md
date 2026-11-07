---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, expenses, drawer, logic-map]
---
# Finance expense drawer («Yeni məsrəf») - prototype logic map

The exact logic of the drawer «Yeni məsrəf» (`drawer==='xerc'`) in the canonical prototype `sources/agri FMS.dc.html`
(owner export 2026-11-03): farm, date, category, party, scope (whole farm / kvartal split), shipment and lot links,
payment, persons, machine, overdraft, closed-season note, save. Owner rule [[Working Rules]] «Prototype logic map»
(2026-11-05): a slice reads this page, not the prototype code; the live check stays. Every line names its P:line.
Re-check the P:lines after a new owner export.

Covered: markup P:5921-6031; logic P:15395-15432 (persons), P:15483-15499 (`_addFinCat`, `_addParty`, group options),
P:15727-15852, pickers P:16160-16166, values P:16772-16866, entry P:16642. Only referenced: drawer frame and helpers
([[Finance Tabs Logic]]), shipments ([[Finance Shipments Logic]]), lots ([[Finance Lots Logic]]), the kassa balance
([[Finance Cashbook Logic]]), seasons ([[Season Dialogs Logic]]), the kassa drawer opened by «Sahibkar qoyuluşu yaz»
([[Finance Kassa Drawer Logic]]).

## 1. Form `xc` (= `s.xcForm`)

Entry «Yeni məsrəf» (P:16642): `{farm: active or f1, kassa: same, cat:'Əməliyyat', party:'', scope:'bag', amount:'',
lines:[{kvId:'', amount:'', sort:'', rows:''}], paid:true, date: today, note:''}`. Other keys: `retro`, `tapsiran`,
`odeyen`, `machineId`, `gsLinks[]` (set from a sale's «Xərc əlavə et», [[Finance Shipments Logic]]), `lotLinks[]`.
Styles as the income drawer ([[Finance Income Drawer Logic]] §1).

## 2. Fields

| element | P:line | markup | value / rule |
|---|---|---|---|
| «Bağ» | P:5924 | select, scope farms | change → `farm`, `kassa`, lines reset to one empty line |
| «Tarix *» | P:5925 | `type=date` + past-date amber chip | as income |
| «Kateqoriya *» | P:5928, P:15760-15762 | `mkSel('xcCat')` «kateqoriya axtar…», suffix «— Reyestrdən» | registry categories `tip 'Xərc'`; typed ≥ 2 and no exact → «+ «{q}» — yeni kateqoriya kimi əlavə et» (writes the category, audit «Reyestr · yaradıldı · — → kateqoriya: {name} (Xərc)»), else «+ Yeni kateqoriya əlavə et…» (category form `xcat`); default «Əməliyyat» |
| «Tərəf» | P:5929-5942, P:15765-15782 | own picker «təchizatçı axtar və ya yeni ad yaz…», suffix «— «veriləcək»də məcburi», none «Uyğun tərəf tapılmadı.» | suppliers + landowners of the form farm (P:15765), ≤ 50, lower-case substring; add row ≥ 2 chars and no exact → «+ «{q}» — yeni təchizatçı kimi əlavə et», else «+ Yeni təchizatçı əlavə et… (tam forma)» (supplier form) |
| «Xərcin əhatəsi» | P:5944-5950 | hidden when shipment or lot links exist; `finSeg` «Ümumi bağ xərci» (`scope 'bag'`) / «Kvartal üzrə bölgü» (`'kvartal'`); note 11.5px `#94a3b8` «Kvartala düşən xərc sort mayasına gedir; kommunal, aylıq işçi kimi ümumi xərclər bağ səviyyəsində qalır.» | |
| «Məbləğ (₼) *» | P:5951-5953 | not split; `type=number min=0 step=0.01` «0.00» | `nn(amount)` |
| lines | P:5954-5975 | split only; card `#f8fafc` border `#f1f5f9` radius 11 padding 12, gap 9 | §3 |
| shipment links | P:5976-5990, P:15809-15820 | §4 | |
| lot links | P:5991-6009, P:15821-15834 | §4 | |
| «Ödəniş» | P:6011, P:15805-15807 | `finSeg` | «Ödənildi» (`paid:true, retro:false`), «Veriləcək (borc)» (`paid:false`), «Köhnə qeyd» (`paid:true, retro:true`) |
| «Kassa — bağa bağlıdır» | P:6012 | read-only box | «{farm} kassası · qalıq {fmt}» |
| «Tapşırıq verən *» | P:6014-6016, P:16166 | not retro; `mkSel('xcT')` «işçi axtar…» | system users of the form farm (scope «Bütün bağlar» or that farm) + its staff, not switched off, + «+ Yeni işçi əlavə et… (tam forma)» |
| «Ödəyən *» | P:6017 | paid and not retro; `mkSel('xcO')` | same people filtered by kassa-out permission on the form farm (`kassaCan(n,'out',farm)`, Sahib always) |
| note | P:6019 | 10.5px `#94a3b8` | «Sistemə yazan: {current user} (profildən — iz). «Ödəyən» yalnız pul çıxanda; «veriləcək»də ödəyən sonra ÖD qəbzində yazılır.» |
| «Texnika» | P:6021-6023, P:15796-15797 | when machines exist and no links; select; suffix «— yanacaq/təmir xərcini texnikaya bağla (istəyə bağlı)» | «— texnikaya bağlı deyil» + every machine of every farm «{name} ({farm})» + «+ Yeni texnika əlavə et…» (opens the machine form with `mxFromXc`) (audit D-7) |
| overdraft | P:6024-6026, P:15784-15787 | red box `#fef2f2` border `#fecaca` radius 10, icon `octagon-alert`, 12px / 600 `#b91c1c` + ghost button «Sahibkar qoyuluşu yaz (mədaxil)» | §5 |
| closed season | P:6027, P:15836-15842 | amber box, icon `calendar-x` `#b45309`, 12.5px `#92400e` | §5 |
| «Qeyd» | P:6028 | «(istəyə görə)», placeholder «məs. hansı iş üçün» | |

## 3. Kvartal split lines (markup P:5954-5975, logic P:15732-15755)

Each line: kvartal picker `mkSel('xck{i}')` «kvartal axtar…» (none «Tapılmadı.»), amount `type=number min=0 step=0.01`
110px placeholder «₼ *», × (30×30 border `#fecaca` `#dc2626`, title «Sətri sil», only with > 1 line; removing the last
leaves one empty line). Second row: sort picker `mkSel('xcs{i}')` «sort axtar… (boş = hamısı)» only when the kvartal has
sorts (list «— bütün sortlar» is dropped by `mkSel`, so «all» = clear); rows input «cərgə — məs. 1-15 (istəyə görə)» for a
single kvartal, or for a group the text 11.5px `#94a3b8` «Bütün kvartallara aiddir — sonradan sortlara yığım çəkisi ilə
bölünəcək». Picking a kvartal clears sort and rows.

Kvartal options (P:15488-15499, P:15744, `kvOptsSorted` P:7765): group options `g:{farm}|__all` «{farm} — bütün
kvartallar ({n})» and `g:{farm}|{product} bağı` «{product} bağı — bütün kvartallar ({n})», then every kvartal of the farm
«{product} bağı · {label}», archived kvartals dropped, all sorted together with `localeCompare('az', numeric)` (so the
farm-wide option lands among the fruit ones: audit D-5).

Errors (11.5px / 600 `#dc2626`, shown at once):
- rows not «n» or «a-b» (also «–»), or a < 1, b < a, b > kvartal rows → «Cərgə intervalı xətalıdır — «5» və ya «1-15»
  formatında, kvartalın cərgə sayı daxilində olmalıdır.»;
- sort picked and rows given, sort missing in some of those rows (`rowsOfSort`) → ««{sort}» bu cərgələrdə yoxdur: {first
  8 rows joined «, »}{…} — sort ilə cərgə uyğun gəlmir. Cərgə xanasını boş saxlasanız hədəf bütün kvartalda həmin sorta
  düşər.»

«+ Kvartal əlavə et» (dashed `#cbd5e1`, 12.5px / 600 `#475569`) appends an empty line. «CƏMİ» box `#f0fdf4` border
`#dcfce7` radius 10: label 12px / 700 `#15803d`, value `tnum` 14px / 700 = Σ `nn(line amount)` (`finMoneyStr`: integer
`fmt`, decimal «50,50 ₼» without thousands space, ≤ 0 «—»). The amount saved is that sum.

## 4. Shipment and lot links (P:15809-15834)

- Shipment chips (`gsLinks`): green box `#f0fdf4` border `#dcfce7`, icon `truck`, 12px / 700 `#166534` «Göndərməyə bağlı
  xərc — partiya mayasına düşür»; chip «{GS} · {dmy} · {party} · {qtyKgStr}» or «silinmiş/ləğvli qeyd», × «Bağlantını
  çıxar»; dashed select «+ başqa göndərməni də bağla…» (open, not closed sales, ≤ 40); adding one clears the lot links
  (R-41a). Hint: one link «Bu xərc yükün partiya kartına (tam mayaya) düşür — SORT-MAYAYA GİRMİR (ikiqat sayılmır; ona
  görə kvartal bölgüsü də yoxdur). Bir faktura bir neçə yükü örtürsə (məs. soyuducunun aylıq fakturası), aşağıdan digər
  göndərmələri də bağlayın — məbləğ ÇƏKİYƏ görə bölünəcək.»; several «Bölgü çəkiyə görə: {GS} — {share 0,1 %}[ ({fmt})] ·
  …».
- Lot entry «Lota bağla — saxlama lotunun mayasına (istəyə bağlı; göndərmə bağlantısı ilə birgə OLMAZ)» select «+ lota
  bağla…» + open lots of the form farm «{LT} · {dmy} · {product} · {place}» (shown when no link and such lots exist).
  Linked: blue box `#f0f9ff` border `#bae6fd`, icon `archive`, «Lota bağlı xərc — lot mayasına düşür (satışsız)», chips
  «{LT} · {dmy} · {product} · {qtyKgStr}[ · YEKUN — bağlıdır!]»; adding clears shipment links. Error (closed, missing or
  other farm's lot) 11px / 600 «Bağlı (YEKUN) lota xərc yazıla bilməz — bağlantını çıxarın və ya Sahib lotu yenidən açsın
  (R-42).»; hints: bad «Bağlı (YEKUN), silinmiş və ya BAŞQA BAĞIN lotuna xərc yazıla bilməz (R-42) — bağlantını
  çıxarın.»; one lot «Bu xərc LOTUN tam mayasına düşür — SORT-MAYAYA GİRMİR (ikiqat sayılmır); ona görə kvartal bölgüsü də
  yoxdur. Lot satılanda maya satışa keçir. «Göndərməyə bağla» seçimi GİZLƏDİLDİ — eyni xərc həm lota, həm göndərməyə
  bağlana bilməz (R-41a).»; several «Bölgü ÇƏKİYƏ görə: …».
- With links the scope block and the machine are hidden; a farm change keeps the links (audit D-15).

## 5. Overdraft and closed season

Overdraft (P:15784-15787): paid, not retro, total > 0 and total > the farm kassa balance → text «Kassada bu məbləğ yoxdur
(qalıq {fmt}) — nağd ödəniş BLOKLANIB, kassa mənfiyə düşə bilməz. Ya ödənişi «Veriləcək (borc)» seçin, ya da əvvəlcə
Kassa & Balanslar → «Bağlararası köçürmə» ilə pul gətirin.» and the save is blocked. «Sahibkar qoyuluşu yaz (mədaxil)»
switches the drawer to «Kassa əməliyyatı» with `{op:'medaxil', kassa: farm, debt:false, amount: max(0, total − balance)
or '', note:'Sahibkar qoyuluşu', date: the expense date}` (the expense form stays in state). Only today's balance is
compared (no past-date low point).

Closed season (P:15836-15842): with a full ISO date and no links, the products of the split lines (groups expanded) or,
for a whole-farm expense, every product of the farm; each whose season at that date is «closed» →
«{product} {dmy start} – {dmy end}» joined «, ». Box «Bu tarix BAĞLI sezona düşür ({list}) — arxivdəki maya dəyişəcək.
Qeyd sahəsində səbəb yazın (məcburi).» The save button stays green; the save checks the note (≥ 3 trimmed) and toasts
(audit D-14).

## 6. Save gate and save (P:15788, P:15844-15851)

`xcOk` = persons ok (tapşırıq ≥ 2 unless retro; ödəyən ≥ 2 when paid and not retro) ∧ category ∧ (paid or party ≥ 2) ∧
date ∧ total > 0 ∧ no overdraft ∧ (not split or every line has a kvartal, amount > 0 and, for single kvartals, no rows /
sort error).

`xcSave` order: a link to a closed shipment → toast «Bağlanmış göndərməyə xərc yazıla bilməz — bağlantını çıxarın və ya
göndərməni Sahib yenidən açsın.»; closed season and note < 3 → toast «Tarix bağlı sezona düşür — Qeyd sahəsində səbəb
yazın.»; not ok, bad lot or both link kinds → nothing; locked date → lock toast. Record prepended to `userFin`: `{id
'fx{ms}', kind 'xerc', docNo «MS-…», farm, kassa, cat, party (trimmed or «—»), amount, lines [{kvId, amount, sort|null,
rows|null (null for groups)}] or null, paid, retro 1?, tapsiran, odeyen, machineId, gsLinks?, lotLinks? (only without
gsLinks), date, note + « [bağlı sezona: {list}]» when late, who, when}`. Audit «Məsrəf · yaradıldı · — → {MS} {cat} {fmt}
· {party} · {köhnə qeyd — pul hərəkətsiz | ödənildi | veriləcək} · {n kvartal | ümumi bağ}[ · göndərməyə bağlı: …][ ·
tapşırıq verən: …][ · ödəyən: {odeyen or writer}] · kassa: {farm}». No own toast → «Yadda saxlanıldı». Drawer closes.

## Live checks
2026-11-07, `node scripts/parity/fin-a/expenses.mjs 1280 drawer` (owner data, Quba Bağı):
- Open: category «Əməliyyat», scope «Ümumi bağ xərci», lot entry with «LT-008 · 24.09.2026 · Alma · Quba Bağı — öz»,
  «LT-007 …», «LT-001 · 13.08.2026 · Alma · Quba Soyuducu MMC — kənar»; kassa «Quba Bağı kassası · qalıq 5 185 ₼»;
  machines of all farms «Belarus MTZ-82 (Quba Bağı) … QA-S Ot biçən (QA-SEZON)» + «+ Yeni texnika əlavə et…».
- Amount 100: grey until both persons are picked; «Tapşırıq verən» list «Elçin Şəfa, Rəşad Hüseynov, Zaur Əliyev, Test
  Testov, Kamran Vəliyev, Bəxtiyar Vahabzadə, Elnur Məmmədov, Mirzə Hüseynli, + Yeni işçi …»; «Ödəyən» only «Elçin Şəfa»
  (kassa-out permission) → green.
- 99999999 → the overdraft text + «Sahibkar qoyuluşu yaz (mədaxil)». «Veriləcək (borc)» → «Ödəyən» hidden, grey until a
  party (list «AgroKimya MMC, Yara Azerbaijan, Damla Suvarma MMC, Box Pak MMC, Azərişıq ASC, Test …»). «Köhnə qeyd» →
  no person fields, green.
- Split: options «Alma bağı — bütün kvartallar (4)», «Alma bağı · 1-ci kvartal» … «Nar bağı — bütün kvartallar (1)», «Nar
  bağı · 1-ci kvartal», «Quba Bağı — bütün kvartallar (8)», «Şaftalı bağı — bütün kvartallar (3)» …; amount 50.5 → CƏMİ
  «50,50 ₼»; rows «abc», «0», «5-3», «1-99999» → the interval error, grey; «1-5» → green; a second empty line → grey.
- Save (10 ₼ paid): toast «Yadda saxlanıldı», drawer closed. Escape keeps the drawer open.
- Not verified live: the closed-season box (no closed season on the driven date: the date fill hit the page filter),
  the shipment chips (entry is the sale card), the sort × rows error text.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: line sum, overdraft (live farm balance, R-01 409), the closed-season gate
(R-07f `lateReason`), sort × row match and row bounds (R-05), the weight split of shipment / lot links (AN-112 / AN-111)
come from an expense preview (AN-96) or the save answer; category and party lists from the registry; payer list with the
kassa-out permission (AN-116); machine list (`machineId`, 422 `3.8.5-machine`). Pure input checks stay: required fields,
amount > 0, rows text format, persons per payment state (R-26 also server-side).
