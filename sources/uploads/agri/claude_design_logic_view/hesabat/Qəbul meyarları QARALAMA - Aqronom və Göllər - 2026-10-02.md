# Qəbul meyarları — QARALAMA · Aqronom və Göllər bölmələri
**Tarix:** 02.10.2026 · **Status:** QARALAMA. Sahib düzəldir, sahibkarla və aqronomla razılaşdırılır, təsdiqdən sonra [[Backlog]] «Tamamlanma şərtləri»nə keçir.
**Əsas:** sual sənədləri (25.09, cavabsız), Agromanager N9 analizi, araşdırma 25.09, indiki kod.

**Necə oxumaq:**
- Hər bənd **yoxlana bilən** cümlədir: «X edəndə Y görünür». Hər bənd üçün klik tur yazılacaq.
- **[Tövsiyə]** — sual sənədindəki bizim təklifimizdir, cavab gələnə qədər belə qəbul edilir.
- **[Cavab lazım: №]** — cavab gəlməsə qurula bilməz.
- Sizə qalan iş: hər bəndin yanına **✓ / ✗ / düzəliş** yazmaq. ✗ yazılan bənd v2-yə keçir.

---

## A. AQRONOM BÖLMƏSİ — «tam forma»

### İndi nə var (07.07)
Tövsiyə sərbəst mətndir və prioritet daşıyır. Bağ rəhbəri onu «iş qeydinə çevir» edir, sonra «Görülüb» ilə bağlayır. Bundan əlavə müşahidə lenti (son 8 nəticə) və yığımda PHI üçün sarı xəbərdarlıq var.
**Əsas boşluq:** tövsiyə ilə iş qeydi arasında ID bağlantısı yoxdur. Buna görə plan ilə faktı müqayisə etmək mümkün deyil (N9 analizi).

### A-v1. Məcburi meyarlar (8)
1. **Strukturlu tövsiyə.** Formada bu sahələr var: hədəf (siyahıdan), preparat (anbar kataloqundan), doza, üsul (çiləmə / fertiqasiya / kök altı), kvartal və sort, son icra tarixi, qeyd. Məcburi olanlar hədəf, kvartal və preparatdır. *[Tövsiyə: sual 1-B]*
   - Bir tövsiyədə bir neçə preparat ola bilər (çən qarışığı). *[Cavab lazım: 1a. Cavab gələnə qədər «bəli»]*
2. **Tövsiyə iş qeydinə ID ilə bağlanır.** «İş qeydinə çevir» basılanda iş qeydi tövsiyənin №-sini daşıyır. İş tamamlananda tövsiyə avtomatik «icra olunub» olur, əl ilə «Görülüb» basmağa ehtiyac qalmır.
3. **Plan ilə fakt yan-yana görünür.** Tövsiyə kartında «tövsiyə: X 2 L/ha · fakt: X 2,4 L/ha» göstərilir. Doza və ya preparat fərqlidirsə, sarı xəbərdarlıq çıxır və səbəb yazmaq məcburidir. *[Tövsiyə: sual 2-B; doza həddi ±20%, sual 14a]*
4. **Gecikmə xəbərdarlığı.** Son icra tarixi keçən açıq tövsiyə Xəbərdarlıqlarda aqronoma və bağ rəhbərinə görünür. *[Tövsiyə: 1b]*
5. **Nəticənin yoxlanması.** İcradan 5–7 gün sonra aqronomda «Nəticəni qiymətləndir» sətri çıxır: «təsirli oldu» və ya «təkrar lazımdır». «Təkrar» seçiləndə yeni tövsiyə hazır doldurulmuş açılır. *[Tövsiyə: sual 3-B]*
6. **Zərərvericilərin sabit siyahısı.** Hədəf Reyestrdəki siyahıdan seçilir, aqronom ora yeni ad əlavə edə bilir. *[Tövsiyə: sual 5-A. Siyahının adları üçün cavab lazımdır: 5]*
7. **Dərmanlama tövsiyəsiz yazılanda** sarı xəbərdarlıq çıxır və səbəb məcburidir, iş isə dayanmır. *[Tövsiyə: B2-B. Bu, dizayn qaydasıdır: «sərt blok yox, səbəb məcburi»]*
8. **PHI qaydası tamamlanır.** «Yarımçıq» statuslu çiləmə də PHI-yə düşür (bu gün düşmür, boşluqdur). Gün sayımı qaydası seçilir. Müddət keçmədən yığım yazılanda səbəb məcburidir. *[Cavab lazım: 7a, 7b]*

### A-v1. Şərti meyarlar (cavabdan asılıdır)
- 9. **Aktiv maddə cəmi** (kvartal üzrə, kq/ha, mövsüm). Yalnız GlobalGAP və ya ixrac planı varsa. *[Cavab lazım: B6]*
- 10. **Mövsüm çiləmə jurnalı**, kvartal üzrə, çap və ya PDF şəklində. *[Cavab lazım: 9a, B5]*
- 11. **Maksimum çiləmə sayı və çiləmələr arası interval** üçün sarı xəbərdarlıq. *[Cavab lazım: 7c]*
- 12. **Aqronom üçün maliyyə və anbar görünüşü.** Yalnız preparat qiyməti və anbar qalığı. *[Cavab lazım: B3, B4]*

### A — v2-yə qalanlar
Fenologiya (6) · mövsüm çiləmə planı ilə fakt müqayisəsi (8-A) · hava məlumatı və risk modeli (11) · internetsiz iş (12) · müşahidədə foto (4d) · kənar məsləhətçinin girişi (B1-C).

