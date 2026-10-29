---
title: "SRS §03 — Modullar (12 ekran)"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, modules, screens, ui]
---

# §03 — Modullar (12 ekran)

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] + modul faylları 3.01–3.15 (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> **Mənbə:** prototip wiki `modules/*` + `concepts/*` (2026-07-02) · owner qərarları (2026-07-04) · dərin bölmələr [[srs/01-domain-model]]–[[srs/07-tenure]] · §00 session/architect qərarları. Modul dəsti = **12** (prototip nav, §00 KİLİDLİ).
>
> **Qızıl qaydalar (bütün modullara şamil):**
> 1. **Ekran müqaviləsi + dərin-bölmə-istinad:** hər bölmə yalnız ekran müqaviləsidir — dərin biznes qaydası (formula, lifecycle, RBAC əsası) burada TƏKRARLANMIR, tək-mənbə bölməyə istinad olunur.
> 2. **Mobile-first MƏCBURİ (≤480px əvvəl qurulur):** cədvəl → kart-list, drawer → tam-ekran bottom-sheet, tap-target ≥44px, üfüqi overflow qadağan (prototip CLAUDE.md).
> 3. **Terminology config:** struktur etiketləri (Kvartal/Parsel, Seksiya/Blok, "Bağ") **konfiqurasiya lüğətindən** (Reyestr §10.5) — heç yerdə hardcode olunmur.
> 4. **RBAC render qaydası:** icazəsiz rola aksiya düyməsi **render olunmur**; maliyyə masking **server-side** (yalnız UI gizlətmə deyil) → [[srs/02-roles-rbac]].

## 1. Dashboard

**Təyinat:** org-səviyyə icmal; **read-only** ekran — heç bir qeyd yaradılmır, yeganə əsas aksiya **İxrac** (mənbə: prototip wiki [[modules/Dashboard]]; hesabatlar "derived, yaradılmır" → [[srs/04-finance-maya]] §7). Bütün rəqəmlər event-spine-dan derived; **status=təsdiqlənmiş** sətirlər sayılır ([[srs/04-finance-maya]] §3).

### 1.1 Layout (mobile-first)
- **Mobil (≤480px) əvvəl:** maliyyə grid-i tək sütun stack (2 tile/sıra maks.), bar chart-lar tam en, cədvəllər kart-list; tap-target ≥44px; üfüqi overflow qadağan (prototip CLAUDE.md qaydaları).
- **Desktop:** 2×4 maliyyə grid → altında kartlar/qrafiklər (§1.3).
- **Yuxarı filtr:** bağ seçicisi — **konfiqurasiya lüğətindən** gələn biznes vahidləri + **"Bütün bağlar"** (hardcode yox). Bütün rəqəmlər seçimə görə filtrlənir (prototip wiki).

### 1.2 Maliyyə grid — 8 rəqəm (2×4)
[[srs/04-finance-maya]] §4 üzrə: **Ümumi gəlir · Ümumi xərc · Mənfəət · Alacaq · Verəcək · Nisyə · Əldə olan pul (vurğulu) · Olacaq pul (vurğulu)**; formula: `Olacaq pul = kassa + alacaq + nisyə − verəcək`. Hesablama qaydaları (nə daxildir/deyil) **burada təkrarlanmır** → [[srs/04-finance-maya]] §§3–6; ekran müqaviləsi baxımından məcburi göstərimlər:
- **Əldə olan pul** tile-ı: cəm + **nağd/bank breakdown** (tək org bank hesabı + per-bağ nağd kassa; Köçürmə→bank, Nağd→kassa) — tile daxilində iki alt-sətir və ya expand.
- **Ümumi gəlir** tile-ı sahibkar mədaxilini (equity IN) və beh/avansı **ehtiva etmir**; satış-olmayan IN (subsidiya) ayrıca kateqoriya kimi görünür; "köhnə qeyd" (opening-balance) dövr rəqəmlərinə girmir — hamısı [[srs/04-finance-maya]]-da təyin olunub, dashboard yalnız nəticəni göstərir.
- **Öhdəlik sətri:** **"Alınmış beh"** (müştəri avansı = mal borcu) grid-in altında ayrıca öhdəlik göstərimi — Verəcək-dən fərqli sətir ([[srs/04-finance-maya]] §5).
- **Org xərcləri sətri:** "Bütün bağlar" görünüşündə per-bağ mənfəətlərdən sonra ayrıca **"Org xərcləri"** sətri; **Ümumi mənfəət = Σ bağ mənfəəti − org xərcləri** ([[srs/04-finance-maya]] §4). Tək bağ seçiləndə org xərcləri o bağın rəqəmlərinə qarışmır.
- Pul tabular-nums, AZN ₼, bigint qəpikdən render ([[srs/04-finance-maya]] §8).
- ⏳ **Q9 (§00):** "Bağ sahəsi" (area) KPI-nin grid-ə əlavəsi — prototipdə qəsdən buraxılıb, qərar açıqdır.

### 1.3 Grid-altı bölmələr (prototip wiki üzrə)
- **Sərmayə (capex)** vs **İllik məsrəf** kartları → təsnifat qaydası [[srs/04-finance-maya]] §1.
- **Aylıq gəlir/xərc** bar chart (aylıq yalnız hesabat ölçüsüdür; satış per-shipment → [[srs/04-finance-maya]] §6).
- **Cari mövsüm məhsulu** — əkmə üzrə yield barlar → [[srs/05-field-work]].
- **Son əməliyyatlar** — sahə işi feed-i (read-only) → [[srs/05-field-work]].
- **Məhsul xülasəsi** — bağ üzrə.
- **Aylıq maaş** recurring Məsrəf eventi Ümumi xərc/aylıq chart-da adi Məsrəf kimi görünür (ayrıca vidcet yox).

### 1.4 RBAC ([[srs/02-roles-rbac]] sətir 1)
- **Sahib/Mühasib/Menecer/Baxış = O İ:** tam görünüş + İxrac düyməsi.
- **Operator = O\* (field-level masking):** maliyyə tiles (8 rəqəm grid, org xərcləri, beh öhdəliyi, capex/məsrəf kartları, aylıq gəlir/xərc chart) **tam gizli** — boş placeholder yox, bölmələr render olunmur; yalnız operational KPI (cari mövsüm məhsulu, son əməliyyatlar, məhsul xülasəsi). İxrac düyməsi Operatora **göstərilmir** (matrisdə İ yoxdur). Masking **server-side** (endpoint maliyyə sahələrini qaytarmır), yalnız UI gizlətmə deyil.
- Heç bir rola yaratma/düzəliş düyməsi yoxdur (read-only ekran).

### 1.5 Empty-state
Qeyd olmayan yeni org/bağ: bütün maliyyə tile-ları `0.00 ₼` (— deyil, sıfır dəyər — derived model boş çoxluqda sıfır verir); chart-lar "Hələ məlumat yoxdur" mesajı + Y-icazəli rollara müvafiq modula keçid linki (aksiyasız rollara yalnız mesaj).

### 1.6 İxrac
İxrac cari filtr (bağ seçimi) + Operator-masking nəzərə alınmaqla görünən datanı ixrac edir. Format detalları (CSV/XLSX, sahə dəsti) ⏳ — §00 bölmə planında ayrıca "reports/export" bölməsi **yoxdur** (§08 = data integrity); ixrac format spesifikasiyası **§09 (Non-functional)** altında yazılmalı və §00 registrinə **yeni nömrə** ilə əlavə olunmalıdır (bax bölmə-sonu ⏳ registri).

## 2. Bağlar & Torpaq

> Mənbə: prototip `modules/Orchards and Land.md` + `concepts/Water Management.md`; tenure qaydaları → [[srs/07-tenure]]; maya/P&L → [[srs/04-finance-maya]]; material → [[srs/06-materials-inventory]]; RBAC → [[srs/02-roles-rbac]] sətir 2.

### 2.1 Layout
- **Split view:** sol — land tree, sağ — seçilmiş node-un detail paneli.
- **Mobil (≤480px, əvvəl):** iki-ekran stack — tam-en ağac → node tap → tam-ekran detail + "geri"; tap hədəfləri ≥44px; wizard drawer bottom-sheet kimi tam-ekran açılır; cədvəl görünüşləri kart-listə çevrilir.
- **Terminology toggle:** Level-2 `Kvartal/Parsel`, Level-3 `Seksiya/Blok` etiketləri **konfiqurasiya lüğətindən** (Reyestr) canlı relabel — hardcode yox. Statik mətnlərə tam tətbiq ⏳ (§00 **Q9**).

### 2.2 Land tree
- İyerarxiya: `Bağ → Meyvə → Kvartal → Seksiya → Cərgə`, expandable ([[srs/01-domain-model]]).
- Node nişanları: **lease banneri** (`bitmə−bugün <180 gün` sarı / keçmiş qırmızı — qayda → [[srs/07-tenure]] §8); **sortsuz cərgə** sayı (amber).
- Ağac rollupları (sahə/ağac sayı) hazırda **geometrik**dir; qeydə-alınmış saylara keçid ⏳ (§00 **Q6**) — cərgə/seksiya səviyyəsində isə həmişə qeydə alınan say üstündür, yalnız təxminlər "≈" daşıyır.

### 2.3 Detail panel — full node (org/bağ/kvartal)
- **Komponentlər:** sahə-xəritə placeholder · atribut bloku (sahə, məhsul, sort, əkim ili, ağac sayı, suvarma, yaradan) · **lease card** (bütün tenure sahələri, göstərmə/gizlətmə və banner qaydaları → [[srs/07-tenure]] §1–§8; UI dərin qayda təkrarlamır) · **plan vs actual P&L** + məhsuldarlıq zolağı · **per-sort maya** kartı (hesablama → [[srs/04-finance-maya]] §2).
- **P&L scope qeydi (2026-07-04):** bağ node-unun P&L-i **yalnız bağ-scoped** rəqəmdir — org kassası xərcləri mayaya/bağ P&L-inə girmir; "ümumi mənfəət = Σbağ − org" yalnız Dashboard/maliyyə səviyyəsində → [[srs/04-finance-maya]].
- **Kvartal əlavəsi:** row-group chips ("15 cərgə × 150 m · 2 seksiya"), Seksiya atributunda dönmə boşluğu ("… · ara boşluq 8 m"), yığılmış **Tarixçə (N)** toggle (field-level diff, Audit güzgüsü) və **Redaktə / Sil** düymələri (görünmə → 2.8).

### 2.4 Detail panel — leaf (cərgə)
- Atributlar: sort, ağac sayı, uzunluq (row-group-dan), aralar, yaş; per-seksiya bölgü; tam **material siyahısı** (sahədə-işlək lokasiya modeli → [[srs/06-materials-inventory]]).
- Kvartalda sortsuz cərgə varsa: incə amber sayğac + **"Əkmə qeyd et"** düyməsi → Əkmələr drawer-i bu kvartalla prefilled (retro rejim); sortsuz cərgələr sönük "sortsuz" oxunur.

### 2.5 "Kvartal əlavə et" — 4-addımlı wizard (drawer)
1. **Yer** — bağ + meyvə (nömrə meyvə qrupu daxilində avto, **append-only**; insert-between/renumber ⏳ §00 **Q9**); cərgə/ağac arası (Reyestr default, redaktə olunan); suvarma; **tenure sahələri** — davranış müqaviləsi: Mülkiyyət→bütün lease sahələri gizli; İcarə(pai)→`leaseFee`/`leasePay` gizli, `owner` məcburi; `owner` = **party-picker** (Reyestr kontragentləri, sərbəst mətn yox) — tam qaydalar → [[srs/07-tenure]] §1–§5; kilidli profil ştampı (yaradan/redaktor, user-editable deyil).
2. **Cərgələr** — row-group sətirləri ("say × uzunluq"); ağac/cərgə avto = len÷treeGap, per-group manual override; canlı rollup (cərgə/ha/ağac).
3. **Seksiya** — opsional toggle; kəsmə uzunluqları redaktə olunan; "Avtomatik böl" (~105 m Reyestr standartı); validasiya Σkəsmə = ən uzun cərgə; per-group clip preview.
4. **Material (yalnız create)** — trellis ehtiyacları qrup-üzrə avto-hesab; **normalar və "sahədə işlək" anbar inteqrasiyası → [[srs/06-materials-inventory]]** (bu ekran normanı təkrar müəyyən etmir); hər sətir toggle + qty redaktə. **Edit rejimində bu addım = xülasə** — material anbar modulunda idarə olunur. Qeyd (2026-07-04, LOCK): **bağlararası material transferi YOXDUR** — wizard/detail heç bir "başqa bağa köçür" aksiyası göstərmir; sahədə-işlək→yararsız keçidi (disposal) anbar modulundadır → [[srs/06-materials-inventory]].
- **Saxlama:** kvartal yaranır/yenilənir, tarixçəyə əlavə, Audit sətri (yaradıldı/düzəliş diff-lə/silindi), yeni node ağacda seçilir. **Sil** = təsdiq dialoqu + neçə əkmə/sahə-işi qeydinin istinad etdiyi xəbərdarlığı (heç nə fiziki silinmir → [[srs/01-domain-model]] §4).

### 2.6 Göllər & Suvarma
- **Göl kartları:** mənbə, xidmət etdiyi sahə/kvartallar, doluluq, status (demo: 1 aktiv, ~4-ə qədər plan).
- **Suvarma tipi kartları:** Damla · Su çəni · Kanal — hansı göl hansı kvartalı suvarır izlənir (`Water Management.md`).
- **Bu ekranda CRUD yoxdur** — read-only proyeksiyadır; göl siyahısının özü **Reyestr "Göllər" tabında** idarə olunur (yarat/düzəliş orada → №10 §10.4).

### 2.7 Empty-state
- Bağ/kvartal yoxdursa: onboarding boş-vəziyyət + "Kvartal əlavə et" CTA (yalnız icazəli rollara); sortsuz kvartal üçün 2.4-dəki retro axın.

### 2.8 Aksiyalar & RBAC ([[srs/02-roles-rbac]] sətir 2)
- **Sahib / Menecer** (O Y D L İ): wizard, Redaktə/Sil, ixrac — hamısı görünür.
- **Mühasib / Baxış** (O İ): yalnız baxış + ixrac; Y/D/L düymələri **render olunmur**.
- **Operator** (O): yalnız baxış; ixrac düyməsi də yoxdur. Lease card-dakı maliyyə sahələrinin (`leaseFee`) Operator-dan maskalanması ⏳ (§00 **#24** — Dashboard maliyyə-masking prinsipi ilə uyğunluq, owner qərarı gözlənilir).
- Bağ-scope filtri server-side: user yalnız scope-landığı bağların alt-ağacını görür (§02).

## 3. Əkmələr & Mövsümlər

> Mənbə: [[modules/Plantings and Seasons]] (prototip wiki, 2026-07-02) · entity müqaviləsi → [[srs/01-domain-model]] §2 (Əkmə, Mövsüm) · ting stok davranışı → [[srs/06-materials-inventory]] §9 · yığım faktı → [[srs/05-field-work]] §6. Bu bölmə yalnız **ekran müqaviləsidir** — dərin qaydalar istinad olunan bölmələrdədir.

### 3.1 Təyinat
Perennial əkmələrin siyahısı + hər əkmənin illik **Mövsüm** timeline-ı. Əkmə = bir sortun bir kvartaldakı cərgələri (çox-intervallı); dəqiq sahə/model → [[srs/01-domain-model]] §2. Bu modul **data-giriş faza 2-nin** (cərgə/sort doldurma) sahibi. Terminologiya (Kvartal/Parsel, Seksiya/Blok) **konfiqurasiya lüğətindən** gəlir — ekran etiketləri hardcode olunmur.

### 3.2 Siyahı ekranı (layout)
- **Qruplaşma:** Bağ → Kvartal → əkmə sətirləri; hər sətir **genişlənəndə** mövsüm timeline açılır (accordion).
- **Sətir məzmunu:** sort (palitra rəngi ilə), product, cərgə intervalları (`1–9, 11–19` formatı), ağac sayı (manual override varsa dəqiq, yoxsa geometrik "≈" ilə), plantYear, ağac yaşı; istifadəçi-toxunuşlu sətirlərdə **"SİZİN QEYD"** nişanı.
- **Filtrlər:** Bağ (scope-a uyğun, [[srs/02-roles-rbac]] Scope) · Kvartal · Product · Sort · plantYear. Axtarış: sort adı.
- **Empty-state:** heç əkmə yoxdursa "İlk əkməni qeyd et" CTA (yalnız Y-icazəli rollara); mövsümü olmayan əkmədə "Mövsüm tarixçəsi hələ yoxdur" notu.
- **Aksiyalar (sətir):** qələm (düzəliş) / zibil (silmə — təsdiq dialoqu, neçə mövsüm qeydinin birgə silinəcəyi xəbərdarlığı ilə). İxrac (İ) siyahı səviyyəsində.

### 3.3 "Yeni əkmə" forması (drawer)
- **2 rejim (məcburi seçim, radio):**
  - **Mövcud əkinin qeydi** (default, retrospektiv) — anbar hərəkəti **YOX**, ting yoxlaması yox; qeydə **fərqləndirici retrospektiv işarə** vurulur (ghost-stok qorunması → [[srs/06-materials-inventory]] §9); Audit-də ayrıca görünür.
  - **Yeni əkin** — ting stoku (per product) canlı yoxlanılır və save-də **anbardan çıxılır**; stok çatmasa save bloklanır, çatışmazlıq banneri + anbara keçid linki.
- **Yer kaskadı:** Bağ → Kvartal (meyvə-qruplu, canlı modeldən — istifadəçi-yaradılmış kvartallar daxil) → opsional **seksiya scope** ("Hara əkilib": bütün cərgə boyu / bir seksiya). Etiketlər konfiqurasiya lüğətindən.
- **Cərgələr = multi-interval:** təkrarlanan from–to sətirləri; hər intervalda opsional **ağac/cərgə** sayı (boş = geometrik auto, placeholder kimi göstərilir; dolu = real say, geometriyanı hər yerdə override edir). Yalnız təxminlər "≈" daşıyır.
- **Conflict guard (2 növ):** eyni-seksiya / whole-over-whole overlap → **qırmızı banner, save bloklanır**; seksiya-scoped qeyd mövcud whole-row üzərinə → **bloklamır**, save-də köhnə qeyd **auto-split (carve-out)** olunur — mavi info banner ilə əvvəlcədən izah, hər addım Audit-ə yazılır; split fraqmentlərində manual saylar daşınmır (geometrik default qayıdır).
- **Clip xəbərdarlığı:** seksiya scope-da həmin seksiyaya çatmayan qısa cərgələr çıxarılır (kəhrəba not).
- **Product + Sort:** product-a görə kurasiya olunmuş sort siyahısı (Reyestrdən) + **"Digər sort…"** sərbəst mətn (yeni sorta deterministik palitra rəngi).
- **Geometriya read-only** (kvartal qeydindən: cərgə uzunluğu/arası, ağac arası); **canlı hesab paneli:** seçilmiş cərgə sayı, ağac ≈, ha (+ yeni-əkin rejimində ting stok qalığı).
- **Əkim tarixi** (date → plantYear) · **ağac yaşı (alınarkən)** sərbəst rəqəm (0 = qələmə/toxmacar; yuxarı cap yoxdur) · **lifespanYears** default product-dan (Alma 25 / Üzüm 30 / Şaftalı 18; ⏳ Q3 — Armud/Nar defaults, [[srs/00-index]]).
- Save: yaradan profil-dən stamp, Audit sətri (modul "Əkmələr") create/edit/delete-də.

### 3.4 Mövsüm timeline (genişlənən panel)
- İl-üzrə sətirlər: `year, plan, actual(kq), income, status(planlaşdırılıb/davam edir/tamamlandı), note` → [[srs/01-domain-model]] §2.
- **Yığım faktı bu ekranda ƏLLƏ yazılmır** — mənbə: sahə-işi yığım tamamlaması, **məcburi per-sort kq breakdown** ilə ([[srs/05-field-work]] §6); timeline read-through göstərir, per-sort maya bağı → [[srs/04-finance-maya]].
- Timeline empty-state: "Mövsüm tarixçəsi hələ yoxdur".
- ⏳ **Q5** ([[srs/00-index]]): itki qranulyarlığı — əkmə səviyyəsi kifayətdir, yoxsa cərgə/seksiya; timeline-da itki sütununun görünüşü bundan asılıdır.

### 3.5 Düzəliş / silmə
Qələm eyni draweri prefill ilə açır; mövsümlər və creator qorunur. Silmə təsdiqli; kvartal redaktəsinin əkmələrə təsiri (clip/re-target/blok) → [[srs/01-domain-model]] §2 Kvartal impact analysis. Seksiya-scoped əkmənin silinməsi derived `rowSorts` split-ini avtomatik yox edir (saxlanmış dublikat yoxdur).

### 3.6 RBAC ([[srs/02-roles-rbac]] matris #3)
| Rol | Görünən aksiyalar |
|---|---|
| Sahib, Menecer | O Y D L İ — "Yeni əkmə", qələm/zibil, ixrac hamısı görünür |
| Mühasib, Baxış | O İ — yalnız siyahı + ixrac; Y/D düymələri **render olunmur** |
| Operator | O — yalnız oxu; ixrac da yoxdur |

Retrospektiv rejim ayrıca icazə tələb etmir — Operator-un Y-i onsuz da yoxdur (ghost-stok kanalı RBAC ilə örtülür, [[srs/06-materials-inventory]] §9).

### 3.7 Mobil (məcburi, ≤480px əvvəl)
Siyahı cədvəli mobil-də **kart-list** olur (sort-rəng zolağı + interval + ağac sayı bir kartda); drawer tam-ekran bottom-sheet; multi-interval sətirlərində from–to inputları və "+ interval" düyməsi ≥44px tap-target; conflict/clip bannerləri formun içində sticky. Timeline horizontal daşmır — illər şaquli stack.

## 4. Sahə işləri

> Dərin biznes qaydaları (iki-fazalı plan/fakt, dəyişməzlik, yığım per-sort breakdown, multi-kvartal wage bölgüsü, material axını) → [[srs/05-field-work]]; əmək→maya → [[srs/04-finance-maya]] §6. Burada yalnız ekran müqaviləsi.

### 4.1 Ekran inventarı
| Ekran/komponent | Tip |
|---|---|
| Sahə-işi jurnalı | siyahı (desktop cədvəl / mobil kart-list) |
| "Yeni iş qeydi" | yan-çekmecə (drawer) forması — səhər plan |
| Qeyd detalı | modal (sətir kliki) |
| "Tamamla" | modal — axşam fakt |
| Əmək təsdiq aksiyası ("veriləcək→verildi") | detal modalında düymə + "veriləcək" filtr-chip shortcut (queue özü → №9 §9.6) |

### 4.2 Jurnal
- **Sütunlar:** Tarix (+ sənəd № Sİ-001…) · Əməliyyat · **Kvartal** (bold; ad konfiqurasiya lüğətindən — [[srs/01-domain-model]] §4, hardcode yox) · Briqada/işçi (kvartal-payı wage **yaşıl 14px bold**, altında per-worker breakdown kiçik: "5×25 ₼ · cəmi 125 ₼ ÷ 2 kvartal" — kanonik bölgü nümunəsi [[srs/05-field-work]] §8: 125÷2=62.50+62.50) · Səhər (plan) · Axşam (fakt) · Status · Fərq (işarəyə görə rəngli, vahidli — [[srs/05-field-work]] §10).
- **Filtr:** kart başlığında tarix-aralığı, default = **son ay**; "8 / 14 qeyd" sayğac badge; **Təmizlə** → hamısı.
- **Status vizualı:** gözləyir = solğun-sarı sətir + **"Tamamla"** düyməsi; tamamlandı/yarımçıq; ləğv sətirlər dimmed.
- **Empty-state:** boş tarix-aralığında "bu aralıqda qeyd yoxdur" + filtr-reset düyməsi; ümumiyyətlə qeyd yoxdursa "Yeni iş qeydi" CTA (yalnız Y-icazəli rollara).

### 4.3 "Yeni iş qeydi" (drawer)
Sahələr: **Bağ · Tarix** (default bugün) → ortaq **crew sətirləri** (kateqoriya = Reyestr *İşçi kateqoriyaları* select + say + dərəcə; canlı Σ günəmuzd) → **"+kvartal" sətirləri** (kvartal + task + qty|vahid + plan mətni; "Bütün kvartal" checkbox → geometriyadan auto, sahə kilidlənir yaşıl; kq-da təklif olunmur) → opsional **material sətirləri** (anbar stokundan, canlı mövcudluq; artıq götürmə saxlamanı bloklar). Ölçüləbilən sətirdə qty ≤ 0 → **submit bloklanır**, qırmızı ipucu. Qaydalar → [[srs/05-field-work]] §3–5, §9.

### 4.4 "Tamamla" modalı
- **Faktiki kəmiyyət** — integrated input `[qty | vahid | ✓✓ Plan qədər]`; yığımda per-sort kq breakdown (məcburi), müşahidədə qty əvəzinə məcburi nəticə mətni + Baxıldı/Yarımçıq → [[srs/05-field-work]] §6–7, §11.
- **Material sərfi** — hər material üçün "faktiki işlənən" (default = götürülən; used ≤ taken; qalıq anbara qayıdır) → [[srs/06-materials-inventory]].
- **Qeyd** sahəsi (opsional/məcburi task tipinə görə).
- **YENİ (owner 2026-07-04):** Tamamlama əməyi yalnız **"veriləcək"** statusu ilə yaradır — modalda "verildi/kassa" seçimi **yoxdur** (heç bir rola göstərilmir).

### 4.5 "Veriləcək → verildi" təsdiq aksiyası (YENİ)
- Detal modalında əmək bloku statusu göstərir: **"veriləcək"** badge (amber) → təsdiqdən sonra **"verildi"** (yaşıl, kassa çıxışı tarixi ilə).
- **"Verildi" düyməsi yalnız Menecer / Sahib / Mühasib-ə render olunur** (Operator Kassa=— sətri ilə uyğun — [[srs/02-roles-rbac]] qeyd \*\*); klik = kassa çıxış eventi → [[srs/04-finance-maya]] §6.
- **Təsdiq queue-nun kanonik yeri = №9 Kassa & Balanslar §9.6 "Əmək təsdiqi" tabı** (event kassa-çıxışı olduğundan pul-modulunda; №8 §8.5 ilə uyğun). Bu ekranda queue dublikatı YOXDUR — yalnız jurnal üstündə **"veriləcək" filtr-chip shortcut-u** (təsdiq-icazəli rollara), toplu iş üçün №9 §9.6-ya keçid. *(Redaksiya qeydi: əvvəlki draft-dakı "yeri açıqdır" ifadəsi çıxarıldı — №4/№8/№9 eyni mövqeyə gətirildi.)*

### 4.6 Davam zənciri
Yarımçıq qeydin detal modalı: "Qalıq: 50 ədəd" + **"Qalığı davam etdir"** düyməsi → yeni səhər drawer-i pre-fill (eyni kvartal+task, plan=qalıq, tarix=bugün, plan mətni "Davam — Sİ-004…", materiallar sərf olunmamış qalıqdan; briqada yenidən seçilir) → [[srs/05-field-work]] §12.

### 4.7 RBAC (ekranda düymə görünürlüyü — [[srs/02-roles-rbac]] sətir 4)
| Aksiya | Sahib | Mühasib | Menecer | Operator | Baxış |
|---|---|---|---|---|---|
| Yeni iş qeydi / Tamamla | ✓ | — | ✓ | ✓ | — |
| Ləğv | ✓ | — | ✓ | — (düymə gizli) | — |
| "Verildi" təsdiqi | ✓ | ✓ | ✓ | — | — |
| İxrac | ✓ | ✓ | ✓ | — | ✓ |

Keçmiş qeydin redaktəsi heç bir rolda yoxdur (dəyişməzlik — [[srs/05-field-work]] §1).

### 4.8 Mobil qeyd
Briqadir sahədə telefonla işləyir → jurnal ≤480px-də **kart-list** olur (hər kart: tarix+sənəd №, task+kvartal, status badge, wage, Tamamla düyməsi ≥44px); drawer full-screen açılır; qty inputlar `inputmode="numeric"`. ⏳ Offline sənəd № ardıcıllığı (Q10 → [[srs/00-index]]).

## 5. Materiallar & Anbar

> Dərin spec (3 state, WAC, disposal, giriş yolları) → [[srs/06-materials-inventory]]; maliyyə routing → [[srs/04-finance-maya]]; götür/sərf UI → [[srs/05-field-work]] §9/§11. Scope: soyuducu/çeşidləmə/product-intake YOX ([[srs/06-materials-inventory]] scope).

### 5.1 Layout (per-bağ scoped)
- **Bağ seçici** ekranın başında — anbar/WAC per-bağ olduğundan ([[srs/06-materials-inventory]] §1) bütün siyahı seçilmiş bağa scoped; çox-bağ görünüşdə yalnız qty cəmlənir, WAC yox (§06 §15).
- **3 state chip** + say: *Sahədə işlək / Anbarda / Yararsız* — chip kliki state filtridir (prototip module).
- **Siyahı:** state daxilində materiallar **ad üzrə aqreqasiya** → bir cəm sətri (ad, ümumi qty, vahid, son-alış qiymət snapshot); sətir kliki **per-loc bölgüsünə** expand (loc etiketi konfiqurasiya lüğətindən — "Kvartal" hardcode yox, [[srs/01-domain-model]] §4).
- **Derived ağac sətri** *sahədə işlək* altında ("Ağac (Alma) — Golden · N ədəd"), read-only, aksiyasız (§06 §8).
- **Xəbərdarlıq banneri:** işarələnməmiş yararsız → stok uyğunsuzluğu qeydi (§06 §2) + **son stocktake tarixi** (5.4); sayım gecikibsə (>1 ay) vizual xəbərdarlıq.
- Filtr/axtarış: ad axtarışı + Tip (Sərmayə/Məsrəf) filtri.
- **Empty state:** "Bu bağda anbar elementi yoxdur" + (icazəli rola) "Anbar elementi əlavə et" CTA.

### 5.2 Intake drawer ("Yeni anbar elementi")
Top-right düymə *"Anbar elementi əlavə et"* (yalnız Menecer/Sahib) → sağ drawer (mobil: full-screen):
- Sahələr: **Material** (Reyestr kataloqundan select, free-text yox), **Vəziyyət** (default *Anbarda*; mövcud-bağ inteqrasiyasında *Sahədə işlək*), **Miqdar**, **Alış qiyməti**, **Tip** (Sərmayə/Məsrəf), **Ödəniş** (Nağd/Köçürmə/Nisyə) + ayrıca **"Köhnə qeyd" checkbox** (ödəniş metodu DEYİL — opening-balance flag-ıdır: pul hərəkəti yox, dövr xərcinə girmir → [[srs/04-finance-maya]] §3, [[srs/06-materials-inventory]] §4; №8 §8.4 forması ilə eyni model), canlı **Xərc = miqdar × qiymət** (§06 §4).
- Ödəniş routing göstərişi (form altı hint): **Nağd → o bağın kassası** (hard-cap: balans mənfi ola bilməz — bloklanır), **Köçürmə → org bank hesabı**, **Nisyə → təchizatçı verəcəyi** (bağ-scoped FIFO) → [[srs/04-finance-maya]].
- Saxlamada **MA-###** sənəd № göstərilir (toast + sətir detalında).

### 5.3 Yararsız işarələmə (2 mənbə state)
Sətir aksiyası **"Yararsız işarələ"** (yalnız Menecer/Sahib; Operator/Mühasib/Baxış-a düymə göstərilmir):
- Dialog: mənbə state seçimi — **Anbarda →** və ya **Sahədə işlək →** Yararsız (sahə-waste açıq sessiyada *used+returned+wasted=taken* yolu, [[srs/05-field-work]] §9), qty (mənfi-stok bloku), **məcburi səbəb**, aktor auto.
- Nəticə = append-only **disposal event**; sinif routing (Məsrəf→itki / Sərmayə→write-off), kassaya toxunmur → [[srs/06-materials-inventory]] §11. **HƏLL (2026-07-04):** Məsrəf-itki → bağın bütün sortlarına çəki-payı (Q12); Sərmayə → ayrıca "Sərmayə itkisi" sətri (#13). ⏳ təmir-reversal №19 qalır.

### 5.4 Aylıq stocktake (fiziki sayım) — yeni ekran
Tab/alt-ekran **"Sayımlar"** (yalnız Menecer/Sahib yaradır; kassa-sayımı analoqu, owner 2026-07-04):
- **Sayım siyahısı:** tarix, bağ, sayan, status, fərqli sətir sayı; başlıqda **son sayım tarixi**.
- **"Yeni sayım" axını:** seçilmiş bağın *Anbarda* materialları sətir-sətir — **sistem-qalıq (derived) vs fakt** giriş; fərq avtomatik hesablanır.
- **Fərq hesabatı:** yalnız fərqli sətirlər (sistem, fakt, fərq qty, fərq dəyəri = qty × WAC); təsdiq → hər fərq **adjustment/disposal event** (məcburi səbəb, audit). Aşkarlayıcı nəzarət — Operator sərf-fraud-una qarşı (§06 §15). Maker-checker təsdiq + foto sübut **deferred**.
- **Empty state:** "Hələ sayım aparılmayıb — ilk sayımı başlat".
- ⏳ sayım sənədinin formatı + say-fərqinin maya-treatment-i — №12 ([[srs/00-index]]).

### 5.5 RBAC (→ [[srs/02-roles-rbac]] #5)
| Aksiya | Sahib | Mühasib | Menecer | Operator | Baxış |
|---|---|---|---|---|---|
| Baxış / expand / filtr | ✓ | ✓ | ✓ | ✓ | ✓ |
| İxrac | ✓ | ✓ | ✓ | — | ✓ |
| Intake / yararsız / sayım / ləğv | ✓ | — | ✓ | — | — |

Operator götür/sərfi yalnız Sahə işləri axını ilə edir — bu ekranda ona heç bir yazma düyməsi render olunmur.

### 5.6 Mobil (≤480px, məcburi)
Aqreqasiya cədvəli → **kart-list** (ad + qty başlıqda, expand accordion ilə per-loc); 3 chip üfüqi scroll zolağı; intake/sayım drawer → full-screen; sayım axınında fakt-qty inputları böyük numerik klaviatura ilə, tap hədəfləri ≥44px; üfüqi overflow qadağan.

### ⏳ Bu ekranda açıq (registr → [[srs/00-index]])
- №16 — alış vahidi ≠ baza-vahid konversiyası (intake formasında ikinci vahid sahəsi lazım ola bilər).
- №17 — lot/batch + expiry sütunu (dərman/gübrə FEFO) — MVP-də görünsün, ya yox.
- №18 — aşağı-stok xəbərdarlıq chip-i / reorder-point göstəricisi.

## 6. Gəlir

**Təyinat:** event-əsaslı, per-shipment satış qeydi + satış-olmayan mədaxillər. Aylıq deyil — yığım illik olduğu üçün gəlir kümələnir; "aylıq" yalnız hesabat ölçüsüdür *(wiki/concepts/Sales Channels.md; [[srs/04-finance-maya]] §6)*. Dərin maliyyə qaydaları (event-spine, status lifecycle, FIFO, retro hard-cap) burada təkrarlanmır → [[srs/04-finance-maya]].

**RBAC (§02 matris, sətir 6):** Sahib/Mühasib = O Y D L İ · Menecer = yalnız O (heç bir yarat/düzəliş/ləğv düyməsi render olunmur) · **Operator = — (modul nav-da görünmür)** · Baxış = O İ. → [[srs/02-roles-rbac]]

> **Model qeydi:** "lot" anlayışı bu ekranda İŞLƏDİLMİR — harvest-lot entity-si spine-da yoxdur ([[srs/04-finance-maya]] §6 per-shipment + [[srs/05-field-work]] §6 per-sort kq kifayətdir; lot/batch yalnız MATERİAL üçündür və Q17 kimi deferred-dir).

### 6.1 Layout
1. **Summary strip:** Satış gəliri − Maya dəyəri = **Xalis marja**; əlavə: miqdar (kq) və orta qiymət/kq *(wiki/modules/Income.md)*. Maya rəqəmi derived, per-sort/per-kvartal hesablama → [[srs/04-finance-maya]] §2; yığımdan əvvəl **≈ (təxmin)** işarəsi ilə.
2. **Kanal kartları (3):** Azərbaycan (sezon) · Sezon sonu (anbarda) · İxrac — hər kartda orta qiymət/kq və pay-barı (derived, demo ~0.80/1.55/3.00 ₼/kq, ~55/30/15%) *(wiki/concepts/Sales Channels.md)*.
3. **Satış cədvəli (sortable):** Məhsul/sort · Miqdar · Kanal · Qiymət/kq · Müştəri · Məbləğ · Ödəniş. Ödəniş="borc" → **nisyə** etiketi; ləğv edilmiş sətir üstündən xətt *(wiki/modules/Income.md)*.

### 6.2 Satış formu (per-shipment)
- Sahələr: **sort** (yalnız yığım faktı olan sortlar — §05 məcburi sort+kq breakdown-a bağlanır → [[srs/05-field-work]] §6), **miqdar (kq)**, **kanal** (3-dən biri), **yığım şərti** (özüm yığıram / alıcı özü yığır — qiyməti fərqləndirir, demo 1.00/0.80 → [[srs/04-finance-maya]] §6), **qiymət/kq** (sərbəst daxil edilir; demo qiymətlər default deyil), **müştəri** (party FK, Reyestr-dən; inline "yeni müştəri" yalnız Reyestr-Y icazəsi olan rola), **ödəniş**: Nağd → aktiv bağın nağd kassası · Köçürmə → org bank hesabı · **Nisyə** → müştəri borc sətri (kassaya toxunmur) → [[srs/04-finance-maya]] §4–5.
- **Avans-offset göstərimi (YENİ, 2026-07-04):** formda müştərinin açıq **beh balansı** görünürsə banner: "Bu müştərinin X ₼ behi var — bu shipment əvvəlcə həmin partiyaya offset olunur" (öz partiyası ümumi FIFO-dan əvvəl) → [[srs/04-finance-maya]] §5. Cədvəldə offset-lənmiş hissə Ödəniş sütununda ayrıca göstərilir.
- Nisyə **yaradılması** buradadır; **bağlanması** ("ödəniş al", bağ-scoped FIFO, aged receivable) Kassa & Balanslar ekranındadır → [[srs/04-finance-maya]] §5.
- Düzəliş = yeni event-sətir (append-only), ləğv derived balansları geri açır → [[srs/04-finance-maya]] §3–4; "köhnə qeyd" (opening-balance) flag-ı bu formada da mövcuddur — dövr gəlirinə girmir.

### 6.3 Müştəri behi qəbulu (YENİ, 2026-07-04)
- Ayrıca aksiya: **"Beh qəbul et"** — sahələr: müştəri, məbləğ, metod (Nağd→bağ kassası / Köçürmə→bank), tarix, qeyd.
- **Gəlir DEYİL** — "avans" sətir tipi: kassanı artırır, Ümumi gəlir/mənfəətə və kanal kartlarına girmir; dashboard-da **öhdəlik** (mal borcu) sətrində görünür → [[srs/04-finance-maya]] §5.
- Açıq behlər siyahısı ekranda ayrıca tab/bölmə: müştəri · qalıq · tarix · bağlı shipment offset-ləri.

### 6.4 Satış-olmayan IN (subsidiya/dotasiya)
- Ayrıca aksiya: **"Digər mədaxil"** — kateqoriya (Reyestr kateqoriyalarından, hardcode yox), məbləğ, tarix, metod. Sort/shipment breakdown **tələb olunmur**; satış cədvəlinə, kanal kartlarına və orta qiymətə girmir; Ümumi gəlirdə **ayrıca kateqoriya** sətri → [[srs/04-finance-maya]] §6. *(Sahibkar mədaxili bura DEYİL — equity IN, Kassa modulunda → §04 §6.)*

### 6.5 Filtrlər & empty-state
- Filtrlər: tarix aralığı · kanal · sort · müştəri · ödəniş statusu (ödənilib/nisyə/avans-offset) · bağ (scope daxilində).
- Empty-state: "Hələ satış qeydi yoxdur" + "İlk satışı əlavə et" CTA — yalnız Y icazəli rollara (Sahib/Mühasib); Menecer/Baxış üçün CTA-sız boş vəziyyət.

### 6.6 Mobil (≤480px, məcburi)
Satış cədvəli → **kart-list** (kartda: sort+kq, kanal chip, məbləğ, ödəniş badge); summary strip 2×2 grid; formlar tam-ekran sheet, tap hədəfləri ≥44px, üfüqi overflow yox *(prototip CLAUDE.md, mobile-first)*.

### ⏳ Açıq
- Nisyə **bad-debt/write-off** aksiyası bu ekranda göstərilməli olub-olmaması → §00 Q7 (siyasət açıq olduğu üçün UI yeri qeyd olunmur).

## 7. Sərmayə

> Birdəfəlik bağ-qurulması kapitalı; **mayaya girmir** — təsnifat qaydaları burada TƏKRARLANMIR → [[srs/04-finance-maya]] §1, [[srs/06-materials-inventory]] §5–§6. RBAC: [[srs/02-roles-rbac]] sətir 7 (Sahib/Mühasib **O Y D L İ** · Menecer **yalnız O** · Operator **—** (nav-da gizli) · Baxış **O İ**).

### 7.1 Layout
- **Xülasə kartları (üst sıra):** "Ümumi sərmayə" (per-bağ cəm; demo ≈ 419 000 ₼) · "İllik məsrəf" (müqayisə) · izahedici kart "Sərmayə ≠ Məsrəf" *(mənbə: prototip wiki — Investment Capex, Finance Model)*.
- **Ümumi sərmayə = "Yeni sərmayə" eventləri + anbar-alış `Sərmayə` tag-lı eventlərin cəmi** (Capex ledger → [[srs/06-materials-inventory]] §13). "Köhnə qeyd" (opening-balance) sətirləri kapital bazasına daxil, cari dövr axınına yox → [[srs/04-finance-maya]] §3.
- **Sətir siyahısı (per bağ):** ad · məbləğ · il/tarix · kateqoriya · qeyd + nisbi bar (Ağac/ting, Parsinka, Məftil/tros/gripler, Suvarma xətti, Əkmə & nəqliyyat…). Sətir statusu chip: qaralama / təsdiqlənmiş / ləğv (yalnız təsdiqlənmiş cəmə sayılır → [[srs/04-finance-maya]] §3).
- **Filtrlər:** bağ (scope daxilində) · il · kateqoriya · mənbə (form / anbar-alış). Terminologiya (Kvartal/Parsel və s.) config lüğətindən, hardcode yox.
- **Empty-state:** "Bu bağda sərmayə qeydi yoxdur" + (icazəli rola) "Yeni sərmayə" CTA.

### 7.2 İki giriş yolu (məcburi ayrım)
Sərmayə **classification-dır, transaction tipi deyil** ([[srs/04-finance-maya]] §1):
- **"Yeni sərmayə" formu — yalnız MİQDARSIZ** obyektlər (quyu, torpaq işi, podratçı işi, bina, texnika). Sahələr: ad/təsvir · məbləğ (₼) · `business_date` · bağ (cost-object; default aktiv bağ) · kateqoriya (Reyestr FK) · party (podratçı/təchizatçı, Reyestr) · ödəniş üsulu · qeyd · "köhnə qeyd" flag. Ödəniş marşrutu: **Köçürmə → org bank hesabı, Nağd → bağın nağd kassası**; hard-cap **hesab səviyyəsində**; Nisyə → təchizatçı verəcək ([[srs/04-finance-maya]] §4, §6). Retro-tarixli qeyddə hard-cap yoxlaması ([[srs/04-finance-maya]] §3).
- **Miqdarlı mallar (ting, parsinka, məftil, tros, gripler, boru)** bu formdan **QƏBUL EDİLMİR** — UI-da inline yönləndirmə: "Miqdarlı mal → Anbar alışı, `Sərmayə` tag ilə" → [[srs/06-materials-inventory]] §4 (belə alış stoku da, Capex ledgeri də düzgün doldurur; buradan yalnız oxu-görünüş).

### 7.3 Aksiyalar (RBAC-a bağlı)
- **Sahib/Mühasib:** Yeni sərmayə (Y) · sətir düzəlişi = yeni event, köhnə audit-lə qalır (D) · ləğv/void — məcburi səbəb (L) · ixrac (İ).
- **Menecer:** yalnız baxır — Y/D/L düymələri **render olunmur**. **Operator:** modul nav-da yoxdur. **Baxış:** oxu + ixrac.
- Sərmayə materialının **yararsız işarələnməsi bu ekranda DEYİL** — Materiallar §11 axını (disposal event; Anbarda→Yararsız və **Sahədə-işlək→Yararsız** hər ikisi mümkün); burada yalnız nəticə görünüşü (7.4).

### 7.4 Sərmayə write-off görünüşü (yeni, 2026-07-04)
- Ayrıca tab/bölmə: durable (Sərmayə) yararsız disposal eventləri — material · qty · WAC-dəyər · mənbə state · səbəb · tarix. **Kapital itkisidir, məhsul mayasına heç vaxt girmir** ([[srs/06-materials-inventory]] §11).
- **#13 HƏLL (owner 2026-07-04):** ayrıca **"Sərmayə itkisi"** sətri/kartı — "Ümumi sərmayə" kartından **çıxılmır** (capex tarixi cəm dəyişməz), mənfəətə toxunmur; itki siyahısı ayrıca görünür.

### 7.5 Bilinən istisnalar
- **Amortizasiya MVP-də YOX**; "sərmayə geri qayıtması" görünüşü gələcək ([[srs/04-finance-maya]] §1) — ekranda amortizasiya sütunu/sahəsi nəzərdə tutulmur.
- ⏳ **IAS 41 establishment-labour** ([[srs/04-finance-maya]] ⏳ registr): bağ-qurulması dövründəki əmək "veriləcək/verildi" axınından sərmayəyə kapitallaşdırılırmı — qərara qədər əmək bu ekranda görünmür (yalnız §04 §6 axını).
- Bağlararası fiziki daşıma qeydiyyatsız (LOCK), material transferi YOX → [[srs/06-materials-inventory]] §12; sərmayə obyektinin bağlar arası "köçürülməsi" ekranda mövcud deyil.

### 7.6 Mobil (≤480px)
Xülasə kartları tək sütun stack; sətir cədvəli **kart-listə** çevrilir (ad + məbləğ + il + status chip; nisbi bar kart içində tam-en); filtrlər üfüqi scroll chip-sırası; bütün tap-target ≥44px, üfüqi overflow yox *(mənbə: prototip CLAUDE.md mobile-first qaydaları)*.

## 8. Məsrəf

> Mənbə: prototip [[modules/Operating Cost]] + [[srs/04-finance-maya]] §1–§4, §6 + [[srs/07-tenure]] §4 + owner qərarları (2026-07-04). Bu ekran **event-spine üzərində Məsrəf-ledger görünüşüdür** — biznes qaydaları (təsnifat, maya-hopması, hard-cap) burada təkrarlanmır, §04-ə istinad olunur.

### 8.1 Təyinat və sərhəd
- İllik təkrarlanan xərclərin (işçilik, dərman, gübrə, yanacaq, su, işıq, texnikaya qulluq…) qeydi və siyahısı; yalnız Məsrəf mayaya girir → [[srs/04-finance-maya]] §1.
- Sərmayə bu ekranda YOX → №7 Sərmayə; miqdarlı mal alışı Materiallar axını ilə gəlir (aşağıda 8.6 "sistem-mənşəli").
- Soyuducu/çeşidləmə xərc sətirləri yoxdur (scope-dan kənar).

### 8.2 Layout (siyahı)
- **Yuxarı kart:** "Maya dəyəri/kq" (bağ xərci + logistika; yığımdan əvvəl **≈** təxmin işarəsi ilə → [[srs/04-finance-maya]] §2) + dövr üzrə Σ Məsrəf (prototip demo ≈54 600 ₼ — mock).
- **Siyahı kateqoriya-qruplu** (prototipdəki kimi): hər qrup başlığında kateqoriya adı + qrup-Σ; sətirdə tarix · party · hədəf (bağ / *Kvartal-etiketi* / Org) · status · məbləğ (tabular-nums). Kateqoriyalar **Reyestrdən (FK)**, hardcode deyil → №10.
- Sətir nişanları: `köhnə qeyd` · `recurring (maaş)` · mənbə-modul çipi (8.6) · status (qaralama/təsdiqlənmiş/ləğv → [[srs/04-finance-maya]] §3).

### 8.3 Filtrlər
Tarix aralığı · kateqoriya · hədəf (bağ-səviyyə / kvartal / **Org/Mərkəz**) · party · status · ödəniş rejimi (Nağd/Köçürmə/Veriləcək) · "köhnə qeydləri göstər" toggle (default **çıxarılıb** — dövr Σ-na girmir, [[srs/04-finance-maya]] §3). Bağ seçimi qlobal bağ-switcher + user scope ilə ([[srs/02-roles-rbac]] Scope).

### 8.4 "Yeni Məsrəf" forması
| Sahə | Qayda |
|---|---|
| Tarix (`business_date`) | retro tarixdə **hard-cap validasiyası**: aradakı bütün günlük balanslar ≥0 qalmalıdır, əks halda bloklayıcı xəta → [[srs/04-finance-maya]] §3 |
| Məbləğ | ₼, bigint qəpik (§04 §8) |
| Kateqoriya | Reyestr FK; **"İcarə haqqı"** seçiləndə party=torpaq sahibi (owner FK) və hədəf=kvartal gözlənilir → [[srs/07-tenure]] §4 |
| Party | party registry-dən (təchizatçı/işçi/owner) |
| Cost-object | **Bağ** (default = aktiv bağ) və ya **Org/Mərkəz** — org xərci mayaya girmir, ümumi mənfəətdən ayrıca çıxılır → [[srs/04-finance-maya]] §4 |
| Hədəf | Bağ-səviyyə (default) və ya konkret *Kvartal* (konfiq lüğəti etiketi, hardcode yox) — kvartal-hədəfli yalnız o kvartalın sortlarına paylanır (§04 §2) |
| Ödəniş rejimi | **Nağd → bağın nağd kassası · Köçürmə → org bank hesabı** (hard-cap **hesab-səviyyəsində**; kassa sahəsi read-only göstərilir) · **Veriləcək** → party verəcək sətri; partiyada açıq avans varsa **əvvəlcə avansa offset** (kassa toxunulmur) → [[srs/04-finance-maya]] §4–§5 |
| `Köhnə qeyd` checkbox | opening-balance klassı: dövr Ümumi xərc/Mənfəətinə girmir; siyahıda nişanla → §04 §3 |
| Qeyd/səbəb | sərbəst mətn |

- **Ortaq Məsrəf** (iki bağa aid, məs. texnikaya qulluq): forma avto-bölgü ETMİR — istifadəçi **iki ayrıca qeyd** yazır (hər bağın öz kassası/ledgeri) → [[srs/04-finance-maya]] §1; avto-allokasiya deferred (⏳ §00 açıq siyahısı).

### 8.5 Aylıq maaş (recurring)
- Ayrıca "Aylıq maaş" qeyd tipi: **recurring Məsrəf event** — işçi FK, ödəniş günü default `business_date`, kassa-out, kateqoriya = *əmək-aylıq*, hədəf = **bağ-səviyyə** (kvartal-hədəfli deyil) → [[srs/04-finance-maya]] §6.
- Siyahıda `recurring` nişanı; maya-hopma **HƏLL (Q12, owner 2026-07-04):** bağın bütün sortlarına çəki-payı → [[srs/04-finance-maya]] §2.
- Gündəlik iş əməyi bu ekranda YARADILMIR — Sahə işləri tamamlamasından gəlir (8.6); "veriləcək→verildi" təsdiqi №9 Kassa ekranındadır (§9.6).

### 8.6 Sistem-mənşəli sətirlər (read-only)
Event-spine `source_module` çipi ilə göstərilir; düzəliş yalnız mənbə modulda:
- Material **sərfi** (Məsrəf-tipli alış/istehlak) → №5 / [[srs/06-materials-inventory]];
- Sahə işi **əmək** sətirləri (verildi/veriləcək) → [[srs/05-field-work]];
- **Disposal/yararsız**: Məsrəf-mənşəli mal → itki sətri (Sərmayə write-off bura girmir) → [[srs/06-materials-inventory]];
- Kassa sayımı adjustment sətirləri Məsrəf DEYİL (mayaya girmir) — №9-da qalır → [[srs/04-finance-maya]] §4.

### 8.7 Aksiyalar və RBAC ([[srs/02-roles-rbac]] sətir 8: Sahib/Mühasib `O Y D L İ` · Menecer `O` · Operator `—` · Baxış `O İ`)
- **Yeni Məsrəf / Aylıq maaş** düyməsi: yalnız Sahib, Mühasib.
- **Düzəliş** = yeni sətir (append-only, köhnə sətir dəyişmir, audit diff) · **Ləğv** məcburi səbəblə, kassa təsirini geri açır (§04 §3–4): yalnız Sahib, Mühasib.
- Menecer: bütün yazma düymələri **render olunmur** (read-only görünüş); Operator: modul nav-da görünmür; Baxış: siyahı + **İxrac**.

### 8.8 Empty-state və mobil
- **Empty-state:** "Bu dövrdə Məsrəf qeydi yoxdur" + (icazəli rola) "İlk xərci əlavə et" CTA; filtr aktivdirsə "Filtri sıfırla".
- **Mobil (≤480px, əvvəl qurulur):** kateqoriya qrupları akkordeon; sətir cədvəli **kart-listə** çevrilir (üst sətir: kateqoriya+məbləğ; alt sətir: party·tarix·status nişanı); "Yeni" düyməsi sticky, bütün tap-hədəflər ≥44px; forma tam-ekran, tək sütun; horizontal overflow yoxdur.

### ⏳ Bu ekranda açıq (§00 registri)
- ~~Q12~~ — **HƏLL (2026-07-04):** bağ-səviyyə Məsrəf bağın bütün sortlarına çəki-payı ilə ([[srs/04-finance-maya]] §2).
- **Q9** — terminology config statik mətnlərə də şamil olsun?
- Ortaq-xərc avto-bölgüsü + org xərclərinin bağlara allokasiyası (hər ikisi deferred, §00).

## 9. Kassa & Balanslar

> **Pul-həqiqət ekranı** — [[concepts/Cash Position]] "kağızda mənfəət var, pul hanı?" sualının detal səviyyəsi. Dərin biznes qaydaları (event-spine, hard-cap, FIFO, aging formulaları) **burada təkrarlanmır** → [[srs/04-finance-maya]] §3–§5. Prototip bazası: [[modules/Cash and Balances]].

### 9.1 Ekran strukturu
- **Yuxarı: Hesab kartları zolağı.** Hesab modeli [[srs/04-finance-maya]] §4-də KİLİDLİdir — **yalnız iki hesab tipi var: tək org bank hesabı + per-bağ nağd kassa**; kartlar:
  1. **Org bank hesabı** (tək, org-səviyyə) — Köçürmə metodlu bütün IN/OUT bura düşür;
  2. **Per-bağ nağd kassa** (hər bağa 1 kart) — Nağd metodlu hərəkətlər.
  - Zolağın başında **"Əldə olan pul" cəm kartı = org bank + Σ per-bağ nağd** (yalnız bu iki hesab tipi cəmlənir — ikiqat sayma yoxdur; dashboard §1.2 rəqəmi və nağd/bank breakdown-u ilə eyni mənbə).
  - **"Org/Mərkəz" xərc kartı — hesab DEYİL:** 3-cü **cost-object** üzrə read-only xərc görünüşü (balans daşımır, "Əldə olan pul" cəminə girmir); kartda qeyd: *mayaya girmir, ümumi mənfəətdən ayrıca çıxılır* → [[srs/04-finance-maya]] §4. Org xərcləri ödəniş metoduna görə mövcud hesablardan çıxır (Köçürmə → bank). ⏳ **YENİ açıq sual (registrə):** Org/Mərkəz xərcinin **Nağd** ödənişi hansı nağd kassadan çıxır — §04 §4 modelində org nağd hesabı yoxdur; owner qərarı lazımdır.
  - Hər hesab kartında: balans (derived, saxlanmır), **son kassa sayımı tarixi**, mini-aksiyalar.
- **Aşağı: 4 tab** — **Balanslar** (müştəri/təchizatçı) · **Bağlararası** (alacaq/verəcək) · **Sahibkar hesabı** · **Əmək təsdiqi** (queue).

### 9.2 Balanslar tabı (default)
- Cədvəl (mobil: kart-list): party · tip (müştəri/təchizatçı) · son ödəniş · **aging bucket** (0-30/31-60/61-90/90+) · balans. Prototipdəki "borc yaşı" bar-ları saxlanılır ([[modules/Cash and Balances]]).
- Sətir-əsaslı balans, aged receivable **və** aged payable (simmetrik) → [[srs/04-finance-maya]] §5.
- **Cross-bağ borc:** eyni müştəri iki bağa borcludursa kartında **iki ayrı bağ-xətti** (FIFO bağ-scoped olduğu üçün birləşdirilmir).
- **Alınmış beh** party sətrində **öhdəlik** kimi ayrıca göstərilir (mal borcu; gəlir deyil) → [[srs/04-finance-maya]] §5.
- Sətir aksiyaları: **"Ödəniş al"** (müştəri), **"Ödəniş ver"** (təchizatçı), **"Beh/avans"** (hər ikisi), **Tarixçə** (ödəniş history drawer).
- Filtrlər: party tipi · bağ · aging bucket · tarix aralığı · axtarış. Empty-state: *"Açıq balans yoxdur — bütün hesablaşmalar bağlıdır"* + son bağlanan 5 settlement linki.

### 9.3 Formalar (hamısı event-spine-a yazır → [[srs/04-finance-maya]] §3)
- **Ödəniş al (müştəri):** party (pre-fill) · **borc bağı (məcburi)** — FIFO bağ-scoped olduğundan hansı bağın nisyə sətirlərinin bağlanacağı hər halda seçilir: **Nağd**-da avtomatik = seçilmiş bağ kassasının bağı, **Köçürmə**-də (pul org bank hesabına düşür) açıq bağ-seçimi məcburidir ([[srs/04-finance-maya]] §5 uyğunluğu) · məbləğ · metod (Nağd→bağ kassası / Köçürmə→bank; hesab avtomatik route) · tarix · qeyd. Altında **FIFO preview:** seçilmiş **borc bağının** nisyə sətirləri hansı ardıcıllıqla bağlanacaq. Qismən ödəniş dəstəklənir.
- **Ödəniş ver (təchizatçı):** simmetrik (borc bağı seçimi daxil); **hesab-səviyyə hard-cap** — seçilmiş hesabın balansından artıq məxaric bloklanır (bank balansı nağd məxarici xilas etmir); məxaric **məcburi səbəb**. Bir təchizatçı + iki bağ borcu = **iki ayrı settlement** (forma bunu preview-da xəbərdar edir).
- **Beh/avans:** istiqamət (aldıq/verdik) · party · məbləğ · metod/hesab · bağlanacaq partiya (opsional). Formada aydın etiket: *"Gəlir/xərc deyil"*; sonrakı shipment/alış partiya-offset ilə bağlanır.
- **Bağlararası köçürmə:** mənbə kassa → təyinat kassa · məbləğ · səbəb; **Alacaq/Verəcək** cütü yaradır (anbar/material hərəkəti YOX — material transferi MVP-də bağlıdır, LOCK → [[srs/06-materials-inventory]] §12). Çatışmazlıq ssenarisi üçün formada ipucu: *"köçür-sonra-öde"*.
- **Kassa sayımı:** hesab kartından; fiziki məbləğ daxil edilir → sistem derived balansla fərqi göstərir → fərq **adjustment event** (məcburi səbəb) → kartda "son sayım" yenilənir. **Rol dəsti: Sahib/Mühasib** (§02 matris sətir 9; fiziki sayımı sahədə Menecer apara bilər, QEYDİ maliyyə rolu yazır). Detal qayda → [[srs/04-finance-maya]] §4.
- **Sahibkar mədaxili / çıxışı:** məbləğ · hesab · tarix · qeyd; formada etiket: mədaxil = *equity IN, gəlir deyil*; çıxış = *dividend, xərc deyil*.
- Bütün formalar **retro hard-cap** və **"köhnə qeyd" (opening-balance)** flag qaydalarına tabedir → [[srs/04-finance-maya]] §3.

### 9.4 Bağlararası tabı
- İki siyahı/toggle: **Alacaq** · **Verəcək**; sətir: qarşı bağ · məbləğ · tarix · səbəb · status (açıq/bağlı). Aksiya: **"Bağla"** (əks-köçürmə ilə netləşdirmə). Empty-state: *"Bağlararası borc yoxdur"*.

### 9.5 Sahibkar hesabı tabı
- Netləşmiş görünüş: Σ mədaxil − Σ çıxış = **net sahibkar mövqeyi**; xronoloji siyahı (tarix, istiqamət, məbləğ, hesab). Read-only cədvəl + yuxarıda 3 rəqəm (qoyub/götürüb/net) → [[srs/04-finance-maya]] §6.

### 9.6 Əmək təsdiqi tabı (queue) — kanonik yer
- Sahə işi tamamlamalarından gələn **"veriləcək"** əmək sətirlərinin siyahısı: işçi · iş · bağ · məbləğ · tarix. Aksiya: **"Verildi et"** = kassa çıxışı (hesab seçimi Nağd/Köçürmə route ilə, hard-cap yoxlanır) — event statusu qaralama→təsdiqlənmiş. Toplu seçim (checkbox) + tək-tək təsdiq. Yaranma tərəfi → [[srs/05-field-work]]; qayda → [[srs/04-finance-maya]] §6.
- Bu tab queue-nun **yeganə kanonik yeridir** (№4 §4.5 və №8 §8.5 bura istinad edir; №4-də yalnız filtr-chip shortcut var, dublikat queue yox).
- Empty-state: *"Təsdiq gözləyən əmək ödənişi yoxdur"*.

### 9.7 RBAC (→ [[srs/02-roles-rbac]] sətir 9)
- **Sahib:** tam (O Y D L İ) — bütün formalar və queue.
- **Mühasib:** O Y D L İ — **bütün formalar və queue, istisnasız** (kassa sayımı daxil). *(LINT həlli 2026-07-04: §04 §4-ün əvvəlki "Menecer/Sahib" yazılışı §02 matrisinə uyğunlaşdırıldı — matris üstün mənbədir.)*
- **Menecer:** modul **yalnız oxu** (§02 sətir 9: O); **tək istisna** = **əmək "verildi" təsdiqi** (owner qərarı 2026-07-04: Menecer/Sahib/Mühasib — [[srs/04-finance-maya]] §6). Kassa sayımı Menecerdə YOXDUR (maliyyə=oxu, §02 təsdiq 1).
- **Operator:** modul **tam gizli** (naviqasiyada görünmür, — sətri).
- **Baxış:** oxu + İxrac; heç bir aksiya düyməsi göstərilmir.
- Ləğv (L) event-i void edir, derived balans avto-geri açılır → [[srs/04-finance-maya]] §4.
- ~~LINT ziddiyyəti~~ **HƏLL OLUNDU (2026-07-04):** Bağlararası köçürmə = **Sahib/Mühasib** (§02 matris); [[srs/06-materials-inventory]] §14 uyğunlaşdırıldı.

### 9.8 Mobil (≤480px)
- Hesab kartları zolağı **üfüqi snap-scroll** ("Əldə olan pul" cəm kartı birinci, sticky); balanslar cədvəli **kart-list**ə çevrilir (party + balans + aging chip); tarixçə/FIFO preview **bottom-sheet** drawer; bütün aksiya düymələri ≥44px; tablar üfüqi scroll-lu seqment.

### 9.9 Konfiqurasiya & scope
- "Bağ" etiketi terminology lüğətindən gəlir (hardcode yox) → [[srs/01-domain-model]]; pai-etiketli sahələrdə lease maliyyə sahələri gizli qaydası bu modulun party görünüşlərinə də şamildir → [[srs/07-tenure]].
- Soyuducu/çeşidləmə hesabları YOX (scope-dan kənar).

### ⏳ Açıq (registr → [[srs/00-index]])
- ⏳ **Q7:** bad-debt/write-off siyasəti — 90+ bucket-dən sonrakı aksiya (bu ekranda "silinmə" düyməsi olacaqmı) açıqdır.
- ⏳ **Q10:** multi-user concurrency — eyni balans üzrə paralel "ödəniş al" davranışı §10-da həll olunacaq.
- **Q12 HƏLL (2026-07-04):** stocktake/waste fərqi bağın bütün sortlarına çəki-payı ilə hopur — adjustment kateqoriya hesabatı buna uyğun ([[srs/04-finance-maya]] §2).
- ~~YENİ maddələr~~ **HƏLL OLUNDU (2026-07-04):** Org Nağd marşrutu → bağ nağd kassasından, cost-object=Org ([[srs/04-finance-maya]] §4) · kassa sayımı = Sahib/Mühasib · köçürmə = Sahib/Mühasib (9.7).

## 10. Reyestr

> Master-data modulu (tab-lı). Mənbə: prototip `wiki/modules/Registry.md`, `wiki/concepts/Terminology Config.md`; RBAC [[srs/02-roles-rbac]] sətir 10; tenure [[srs/07-tenure]] §3; material kataloqu [[srs/06-materials-inventory]]; maliyyə dərinliyi → [[srs/04-finance-maya]].

### 10.1 Layout & tablar
- **Ekran = tab-lı siyahı**: hər tab = bir master-data siyahısı + "＋ Yeni" aksiyası (rol icazəlidirsə) + detail/edit forması.
- **Tab dəsti (prototip + §07 əlavəsi):** `Müştərilər · Təchizatçılar · Torpaq sahibləri (YENİ) · Kateqoriyalar` (maliyyə tabları) + `Məhsullar · Sortlar · Vahidlər · Materiallar · İşçi kateqoriyaları · Göllər` (əməliyyat tabları) + `Tənzimləmələr` (konfiqurasiya).
- **📱 Mobil (≤480px):** tab bar → üfüqi sürüşən chip-lər; hər tab cədvəli → **kart-list** (sətir=kart, tap ≥44px); detail/form tam-ekran sheet. Desktop-da cədvəl + sağ detail panel.
- **Empty-state (hər tab):** izah mətni + rol icazəlidirsə "＋ Yeni" düyməsi; icazəsiz rola düymə **göstərilmir**.
- **Universal:** heç nə silinmir ([[srs/01-domain-model]] §4) — istifadə olunan qeyd yalnız **arxivə** keçir (istinadlar qorunur); hər dəyişiklik audit-ə.

### 10.2 Kontragent tabları (Müştərilər / Təchizatçılar / Torpaq sahibləri)
- Üçü də **eyni party registry** üzərindədir (event-spine `party(type+id)`, [[srs/04-finance-maya]] §3). §07 §3-ün açıq UI qərarı burada bağlanır: **ayrıca "Torpaq sahibləri" tabı** (prototipin Müştəri/Təchizatçı ayrımı ilə simmetrik), mexanizm təchizatçı ilə eynidir.
- **Siyahı sütunları:** ad · əlaqə · **balans xülasəsi** (alacaq/verəcək + açıq **avans/beh** qalığı — [[srs/04-finance-maya]] §5). Müştəri kartında alınmış beh **öhdəlik** kimi işarələnir; təchizatçı kartında **aged payable** xülasəsi + **"Ödəniş ver"** aksiyası (FIFO bağlama, per-kassa settlement — dərin qayda [[srs/04-finance-maya]] §5; düymə yalnız Kassa-yazma icazəli rollara: Sahib/Mühasib).
- **Torpaq sahibi kartı:** bağlı kvartallar siyahısı (tenure/Müqavilə№/bitmə, [[srs/07-tenure]] §2) + icarə verəcəyi/avansı. Bir kvartal = bir owner FK (KİLİDLİ, §07 §3). Fiz/hüquqi ayrım, sənəd/skan → ⏳ (§00 Q23).
- ⏳ **#24 (genişlənmiş əhatə, owner qərarına qədər):** Torpaq sahibi kartındakı icarə verəcəyi/avans (leaseFee-ekvivalent maliyyə datası) və ümumiyyətlə kontragent **balans sütunlarının Operator-dan maskalanması** açıqdır — Kassa modulu (№9) Operator-dan tam gizli ikən eyni balansların Reyestr yolu ilə görünməsi masking prinsipini (§02 qeyd \*, Dashboard) pozur. **Owner-a təklif:** #24-ün əhatəsi "lease sahələri + Reyestr party balansları" kimi genişləndirilsin; qərara qədər Operator görünüşündə balans xülasəsi sütunu server-side göndərilməməlidir.
- **Forma:** ad (məcburi) + əlaqə sahələri; sərbəst mətn owner QADAĞAN — kvartal formu bu registrdən seçir (§07 §3).

### 10.3 Kateqoriyalar (maliyyə tabı)
- Gəlir/Məsrəf/Sərmayə kateqoriya siyahısı; hər sətirdə opsional `external_account_code` ([[srs/04-finance-maya]] §3).
- **Sistem-qorunan dəyərlər** (arxiv/rename edilmir): "İcarə haqqı" ([[srs/07-tenure]] §4), aylıq maaş üçün recurring Məsrəf kateqoriyası ([[srs/04-finance-maya]]), sayım-fərqi (adjustment) və disposal/itki kateqoriyaları. "Köhnə qeyd" **kateqoriya deyil**, sətir klassıdır (opening-balance) — bu tabda görünmür.

### 10.4 Əməliyyat tabları
- **Məhsullar & Sortlar:** per-məhsul kurasiya olunmuş sort siyahısı; əkmə formundakı **"Digər sort…"** free-text yeni sort kimi bu registrə düşür (prototip `Plantings and Seasons.md`). Sort atributları (yetişmə, saxlama) **dəyər aralığı ⏳ (§00 Q3)**; lifespan defaults: Alma 25 / Üzüm 30 / Şaftalı 18 — Armud, Nar ⏳ (§00 Q3).
- **Vahidlər:** ölçü vahidi siyahısı; alış-vahidi ≠ sərf baza-vahidi konversiyası ⏳ (§00 Q16) — MVP tək-vahid.
- **Materiallar:** [[srs/06-materials-inventory]] intake formasını qidalandıran kataloq. Sahələr: ad · **tip** (`Durable/Sərmayə` vs `İstehlak/Məsrəf` — alışın default `buy.type`-ını təyin edir, §06 §7) · baza vahid. Lot/expiry ⏳ (Q17), min-stok ⏳ (Q18).
- **İşçi kateqoriyaları:** işçi-mənbə kateqoriyaları (Həmyəlidən, Qonaqkənddən, Daimi briqada, Alətli işçi…) — Sahə işləri crew-select bunlardan **yalnız seçir**, free text yox ([[srs/05-field-work]]); gündəlik dərəcə burada saxlanmır, crew sətrində yazılır.
- **Göllər:** su mənbələri siyahısı (kvartal `waterSrc` seçimi, [[srs/07-tenure]] §2 / prototip Water Management) — göl CRUD-unun yeganə yeri (№2 §2.6 read-only proyeksiyadır).

### 10.5 Tənzimləmələr (konfiqurasiya — hardcode YOX)
- **Terminologiya:** Level 2 = *Kvartal/Parsel*, Level 3 = *Seksiya/Blok* — segmented toggle, bütün app-da (ağac, breadcrumb, detail) canlı dəyişir (`Terminology Config.md`); statik mətnlərə şamil olunması ⏳ (§00 Q9).
- **Torpaq parametrləri:** kvartal başlanğıc nöqtəsi (kənd/meşə/çay tərəfi) · seksiya uzunluğu · cərgə arası məsafə.
- **AKEA parametri:** parsinka addımı **10 m** — redaktə olunan dəyər; AKEA hesabat formatı ⏳ (§00 Q4).
- **Trellis-norma defaults** (kvartal wizard step-4 mənbəyi, [[srs/06-materials-inventory]] §10): `10 m → 1 parsinka + 2 anker + 2 gripler; məftil = cərgə_sayı(2→7) × uzunluq; tros; şlanq = uzunluq` — hər norma sətri **toggle + qty redaktə olunan**; məftil 2→7 artım cədvəli ⏳ (§00 Q14).

### 10.6 RBAC ([[srs/02-roles-rbac]] sətir 10 + qeyd)
| Rol | Maliyyə tabları (Müştəri/Təchizatçı/Torpaq sahibi\*/Kateqoriya) | Əməliyyat tabları | Tənzimləmələr |
|---|---|---|---|
| Sahib | O Y D L İ | O Y D L İ | D |
| Mühasib | **O Y D** | O | — (O) |
| Menecer | **O Y D** | **O Y D** | D |
| Operator | O (yalnız görür, düymə yox; balans sütunları → ⏳ #24, §10.2) | O | O |
| Baxış | O İ | O İ | O |

\* Torpaq sahibləri §02-də adbaad yoxdur — §07 §3 tab-seçimini açıq şəkildə §03-ə həvalə edib ("təchizatçı ilə eyni mexanizm"); Mühasibin bu tabda Y D-si §02 Mühasib-Reyestr qeydinin (Müştərilər/Təchizatçılar/Kateqoriyalar) təbii genişlənməsidir. ⏳ §02 qeydinə "Torpaq sahibləri" tabı rəsmən əlavə olunmalıdır (sinxronizasiya, owner təsdiqi ilə).
**Menecer bütün tablarda O Y D** — §02 matris sətri 10-a uyğun (matris Menecerə Reyestrdə qeyd-şərtsiz O Y D verir; "Menecer maliyyə = yalnız oxu" təsdiqi maliyyə MODULLARINA (6–9) aiddir, kontragent master-datasına yox). Maliyyə TRANZAKSİYA aksiyaları isə Menecerdə yenə yoxdur: "Ödəniş ver" düyməsi Kassa icazələri ilə maskalanır (§10.2 — yalnız Sahib/Mühasib). Tənzimləmələr redaktəsi audit-ə field-diff ilə yazılır.

### 10.7 ⏳ Bu ekranda açıq (§00 registri ilə)
Q3 (sort atributları aralığı + Armud/Nar lifespan) · Q4 (AKEA hesabat sahələri) · Q9 (terminology statik mətnlər) · Q14 (məftil artım cədvəli) · Q16 (vahid konversiyası) · Q17 (lot/expiry) · Q18 (min-stok) · Q23 (fiz/hüquqi + sənəd əlavələri) · #24 genişlənmiş əhatə (Operator party-balans maskalanması, §10.2) · §02 qeydinə "Torpaq sahibləri" tabının əlavəsi (sync).

## 11. İstifadəçilər & Rollar

> **Giriş:** yalnız **Sahib** (§02 matris, sətir 11: `O Y D L İ / — / — / — / —`). Digər rollar üçün nav elementi **render olunmur**; birbaşa URL → 403 + audit qeydi ([[srs/02-roles-rbac]]).

### 11.1 İstifadəçi siyahısı (əsas ekran)
- **Mobil (≤480px, əvvəl):** kart-list — hər kart: ad, rol nişanı (badge), bağ-əhatəsi xülasəsi ("Bütün bağlar" / "2 bağ"), status nöqtəsi (aktiv/deaktiv/kilidli). Tap ≥44px, kart → detal. *(Prototip wiki: users table → mobil kart-list, CLAUDE.md mobile-first qaydası.)*
- **Desktop:** cədvəl — Ad · Rol · Bağ əhatəsi · Status · Son giriş · Aksiyalar.
- **Filtr:** rol (5), status (aktiv/deaktiv/kilidli), bağ-scope. **Axtarış:** ad/e-poçt.
- **Empty-state:** "Hələ komanda üzvü yoxdur" + [+ İstifadəçi dəvət et] CTA (yalnız Sahib onsuz da buradadır).
- **Kilidli** status = failed-login lockout aktivdir; sətirdə geri-sayım ("15 dəq kilid, 5 uğursuz cəhd" — §02 ✅) + Sahib üçün [Kilidi aç] aksiyası.

### 11.2 İstifadəçi yarat / dəvət (forma)
- Sahələr: Ad · E-poçt · **Rol** (5-dən biri — Sahib/Mühasib/Menecer/Operator/Baxış, təyinatlar §02 cədvəlindən tooltip ilə) · **Bağ əhatəsi**.
- **Bağ əhatəsi seçimi:** "Bütün bağlar" toggle **və ya** multi-select bağ siyahısı — siyahı konfiqurasiya lüğətindən gəlir, hardcode yox ([[srs/02-roles-rbac]] scope oxu; server-side enforce, UI yalnız təyinat).
- **Dəvət axını:** e-poçt ilə dəvət linki; ilk girişdə parol təyini (min 8 simvol, ≥1 hərf + ≥1 rəqəm — §02). ⏳ Dəvət linkinin etibarlılıq müddəti / təkrar-göndərmə intervalı — §00 açıq sual **#2** (təhlükəsizlik dəyərləri) daxilində.
- Validasiya: e-poçt unikaldır (org daxilində); rol seçilmədən submit deaktiv.

### 11.3 İstifadəçi detalı / redaktə
- Rol dəyişmə + scope dəyişmə (dərhal qüvvəyə minir; aktiv sessiyaya təsiri — ⏳ §00 **#2**).
- **Parol reset:** [Reset linki göndər] (e-poçt axını — prototipdə mövcuddur, §02). Sahib parolu görə/təyin edə **bilməz** — yalnız link.
- **Deaktiv et / Aktiv et:** deaktiv user login edə bilmir; tarixi qeydləri (actor kimi) dəyişməz qalır → [[srs/02-roles-rbac]] audit prinsipi. Silmə YOX (yalnız deaktiv) — audit bütövlüyü.
- **Sahibin özünü deaktiv/rol-endirmə etməsi bloklanır** (son Sahib qorunması).

### 11.4 İcazə matrisi görünüşü (read-only arayış)
- §02 matrisinin (12 modul × 5 rol, O/Y/D/L/İ legend) oxu-görünüşü — mənbə [[srs/02-roles-rbac]], burada redaktə YOX (matris sabitdir, per-user custom icazə MVP-də yoxdur).
- Matris qeyd-ulduzları da göstərilir — o cümlədən **Operator əmək "veriləcək"→"verildi" çevirməsinin Menecer/Sahib/Mühasib təsdiqi** olması (2026-07-04 qərarı, §02 qeyd \*\*) və Operator dashboard-da maliyyə maskalanması.
- **Mobil qeydi:** matris cədvəli telefonda horizontal-scroll wrapper içində (sütun başlıqları sticky); body-də üfüqi daşma qadağandır.

### 11.5 Təhlükəsizlik siyasəti paneli
- Göstərilir (redaktə yox, MVP-də sistem-sabit): **lockout 5 cəhd / 15 dəq** ✅ (§02 təsdiq), parol qaydası, session siyasəti (JWT ~60 dəq + refresh, idle ~8 saat).
- ⏳ Session/refresh dəqiq dəyərləri hələ "təklif — təsdiq gözləyir" statusundadır — §00 açıq sual **#2**; UI dəyərləri konfiqurasiyadan oxumalıdır, hardcode yox.

### 11.6 RBAC uyğunluq qeydləri
- Bütün aksiyalar (yarat/düzəliş/deaktiv/reset/kilid-aç) yalnız Sahib sessiyasında render olunur; server-side ikinci yoxlama məcburidir (prototipdəki fake client-side auth real sistemdə keçərsizdir — §02 başlıq qeydi).
- Rol = NƏYİ, scope = HANSI bağı — bu ekran hər ikisinin yeganə təyin yeridir; enforce qatı → [[decisions/0008-multi-tenancy-org-scoping]].
- Hər dəyişiklik (rol/scope/status) Audit jurnalına yazılır → №12 Audit modulu / [[srs/02-roles-rbac]] tamper-evidence.

## 12. Audit jurnalı

**Mənbə:** prototip [[modules/Audit Log]] · RBAC sətri 12 [[srs/02-roles-rbac]] · immutability siyasəti [[decisions/0011-build-conventions]]

### 12.1 Təyinat və giriş
- **Append-only oxu ekranı** — sistem yazır, heç bir rol Y/D/L edə bilməz; yeganə aksiya **İxrac** ([[srs/02-roles-rbac]] Qeyd 1).
- **RBAC (§02, sətir 12):** Sahib / Mühasib / Menecer / Baxış = **O İ**; **Operator = — (girişsiz)** — naviqasiyada menyu bəndi Operatora ümumiyyətlə göstərilmir, düymə gizlədilir (icazəsiz rola aksiya render olunmur).
- Aktor yazısı **yalnız sessiyadan (JWT)** gəlir — heç bir formada aktor sahəsi yoxdur, üstündən yazıla bilməz ([[srs/02-roles-rbac]] Təhlükəsizlik siyasəti).

### 12.2 Layout & sütunlar
- Desktop: cədvəl — **Nə vaxt · Kim (rol nişanı ilə) · Modul · Əməliyyat · Köhnə → Yeni** (prototip sütun sırası saxlanılır, "Nə vaxt" birinciyə çəkilir — jurnal xronolojidir, ən yenisi üstdə).
- **Field-level diff:** "Köhnə → Yeni" hücrəsi sahə-sahə göstərilir (prototip nümunə: `cərgə 45 → 40 · seksiya 2 → 3`); yaradılmada `— → <dəyər>`; ləğvdə status keçidi + **məcburi səbəb** mətni ([[srs/04-finance-maya]] audit sahələri: actor/old/new/reason).
- Diff dəyərlərində struktur adları **konfiqurasiya lüğətindən** render olunur (Kvartal/Parsel, Seksiya/Blok) — etiket hardcode edilmir.
- Sətrə tap → **detal panel** (mobile: bottom-sheet): tam diff, source_module + source_entity_id linki → aidiyyatlı obyektin öz **Tarixçə** blokuna keçid (prototipdə eyni hadisələr kvartalın Tarixçə blokunda da görünür).

### 12.3 Filtrlər
- **Modul** (multi-select — §02 matrisindəki 12 modul lüğəti), **Aktor** (istifadəçi siyahısı), **Tarix aralığı** (preset: bugün/7 gün/ay + custom), **Əməliyyat tipi**.
- Əməliyyat tipi lüğəti (genişlənəbilən, hardcode enum yox): yaradıldı · düzəliş · təsdiq · ləğv/void · rol-dəyişmə (prototip) **+ yeni qərarlardan (2026-07-04) audit-yazan hadisələr:** əmək "veriləcək→verildi" təsdiqi (Menecer/Sahib/Mühasib, [[srs/02-roles-rbac]] Qeyd \*\*) · kassa sayımı adjustment (fiziki vs derived fərq, [[srs/04-finance-maya]]) · aylıq anbar stocktake fərqi ([[srs/06-materials-inventory]]) · disposal/write-off hadisəsi · təchizatçı FIFO ödəniş bölüşdürməsi · beh/avans partiya-offset · sahibkar mədaxili (equity IN) · "köhnə qeyd" (opening-balance) işarələməsi.
- Scope filtri avtomatik: istifadəçi yalnız öz bağ-scope-undakı qeydləri görür ([[srs/02-roles-rbac]] Scope; [[decisions/0008-multi-tenancy-org-scoping]]); **org-kassa** hadisələri yalnız "Bütün bağlar" scope-lu istifadəçilərə görünür.

### 12.4 Aksiyalar & empty-state
- **İxrac** (primary, yeganə): cari filtr nəticəsi CSV/XLSX — O İ olan 4 rol üçün.
- Empty-state: "Bu filtrlə qeyd tapılmadı" + "Filtri sıfırla" düyməsi; jurnal tamamilə boş ola bilməz (seed hadisələr sistem quraşdırmasından yaranır).
- Retro hard-cap və qeydiyyatsız-daşıma (LOCK) kimi **bloklanmış cəhdlər** də jurnal yazır (rədd səbəbi ilə) — ⏳ dəqiq siyahı §08-də (§00 registr: sual 2, tamper-evident audit §02/§08).

### 12.5 Tamper-evidence (§02 siyasəti — icra §08)
- Append-only + **DB-trigger immutability** ([[decisions/0011-build-conventions]]): UPDATE/DELETE DB səviyyəsində bloklanır; düzəliş = həmişə yeni sətir ([[srs/01-domain-model]] "heç nə silinmir").
- ⏳ Hash-chain / imza kimi əlavə tamper-evidence mexanizminin dəyəri §00 registrində açıqdır (sual 2) — burada həll edilmir.

### 12.6 Mobil (≤480px)
- Cədvəl → **kart-list**: hər kart = "Kim · Modul" başlıq sətri, altında əməliyyat nişanı + qısaldılmış diff (1 sətir, "…daha çox" → bottom-sheet), sağ küncdə nisbi vaxt; kart tap hədəfi ≥44px, filtrlər üfüqi chip-scroll-da, İxrac sticky footer-də (prototip CLAUDE.md mobile-first qaydaları).

## ⏳ Bu bölmədə açıq (registrdə → [[srs/00-index]])

**Mövcud registr maddələri (modul-daxili ⏳-ların icmalı):**
- **#2 Təhlükəsizlik dəyərləri** — session/refresh dəqiq dəyərlər, dəvət-link müddəti, rol-dəyişmənin aktiv sessiyaya təsiri, bloklanmış-cəhd jurnal siyahısı, hash-chain tamper-evidence (№11 §11.2–11.5, №12 §12.4–12.5).
- **Q3** — Armud/Nar lifespan defaults + sort atribut aralıqları (№3 §3.3, №10 §10.4).
- **Q4** — AKEA hesabat formatı (№10 §10.5).
- **Q5** — itki qranulyarlığı: əkmə vs cərgə/seksiya (№3 §3.4).
- **Q6** — rollup dəqiqliyi: geometrik vs qeydə-alınmış say (№2 §2.2).
- **Q7** — bad-debt/write-off siyasəti və UI yeri (№6 ⏳, №9 §9.7-⏳).
- **Q9** — Dashboard "Bağ sahəsi" KPI (№1 §1.2) · kvartal insert-between/renumber (№2 §2.5) · terminology config statik mətnlərə şamil (№2, №8, №10).
- **Q10** — offline sənəd № ardıcıllığı (№4 §4.8) · multi-user concurrency (№9).
- ~~Q12~~ — **HƏLL (2026-07-04):** bağ-səviyyə Məsrəf → bağın bütün sortlarına çəki-payı (№5, №8, №9 yerində yenilənib).
- ~~№13~~ — **HƏLL (2026-07-04):** ayrıca "Sərmayə itkisi" sətri (№7 §7.4 yenilənib).
- **Q14** — məftil 2→7 artım cədvəli (№10 §10.5).
- **№16 / Q17 / №18 / №19** — vahid konversiyası · lot/expiry (FEFO) · min-stok xəbərdarlığı · təmir-reversal (№5, №10 §10.4).
- **Q23** — torpaq sahibi fiz/hüquqi ayrım + sənəd/skan (№10 §10.2).
- **#24** — Operator üçün lease maliyyə sahələrinin maskalanması (№2 §2.8).
- **IAS 41 establishment-labour** (§04 registri) — bağ-qurulması əməyinin kapitallaşması (№7 §7.5).
- **Ortaq-xərc avto-bölgüsü + org xərclərinin bağlara allokasiyası** (deferred, §04 ⏳) (№8).

**YENİ — bu birləşdirmədə üzə çıxdı; 2026-07-04 LINT rekonsiliasiyasında bağlandı/registrə düşdü:**
1. ~~Bağlararası köçürmə rol ziddiyyəti~~ — **HƏLL:** §02 matris üstün → **Sahib/Mühasib**; §06 §14 uyğunlaşdırıldı.
2. ~~Kassa sayımı rol ziddiyyəti~~ — **HƏLL:** **Sahib/Mühasib** (Menecer maliyyə=oxu); §04 §4 düzəldildi, §02-yə istisna LAZIM DEYİL (matris olduğu kimi qalır).
3. **#24 əhatəsi genişləndirildi** (registrdə): lease sahələri + Reyestr party balans sütunları — Operator masking bütövlüyü (№10 §10.2).
4. ~~Org Nağd marşrutu~~ — **HƏLL (Q1+Q2 owner cavablarından derivasiya):** org nağd qutusu yoxdur; Nağd org-xərc bağ nağd kassasından çıxır, **cost-object=Org** (bağın mənfəətinə düşmür) → [[srs/04-finance-maya]] §4.
5. **İxrac format spesifikasiyası → registr #26:** §09 (Non-functional) altında yazılacaq (№1 §1.6, №12 §12.4).
