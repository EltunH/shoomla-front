---
type: plan
updated: 2026-07-07
tags: [plan, ui, meta]
---
# PLAN B — detallı icra planı (UI restrukturizasiyası)

> **Status:** SAHİBLƏ RAZILAŞDIRILIB — **2026-07-07 gecə TAM İCRA OLUNDU** (B1–B10 hamısı ☑, [[log]] 2 dəstə qeydi;
> [[Backlog]] Plan B bloku). Sənəd tarixi arayiş kimi qalır. Bu sənəd aləti olmayan icraçı üçün yazılıb —
> hər bənddə ünvanlar kodun funksiya/const adları ilədir (`agri FMS.dc.html`). Sətir nömrəsi YOX —
> fayl dəyişkəndir, adla axtar.
> **Sərt tələblər (sahib):** məntiq xətası YOX · uydurma YOX (real praktika) · pis UI YOX ·
> istifadəçi-dost · **hər şey MOBİLDƏ əlçatan və rahat** (M bayrağı + agri-2col bazası mobildə 1 sütuna enir).
> **Toxunulmazlar:** bütün drawer-lər (xüsusən «Yeni əkmə») dəyişmir; R-01…R-29 qaydaları pozulmur;
> demo/base seed-lər silinmir.

## İcra sırası (risk artımı ilə)
B3 → B10 → B6 → B5 → B1 → B8 → B4 → B7 → B9 → B2

---
### B3 — Sahə işləri: 3 info kartı silinir ✅sadə
**Nə:** «Günəmuzd (gündəlik) / Aylıq maaşlı / Alətli işçi» üç kartlıq cərgə (template: `workerTypes`
sc-for bloku, Sahə işləri view başında) tam çıxarılır; `workerTypes` exposure + logic massivi ölü qalırsa silinir.
**Qəbul:** jurnal səhifə başına qalxır; mobildə dəyişiklik avto.

### B10 — «Göz» (view) ikonu
**Nə:** detalı olan sətirlərdə açıq baxış düyməsi. Yerlər: Sahə işləri jurnalı (`fieldWorkRows` → `w.open`),
Məsrəf sətirləri (`r.openDetail`), Sərmayə sətirləri (openDetail YOXDUR — fin detail `finDetail:{key}` ilə
əlavə et), Audit sətirləri (B9 modalına), Texnika kartı (kart özü), Balanslar sətri (tərəf üzrə detal — yoxdursa yaratma).
**Dizayn:** nümunə şəkildəki kimi kvadrat ikon-düymə; mövcud dilə uyğun: 26×26, `border:1px solid #bfdbfe;
background:#eff6ff`, lucide `eye`, mavi #2563eb. Sətrə-klik QALIR (ikon discoverability üçündür).
**Qəbul:** hər detallı cədvəldə göz görünür; klik = mövcud detal modalı; mobildə toxunuş hədəfi ≥40px (padding ilə).

### B6 — Ödəniş tarixçəsi tam-en
**Nə:** Kassa & Balanslar: `R.payRow` grid-i (1.5fr 1fr) ləğv olunur — Balanslar cədvəli tam-en,
ALTINDA «Ödəniş tarixçəsi» tam-en ayrıca kart (paymentHistory eyni data). Sağ dar sütun tarixçəsi silinir.
**Mobil:** onsuz da 1fr idi — dəyişməz. **Qəbul:** üfüqi sıxlıq itir, tarixçə sətirləri tam oxunur.

### B5 — Veriləcəklər zolağı: top-N + modal
**Nə:** `xpDebts` (Məsrəf başı) — çipləri məbləğə görə DESC sırala, ilk 5 göstər; qalanlar üçün
«+N tərəf · cəmi X ₼ — hamısına bax» düyməsi → yeni modal `xpAllOpen`: axtarış xanası (tərəf adı),
tam siyahı (tərəf · tip · qalıq · gecikmə çipi · Ödə) — `agri-modal-card` qabığında, sətirlər 44px.
**Logic:** `xpDebts` sort+slice; `xpDebtsMore={n,sum}`; modal state `xpAllOpen` + `xpAllQ` axtarış;
body-lock siyahısına əlavə. **Qəbul:** 50 tərəfdə zolaq 1 sətirdə qalır; modalda axtarışla tap+Ödə işləyir; mobildə çiplər wrap.