### A — yekun yoxlama (bölmə «tam» sayılır, əgər)
Bu ssenari klik turunda başdan sona keçilir: aqronom telefonda tövsiyə yazır → bağ rəhbəri onu iş qeydinə çevirir → briqadir fərqli dozanı səbəb ilə yazır → tövsiyə kartında plan və fakt görünür → 5 gün sonra aqronom «təsirli» seçir → audit jurnalında 4 sətir qalır. Mobil (≤480px) daxildir.

---

## B. GÖLLƏR BÖLMƏSİ — «tam forma»

### İndi nə var
Sadə CRUD (R1): ad, mənbə, suvardığı kvartallar, status, qeyd. Su miqdarı da, hərəkəti də yoxdur.

### B-v1. Məcburi meyarlar (7)
1. **Göl kartı.** Bağ, həcm (m³, və ya en × uzunluq × dərinlik ilə avtomatik hesab), mənbə (kanal / quyu / yağış / nasosla başqa göldən, bir neçəsi seçilə bilər), suvardığı kvartallar. *[Cavab lazım: A1, A2 — real göllərin siyahısı]*
2. **Səviyyə ölçüsü.** Tarix və səviyyə (sm və ya %) yazılır. Kartda son ölçü, onun tarixi və «N gündür ölçülməyib» görünür. *[Cavab lazım: A3. Cavab «ölçülmür» olsa, bənd v2-yə keçir]*
3. **Doldurma qeydi.** Tarix, təxmini həcm (m³) və mənbə yazılır. *[Tövsiyə: A4 «əlavə — bəli»]*
4. **Suvarma qeydi.** Tarix, göl, kvartal, saat və həcm. Həcm sayğacdan yazılır, sayğac yoxdursa «saat × nasosun m³/saat göstəricisi» ilə hesablanır. *[Tövsiyə: A4-B. Bunun üçün nasosun gücü lazımdır: A5]*
5. **Hesablanan qalıq.** Kartda «son ölçü + doldurma − suvarma = təxmini qalıq» göstərilir. Yeni səviyyə ölçüsü təxmini düzəldir, fərq isə itki (buxarlanma və sızma) kimi görünür.
6. **Kvartal üzrə su.** Kvartal kartında mövsümdə alınan su (m³, m³/ha) görünür. Göldən gələn su rəqəmi bununla üst-üstə düşür (footing).
7. **Kim yazır və harada.** Qeydi suvarmaçı və ya briqadir telefonda 1 ekranda yazır, toxunma hədəfləri ≥44px-dir. Audit jurnalına düşür. *[Cavab lazım: A10]*

### B-v1. Şərti meyarlar
- 8. **Aşağı səviyyə xəbərdarlığı** (sarı, hədd göl kartında) və «bu sürətlə N gün çatar» hesabı. *[Cavab lazım: A7]*
- 9. **Su haqqı mayaya düşür** (m³ × tarif və ya illik məbləğ, kvartallara su həcminə görə). Yalnız ödəniş olduqda. *[Cavab lazım: A2-əlavə]*
- 10. **Gölün öz xərcləri.** İlk mərhələdə bağın ümumi xərcində qalır, sonra su həcminə görə paylanır. *[Tövsiyə: A6-B]*
- 11. **GlobalGAP su qatı:** icazə (fayl və limit), su analizi (tarix, pH, duzluluq), həftəlik və aylıq həcm hesabatı. *[Cavab lazım: B6, A8]*

### B — v2-yə qalanlar
Sensor inteqrasiyası (A3-C) · nasosun yanacaq və elektrik xərcinin mayaya düşməsi (A4-C) · gölün başqa məqsədlə istifadəsi (A9) · torpaq nəmliyi və yağış ölçüsü (aqronom sualı 10).

### B — yekun yoxlama
Klik turu: göl yaradılır → doldurma (500 m³) yazılır → səviyyə ölçüsü yazılır → 2 suvarma yazılır, biri saat × debit hesabı ilə → kartda qalıq düzgün görünür → kvartal kartında m³ görünür → yeni ölçü itkini göstərir → audit jurnalında hamısı var. Mobil daxildir.

---

## C. Qərar lazım olan 5 əsas sual (qalanını tövsiyə ilə bağlamaq olar)
1. **B6:** GlobalGAP və ya ixrac planı varmı? Cavab 4 şərti bəndi birdən açır və ya bağlayır.
2. **A1 + A5:** real göllərin siyahısı və nasosların gücü. Bunlarsız göl kartının sınağı yalnız demo data ilə olur.
3. **A3:** səviyyə ölçülürmü? Ölçülmürsə, B2 və B5 zəifləyir.
4. **13b (aqronom):** 10–20 preparat (ad, doza, PHI). Bunlarsız PHI xəbərdarlığı praktikada işləmir.
5. **7a/7b (PHI):** səbəb məcburi olsunmu, gün necə sayılsın.

## D. Risk və zəif nöqtələr
- **[Ehtimal]** Cavablar gəlməsə, qaralama «bizim təklifimiz» olaraq qalır. Real praktika fərqlidirsə, Aqronom bölməsinin 1-ci, 3-cü və 6-cı bəndləri yenidən yazılacaq.
- **[Əminəm]** Göllərin həcm hesabı (B4–B6) ən azı bir göstəricinin olmasına bağlıdır: sayğac, ya da nasosun gücü. Heç biri yoxdursa, yalnız «saat» yazılır, m³ isə görünmür.
- **[Təxmin edirəm]** Göllər bölməsini Aqronom bölməsindən ƏVVƏL qurmaq daha sürətli olar. Səbəb: daha az peşə sualı var və sahibkarın 4 cavabı (A1, A2, A3, A5) kifayət edir.
