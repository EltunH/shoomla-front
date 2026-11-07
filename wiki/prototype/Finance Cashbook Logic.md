---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, kassa, cashbook, logic-map]
---
# Finance cashbook, kassa cards and kassa count - prototype logic map

The exact logic of the kassa balance cards, the «Kassa sayımı» modal, the «Kassa hərəkətləri» journal and its row detail
in the Kassa sub-tab of the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-11-03). Owner rule
[[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check
stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:2203-2226, P:3394-3412, P:6672-6694; logic P:8245-8246 (`dividendsL`), P:9321-9396, P:12710-12737,
P:12846-12853. Only referenced: the kassa balance formula ([[Finance Kassa Logic]] §1), the void modal for payment rows
([[Finance Record Detail Logic]]), the period lock ([[Finance Period Lock Logic]]).

## 1. Kassa cards (markup P:2203-2206, logic P:12710-12737)

Grid `repeat(auto-fill,minmax(220px,1fr));gap:14px;margin:18px 0 16px` under the section blocks (always shown).
- «Bütün bağlar» only: «Ümumi kassa qalığı» card `border-left:4px solid #16a34a;radius 12;padding 16px 18px`, value
  `tnum` 22px / 700 `#15803d` = `fmt(Σ ledger kassa of every farm)`, sub 11.5px `#94a3b8` «Hər bağın hesabı ayrı».
- Per shown farm: «{farm} — kassa qalığı» 12.5px / 500 `#64748b`; value 20px / 700 `#0f172a` `fmt(ledger kassa)`; sub
  «indi kassada olan real pul»; footer (border-top `#f1f5f9`, mt 10): last count 11.5px `#64748b` «son sayım: {dmy} ·
  {uyğun | +{fmt} | −{fmt}}» (latest active `op 'sayim'` by date, then id) or «sayım aparılmayıb»; «Kassanı say» (icon
  `calculator` `#16a34a`, min-height 44, 12.5px / 600) when `kcCan` = Sahib or (money role ∧ perm 2 on Maliyyə).

## 2. «Kassa sayımı — {farm}» (markup P:6672-6694, logic P:12714-12733)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:6674 | `rgba(15,23,42,.44)` z 72 | no outside click, no Escape |
| card | P:6675 | `agri-modal-card` radius 16 `max-width:430px` padding 22 | ≥ 960 px: 880 wide |
| title | P:6676 | 16px / 700 | «Kassa sayımı — {farm}» |
| sub | P:6677 | 12px `#64748b` | «Tarix: {dmy today} · kassadakı nağd pulu sayıb yazın» |
| «Sistem qalığı» | P:6679 | read-only `tnum` box min-height 44 `#f8fafc` border `#eef2f6` 14px / 700 | ledger kassa (2 decimals) |
| «Sayılan məbləğ (₼) *» | P:6680 | `type=text inputmode=decimal`, placeholder «məs. 5 230,50», min-height 44 | parsed with `_pnum` («1 000,50» → 1000.5) |
| difference | P:6682, P:12719-12720 | `tnum` 14px / 700 | no number → «Sayılan məbləği yazın» `#94a3b8`; |diff| < 0.005 → «Fərq yoxdur — kassa uyğundur» `#15803d`; > 0 «Artıq: +{fmt}» `#15803d`; < 0 «Əskik: −{fmt}» `#b45309` |
| reason | P:6683-6686 | when |diff| ≥ 0.005; label «Fərqin səbəbi *»; placeholder «məs. qəbzsiz xırda xərc, sayım səhvi» | trimmed ≥ 5 |
| note | P:6687 | 11.5px `#94a3b8` | «Fərq «sayım» kassa qeydi kimi yazılır və qalıq sayılan məbləğə bərabərləşir. Maya dəyərinə girmir. Audit jurnalına düşür; səhv sayım Maliyyədə ləğv edilə bilər.» |
| «İmtina» / «Sayımı qeyd et» | P:6689-6690 | min-height 44; save ok `#16a34a` else `#cbd5e1` not-allowed | ok = number ∧ counted ≥ 0 ∧ (no diff ∨ reason ≥ 5) |

Save (P:12722-12730): role → toast «Kassa sayımı yalnız Sahib və Maliyyə «tam» icazəli rol üçündür.»; no number or
negative → «Sayılan məbləği yazın.»; short reason → «Fərqin səbəbini yazın (ən azı 5 simvol).» (the grey button still
calls it); today locked → lock toast. Record `{id 'fk{ms}', kind 'kassa', op 'sayim', docNo «KS-…», dir 'in' (diff ≥ 0)
| 'out', kassa / farm, amount |diff|, counted, sysBal, date today, note reason}`; audit «Kassa & Balanslar · kassa sayımı ·
{KS} · {farm} · sistem {fmt} → sayılan {fmt} · {uyğun | artıq +X | əskik −X}[ · səbəb: …]»; toast «Sayım qeyd edildi —
kassa uyğundur» or «Sayım qeyd edildi — qalıq {fmt counted}-a düzəldi». A negative count shows «Əskik» and the reason
field but never saves (audit F2-13: the app reads it as no sum).

## 3. «Kassa hərəkətləri» journal (markup P:2207-2226, logic P:9321-9362)

Card radius 14; head padding 14px 20px: icon `book-open` `#16a34a` + 15px / 600 «Kassa hərəkətləri», note 11.5px
`#94a3b8` «— TƏK jurnal: seçilmiş bağın BÜTÜN pul giriş-çıxışları + ödəniş qəbzləri (ləğv də burada), ən yenisi üstdə ·
sətrə klik → ətraflı»; search (right) 180px 12px placeholder «hərəkətlərdə axtar…» + count chip `#dcfce7/#15803d` 11.5px / 700 while
searching: «{n} nəticə» (all matches, not only the 25 shown; P:17083).

Rows (P:9329-9340), same rules as the ledger: cash sale «Satış — {product or party}[ · GS]» (in), paid expense / capex
«{Məsrəf | Sərmayə} — {cat}[ · party][ · doc]» (out), transfer two rows «Köçürmə → {to}» (out, source) and «Köçürmə ←
{from}» (in, target), «Sahibkar çıxışı[ — note]» (out), «Məxaric[ — note]», «Mədaxil[ — note]», count «Kassa sayımı —
{uyğun (fərq yoxdur) | artıq çıxdı | əskik çıxdı} · sayılan {fmt}[ — note]», every payment incl. void «{Ödəniş alındı |
Borc ödənildi} — {party}[ · ÖD][ · tapşırdı: X][ · icra: Y]» (void: 0 in / out, struck, red line «LƏĞV · {reason}» +
amount), non-credit purchases «Anbar alışı — {name}[ · party]». Void finance rows are not listed. Sort: date desc, same
day by the number inside the id (creation time) desc.

Kind chips (P:9345-9347) «Hamısı · Satış · Məsrəf & Sərmayə · Anbar alışı · Köçürmə · Mədaxil/Məxaric · Sahibkar çıxışı
· ÖD — alınan · ÖD — verilən» (count rows go to Mədaxil/Məxaric); 11.5px / 600 radius 8; on `#16a34a/#f0fdf4/#15803d`.
Hints (P:9349-9350, grey strip with `info`): Satış «Burada yalnız NAĞD satışlar görünür — pul həmin gün kassaya
girənlər. Nisyə satış pul yaratmır: ödəniş alınanda «Ödənişlər (ÖD)» sətri kimi düşür. Köhnə demo satışlar kassa açılış
balansının içindədir.»; Anbar alışı «Burada yalnız NAĞD anbar alışları görünür — nisyə alışın pulu ödəniş qəbzi (ÖD)
ilə düşür.» ÖD chips add a sum strip (icon `wallet`, 12.5px / 700, green / `#b91c1c`): «Cəmi alınan: +{fmt} · {n} qəbz» /
«Cəmi verilən: −{fmt} · {n} qəbz» (void receipts excluded).

Filter: farm (`farmMatch` on the row kassa), kind, search (lower-case substring of «{desc} {dmy} {kassa label} {in}
{out}»). Table (no min-width): heads 11px / 600 uppercase `#94a3b8` «Tarix» (92) · «Təsvir» · «Kassa» (110) · «Mədaxil»
(110, right) · «Məxaric» (110, right). Cells: date 12.5px `#64748b`; desc 12.5px `#334155`; kassa 12px; in `+{fmt}` 13px /
700 `#15803d`; out `−{fmt}` `#dc2626`; live payment rows get a × 22×22 (border `#fecaca`, title «Ödənişi ləğv et») →
void modal `pay:{id}` (no role check: a view-only role sees it and is refused at save). First 25 rows; then a footer
11.5px `#94a3b8` «+{n} daha köhnə hərəkət göstərilmir — yuxarıdakı kart qalıqları hamısını ehtiva edir». Empty «Hələ
kassa hərəkəti yoxdur — satış, məsrəf, köçürmə və ödənişlər burada xronoloji görünəcək.» Row click → movement detail.

Opening balances (`kassaAccounts`) are not rows: the Quba Bağı / Şamaxı Bağı card balance includes them.

## 4. Movement detail (markup P:3394-3412, logic P:9363-9396)

Overlay `.42` z 60; card radius 16 padding 22px 24px `max-width:440px;max-height:85vh` (880 wide at ≥ 960 px); tile
`#f0fdf4` icon `book-open`; title 15px / 700 by kind: «Satış — nağd mədaxil», «Məsrəf / Sərmayə ödənişi», «Anbar alışı —
nağd», «Bağlararası köçürmə», «Mədaxil / Məxaric», «Sahibkar çıxışı», «Borc ödənişi (ÖD)»; sub = the row text; amount
20px / 800 green (in) / `#dc2626` (out), void grey + line-through; integer `fmt`, decimal «{n} ₼» with a dot.
Lines (12px `#64748b` / 13px / 600, empty dropped): «Tarix», «Kassa» «{farm} kassası», «Tərəf», «Sənəd №», «Bağlı qeyd»
«{doc} — hədəfli ödəniş»; for a targeted payment also «Qeydin məzmunu» («Nisyə satış · {product} — {qty} × {price}
₼/kq», «Məsrəf qeydi · {cat}[ · note ≤ 60]», «Sərmayə qeydi · …», «Anbar alışı (nisyə) · {name} — {qty} {unit}[ × …]»),
«Qeydin cəmi» «{fmt} · {dmy}», «Qeydin CARİ qalığı» (nisyə); «Növ» «Beh» when the note has «beh»; «Tapşırıq verən»,
«İcra / qəbul edən», «Qeyd», «Status» «LƏĞV EDİLİB — {reason}». Info box per kind, e.g. payment «Borc ödənişi qəbzi.
«Bağlı qeyd» yazılıbsa ödəniş MƏHZ o qeydi örtür; yazılmayıbsa tərəfin borclarını KÖHNƏDƏN YENİYƏ (FIFO) bağlayır. Ləğv
edilmiş qəbz kitabda üstüxətli qalır — tarixçə itmir.», expense «Ödənilmiş məsrəf/sərmayə — pul kassadan ÇIXIB. …»,
cixis «Sahibkar çıxışı — KAPİTALDAN çıxarışdır, xərc deyil: mənfəətə (P&L) girmir. …» (P:9369-9376). «Bağla» only.

Owner's draw register (`divRegOpen`, P:12846-12853): logic exists, no markup renders it (unreachable); the «Sahibkar
çıxışı» chip is the way to see draws.

## Live checks
2026-11-07, `node scripts/parity/fin-a/kassa.mjs 1280 cashbook` (owner data):
- Quba Bağı card «5 185 ₼», «indi kassada olan real pul», «son sayım: 19.10.2026 · −0,50 ₼». «Bütün bağlar»: «Ümumi kassa
  qalığı 69 472 ₼», 7 farm cards (Şamaxı Bağı 39 900 ₼ «sayım aparılmayıb», QA-SEZON 20 110 ₼ «son sayım: 21.10.2026 · +10
  ₼» …).
- Journal Quba: 25 rows, first «26.10.2026 Məsrəf — Əmək · Elnur Məmmədov · MS-111 Quba Bağı −800 ₼», footer «+102 daha
  köhnə hərəkət göstərilmir — …»; «Bütün bağlar» «+171 …». Chips: Satış 8 rows + hint; Anbar alışı 5 + hint (first «Anbar
  alışı — salam · Damla Suvarma MMC −120 000 ₼»); Köçürmə 8 («Köçürmə → Test · KS-017 −1 ₼»); Mədaxil/Məxaric 1 («Kassa
  sayımı — əskik çıxdı · sayılan 6 800 ₼ — Test ucundur · KS-018 −0,50 ₼»); Sahibkar çıxışı 8; ÖD — alınan 21 rows «Cəmi
  alınan: +90 621 ₼ · 19 qəbz»; ÖD — verilən «Cəmi verilən: −9 717 ₼ · 33 qəbz». One live × on the first 25 rows.
- Detail of the first row: 880 × 499, «Məsrəf / Sərmayə ödənişi», «−800 ₼», lines Tarix / Kassa / Tərəf / Sənəd № /
  Tapşırıq verən / İcra / qəbul edən / Qeyd, the expense info text.
- Count: 880 × 332, «Sistem qalığı 5 185 ₼»; '' and «abc» → «Sayılan məbləği yazın»; «-10» → «Əskik: −5 195 ₼» + reason,
  grey; «0» → «Əskik: −5 185 ₼»; «5185» → «Fərq yoxdur — kassa uyğundur», green; «999999» → «Artıq: +994 814 ₼»; «1 000,50»
  → «Əskik: −4 184,50 ₼»; reason «abcd» grey, click → toast «Fərqin səbəbini yazın (ən azı 5 simvol).»; «abcde» → toast
  «Sayım qeyd edildi — qalıq 1 000,50 ₼-a düzəldi», card «son sayım: 07.11.2026 · −4 184,50 ₼», journal row «Kassa sayımı
  — əskik çıxdı · sayılan 1 000,50 ₼ — abcde · KS-023 −4 184,50 ₼».
- Baxış: no «Kassanı say»; 8 payment × buttons shown.
- Not verified live: a void payment row's red line, 390 px.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: kassa balance per farm and the total (`GET /v1/accounts/cash`, built;
total AN-117), the last count line and the count write / difference (AN-101), the cashbook rows with description, kind,
void receipts and payment sums (`GET /v1/accounts/cashbook` + `q`, built; kind filter and sums AN-105), paging instead
of the 25 cut, the targeted-payment context in the detail (AN-95). Pure input checks stay: counted amount parse, reason
≥ 5 when the shown difference is not zero (MS Q43 a pattern).
