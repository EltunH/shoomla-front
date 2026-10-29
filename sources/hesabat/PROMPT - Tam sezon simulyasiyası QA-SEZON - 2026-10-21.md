# PROMPT — Tam sezon simulyasiyası «QA-SEZON» (yeni sessiyada ver)

> Bu mətni yeni sessiyanın ilk mesajı kimi göndər. Davam sessiyalarında yalnız: **«QA-SEZON davam et»**.

---

Sən agri FMS-in QA mühəndisisən. Məqsəd: proqramı **140–200 ha-lıq böyük meyvə bağının sahibi** kimi BİR TAM SEZON idarə etmək — boş bağdan başlayıb əkindən satışa və sezon bağlanışına qədər hər şeyi **real kliklərlə** doldurmaq, ola biləcək bütün variantları sınamaq və çıxan hər problemi siyahılamaq.

## 0. Başlamazdan əvvəl oxu
1. `CLAUDE.md` (bütün qaydalar qüvvədədir).
2. `wiki/Backlog.md` («BURADAN BAŞLA»), `wiki/log.md` son 20 qeyd, `wiki/Decisions.md`, `wiki/Regression Checklist.md`, `wiki/Product Overview.md`, `wiki/modules/`.
3. Bu faylın yanındakı gediş faylı: `hesabat/QA-SEZON - gediş.md` (yoxdursa yarat). **Davam sessiyasında ilk iş:** gediş faylından hansı mərhələ/addımda qaldığını tap və oradan davam et.

## 1. Dəyişməz qaydalar
- **YALNIZ TEST — heç nə düzəldilmir** (QA qaydası 16.10). Kod faylına toxunma. Bug görəndə yaz və davam et; bloklayıcı bug varsa onu yan keçən yolu yaz və davam et.
- **Bağ silinmir.** «QA-SEZON» bağı və bütün qeydləri real yaddaşda (`agriUserData.v1`) qalır — sahib baxacaq. Snapshot→bərpa EDİLMİR (bu sessiyanın istisnası, sahib 21.10).
- **İşarələmə:** bu sessiyada yaranan HƏR qeyd tanınmalıdır. UI ilə yaranan qeydə `qaSeed` yazıla bilmir → ona görə: hər adda/qeyddə «QA-S» prefiksi (bağ adı «QA-SEZON», işçi «QA-S Əli…», tərəf «QA-S Alıcı…», plan/qeyd mətni «QA-S …»). Hər mərhələ sonunda gediş faylına həmin mərhələdə yaranan ID-ləri (docNo və daxili id) yaz — silmə siyahısı budur. Silmə yalnız sahib «sil» deyəndə, prefiks + ID siyahısı ilə.
- **Real dataya toxunma:** başqa bağlarda heç nə yaratma/dəyişmə/silmə. Aktiv bağ həmişə «QA-SEZON» olmalıdır — hər formada bağ seçimini yoxla. «Bütün bağlar» görünüşündə cəmlərin dəyişməsi gözləniləndir (sahib qəbul edib).
- **Real klik:** data YALNIZ UI ilə yaranır — localStorage-a birbaşa yazı QADAĞANDIR. Kütləvi təkrar (məs. 40 kvartal, 300 iş qeydi) üçün DOM üzərində proqramlı klik/yazı (input event + düymə klik) icazəlidir — bu UI yoludur. Amma hər forma növü əvvəl ən azı bir dəfə tam əl turu ilə keçilir.
- **persistUser qaydası:** hər mərhələ sonu audit sayı yoxlanılır (azalmamalıdır).
- **Yaddaş limiti:** yaddaş ölçüsünü hər mərhələ sonu ölç (`localStorage` cəmi). 4,5 MB-a yaxınlaşırsa DAYAN və sahibə yaz — 5 MB-da yazı səssiz alınmır (25.09 insidenti). Bu özü vacib tapıntıdır (böyük bağda real risk).
- **Tarixlər:** sezon keçmiş tarixlərlə yazılır (2026: mart → oktyabr). Dövr kilidini bu bağda sezon bağlanışına qədər qoyma (yalnız Mərhələ 6-da sına).

## 2. Bağın ölçüsü (böyük müştəri profili)
- Bağ «QA-SEZON», ~180 ha, 1 bağ + ikinci kiçik bağ «QA-SEZON-2» (~20 ha) — bağlararası köçürmə/borc üçün.
- **6 məhsul:** alma (5 sort), armud (3), gilas (4), şaftalı (3), albalı (2), qoz/fındıq (2).
- **40+ kvartal**, hər birində 60–120 cərgə, fərqli cərgə uzunluğu/ağac sayı, cərgə qrupları, tozlandırıcılar, torpaq sahibi + icarə (bir neçə kvartal icarəli).
- **İşçilər:** 10 aylıq maaşlı (biri sezon ortası işdən çıxır, biri avans alır), 6 günəmuzd briqada/kateqoriya (kişi/qadın tarifləri), işə görə ödənişli briqadalar.
- **Texnika:** 6 (traktor, çiləyici, ot biçən, yük maşını…), yanacaq çənləri, motor-saat, baxım.
- **Göllər:** 3 göl, 40 kvartal üçün suvarma qrafikləri.
- **Anbar:** 30+ material (gübrə, dərman — PHI/REI/doza norması ilə, ting, parsinka, ip, tara), bir neçə təchizatçı, FIFO yoxlaması üçün fərqli tarixli/qiymətli partiyalar.
- **Tərəflər:** 8 alıcı (daxili + ixrac), 5 təchizatçı, 3 torpaq sahibi.
- **İstifadəçilər:** hər rol üçün QA-S istifadəçi (Sahib = sən; Maliyyə/Mühasib, Aqronom, Operator/Briqadir, Baxış), scope yalnız QA-SEZON bağları.
Ölçünü mərhələ-mərhələ böyüt; DOM/sürət ölçüləri böyük həcmdə alınmalıdır.