### B1 — Dashboard təmizliyi (siyahı TƏSDİQLƏNDİ)
**Çıxarılır/düzəlir:**
1. **Yığım proqress barı** — `harvested = cur.actual` (proqnozdan kopyalama, audit O2): YA `_kvHarv`
   faktlarına bağlanır (maya panelindəki eyni mənbə), fakt yoxdursa «yığım qeydi yoxdur» — YA blok tam çıxır.
   Qərar: fakta bağla (data onsuz da var); sıfırda dürüst boş hal.
2. **Fenologiya təqvimi** (`phenology` startMonths sabit cədvəli) — çıxarılır (təqvim-sabit, region fərqsiz —
   audit «yanlış inam» riski). Yerinə heç nə (F3-də hava-düzəlişli qayıda bilər).
3. **Demo-qarışıq KPI-lar** — «təsdiqlənmiş · 2026» tipli demo maliyyə cəmləri: yalnız canlı ledger
   (`finLedger`/finAct) mənbəli KPI-lar qalır; sırf demo-seed vitrinləri (statik P&L qalıqları varsa) silinir.
**Saxlanılır:** 8-lik maliyyə KPI grid-i (canlı), sahə KPI-ları (canlı), siqnal kartları (sigCards).
**Qəbul:** paneldə hər rəqəmin mənbəyi canlı qeydlərdir; boş data «—»/boş hal ilə.

### B8 — İstifadəçilər & Rollar → Reyestrə köçür (QƏRAR: sahib «a»)
**Nə:** nav-dan `istifadeciler` çıxır; Reyestrə yeni tab «İstifadəçilər» (`registryTabs`-a əlavə):
`users` massivi + rol/scope/status sütunları; rol-icazə matrisi (`rolePerms`) həmin tabda izah kartı kimi.
B7 CRUD qaydası bura da: demo istifadəçilər deaktiv oluna bilər (login map-ə təsir ETMİR — sənədlə),
yeni istifadəçi əlavəsi yalnız görüntü qeydidir (auth backend-dədir — R-21 qeydi görünsün).
**Login statı:** modul sayı 14 → B4+B8-dən sonra **10** («10 modul»).

### B4 — Maliyyə birləşməsi (ən böyük struktur işi)
**Nə:** nav-da Gəlir/Sərmayə/Məsrəf/Kassa&Balanslar əvəzinə TƏK «Maliyyə» (icon `wallet`).
View: `s.view==='maliyye'` + alt-tab state `s.finTab` ∈ {gelir,xerc,sermaye,odenisler} — Reyestr
tab-selector pattern-i (üfüqi çiplər, mobildə overflow-x scroll). Mövcud 4 view template bloku OLDUĞU KİMİ
`vMaliyye && finTab===X` sc-if-lərinə köçür (məzmuna toxunma!).
**Yenilənməli keçidlər (hamısı `set({view:...})` axtar):** gqHits maliyyə hitləri; sigCards go();
Məsrəfdəki «Maya paneli» daxili keçidlər; mxRows `openCost` (view:'xerc'→'maliyye',finTab:'xerc');
agRows yoxdur; header `openCreate`/`drawerFieldMap` view→drawer xəritəsi (view 'maliyye' + finTab-a görə
gelir/xerc/sermaye/odenisler drawer-i); `isExportView`; titleMap/actionMap; Operator/Aqronom nav siyahıları dəyişmir.
**Qəbul:** 4 köhnə səhifənin HƏR funksiyası yeni tabda eyni işləyir (drawer-lər, Ödə, detal, sayım keçidləri);
birbaşa köhnə view state-i qalarsa (localStorage-da yox — view persist olunmur) problem yoxdur; mobildə alt-tablar barmaqla sürüşür.

