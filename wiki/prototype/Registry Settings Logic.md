---
type: prototype
updated: 2026-11-06
tags: [prototype, registry, settings, logic-map]
---
# Registry «Tənzimləmələr» (settings) - prototype logic map

The exact logic of the Registry tab «Tənzimləmələr» (`registryTab==='config'`) in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-11-03, repo copy 2026-11-03): the «Brauzer yaddaşı» card and the four
setting sections with every row, control, save path, audit and toast, and which screens read each key. Owner rule
[[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check
stays. Re-check the P:lines after a new owner export.

Covered: markup P:2750-2826, P:4042-4047; logic P:6963, P:7593 (persisted keys), P:7653-7663 (storage), P:7756 (`pctOf`),
P:8440-8450 (load), P:9959-10024, P:10061-10063, P:16875-16877. Only referenced: tab switch and page title «Reyestr ·
Sistem» ([[Registry Logic]] §2; no list card, no search, no primary button on this tab, P:16791), the read-only banner
([[Shell Logic]]), toasts (`_fireToast`, [[Shell Logic]]).

## 1. Layout (P:2750-2826)

Row `display:flex;gap:18px;align-items:flex-start`; one column `flex:1;min-width:0;display:flex;flex-direction:column;
gap:14px`: the storage card (Sahib only), then the sections in order. No section nav (removed, P:10063).

Section card: white, border #e2e8f0, radius 14, `overflow:hidden`, `id="cfgsec-{id}"`; head padding 13px 20px, bottom
border #f1f5f9, icon 16px #16a34a, title 14/700 #0f172a. Row: `display:flex;gap:20px;align-items:flex-start;
padding:14px 20px;border-bottom:1px solid #f8fafc;flex-wrap:wrap`; text column `flex:1;min-width:220px`: label 13/600
#0f172a, description 11.5px #94a3b8 line 1.5 `max-width:460px` `margin-top:3px`; control column `flex:none;
min-width:240px;max-width:420px`; under every control a line (gap 10, `margin-top:5px`) with the default hint 10.5px / 600
#cbd5e1 and «defolta qaytar» (10.5/700 #0369a1 underline) when `resetHas`.

Controls:
- isTxt (P:2791): 13px / 600 #334155 text.
- isInp (P:2792-2797): input `tnum`, `width:100%;max-width:240px;border:1px solid #e2e8f0;border-radius:8px;padding:8px
  10px;font-size:12.5px`; while dirty a ✓ button 30×30 #16a34a radius 8 (icon `check` 15 white), title «Yadda saxla».
- isMonth (P:2798-2803): `type=month` 170 wide, min-height 44, radius 8, 13px; button «Təsdiqlə…» (`btnStyle`).
- isSeg (P:2804-2814): segment (border #e2e8f0 radius 9, wraps), buttons `padding:7px 12px;11.5px/700`, current
  #16a34a white, others white #64748b; with `hasInp` an input 150 wide (same style) and the ✓ button.

## 2. Save mechanics

| name | P:line | exact effect |
|---|---|---|
| `cfgDirty` / `cfgPrev` | P:9966-9969, P:9971 | session-only marks (not persisted); the first keystroke of an edit stores the value before it in `cfgPrev[k]` |
| `_cfgAud(label, old, new)` | P:9972 | audit `{module:'Tənzimləmələr', action:'dəyişdirildi', diff:'{label}: {old or —} → {new or —}'}` |
| `_cfgNum(k, key, label, def, ph)` | P:9973-9979 | input; value `s[key]` or `def`; placeholder `ph` or `def` (none when both are missing); typing writes state at once (live everywhere) and marks dirty; blur (`onSave`) and ✓ (`onOk`) both persist with an audit «{label}: {cfgPrev[k] or def} → {current}» and the toast «Yadda saxlanıldı». No validation: '' , «abc», «12.5», «-3» are all stored as typed. `defHint` '' and `resetHas` false for every row: «defolta qaytar» never shows (its `reset` would write null + audit «… → {def} (default)» + toast «{label} defolta qayıtdı», dead code) |
| `_cfgPctF(k, key, label)` | P:9980-9986 | per-farm percent: input value `pctOf(key, farm)` (P:7756: `s[key+'F'][farm]` when non-blank, else `s[key]`, else «20»); «Bütün bağlar» shows the first farm's value and typing writes every farm; placeholder «20»; blur / ✓ audit label «{label} — {farm label or «bütün bağlar»}»; no reset |
| `_cfgTerm(key, base, alt)` | P:9987-9992 | segment of two names + free input «öz adını yaz…»; a chip pick persists `terminology[key]` (toast «Yadda saxlanıldı», auto audit); typing changes every title live; blur / ✓ store the trimmed text or `base` when empty |
| `_cfgSeg(label, cur, def, opts, key)` | P:9993-9995 | segment; the current one again → nothing; else persists `key` with audit «{label}: {old option label} → {new}» and toast «{label}: {new option label}» |

Edge rules that follow (live C2-C4):
- Every blur persists and audits, even with no change: focus + Tab writes «İcarə bitmə xəbərdarlığı: 180 → 200» again
  (stale `cfgPrev`), and a field left by Tab writes «Kənar tara xəbərdarlığı: 30 → 30».
- Clicking ✓ blurs the input first, so one save (one audit) results, not two.
- An empty value is stored as '' in state (the field shows empty) but persisted as `undefined` (P:7593 `||undefined`), so
  after a reload the field shows the default again; the readers treat '' as the default too (see §4).
- The central write gate applies: a role with Reyestr «Baxır» never gets inputs (P:10061 turns every control into text,
  value or «—», default hints kept).

## 3. Rows (P:9996-10024)

### 3.1 «Bağ & Torpaq defaultları» (icon `trees`)

| label | description (verbatim) | control | key, default |
|---|---|---|---|
| «Kvartal başlanğıc nöqtəsi» | «Yeni kvartal formasına avto düşür; mövcud kvartallara toxunmur.» | `_cfgNum`, placeholder «məs. kənd tərəfi» | `cfgStartPoint`, «Kənd tərəfi» |
| «Cərgə arası məsafə (m)» | «Yeni kvartal formasının başlanğıc dəyəri.» | `_cfgNum`, placeholder «2.2» | `cfgRowSpace`, «2.2» |
| «2-ci səviyyənin adı» | «Bütün başlıq və formalarda işlənir — hazır seçimi bas və ya öz adını yaz.» | `_cfgTerm` «Kvartal» / «Parsel» + input; hint «default: Kvartal» | `terminology.l2`, «Kvartal» |
| «3-cü səviyyənin adı» | «Boş qalsa «Seksiya» işlənir.» | `_cfgTerm` «Seksiya» / «Blok» + input; hint «default: Seksiya» | `terminology.l3`, «Seksiya» |

### 3.2 «Aqro nəzarət hədləri» (icon `sprout`)

| label | description | control | key |
|---|---|---|---|
| «Doza kənarlaşma həddi (±%)» | «Faktiki doza etiket normasından bu qədər kənara çıxanda səbəb yazmaq məcburidir (qeyd bloklanmır). Hər bağın öz həddi var — yuxarıdan bağı seçin; «Bütün bağlar»da yazılan dəyər hamısına tətbiq olunur.» | `_cfgPctF` | `cfgDozaPctF[farm]` over `cfgDozaPct` («20») |
| «Norma kənarlaşma həddi (%)» | «Adambaşı məhsuldarlıq normadan bu qədər aşağı olanda səbəb məcburidir. Norma: Reyestr → Əməliyyatlar.» | `_cfgPctF` | `cfgNormPctF[farm]` over `cfgNormPct` («20») |

### 3.3 «Əmək & Ödəniş» (icon `wallet`)

| label | description | control | key, default |
|---|---|---|---|
| «İşçi ödəniş dövrü» | «Günəmuzd borcunun ödəniş günü bu qrafikdən törəyir; briqada istisnası Kassa & Balanslardadır.» | `_cfgSeg` label «İşçi ödəniş dövrü»: «Həftəlik» weekly, «2 həftəlik» biweekly, «Aylıq» monthly | `cfgPayPeriod`, weekly |
| «Maaş uçotunun başlanğıc ayı» | «Bir dəfə yazılır, sonra dəyişmir. Maaşlar bu aydan etibarən hər ay sonu avtomatik hazırlanır və təsdiqinizi gözləyir; əvvəlki aylara toxunulmur. Hər bağın öz ayı var — yuxarıdan bağı seçin.» | see below | `userSalStart[farm] = {month, who, when}` |
| «Ödəniş günü (həftəlik dövrdə)» | «Pulun verildiyi həftə günü; aylıq dövrdə ayın son günü götürülür.» | `_cfgSeg` label «İşçi ödəniş günü»: «B.e» 1, «Ç.a» 2, «Ç.» 3, «C.a» 4, «C.» 5, «Ş.» 6, «B.» 0 | `cfgPayDay`, 5 (`parseInt`, 0 kept) |

Salary start month (P:10009-10014), in this order:
1. «Bütün bağlar» → text «Bağ seçin — hər bağın öz ayı».
2. The farm has a month → text «{Ay} {YYYY}-dən · {who or —} · {when}» (months «Yanvar» … «Dekabr»), hint «dəyişdirilmir».
3. Not Sahib → text «yazılmayıb — yalnız Sahib yazır».
4. Else the month input (`salStartDraft`, session only) + «Təsdiqlə…»: valid `YYYY-MM` → `#16a34a` pointer and opens the
   confirm; else `#cbd5e1` `not-allowed` and the click does nothing. Button `border:none;border-radius:8px;
   min-height:44px;padding:0 14px;12.5px/700;white`.

Confirm modal (markup P:4042-4047, logic P:16875-16877): overlay `rgba(15,23,42,.5)` z 90 padding 20, no outside close
(live), card radius 14 padding 20 `max-width:440px` gap 12. Title «Maaş uçotunun başlanğıc ayı» 15/700; text 13 #334155
line 1.55: «{farm}: maaş uçotu {Ay YYYY}-dən başlayır. Bundan əvvəlki aylar heç vaxt yoxlanmayacaq. Tarix sonra
DƏYİŞDİRİLMİR.»; «Geri» (outline, min-height 44, 14/600) closes; «Təsdiq edirəm» (#16a34a): when the farm already has a
month it only closes; else writes `{month, who, when}`, audit «Tənzimləmələr · maaş uçotu başlanğıcı · {farm} · — →
{Ay YYYY} (dəyişməz)», toast «Maaş uçotu {Ay YYYY}-dən başlayır», clears the draft. No past / future limit on the month.

### 3.4 «Xəbərdarlıq hədləri» (icon `bell`)

| label | description | control | key, default |
|---|---|---|---|
| «İcarə bitmə xəbərdarlığı (gün)» | «İcarənin bitməsinə bu qədər gün qalanda Xəbərdarlıqlarda siqnal yanır.» | `_cfgNum`, placeholder «180» | `cfgLeaseDays`, «180» |
| «Kənar tara xəbərdarlığı (gün)» | «Tərəfə göndərilən tara bu qədər gündən çox qayıtmayanda Xəbərdarlıqlarda siqnal yanır.» | `_cfgNum`, placeholder «30» | `cfgTaraDays`, «30» |
| «Yanacaq sayım toleransı (%)» | «Çən sayımında fakt ilə gözlənilən arasındakı fərq bu faizdən böyük olanda Xəbərdarlıqlarda siqnal yanır (fərq dəyəri FIFO ilə itki sayılır).» | `_cfgNum` without default: no placeholder | `cfgFuelTol`, «2» (state init) |
| «Saxlama lotu xəbərdarlığı (gün) — DEFAULT» | «Yalnız YENİ lot formasının ilkin dəyəridir — hər lot öz həddini daşıyır (lot açılanda yazılır); konfiqin sonrakı dəyişməsi köhnə lotlara toxunmur (R-45).» | `_cfgNum`, no placeholder | `cfgLotDays`, «90» |
| «Norma-altı siqnal pəncərəsi» | «Norma-altı iş siqnallarının baxılan dövrü — Xəbərdarlıqlar tabındakı seçici ilə eynidir.» | `_cfgSeg` label «Norma-altı pəncərə»: «Bu gün» 1, «Son 7 gün» 7, «Son 30 gün» 30, «Hamısı» 0 | `cfgNaPeriod`, «7» |

Not on this tab though in state: `cfgIntens1` «400», `cfgIntens2` «1500» (P:6963, read at P:7243).

## 4. Readers of each key (one line each)
- `cfgStartPoint`, `cfgRowSpace`: new kvartal form defaults `_kvFormDefault` (P:7925; '' → «Kənd tərəfi» / «2.2»).
- `terminology.l2 / l3`: every title through `tt` (P:8823-8843; Bağlar & Torpaq has the same l2 toggle P:8842).
- `cfgDozaPct(F)`: dose deviation in the field-work complete dialog (P:15053-15107, P:15242) and its threshold text (P:17043).
- `cfgNormPct(F)`: below-norm reason in the complete dialog (P:15127-15145).
- `cfgPayPeriod`, `cfgPayDay`: pay due dates and schedule labels `paySchedDueOf` / `paySchedLbl` (P:7799-7828), the
  per-party cycle chip in Kassa & Balanslar (P:9238); day parsed 0..6 else 5.
- `userSalStart`: monthly salary list and pending months `_salPending` (P:7906-7914).
- `cfgLeaseDays`: lease warning on the kvartal detail (P:10678) and alerts (P:14751-14757); `_pnum` or 180.
- `cfgTaraDays`: tara out-too-long rows and alerts (P:11462-11559, P:14739-14740); > 0 else 30.
- `cfgFuelTol`: fuel count tolerance (P:11275, P:14722-14723); ≥ 0 else 2.
- `cfgLotDays`: new lot form default (P:12312-12322); > 0 else 90.
- `cfgNaPeriod`: below-norm alert window, also set by the Xəbərdarlıqlar chips (P:14350-14351, P:14764: toast
  «Norma-altı dövrü: {label}»).

## 5. «Brauzer yaddaşı» card (markup P:2753-2777, logic P:7653-7663)

Shown only to Sahib (`stoShow`). Head icon `hard-drive`, «Brauzer yaddaşı». Line 13/600: «İstifadə: {total} (limit ≈ 5
MB) · real data {agriUserData.v1}[ · test nüsxələri {n} ədəd, {size}]», sizes `round(chars / 1048576, 2)` with a comma +
« MB». Description 11.5 #64748b: copies → «Test zamanı alınmış köhnə ehtiyat nüsxələri yer tutur. Yaddaş dolanda yeni
qeydlər yadda qalmır. Silmə real dataya və son geri dönüş nöqtəsinə toxunmur.»; none → «Köhnə test nüsxəsi yoxdur.».
Copies = localStorage keys matching `^__(snap|pre|probe|fp|post|rv)` other than `agriUserData.v1`.

Buttons only with copies: «Köhnə test nüsxələrini sil ({n})» (min-height 44, border #fecaca, white, #b91c1c, radius 9,
padding 10px 16px, 13/600) → ask state: «Təsdiqlə — sil» (#b91c1c, white) and «Ləğv et» (outline #e2e8f0, #334155);
«Ləğv et» returns to the first button. Confirm removes those keys, audit «Tənzimləmələr · təmizləndi · brauzer yaddaşı:
{n} test nüsxəsi silindi ({MB}); real data toxunulmadı», toast «{n} test nüsxəsi silindi · {MB} boşaldı». A failed
localStorage write anywhere shows «Yadda saxlanılMADI — brauzer yaddaşı doludur. …» (P:7595).

This card is prototype tooling (browser storage): the app has no equivalent unless the owner asks (n-a candidate).

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=…agri-data-2026-11-03.json node scripts/parity/shell/registry-system.mjs proto 1280
settings`, `… proto 390 all`, `… proto 1280 readonly`; owner data, Sahib, Quba Bağı:
- Sections and every label / description / chip as §3; inputs «Kənd tərəfi» (ph «məs. kənd tərəfi»), «3.8» (ph «2.2»),
  «Kvartal», «Seksiya» (150 wide), «20», «20», «180», «30», «2» (no ph), «90» (no ph), others 240 wide; month row on Quba
  Bağı «İyul 2026-dən · Elçin Şəfa · 26.10.2026 14:25» + «dəyişdirilmir»; «Hamısı» active (owner `cfgNaPeriod` «0»).
- Lease days: '' → audit «İcarə bitmə xəbərdarlığı: 180 → —», field empty, key not persisted; «abc» → «— → abc» stored;
  «12.5» stored; ✓ visible while dirty; every blur toasts «Yadda saxlanıldı»; focus + Tab without typing → a new audit and
  toast; Tab into «Kənar tara …» then leaving it → «Kənar tara xəbərdarlığı: 30 → 30»; ✓ click → exactly one audit.
  «defolta qaytar» links: 0.
- «Son 7 gün» → toast «Norma-altı pəncərə: Son 7 gün», audit «Norma-altı pəncərə: Hamısı → Son 7 gün», stored «7»; the
  same chip again → nothing new.
- 2-ci səviyyə input emptied + blur → «Kvartal», toast «Yadda saxlanıldı».
- Storage: «İstifadə: 0,56 MB (limit ≈ 5 MB) · real data 0,53 MB», «Köhnə test nüsxəsi yoxdur.», no button; with one
  seeded `__probe…` key in the test context «… · test nüsxələri 1 ədəd, 0,02 MB», «Köhnə test nüsxələrini sil (1)» →
  «Təsdiqlə — sil» / «Ləğv et» → «Ləğv et» brings the first button back (never confirmed).
- Şamaxı Bağı (no month): month input, «Təsdiqlə…» #cbd5e1 `not-allowed`, click opens nothing; «2026-08» → #16a34a →
  modal 440×187 (350×187 at 390), z 90, «Şamaxı Bağı: maaş uçotu Avqust 2026-dən başlayır. Bundan əvvəlki aylar heç vaxt
  yoxlanmayacaq. Tarix sonra DƏYİŞDİRİLMİR.», outside click keeps it, «Geri» closes (not confirmed).
- 390: same rows and values; layout wraps (control column under the text).
- Read-only Mühasib: read-only banner, 0 inputs, no storage card, values as text («Kənd tərəfi», «3.8», «Kvartal» +
  «default: Kvartal»).
- Not verified live: the month confirm write and its toast, «Bütün bağlar» month text, a non-Sahib writer, the per-farm
  percent written from «Bütün bağlar», a reload after an empty value, the storage clean itself.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: every setting is server data per tenant or per farm with its default
(`/v1/farm-settings`: AN-23 has start point and row space; the rest is a new need: terminology, dose / norm thresholds
per farm, pay period and pay day, lease / tara / fuel / lot / below-norm thresholds); the salary start month per farm
written once (AN-109); the audit rows (backend, so a blur without a change must not create one). Pure input checks may
stay in the form and should be added (the prototype has none): numbers ≥ 0 / > 0 per field, percent range, decimal
rules, empty = default, `YYYY-MM` for the month. The storage card is n-a (prototype tooling).