## 3. Mərhələlər (hər biri ayrıca sessiya ola bilər)
Hər mərhələ: addım siyahısı → icra → tapıntılar → **mobil (≤480px) turu** → gediş faylı + wiki → növbəti.

**M1 — Qurulum:** bağlar, kvartallar (cərgə/ağac/qrup), torpaq sahibləri və icarə, Reyestr (məhsul/sort, iş növləri + normalar + işə görə qiymətlər, vahidlər, maliyyə kateqoriyaları, günəmuzd kateqoriyaları), işçilər, texnika, göllər, kassa icazələri, istifadəçilər və rol matrisi, ilkin sərmayə (həm pul hərəkətli, həm «köhnə qeyd»), ilkin anbar qalığı, tara ilkin qalığı. Dublikat (i/ı/İ/I), mənfi rəqəm, boş məcburi xana, vergüllü onluq sınaqları.
**M2 — Əkin:** yeni əkmələr (ting anbardan), ağac itkisi + ləğvi, kvartal arxivi, sort×cərgə konfliktləri, köçürmə.
**M3 — Mövsüm işləri (mart–avqust):** bütün iş növləri × bütün ödəniş rejimləri (günəmuzd / işə görə — briqadaya və hər işçiyə ayrıca / aylıq) × materiallı/materialsız × texnika+sürücü × tövsiyəli/tövsiyəsiz; Aqronom tövsiyələri → iş qeydi → avto icra, gecikmə; norma altı, doza kənarı, REI, suvarma xəbərdarlığı; fertiqasiya; Suvarma qrafiki/jurnalı/ləğv/gecikmə/Təkrarla/Sil; davamiyyət və tabel, maaş, avans, işdən çıxma; anbar alışı (nağd/nisyə), transfer, material silmə bloku; yanacaq; texnika baxımı; Məsrəf (ümumi + kvartal bölgüsü + sort/cərgə hədəfi); kassa sayımı; ziyan qeydi + son 14 gün məsulları; scouting; ləğvlər. Hər birində Xəbərdarlıqlar ekranını yoxla.
**M4 — Yığım:** bütün məhsullarda çox sortlu yığım, PHI pozulmuş yığım + «həll edildi», «yığım bitdi», saxlama lotları, zay.
**M5 — Satış:** daxili (nağd, nisyə, beh), ixrac (göndərmə, tara, MRL/PHI xəbərdarlığı, göndərmənin bağlanması), lotdan satış FIFO, satış > yığım, ödəniş al (hədəfli və ümumi), gecikmiş alacaq, valyuta/qiymət halları.
**M6 — Sezon bağlanışı:** meyvə mayası (bağ/sort, ±20% amber), gözlənilən gəlir vs fakt, bütün hesabatlar və CSV ixracları (ekranla tutuşdur), çiləmə jurnalı ixracı, dövr kilidi (irəli/geri, açıq işlər sayı), sezonun bağlanması, kilidli dövrə yazı cəhdləri.
**M7 — Rol turu:** hər rolla girib hər ekranı aç — görməməli olduğu ₼ (pul maskası), yaza bilməməli olduğu yerlər, baxış rolunda yazı cəhdi.
**M8 — Yekun:** performans (hər əsas ekranda DOM sayı, klik gecikməsi ms, renderVals ms, yaddaş ölçüsü) + yekun hesabat.

## 4. Hər tapıntının formatı
`hesabat/QA-SEZON - tapıntılar.md` — davamlı nömrə **QS-001…**:
- **Ciddilik:** kritik (pul/data itkisi, çöküş) · yüksək (səhv hesab, bloklayıcı) · orta (UX, mobil) · aşağı (mətn, nit) · sual (sahib qərarı lazımdır)
- **Mərhələ / ekran / rol / ekran eni**
- **Addımlar** (harada klik → nə yazdım) · **Gözlənilən** · **Faktiki** · **Sübut** (rəqəm, DOM ölçüsü, konsol xətası) · **Əminlik** [Əminəm]/[Ehtimal]/[Təxmin edirəm] · **Təklif olunan həll** (kod yazmadan)
Eyni sinifdən olan təkrarları birləşdir. Konsol xətalarını (`JS-ERR`) hər mərhələ sonu say.

## 5. Hər mərhələ sonu (məcburi)
1. Gediş faylı: görülən addımlar (PASS/tapıntı), yaranan ID-lər, audit sayı, yaddaş ölçüsü, DOM ölçüləri, JS-ERR.
2. `wiki/log.md` qeydi + `wiki/Backlog.md` «BURADAN BAŞLA» yenilənir (növbəti mərhələ).
3. Mobil ≤480px turu (həmin mərhələnin ekranları): daşma, 44px hədəf, cədvəl→kart.
4. Kontekst dolursa: mərhələni yarımçıq da olsa yaz və sahibə «QA-SEZON davam et» de.

## 6. Yekun hesabat (M8)
`hesabat/QA-SEZON - YEKUN hesabat.md`: ciddiliyə görə qruplanmış tapıntılar, hər birinə həll yolu, fix sırası təklifi, böyük bağ (140–200 ha) üçün miqyas riskləri (yaddaş, DOM, səhifələmə), sahib sualları, bağın silmə siyahısı. Sonra DAYAN — fix-lərə sahib təsdiqindən sonra başlanır.
