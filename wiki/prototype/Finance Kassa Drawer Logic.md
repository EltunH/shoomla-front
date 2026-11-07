---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, kassa, drawer, logic-map]
---
# Finance kassa drawer («Kassa əməliyyatı») - prototype logic map

The exact logic of the drawer «Kassa əməliyyatı» (`drawer==='odenisler'`) in the canonical prototype `sources/agri
FMS.dc.html` (owner export 2026-11-03): the four operations, transfer direction / farms, debt flag, amount, overdraft,
note rule, persons, save, and its prefilled entries. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a
slice reads this page, not the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines
after a new owner export.

Covered: markup P:6080-6129; logic P:15420-15432 (person context), P:15915-15962, pickers P:16177-16179, values
P:16807-16809, entries P:16644, P:15785, P:15868, P:12741-12746. Only referenced: drawer frame ([[Finance Tabs Logic]]
§5), the ledger effect and inter-farm NET ([[Finance Kassa Logic]] §1), the journal ([[Finance Cashbook Logic]]).

## 1. Form `ks` (= `s.ksForm`) and entries

- Header «Kassa əməliyyatı» (P:16644): `{op:'transfer', dir:'in', other:'', kassa: active or f1, kassaTo:'', debt:true,
  amount:'', party:'', note:'', date: today}`.
- «Sahibkar qoyuluşu yaz (mədaxil)» from the expense / capex overdraft box (P:15785, P:15868): `{op:'medaxil', dir:'in',
  kassa: form farm, debt:false, amount: max(0, need) or '', note:'Sahibkar qoyuluşu', date: the form date}`.
- «Qaytar» on a bağlararası row (P:12741-12746): `{op:'transfer', debt:true, amount: NET, note:'Bağlararası borcun
  qaytarılması', date today}` + farms ([[Finance Kassa Logic]] §8).

## 2. Fields (markup P:6080-6128, logic P:15916-15944)

| element | P:line | markup | value / rule |
|---|---|---|---|
| «Əməliyyat növü» | P:6082 | select | «Bağlararası köçürmə» `transfer` · «Sahibkar çıxışı» `cixis` · «Mədaxil (digər)» `medaxil` · «Məxaric (digər)» `mexaric`; changing the op keeps the other values |
| description | P:6082, P:15934-15940 | 11.5px `#64748b` on `#f8fafc` border `#f1f5f9` radius 8 padding 8px 11px | transfer, one farm: «Aktiv bağ: {farm}. «Pul gətir» — digər bağ bu kassaya pul verir və onun alacağı yaranır; «pul göndər» — əksi. Pul qayıdanda əks istiqamətli köçürmə ilə bağlanır.»; transfer, «Bütün bağlar»: «Real pul bir kassadan o birinə keçir. «Borc münasibəti» işarəlidirsə, alan bağ verən bağa verəcəkli olur — pul gələndə əks köçürmə ilə bağlanır.»; cixis «Sahibkar şəxsi ehtiyac üçün pul götürür — dividenddir, biznes xərci DEYİL, maya dəyərinə girmir.»; medaxil «Kənardan pul girişi: sahibkarın öz qoyduğu pul, bank krediti, subsidiya. Satış pulu üçün istifadə etməyin — satış Gəlir modulunda yazılır və kassaya özü düşür.»; mexaric «Kənara pul çıxışı: kredit qaytarılması, səhv düzəlişi kimi dar hallar. Təsərrüfat xərcidirsə, Məsrəf modulunda yazın (kateqoriya + kvartal bölgüsü ora bağlıdır). Səbəb qeydi məcburidir.» |
| transfer, one farm: «Bağ — yuxarıda seçilmiş aktiv bağ» | P:6086 | read-only box | «{farm} kassası · qalıq {fmt}» |
| «İstiqamət» | P:6087 | `finSeg` buttons | «Pul gətir — digər bağdan» (`dir 'in'`, default) / «Pul göndər — digər bağa» (`'out'`) |
| «Digər bağ» | P:6088 | select «— bağ seçin *» + every farm except the active one (QS-025: no default) | sub 11px / 600 `#94a3b8` «{farm or —} · qalıq {fmt}» |
| transfer, «Bütün bağlar»: «Haradan» / «Haraya» | P:6092-6095 | selects; Haradan = scope farms (default the form `kassa`, f1); Haraya «— bağ seçin *» + scope farms (incl. the source) | subs «{farm} · qalıq {fmt}», «— · qalıq 0 ₼» before a pick (audit M-20) |
| debt checkbox | P:6098 | checkbox accent `#16a34a`, 12.5px / 600 «Borc münasibəti yaradır» + grey «— alan bağ verəcəkli olur (bağlar-arası alacaq/verəcək)» | default on; off = no inter-farm debt |
| other ops: «Kassa — aktiv bağa bağlıdır» | P:6101-6103 | read-only box | «{farm} kassası · qalıq {fmt}»; «Bütün bağlar»: «Kassa» select + sub (P:6104-6106) |
| «Tərəf (istəyə görə)» | P:6108-6110 | medaxil / mexaric only; text input placeholder «pul kimdən gəlir / kimə gedir» | free text (not the registry) |
| «Məbləğ (₼) *» | P:6112 | `type=number min=0 step=0.01` «0.00» | `nn` |
| «Tarix *» | P:6113 | `type=date` | no past-date chip on this drawer, no max |
| overdraft | P:6115-6117 | red box icon `octagon-alert`, 12px / 600 `#b91c1c` | outflow (all but medaxil) ∧ amount > 0 ∧ source set ∧ amount > source balance: «{source farm} kassasında qalıq {fmt} — bundan artıq {köçürmək | çıxarmaq} olmaz, kassa mənfiyə düşə bilməz.»; blocks |
| «Qeyd — məxaricdə məcburi» | P:6118 | input placeholder «məs. bank kreditinin qaytarılması» | mexaric with trimmed note < 3 → 11.5px / 600 `#dc2626` «Məxaric üçün səbəb qeydi məcburidir — xərcdirsə, Məsrəf modulunda yazın.» (shown at once, also when empty); blocks |
| «Tapşırıq verən *» / «Ödəyən *» | P:6119-6124, P:16177-16178 | transfer, cixis, mexaric; `mkSel` «işçi axtar…» + note 10.5px «Sistemə yazan: {user} (profildən — iz).» | context farm: transfer → none (all people), other ops → the active farm (or the form kassa in «Bütün bağlar»); «Ödəyən» = kassa-out permission; for a transfer only system users |
| «Qəbul edən *» | P:6125-6127, P:16179 | medaxil; suffix «— pul kassaya girir» | kassa-in permission; writes `odeyen` |