### B7 — Reyestr tam CRUD + aktiv/deaktiv switch
**Model:** vahid pattern — hər kataloq qeydi `{...,off:true}` bayrağı daşıya bilir. User əlavələri:
edit+delete+switch. Base seed-lər: YALNIZ switch (silinmir — tarixi qeydlər istinad edir); deaktivlər
üçün `userRegOff:{'<tab>|<ad>':1}` xəritəsi persistUser-ə əlavə olunur.
**Tətbiq nöqtələri (seçim mənbələri deaktivləri süzməlidir):** `regCustomers`/`regSuppliers`(+xcPartyOpts),
`regMaterials`(matMaterialOpts), `regWorkers`(workerCatOpts), `taskDefs`(opTaskOpts+taskNeedMat kataloq tabı),
`finCats`(kateqoriya optları), vahidlər, göllər, sortlar (rəng tabı), İşçilər(staff), İstifadəçilər(B8).
Tarixi qeydlərdə ad OLDUĞU KİMİ qalır (süzgəc yalnız YENİ seçimlərə).
**UI:** hər sətirdə: switch (yaşıl=aktiv) · edit (yalnız user qeydləri; catAdd modalının edit rejimi) ·
sil (yalnız user; istinad varsa xəbərdarlıq). «+ Yeni qeyd» düyməsi hər tabda aid catAdd modalını açır (hazırda dekorativdir — düzəlir).
**Qəbul:** deaktiv qeyd heç bir YENİ formada görünmür, köhnə qeydlərdə görünməyə davam edir; audit sətirləri
(«deaktiv edildi/aktivləşdirildi/redaktə/silindi») yazılır; mobildə sətir 44px+.

### B9 — Audit təfsilatı
**Nə:** (1) hər audit sətrinə «göz» → modal: kim · rol · modul · əməliyyat · tarix-saat · TAM diff.
(2) YENİ yazılan audit qeydləri strukturlu diff daşıyır: `diffRows:[{sahə, əvvəl, sonra}]` (persistUser
çağırışlarındakı diff mətnləri mərhələli zənginləşir — İLK növbədə: kvartal redaktəsi, maliyyə ləğvi,
sayım, reyestr dəyişiklikləri, texnika/baxım, ödənişlər). Köhnə qeydlər mövcud mətnlə göstərilir (retro uydurma YOX).
**Qəbul:** modalda diffRows cədvəl kimi; mobildə modal tam-en; auditin «hər xırdalıq» tələbi yeni qeydlərdə ödənilir.

### B2 — Əkmələr & Mövsümlər redizaynı (istiqamət ARAŞDIRMA ilə)
**Real-praktika əsası:** blok/sahə səviyyəli siyahı + sort tərkibi + mövsüm nəticələri müqayisəsi
(Croptracker «best-performing blocks», AgNote «row/plant spacing, % of each variety per field», eOrchard
mövsüm planı). Yəni səhifənin onurğası: **KVARTAL-SORT CƏDVƏLİ**, qarışıq kart yığını yox.
**Yeni struktur (yuxarıdan aşağı):**
1. Başlıq + «Yeni əkmə» (drawer DƏYİŞMİR).
2. **Əsas cədvəl:** hər sətir = kvartal (aktiv bağ üzrə): Kvartal · Meyvə · Sort(lar) (rəngli çiplər,
   %-lə) · Ağac sayı (qeydli/≈) · Əkin ili(ləri) · Bu mövsüm yığım faktı (kq, `_kvHarv`) · göz-ikon →
   kvartal əkmə detalı (mövcud landSel/plant detalına keçid). Sortsuz kvartal amber «əkmə qeyd et» sətri.
   Mobil: cədvəl kart-listə çevrilir (hər kvartal bir kart, 2 sətir məlumat).
3. **Əkmə qeydləri** (mövcud siyahı, filtri ilə) — toplu yığından ayrılıb «Qeydlər» başlığı altına.
4. **Mövsümlər**: demo mövsüm kartları YIĞCAM cədvələ enir (il · sort · yığım · qiymət · marja[canlı maya]);
   «— maya qeydi yoxdur» davranışı qalır.
**Çıxarılır:** səhifə başındakı izah-yığını, təkrarlanan bölmə başlıqları, «qarma-qarışıq» hiss yaradan
qarışıq kart axını. **Qəbul:** sahib 5 saniyəyə «hansı kvartalda nə əkilib, nə yığılıb» görür; heç bir
mövcud funksiya (əkmə edit/sil/itki/davam) itmir — hamısı sətir/detal içindən əlçatandır.

---
## Ümumi qəbul meyarları (hər bənddə)
- Konsol xətası 0; drawer/detal axınları reqressiya etmir (xüsusən B4-dən sonra 4 maliyyə drawer-i).
- Mobil (M): hər yeni element 1 sütuna enir, toxunuş 44px, üfüqi scroll yalnız alt-tab çiplərində.
- Hər bənddən sonra [[log]] qeydi; B4/B7 sonrası [[Regression Checklist]]-ə yeni axınlar.
- Login statı B4+B8-dən sonra «10 modul».
