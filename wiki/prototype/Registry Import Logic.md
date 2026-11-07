---
type: prototype
updated: 2026-11-06
tags: [prototype, registry, import, export, logic-map]
---
# Registry import and export - prototype logic map

The header «İmport» / «İxrac» buttons of Registry tabs, the global import modal («S6») as Registry uses it, and the
Registry CSV export, in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-11-03). Owner rule
[[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check
stays. Re-check the P:lines after a new owner export.

Covered: markup P:271-276, P:4640-4689; logic P:9407-9574, P:14235, P:14289-14320, P:17116-17136. Only referenced: the
two journal imports that share the modal, «Anbar ilkin qalığı» (`anb`, Materiallar) and «Sahə işləri jurnalı» (`fwj`,
Sahə işləri) - their row rules are P:9452-9483 and P:9547-9561; the frame of Registry ([[Registry Logic]]).

## 1. Header buttons (markup P:271-276, logic P:17125-17129)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| «İmport» | P:271-273 | `agri-ghost`, inline-flex gap 7, border #e2e8f0, white, radius 9, padding 8px 14px, 13px / 600 #334155, icon `file-input` 15px; title «CSV faylından və ya Excel-dən yapışdırmaqla gətir» | Registry: shown when the current tab has an import config (`impTabOn`, P:9424): customers, suppliers (also on the «Torpaq sahibləri» pseudo-tab), workers, materials, varieties, tasks. No role or farm check: a read-only role and «Bütün bağlar» see it (live) |
| «İxrac» | P:274-276 | same, icon `file-output`; title `exHdrTitle` «Bu tabın siyahısını CSV çıxar — sütunlar import şablonu ilə uyğundur» | Registry: same tabs (`impTabOn ∧ impTab≠'fwj'`) |
| İmport click | P:17126 | | `impAsk = registryTab`, `impRaw:''`, `impMap:null`, `impHdr:true` |
| İxrac click | P:17129 | | `_regExGo()` (§4) |

`impTab = registryTab || 'customers'` (P:9423), so on «Torpaq sahibləri» both buttons work on suppliers: the modal title
is «İmport — Təchizatçılar» and the export file is the suppliers list (live).

## 2. Configuration (P:9409-9422)

`_impCfg[tab] = {lbl, flds:[[key, label, required, 'num'?]]}` for the Registry tabs:

| tab | `lbl` | fields (label, * = required) |
|---|---|---|
| customers | «Müştərilər» | name «Ad *», nov «Növ», phone «Telefon», addr «Ünvan», voen «VÖEN», note «Qeyd» |
| suppliers | «Təchizatçılar» | same as customers |
| workers | «Günəmuzd kateqoriyaları» | name «Kateqoriya adı *», rate «Kişi ₼/gün» (num), rateF «Qadın ₼/gün» (num) |
| materials | «Materiallar» | name «Ad *», unit «Vahid», minQ «Min qalıq» (num), phi «PHI (gün)» (num), dozaN «Doza norması» (num), dozaU «Doza vahidi» |
| varieties | «Sortlar» | name «Sort adı *», product «Məhsul *», ripen «Yetişmə», keep «Saxlama» |
| tasks | «Əməliyyat növləri» | name «Ad *», unit «Vahid», norm «Norma (adambaşı/gün)» (num) |

Header synonyms `_impSyn` (P:9409), matched as «header contains synonym» after folding İ→i, I→ı and lower case: name
«ad, name, müştəri, musteri, təchizatçı, techizatci, kateqoriya, sort, material, əməliyyat, emeliyyat»; nov «növ, nov,
tip»; phone «telefon, tel, phone, əlaqə, elaqe»; addr «ünvan, unvan, address, addr»; voen «vöen, voen»; note «qeyd,
note, izah»; rate «kişi, kisi, qiymət, qiymet, rate, günlük, gunluk»; rateF «qadın, qadin, ratef»; unit «vahid, unit,
ölçü, olcu»; minQ «min»; phi «phi, gözləmə, gozleme»; dozaN «doza norması, doza normasi, dozan»; dozaU «doza vahidi,
dozau»; product «məhsul, mehsul, product, meyvə, meyve»; ripen «yetişmə, yetisme, ripen»; keep «saxlama, keep»; norm
«norma, adambaşı, adambasi».

## 3. Import modal (markup P:4640-4689, logic P:9425-9574, P:17117-17136)

Open while `impAsk` names a config (P:9425).

### 3.1 Parsing and mapping
- `_impParse(raw)` (P:9428-9434): `\r` removed, blank lines dropped; delimiter from the first line: a tab if it has one,
  else «;» when it splits into more parts than «,», else «,». Tab lines split plainly; others with CSV quotes (`"` opens /
  closes, `""` = a quote). Every cell trimmed.
- «İlk sətir başlıqdır» (`impHdr`, default on, P:9436): on → line 1 is the header, body = the rest; off → all lines are
  body. Toggling clears the manual mapping.
- `impColN` = the widest line (P:9439).
- Auto mapping `_impAuto` (P:9440-9443): header on → for each field the first header that contains one of its synonyms;
  header off → field i takes column i when i < `impColN`; no hit → −1 («— yoxdur»). A manual pick replaces the whole
  auto map (`impMap`, P:9566); new text in the box or the toggle clears it.
- Column options (P:9565): «— yoxdur» (−1), «Sütun {n}» or «Sütun {n} — {header first 16 chars}».

### 3.2 Row rules (P:9446-9521), per body row; row number = file line (header on: index + 2, else + 1)
Values are trimmed cells of the mapped column ('' when unmapped). In order:
1. name empty or shorter than 2 → XƏTA «ad boş və ya çox qısadır»; longer than 90 → «ad 90 simvoldan uzundur» (the form
   allows 120).
2. same name already earlier in the file (lower case, no other folding) → «faylda təkrar ad».
3. each filled `num` field: `_pnum` not finite or < 0 → ««{label}» rəqəm deyil: {raw}» (label with « *» when required);
   else normalised to the number text.
4. per tab:
   - customers / suppliers: customers' Növ must be «Fiziki» or «Hüquqi» (case-insensitive, stored in that spelling) else
     ««Növ» yalnız Fiziki və ya Hüquqi ola bilər: {raw}»; a filled phone must match `^[+\d\s()\-]+$` and have ≥ 5 digits
     else «telefon düzgün deyil: {raw}». A user party of the same type, same name (trim + lower case) and (no farm or the
     active farm) → YENİLƏMƏ when the file fills a field that is empty there (nov, phone, addr, voen, note; filled values
     are never overwritten), else DƏYİŞİKSİZ. A base demo row with the name, only before the party migration (never with
     the owner data) → BAZA. Else YENİ. No cross-type clash check and no ə/ı folding (unlike the form).
   - workers: existing user category → YENİLƏMƏ when rate / rateF are missing there (> 0 in the file), else DƏYİŞİKSİZ;
     a base category → BAZA; else YENİ.
   - materials: existing user material → YENİLƏMƏ filling phi, minQ, dozaN (+ dozaU, default «ml/100L») when missing;
     base → BAZA; else YENİ.
   - varieties: existing user sort → YENİLƏMƏ filling ripen / keep; base or a product's known sort → BAZA; product
     empty → «məhsul boşdur»; product not known (base products + user products, case-insensitive) → «naməlum məhsul
     «{raw}»»; else YENİ with the product's own spelling.
   - tasks: existing user task → YENİLƏMƏ when the file gives a norm > 0 and the active farm (or f1) has none; a base task
     or a known duplicate → BAZA; else YENİ.
5. any other config → «naməlum reyestr».

Counts `c{yeni, yen, baza, eyni, xeta}`; `impSaveN = yeni + yen` (P:9522).

### 3.3 Elements

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4642 | fixed `rgba(15,23,42,.42)`, z 70, centred, padding 20 | no click handler: outside click and Escape keep it open |
| card | P:4643 | `agri-modal-card`, `onClick=stop`, white, radius 16, padding 22px 24px, `max-width:720px`, `max-height:88vh`, scroll, shadow `0 24px 70px rgba(15,23,42,.28)` | live 720 wide empty, 880 with a preview at 1280 (the ≥ 5-children rule P:59); 350 at 390 |
| head | P:4644-4648 | icon box 34×34 radius 9 #f0fdf4, `file-input` 17px #16a34a; title 16px / 700 «İmport — {lbl}»; sub 11.5px #64748b «CSV faylı seçin və ya Excel-dən sütunları kopyalayıb yapışdırın; yazmazdan əvvəl hamısı yoxlanır» | |
| «Nümunə şablon (CSV)» | P:4647, P:9572-9573 | border #e2e8f0 white, radius 8, padding 7px 11px, 11.5px / 600 #475569 | downloads `import-sablon-{tab}.csv`: BOM + the field labels without « *» joined «;» + newline |
| paste box | P:4650 | textarea rows 5, min-height 90, border #e2e8f0, radius 10, padding 10px 12px, 12.5px, resize vertical; placeholder «Excel-dən cədvəli kopyalayıb BURA yapışdırın… (və ya aşağıdan CSV faylı seçin)» | change → `impRaw`, mapping cleared |
| file input | P:4652, P:9574 | `accept=".csv,text/csv,text/plain"`, 12px #475569 | read as UTF-8 text into `impRaw`, mapping cleared |
| header switch | P:4653, P:17135-17136 | track 36×20 radius 10, #16a34a on / #cbd5e1 off, knob 16×16 left 18 / 2, `transition .15s`; label 12px / 600 #334155 «İlk sətir başlıqdır» | toggles `impHdr` |
| empty note | P:4682 | no body rows; 12px #64748b on #f8fafc, border #f1f5f9, radius 10, padding 11px 13px, margin-top 12 | «Hələ data yoxdur — yapışdırın və ya fayl seçin. Sütun sırası sərbəstdir: başlıqlara görə avto tanınır, «Nümunə şablon» düyməsi hazır CSV verir.» |
| mapping box | P:4657-4666 | body rows exist; #f8fafc, border #f1f5f9, radius 10, padding 11px 13px; caption 11px / 700 #94a3b8 «SÜTUN UYĞUNLAŞDIRMA — avto təklif olunub, səhvdirsə düzəldin»; grid `repeat(auto-fill,minmax(200px,1fr))` gap 8; label 11.5px / 600 #334155; select 118px, radius 7, padding 5px 6px, 11px | one row per field with its label («Ad *» …) |
| preview head | P:4667-4670 | «ÖNİZLƏMƏ» 11px / 700 #94a3b8; counts `tnum` 11.5px / 600 #334155 | «{yeni} yeni · {yen} yeniləmə · {baza} baza (keçilir) · {eyni} dəyişiksiz · {xeta} xəta» |
| preview list | P:4671-4679, P:9567-9570 | border #f1f5f9, radius 10, max-height 230, scroll; row flex gap 8 padding 7px 11px; number 10.5px #94a3b8 width 26; badge 10px / 800 radius 6 padding 2px 8px; line 11.5px #0f172a; error « — {err}» #b91c1c / 600 | rows shown: every XƏTA row or one of the first 40, at most 60; line = the row's non-empty field values joined « · », cut to 90 chars. Badges: «YENİ» #f0fdf4 / #15803d, «YENİLƏMƏ» #eff6ff / #1d4ed8, «BAZA — keçilir» #f8fafc / #64748b, «DƏYİŞİKSİZ» #f8fafc / #94a3b8, «XƏTA» #fef2f2 / #b91c1c |
| info | P:4680, P:17123 | 11px #94a3b8, icon `info` 13px | Registry tabs: «Dublikat qaydası: mövcud qeydlə eyni adda sətir YALNIZ BOŞ sahələri doldurur (mövcud dəyər əzilmir); baza qeydləri toxunulmur. XƏTA sətirləri yazılmır — qalanlar yazılır.» |
| «Bağla» | P:4684 | border #e2e8f0 white, radius 9, padding 10px 18px, 14px / 600 #334155 | `impAsk:null`, `impRaw:''`, `impMap:null` |
| «Yaz — {N} qeyd» | P:4685, P:17133-17134 | radius 9, padding 10px 18px, 14px / 600 white; N > 0 #16a34a pointer, else #cbd5e1 `not-allowed` | N = yeni + yeniləmə; 0 → click does nothing |

### 3.4 Save `impSaveGo` (P:9523-9564)
1. no farm («Bütün bağlar»): catalogue tabs → toast «Əvvəl bağ seçin — kataloqlar bağa məxsusdur («Bütün bağlar» yalnız
   baxışdır).»; customers / suppliers → «Əvvəl bağ seçin — tərəflər bağa məxsusdur.» (live); nothing written, the modal
   stays.
2. customers / suppliers: YENİ rows appended to `userRegParties` `{name, tip 'Müştəri'|'Təchizatçı', farm: active, nov?,
   phone?, addr?, voen?, note?}`; YENİLƏMƏ rows merge `fill` into the matching party. workers: `{name, rate or null,
   rateF?, monthly:false}`; materials: `{name, unit or 'ədəd', prep 1 when phi or doza > 0, phi?, minQ?, dozaN?, dozaU?}`;
   varieties: `{name, product, ripen, keep}`; tasks: `{name, unit or 'cərgə', obs:false, needMat:false}` + the norm into
   `userTaskNorm[name][farm]`. New catalogue rows are stamped with the active farm by `persistUser` (P:7574).
3. audit `{module:'Reyestr', action:'import', diff:'{lbl} — CSV/paste: {yeni} yeni · {yen} yeniləndi · {baza}
   baza-keçildi · {eyni} dəyişiksiz · {xeta} xəta'}`; toast «İmport: {yeni} yeni, {yen} yeniləndi»; the modal closes and
   resets. A read-only role is stopped by the central write gate («Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik
   yazılmadı.», [[Registry Logic]] §1).

## 4. Export `_regExGo` (P:14289-14320)

Only for tabs with an import config except `fwj`. File `agri-reyestr-{tab}-{YYYY-MM-DD}.csv`: BOM, cells quoted
(`_csvEsc` P:14235: `"` doubled), «;» separator, CRLF lines. Status column = «aktiv» / «deaktiv» (`regOff`, for parties
with a farm the key «name|farm»). «—» values become ''.

| tab | header | rows |
|---|---|---|
| customers / suppliers | Ad; Növ; Telefon; Ünvan; VÖEN; Qeyd; Mənbə; Status | base rows (not deleted, only before the migration) with «baza»; user parties of that type visible in the farm filter with «əlavə[ · {farm label}]». Landowners are not exported (the pseudo-tab exports suppliers) |
| workers | Kateqoriya adı; Kişi ₼/gün; Qadın ₼/gün; Mənbə; Status | base categories (rate from the cell's first number, qadın '') «baza»; user ones «əlavə» |
| materials | Ad; Vahid; Min qalıq; PHI (gün); Doza norması; Doza vahidi; Mənbə; Status | base «baza» (only name / unit); user «əlavə» with values > 0 |
| varieties | Sort adı; Məhsul; Yetişmə; Saxlama; Mənbə; Status | base (with overrides) «baza», user «əlavə», sorts seen only in plantings «əkmədən» |
| tasks | Ad; Vahid; Norma (adambaşı/gün); Mənbə; Status | every task (unit or «müşahidə (kəmiyyətsiz)»), the norm of the active farm (f1 with «Bütün bağlar»), «əlavə» / «baza» |

Then audit `{module:'Reyestr', action:'ixrac', diff:'— → {file} ({rows} sətir) — {lbl}'}` and toast «CSV yükləndi —
import formatı ilə uyğundur». For a read-only role on Reyestr the download still happens (it runs before `persistUser`), then
the write gate replaces the audit with «rədd edildi» and toasts «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik
yazılmadı.» (code read, not verified live).

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=…agri-data-2026-11-03.json node scripts/parity/shell/registry-frame.mjs proto 1280` and
`… proto 390` (Sahib, Quba Bağı, Müştərilər):
- Empty modal: 720 × 388, z 70; «İmport — Müştərilər», the empty note verbatim, «Yaz — 0 qeyd» #cbd5e1 not-allowed. 390:
  350 wide.
- Paste `Ad;Növ;Telefon` + 6 rows: mapping box with «Ad *», «Növ», «Telefon», «Ünvan», «VÖEN», «Qeyd» and options «—
  yoxdur», «Sütun 1 — Ad», «Sütun 2 — Növ», «Sütun 3 — Telefon»; counts «1 yeni · 0 yeniləmə · 0 baza (keçilir) · 0
  dəyişiksiz · 5 xəta»; rows «2 YENİ Yeni Alıcı MMC · Hüquqi · +994 50 111 22 33», «3 XƏTA Bakı Marketləri ASC · +994 1 —
  telefon düzgün deyil: +994 1», «4 XƏTA X — ad boş və ya çox qısadır», «5 XƏTA Yeni Alıcı MMC · Fiziki — faylda təkrar
  ad», «6 XƏTA Test Fiziki · Şirkət — «Növ» yalnız Fiziki və ya Hüquqi ola bilər: Şirkət», «7 XƏTA Nömrəsiz · abc12 —
  telefon düzgün deyil: abc12»; save «Yaz — 1 qeyd» #16a34a; card 880 wide. Header switch off → options «Sütun 1..3»
  without names. «Bağla» closes.
- «Bütün bağlar»: «İmport» shown, save → toast «Əvvəl bağ seçin — tərəflər bağa məxsusdur.», the modal stays open.
- «Torpaq sahibləri»: modal «İmport — Təchizatçılar»; «İxrac» downloads `agri-reyestr-suppliers-2026-11-06.csv` with the
  suppliers (AgroKimya MMC …), not the landowner.
- «İxrac» on Müştərilər: `agri-reyestr-customers-2026-11-06.csv`, first lines `"Ad";"Növ";"Telefon";"Ünvan";"VÖEN";
  "Qeyd";"Mənbə";"Status"` and `"Bakı Marketləri ASC";"Hüquqi";"+994 12 555 10 20";"";"";"";"əlavə · Quba Bağı";"aktiv"`;
  toast «CSV yükləndi — import formatı ilə uyğundur»; button title verbatim as §1.
- Not verified live: a real save (YENİ / YENİLƏMƏ written), the file input, the template download, the tab separator,
  a read-only role's import save / export, the catalogue tabs' imports (workers, materials, varieties, tasks).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the dry run (per-row status YENİ / YENİLƏMƏ / BAZA / DƏYİŞİKSİZ / XƏTA
with its message, counts, which fields a YENİLƏMƏ fills) and the write come from an import endpoint with a dry-run mode;
the export is a file response with the Mənbə / Status columns (AN-9). Duplicate rules must match the form's name rule
(AN-11). Pure client work may stay: reading the pasted text or file, splitting lines and cells, the header toggle, the
column mapping UI (the server then receives mapped rows), the template file of field labels.