Source / target (P:15924-15925): transfer with one farm active: in → from = other, to = active; out → from = active,
to = other; «Bütün bağlar» → from `kassa`, to `kassaTo`. Other ops: source = the active farm (or `kassa`).

## 3. Save gate and save (P:15946-15962)

`ksOk` = persons ok (taps + ödəyən ≥ 2 for transfer / cixis / mexaric; qəbul edən ≥ 2 for medaxil) ∧ amount > 0 ∧ source
∧ date ∧ no overdraft ∧ no note error ∧ (not transfer ∨ target set and ≠ source).

`ksSave`: not ok → nothing; `lockBad(date, source)` → lock toast (the target farm of a transfer is not checked). Record
prepended to `userFin`: `{id 'fk{ms}', kind 'kassa', docNo «KS-…», op, kassa = source, kassaTo (transfer) | null, debt
(transfer: the checkbox; else false), farm = source, amount (2 decimals), party (trimmed), date, note, tapsiran (outflow
ops), odeyen, who, when}`. Audit «Kassa & Balanslar · {köçürmə | sahibkar çıxışı | mədaxil | məxaric} · — → {KS} {fmt} ·
{from → to | farm}[ · tərəf: …][ · tapşırıq verən: …][ · ödəyən: … | · qəbul edən: …][ · qeyd: …]». No own toast →
«Yadda saxlanıldı». Drawer closes. Effects: kassa balances (both farms for a transfer), journal rows, inter-farm NET when
`debt`, owner draws list (`cixis`).

No «Açılış qalığı» operation exists in the prototype (audit M-19: the app adds it). A kassa operation has no × in the
journal; only payment rows can be voided there (audit M-17).

## Live checks
2026-11-07, `node scripts/parity/fin-a/kassa.mjs 1280 drawer` (owner data):
- Quba Bağı, transfer: panel 700 × 900; description «Aktiv bağ: Quba Bağı. …»; «Quba Bağı kassası · qalıq 5 185 ₼»;
  «Pul gətir» on; «Digər bağ» options «— bağ seçin *, Şamaxı Bağı, Test, QA-Bağ, qa-bağ, QA-SEZON, QA-SEZON-2», sub «— ·
  qalıq 0 ₼»; debt checkbox on; amount 10 without a farm → grey.
- QA-SEZON picked: «QA-SEZON · qalıq 20 110 ₼»; 99999999 → «QA-SEZON kassasında qalıq 20 110 ₼ — bundan artıq köçürmək
  olmaz, …» (pul gətir) and «Quba Bağı kassasında qalıq 5 185 ₼ — …» (pul göndər).
- «Ödəyən» list for a transfer «Elçin Şəfa, QA-S Mühasib Aysel, + Yeni işçi …» (system users with kassa-out);
  «Tapşırıq verən» lists every system user and staff of every farm; both picked → green.
- cixis: «Kassa — aktiv bağa bağlıdır», no party; medaxil: «Tərəf (istəyə görə)», only one person field; mexaric: party
  field, grey until the note; «ab» → the red note error; «abc» → green.
- «Bütün bağlar»: «Haradan» (f1) / «Haraya» («— bağ seçin *» + all farms incl. Quba Bağı), the free-mode description.
- Not verified live: the save toast / record, the lock check on the source farm, the «Sahibkar qoyuluşu yaz» prefill (seen
  in code only).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: balances of both kassas and the overdraft (R-01 409, preview AN-96), the
lock check on both farms of a transfer (R-52, S16:194; the prototype checks only the source), the inter-farm debt from
the `debt` flag (AN-102, Q51), doc numbers, person lists with kassa permission (AN-116). Pure input checks stay: amount >
0, target ≠ source, mexaric note ≥ 3, persons per op (R-26).
