---
type: prototype
updated: 2026-11-06
tags: [prototype, registry, catalog, logic-map]
---
# Registry catalogue 2 (materials, day-labour categories, finance categories) - prototype logic map

The tab-specific logic of three more «Reyestr» tabs in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-11-03, repo copy 2026-11-03): Materiallar (`materials`), Günəmuzd kateqoriyaları (`workers`), Maliyyə kateqoriyaları
(`categories`), plus the category kinds the finance drawers open in the same modal (`xcat`, `srcat`, `chan`). Owner rule
[[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check
stays. Re-check the P:lines after a new owner export.

Covered: markup P:2700-2705, P:2733-2737, P:4249-4253; logic P:7117-7123, P:7130-7134, P:7749, P:7808-7824, P:8067-8072,
P:8146-8147, P:8161-8171, P:9662-9667, P:9686-9701 (tab branches), P:9717-9722, P:9743, P:9765-9775, P:9864-9872,
P:9891-9899, P:9909-9920, P:10048-10049, P:16333, P:16346-16352, P:16361-16398, P:16423-16432, P:16438-16440,
P:16482-16496, P:16532-16558, P:16572-16575, P:16899. Shared catalogue rules (orchard scope, keys, roles, toasts, audit
shape) are §1 of [[Registry Catalog Logic]]; the frame (switch, delete dialog, detail and modal frames, phone cards) is
[[Registry Logic]]. Only referenced: the named-staff form (`worker` kind with «Aylıq maaşlı» / «Sürücü», P:16373-16384,
P:16484-16489, P:16540-16550) belongs to the İşçilər (`staff`) map of M6.

## 1. Materiallar (`materials`)

### 1.1 Rows (P:7117-7119, P:9772)
Columns «Material · Vahid · Səviyyə · Status · ''». Base rows: Parsinka (stolba) (ədəd, «Cərgə · 10 m-ə bir»), Anker
(ədəd, «Cərgə · 2 × seksiya»), Məftil (metr, «Cərgə · 2→7 sıra»), Tros (metr, «Cərgə»), Suvarma şlanqı (metr,
«Cərgə»), Gripler (ədəd, «Cərgə · məftil sırası × seksiya»), Ana xətt turba (metr, «Kvartal»); then this orchard's
`userRegMats` `[name, unit, «istifadəçi əlavəsi»]`. Base: switch + empty action; user: switch + «Redaktə et». Every cell
opens the detail. Off materials leave `regMaterials` (P:8147), the material pickers (purchase, field work).

### 1.2 Form «Yeni material» (P:16385-16398)
| field | P:line | rule |
|---|---|---|
| Ad * | P:16389 | placeholder «məs. Damcı borusu»; ≥ 2 |
| Vahid * | P:16333 | select `ədəd, metr, kq, litr, dəst` + active user units + «+ Yeni vahid əlavə et» (two green inputs, [[Registry Catalog Logic]] §4.3); default «ədəd» |
| Kateqoriya * | P:16389 | İnventar / Gübrə-dərman / Ting; default İnventar |
| «Hansı bitkinin tingi» * | P:16390 | only Ting; select = the products of every kvartal (all orchards) + Alma, Üzüm, Şaftalı, unique |
| PHI — yığıma gözləmə (gün) | P:16391 | only Gübrə-dərman; placeholder «məs. 14; bilinmirsə boş»; input keeps digits, «.», «,», «-»; a «-» → error toast «PHI mənfi ola bilməz — 0 və ya müsbət gün yazın (QS-031).» on each change and the save stays grey (P:16423, P:16432) |
| Sahəyə çıxış — əl işləri (gün) | P:16392 | Gübrə-dərman; «məs. 7; budama, seyreltmə, bağlama — etiketdən» |
| Sahəyə çıxış — maşınla işlər (gün) | P:16393 | Gübrə-dərman; «məs. 3; texnika seçilmiş işlər — etiketdən» |
| Suvarma — yağış tipli suvarmaya gözləmə (saat) | P:16394 | Gübrə-dərman; «məs. 6; damcı suvarmada nəzərə alınmır» |
| Doza norması (etiket) | P:16395 | Gübrə-dərman; «məs. 30; bilinmirsə boş» |
| Doza vahidi | P:16396 | Gübrə-dərman; ml/100L / q/100L / l/ha / kq/ha; default ml/100L |
| Minimum anbar qalığı | P:16397 | every category; «bu həddən aşağı düşəndə Xəbərdarlıqlara siqnal — boş = izlənmir» |

Number fields other than PHI keep only digits, «.» and «,» (P:16423); all are optional (inputMode decimal). Save
check (P:16438-16440): any of PHI, reiH, reiM, wash, dozaN, minQ that is filled but `_pnum` gives NaN or < 0 → toast
««{label}» sahəsində rəqəm anlaşılmadı və ya mənfidir: «{raw}». Düzəldin və ya boş buraxın.», nothing saved (labels
PHI, «Sahəyə çıxış — əl», «Sahəyə çıxış — maşın», «Suvarma gözləməsi», «Doza norması», «Minimum qalıq»). `_pnum`
(P:8379) reads «1,5» and «1.5» as 1.5, «1,234,5» style groups, «.» alone → NaN.

Tara-like name (P:16431-16432, P:7749, markup P:4249-4253): on create, category İnventar, name ≥ 2, when a tara type of
the orchard shares a word root (words ≥ 4 letters, first 5 letters, ignoring tara, plastik, metal, taxta, beton, boyuk,
kicik, yeni, kohne) → amber box (`background:#fffbeb;border:1px solid #fde68a;border-radius:9px;padding:10px 12px`) text
11.5px `#92400e` ««{tara}» tara növü kimi artıq var. Eyni əşyadırsa, iki yerdə dəyərləndiriləcək (Tara + Anbar).
Dövriyyədə olan yeşik → Tara; satılan və ya istehlak olunan → İnventar. Davam etmək üçün səbəb yazın.» + input
placeholder «səbəb (məs. satış üçün yeni partiya)» (`min-height:44px;border:1px solid #fcd34d`); save needs a reason ≥ 3.

Create (P:16538-16539): a name equal by `_nrmNm` to an active material → nothing written; toast ««{existing}» artıq var —
mövcud material seçildi.» only when the spelling differs (the exact same name closes silently); the purchase form gets
that material. Written fields: unit, cat, crop (Ting), `prep:1` + PHI (when filled, 0 allowed) + reiH / reiM / wash /
dozaN only when > 0 (Gübrə-dərman), minQ when > 0, dozaU only with a dose. Audit «— → material: {name} ({unit} · {cat}[
({crop})][ · PHI {n} gün][ · doza {n} {unit}][ · min qalıq {n}])[ · {warning glyph} tara növünə oxşar «{tara}» — səbəb:
{reason}]».
Edit (user rows, P:9717, P:16482-16483): same fields prefilled; cat defaults to the stored cat, else Gübrə-dərman when it
has prep / PHI / dose, else the name guess `_matCatGuess` (P:8067-8072: names starting «ting», containing «(ting»,
«calaq», «şitil»/«sitil» → Ting; fertiliser / chemical words → Gübrə-dərman; else İnventar). Rename onto another
material (`_nrmNm`) → error toast ««{other}» adlı qeyd artıq var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad
sayılır).» (P:16452); a rename is recorded in `userRenames {k:'mat'}`.

### 1.3 Detail, delete
Detail (P:9864-9872): Vahid; «Dərman / gübrə» «bəli[ · PHI n gün][ · əl işi n gün][ · maşın işi n gün][ · suvarma n
saat][ · doza n unit]» or «—»; «Minimum qalıq»; Mənbə; Əlaqəli «Partiyalar» «{n} sətir · cəm {qty} {unit}» / «anbarda
yoxdur», «Vəziyyət bölgüsü» «{state} ×{n}» joined « · ». User rows: «Sil», «Redaktə et»; base: the «təmiz başlanğıc»
hint.
Delete impact (P:9691-9694): stock (state anbarda or sahede, excluding derived tree rows) > 0 → hard block, dialog text
«Material silinmir — {qty with decimal comma} {unit} qalıq (anbarda/sahədə). Əvvəl qalığı sıfırlayın (sərf, ziyan və ya
sayım ilə). Hələlik status açarı ilə deaktiv edə bilərsiniz — seçimlərdə görünməz, qalıq və tarixçə qalır.», «Sil» grey
`#cbd5e1` not-allowed; else count of stock rows, «anbar sətri». Delete (P:9662): snapshot «vahid {u}[ · PHI n gün][ · min
qalıq n]».

## 2. Günəmuzd kateqoriyaları (`workers`)

### 2.1 Banner and rows (P:2700-2705, P:7121-7123, P:8161-8171, P:9775)
Banner: bold «Günəmuzd briqada mənbələri» « — ad yazılmır: kateqoriya + say + cins kifayətdir; kişi/qadın günlük
qiyməti iş qeydinə avto düşür. Adlı (aylıq maaşlı) işçilər burada deyil → » bold «İşçilər» « tabı.»
Columns «Kateqoriya · Ödəniş tipi · Kişi · Qadın · Ödəniş qrafiki · Status · ''».
- Base rows Həmyəlidən gələnlər, Qonaqkənddən, Göylərdən (Günəmuzd), Alətli işçi («Ayrı qiymət»), shown only in Quba Bağı
  (`f1`), in «Bütün bağlar», or in an orchard whose field work or attendance already used the name (P:8167-8168).
- User rows: this orchard's `userRegWorkers`, type «Aylıq maaşlı» when `monthly`, else «Günəmuzd».
- Kişi: `_wkRates` rate (base: `userRegWorkerEdits[name].rate` when > 0, else the seed number) as «{n} ₼/gün», «—» at 0.
- Qadın: rateF > 0 → «{n} ₼/gün»; else rate > 0 → «kişi qiyməti»; else «—».
- Ödəniş qrafiki: `_payCatLbl(name, orchard or f1)` (P:7808-7809): «hər {N} gündən bir[ · {DD.MM.YYYY}-dən]» or «həftə:
  {days}» with day labels index 0..6 «B.», «B.e», «Ç.a», «Ç.», «C.a», «C.», «Ş.» (0 = Bazar); none → «ümumi».
- Base and user rows: switch + «Redaktə et» (base: edit only, P:10049). Off categories leave `regWorkers` (P:8165), the
  crew pickers. Note `regWorkers` also holds the named staff of the orchard (P:8170).

### 2.2 Form (worker kind, P:16352, P:16364-16372, P:16899)
Title «Yeni işçi kateqoriyası» / «Redaktə — işçi kateqoriyası»; under it 11px `#64748b` «Bu qeyd {orchard} bağına
yazılacaq — işçilər bağ-bağ saxlanır.» (any title containing «işçi»; `f1` in «Bütün bağlar»).
| field | rule |
|---|---|
| Növ * | create only: Günəmuzd / Aylıq maaşlı / Sürücü (default Günəmuzd). The other two switch the form to the named-staff form (İşçilər map) and save a staff person, not a category |
| Kateqoriya adı * | not on a base edit; «məs. Dəvəçidən gələnlər»; ≥ 2 |
| Günəmuzd qiyməti — kişi (₼/gün) * | number > 0 (`nn`), «məs. 25»; «0» keeps the save grey |
| Günəmuzd qiyməti — qadın (₼/gün) | optional, «boşsa kişi qiyməti işlədilir» |
| Ödəniş qrafiki * | Ümumi qrafik (Tənzimləmələr) / Hər N gündən bir / Həftə günləri |
| Neçə gündən bir * | «Hər N…» only; «məs. 10»; > 0 for the save colour |
| İlk ödəniş günü (gg.aa.iiii) | «Hər N…» only; «boşsa bu gün» |
| Hansı günlər | «Həftə günləri» only; chips Bazar ertəsi, Çərşənbə axşamı, Çərşənbə, Cümə axşamı, Cümə, Şənbə, Bazar (multi; on `#16a34a` / `#f0fdf4` / `#15803d`, off `#e2e8f0` / `#fff` / `#64748b`, radius 8, padding 7px 11px, 12px / 600); optional for the save colour |

Schedule check at save (`_psPatch` P:7814-7824): «Hər N…» with N not 1..60 → toast ««Neçə gündən bir» 1–60 arası
olmalıdır.»; a start that is not `DD.MM.YYYY` → «İlk ödəniş gününü gg.aa.iiii formatında yazın (məs. {today}).»; «Həftə
günləri» with no day → «Ən azı bir həftə günü seçin.»; these toasts use the success style (no error type). The schedule
is `cfgPayCat['{name}|{orchard}']` `{m:'n', n, start}` / `{m:'w', days}`; «Ümumi» removes it; a rename moves it; audit
diff « · ödəniş qrafiki: {old} → {new}» (labels «ümumi», «hər N gündən bir · DD.MM.YYYY-dən», «həftə: Bazar, B.e., Ç.a.,
Çərşənbə, C.a., Cümə, Şənbə»).
Create (P:16551-16558): `_nrmNm` equal to an active category or orchard staff name → nothing written; toast ««{existing}»
artıq var — mövcud kateqoriya seçildi.» only when the spelling differs (same spelling: silent close). Row `{name, rate,
rateF when > 0, monthly:false}`; audit «— → işçi kateqoriyası: {name} (Günəmuzd · kişi {r} ₼/gün[ · qadın {f} ₼/gün])[
schedule diff]».
User edit (P:9718, P:16490-16494): prefilled with `_psPrefill` (P:7811-7813); rename onto another active category → the
«adlı qeyd artıq var — ad dəyişdirilmədi …» error toast; audit «işçi kateqoriyası{diff}: {old}[ → {new}]».
Base edit (`editBase`, P:9718, P:16492-16493): no name field, lock box «{name} — baza qeydidir: AD dəyişmir (tarixçə və
balans ada bağlıdır) — qalan sahələr redaktə olunur, dəyişikliklər bu qeydin üstünə yazılır. Boş buraxılan sahədə baza
dəyəri qalır.»; saves `userRegWorkerEdits[name] = {rate?, rateF?}` (global, all orchards; the schedule stays per
orchard); audit action «redaktə» (not «redaktə edildi») diff «{name}{schedule diff} · kişi {old} → {new} · qadın {old} →
{new} ₼/gün»; toast «Qiymət yeniləndi».

### 2.3 Detail, delete
Detail (P:9891-9899): Ödəniş tipi (seed type or «Günəmuzd»), «Qiymət — kişi» (user: «{rate} ₼/gün»; base: the seed text,
not the override), «Qiymət — qadın» (user rateF «{n} ₼/gün», else «kişi qiyməti işlədilir»; base always «kişi qiyməti
işlədilir» even with an override), Mənbə; Əlaqəli «İş qeydləri» «{n} qeyd», «Balans» «{fmt}[ — veriləcək]» / «0 ₼».
Base rows: no buttons in the detail and the «təmiz başlanğıc» hint, although the table row has a pencil.
Delete impact (P:9681-9690): any non-zero balance of that party name (all orchards) → blocked «Açıq balans var: {fmt} —
…» ([[Registry Logic]] §5); else non-cancelled entries naming it in the crew, «iş qeydi». Delete (P:9663) removes this
orchard's user row; snapshot «kişi {r} ₼/gün[ · qadın {f} ₼/gün]».

## 3. Maliyyə kateqoriyaları (`categories`) and the finance kinds

### 3.1 Rows and chips (P:7130-7134, P:9765-9771, markup P:2733-2737)
Rows: 16 base rows — Gəlir: Məhsul satışı, Xidmət; Xərc: Əməliyyat, Kommunal, Əmək, Təmir, Nəqliyyat, Qablaşdırma,
Logistika, Material alışı; Sərmayə: «Quyu / su infrastrukturu», «Torpaq işləri (hamarlama, yol)», «Trellis quraşdırma —
podratçı», «Bağ salınma işçiliyi — podratçı», «Texnika (traktor, çiləyici…)», «Tikili (anbar, hasar…)» — then this
orchard's `userFinCats` except tip «Kanal» (sales channels are not shown in this tab). Columns «Kateqoriya · Tip ·
Status · ''».
Chips (strip gap 6, margin-bottom 12): «Hamısı · {n}», «Gəlir · n», «Xərc · n», «Sərmayə · n», style as the product
chips; click sets `finCatTip`, the same chip again clears it. The row key is `{name}|{tip}`.
System rows (P:9743): «Əmək» and «Bağ salınma işçiliyi — podratçı» show «sistem qeydi — söndürülmür» instead of the
switch. Base rows: empty action; user rows «Redaktə et». Off categories leave `finCats` (P:8146), every finance
category picker; key `categories|{name}|{tip}[|{orchard}]`.

### 3.2 Forms (P:16346-16350)
| kind | opened from | title | fields |
|---|---|---|---|
| `fincat` | tab «+» (also the income drawer with `tgt:'gi'`, tip Gəlir) | «Yeni maliyyə kateqoriyası» | Tip * (Xərc / Gəlir / Sərmayə, default Xərc), Ad * («məs. Sığorta») |
| `xcat` | Məsrəf drawer (P:15760), edit of a Xərc row | «Yeni xərc kateqoriyası» | Ad * («məs. Sığorta») |
| `srcat` | Sərmayə drawer (P:15861), edit of a Sərmayə row | «Yeni sərmayə kateqoriyası» | Ad * («məs. Hasar çəkilişi») |
| `chan` | sales drawer channel picker | «Yeni satış kanalı» | Ad * («məs. Yerli topdan»), checkbox «İxrac kanalıdır — satışda «Təyinat (HARA)» məcburi olur (R-44, N9)» with hint «— görünən qaydadır; adında «ixrac/export» keçən kanallar quşsuz da ixrac sayılır (baza «İxrac» kanalı kimi)» (checkbox row `background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:11px 13px`, accent #16a34a) |

Create `fincat` (P:16572-16575): `_nrmNm` equal within the same tip → toast ««{typed}» ({tip}) artıq var.», the modal
stays open; else written, audit «— → kateqoriya: {name} ({tip})». Create `xcat` / `srcat` / `chan` (P:16532-16535): a
duplicate within the tip → toast ««{existing}» artıq var — mövcud kateqoriya seçildi.» and the existing one is put
into the drawer; else written (`chan` with `isExport`), audit «— → kateqoriya: {name} ({tip})[ · İXRAC kanalı]», and
the new name is put into the drawer field.
Edit (P:9720-9722, P:16495-16496): the kind follows the row tip (Xərc → xcat «Redaktə — xərc kateqoriyası», Sərmayə →
srcat, Gəlir → fincat «Redaktə — maliyyə kateqoriyası» with only Ad). xcat / srcat / chan rename this orchard's row, move
the off key, record `userRenames {k:'cat'}`; no rename duplicate check. Edge: the edit save has no `fincat` branch, so
saving a Gəlir category closes the modal and changes nothing, with no toast (live, «dwawd» → «dwawd2»).

### 3.3 Detail, delete
Detail (P:9909-9920): Tip, Mənbə; Əlaqəli «Qeydlər» «{n} qeyd · {sum}» / «qeyd yoxdur» (finance records of that kind and
category, this orchard). Kanal and Məhsul branches (İxrac kanalı, «Satışlar bu kanalda», «Məhsullar») are unreachable
from this tab. Delete impact (P:9701): finance records with that category name (any kind) + user products of that
category, «maliyyə/məhsul qeydi»; never blocks. Delete (P:9666-9667): this orchard's user row of that tip; snapshot «tip
{tip}».

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=… node scripts/parity/shell/registry-catalog.mjs proto 1280 [tabs|detail|add|edit|ro]`
and `proto 390 tabs`, owner export `agri-data-2026-11-03.json`, Sahib, Quba Bağı:
- Materials: 11 rows (7 base, 4 user). Add: grey until «Ankerr»; Gübrə-dərman adds the six fields (card 880×971);
  PHI «-3» → error toast «PHI mənfi ola bilməz …», save grey; minQ «.» + save → toast ««Minimum qalıq» sahəsində rəqəm
  anlaşılmadı və ya mənfidir: «.». …», modal open; Ting crop list Alma, Şaftalı, Üzüm, Nar, Armud, Gilas, Albalı,
  Qoz-fındıq; name «Plastik yeşik qutusu» → amber ««Plastik yeşik» tara növü kimi artıq var. …» + reason input, save
  grey; dup «anker» → toast ««Anker» artıq var — mövcud material seçildi.», closed. Detail Anker «6 sətir · cəm 440
  ədəd», «sahede ×6»; Əlcək «1 sətir · cəm 50 ədəd». Delete dialogs Əlcək «Material silinmir — 50 ədəd qalıq …», Test
  derman «34,16 litr», salam «2 litr»; «Sil» #cbd5e1 not-allowed.
- Workers: 9 rows; Həmyəlidən gələnlər «25 ₼/gün · 20 ₼/gün · ümumi» (base override). Add card shows the farm line «Bu
  qeyd Quba Bağı bağına yazılacaq …»; rate «0» grey, «25» green; «Hər N…» adds «Neçə gündən bir *» / «İlk ödəniş günü
  (gg.aa.iiii) (istəyə bağlı)», save grey until N; «Həftə günləri» shows seven chips, save green with none; N «61» + save
  → toast ««Neçə gündən bir» 1–60 arası olmalıdır.» with the success icon; dup «göylərdən» → toast ««Göylərdən» artıq var
  — mövcud kateqoriya seçildi.». Base edit Göylərdən: lock text, fields 30 / 25 / schedule, no «Sil». Detail Göylərdən:
  «Qiymət — qadın» «kişi qiyməti işlədilir» while the table shows «25 ₼/gün». User delete Dəvəçidən gələnlər: «Bu qeydlə
  bağlı 1 iş qeydi var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).»
- Categories: «Reyestr · 19 qeyd»; chips Hamısı 19, Gəlir 3, Xərc 10, Sərmayə 6; «Sərmayə» → 6 rows, again → all. Add
  «Yeni maliyyə kateqoriyası» (Tip Xərc / Gəlir / Sərmayə), grey at «S», green at «Sığ»; dup «əmək» (Xərc) → toast
  ««əmək» (Xərc) artıq var.», modal open. Edit «dwawd» (Gəlir) → «Redaktə — maliyyə kateqoriyası», save «dwawd2» → modal
  closed, no toast, row still «dwawd». Edit QA-Sığorta «Redaktə — xərc kateqoriyası»; its delete «… sərbəst silinir.»
  Detail Əmək «41 qeyd · 9 952 ₼».
- Every detail modal: Escape and a click outside keep it open (add / edit modals: no handler in the markup P:4228, not
  driven).
- 390: phone cards (workers card 340×112, padding 12px 14px, radius 12, border #e2e8f0; «Redaktə» 44 high, on base and
  user rows), categories 19 cards; the «Sərmayə» chip turns on (`#f0fdf4` / `#15803d`).
- Mühasib (`reyestr` = 1): workers columns «Kateqoriya · Ödəniş tipi · Kişi · Qadın · Ödəniş qrafiki» only, no «+».
- Not verified live: the staff forms reached through «Növ» (İşçilər map), `xcat` / `srcat` / `chan` from the finance
  drawers, a worker with a balance (delete block), the base-worker save, `_psPatch` start-date error, phone modals.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: catalogue rows with `systemKey` / `active` and the locked finance keys
(AN-136); material category (AN-79) and the PHI / re-entry / wash / dose fields (AN-74, AN-72); stock per material for
the delete block and the detail («Partiyalar», state split: AN-78 / AN-80 shapes, new need for the per-material read);
tara-like name match (new need, or an owner decision to keep it as a form hint); day-labour rates per orchard, the base
override and the pay schedule per category (new need; the schedule feeds AN-103); party balance and work-entry count of
a category for its delete (new need, shared with the parties' delete); finance usage counts per category (new need);
duplicate rules per tip (AN-11 style). Pure input checks stay in the form: name ≥ 2, rate > 0, N in 1..60, start date
format, at least one weekday, no negative / unparsable numbers, reason ≥ 3 on the tara-like warning.
