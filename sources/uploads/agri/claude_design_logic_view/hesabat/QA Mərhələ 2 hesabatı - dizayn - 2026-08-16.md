# QA Mərhələ 2 hesabatı — dizayn və istifadəçi təcrübəsi analizi · 2026-08-16

**Giriş şərti ödənilib:** Mərhələ 1 + v2 paketi bitib; QA-Bağ-da hər əsas ekranda real məlumat var (lot, satış, xərclər, davamiyyət, tara, ziyan, itki/replant).
**Metod məhdudiyyəti (dürüstlük):** analiz Mərhələ 1 icrası zamanı hər ekranda REAL əməliyyat apararkən toplanmış müşahidələrə + DOM/mətn oxularına əsaslanır; piksel-səviyyə vizual qiymətləndirmə (kontrast, boşluq ölçüləri) bu sənəddə iddia edilmir. 2.3 sərt məhdudiyyətlərinə tam əməl olunub: yeni UI elementi təklif edilmir, «detal» sözü işlədilmir, blok-əvəzi-amber dili qorunur, Decisions rədləri təkrarlanmır.

---

## Ekran-ekran

### Kvartal sehrbazı (Bağlar & Torpaq)
**Cari vəziyyət:** 4 addım (Əsas → Cərgələr → Seksiya → Material), tərs axın (say→ağac→uzunluq avto), konfiq prefilləri işləkdir.
**Yaxşı işləyən (toxunulmasın):** tərs axın + avto-uzunluğun yaşıl «avto» etiketi; R-29 xəta mətni səbəbi VƏ həlli deyir («150 ağac minimum 450 m tələb edir») — nümunəvi xəta dili; «Materialsız keç / Normaları geri qaytar» cütü.
**Problemlər:**
- [nit] Seksiya cəmi TƏLƏBƏ BƏRABƏR olanda da mesaj «Cəmi 540 m — ən uzun cərgə 540 m olmalıdır» formatında qalır — uğur halı ilə xəta halı eyni cümlə quruluşundadır.
  Əsaslandırma: NN/g «Visibility of system status» — sistem vəziyyəti (uyğundur/uyğun deyil) mətnin özündən oxunmalıdır; sahə reallığı: sahib rəqəmləri yox, təsdiqi axtarır.
  Təklif: eyni sətrin MƏTNİNİ vəziyyətə görə dəyiş: bərabərdirsə «Cəmi 540 m — ən uzun cərgəyə uyğundur», fərqlidirsə mövcud mətn. Yeni element yox — mövcud sətrin şərti mətni.
- [sual] Cərgə sahələri boş ikən «Növbəti» addım 1→2 keçir, istifadəçi 2-də ilişir (xəta yalnız orada aydın olur). Qəsdəndirsə (sahələr addım 2-də olduğu üçün) problem deyil — amma «Növbəti» əvvəlcədən hara ilişəcəyini demirsə, briqadir 2 addım arasında qalır.
  Əsaslandırma: NN/g «Error prevention»; mobil birinci (geri-irəli gediş telefonda bahalıdır).
  Təklif: dəyişiklik tələb etmir — yalnız sahib təsdiqi ki, bu ardıcıllıq qəsdəndir. (Yeni element təklif olunmur.)

### Anbar alışı (drawer)
**Cari vəziyyət:** vahid drawer: material + say + qiymət + təsnifat + ödəniş + iki şəxs; kassa qalığı sətri görünür.
**Yaxşı işləyən:** «QA-Bağ kassası · qalıq 0 ₼ — qiymətli alış seçilmiş təsnifata düşür; nisyə → təchizatçı verəcəyi» izah sətri — maliyyə məntiqini yerində öyrədir.
**Problemlər:**
- [risk] Kassa çatmayanda «Yadda saxla» SƏSSİZ no-op olur — qırmızı «BLOKLANIB» mesajı və ya düymənin sönük halı müşahidə olunmadı (qalıq-0 sətri var, amma bloklandığını demir).
  Əsaslandırma: NN/g «Help users recognize, diagnose, and recover from errors» — xəta anında, hərəkət nöqtəsində deyilməlidir; Məsrəf drawer-ində eyni hal «BLOKLANIB» qırmızısı ilə həll olunub (#5) — ardıcıllıq pozulur.
  Təklif: alış drawer-ində də mövcud Məsrəf pattern-ini işlət (eyni qırmızı sətir / sönük düymə). Nəyi əvəz edir: heç nə — mövcud pattern-in köçürülməsi.
- [nit] Keçmiş-due bloklandıqda əvvəlki əməliyyatın «Yadda saxlanıldı» toastı hələ ekranda qala bilir — blok anında köhnə uğur mesajı çaşdırır.
  Əsaslandırma: NN/g status görünürlüyü; sahə reallığı: telefonda toast-lar üst-üstə oxunur.
  Təklif: blok halında aktiv toast-u söndür (mövcud _fireToast axını) — yeni element yox.

### Maliyyə → Saxlama lotları (N8)
**Cari vəziyyət:** cədvəl (ilkin/qalıq/maya/yaş) + lot kartı (sort-qalıq + maddələr) + close/reopen.
**Yaxşı işləyən:** «100 ₼ + ?» dürüst maya göstəricisi (istehsal mayası yoxdursa saxta rəqəm YAZILMIR — R-07 fəlsəfəsi); close təsdiq mətni nəticələri sadalayır (xərc/satış qadağası + avto-ziyan + kimin aça biləcəyi) — nümunəvi.
**Problemlər:**
- [sual] «+ ?» işarəsinin mənası kartın özündə izah olunurmu (yığım faktı yazılmayan lot üçün «istehsal mayası hələ yoxdur»)? Bu run-da izah sətri müşahidə edilmədi.
  Əsaslandırma: sahə reallığı — mühasib «?» görəndə rəqəmin natamamlığının SƏBƏBİNİ bilməlidir; NN/g «Match between system and real world».
  Təklif: mövcud sub-sətirdə şərti mətn: «istehsal mayası: yığım faktı yazılanda hesablanacaq». Yeni element yox.

### Ödə modalı (Kassa & Balanslar)
**Yaxşı işləyən (toxunulmasın):** «BU BORC HANSI QEYDLƏRDƏN İBARƏTDİR» qeyd-qeyd açıqlama + Seç-toggle + məbləğin avto-dolması; ödənişli qeydin ləğv bloku modalın öz mətnində SƏBƏB + HƏLL yolu ilə («əvvəl ödənişi ləğv et») — bu app-ın ən güclü izah pattern-lərindən biridir.
**Problem:** tapılmadı.

### Sahə işləri / Tamamla
**Yaxşı işləyən:** N2 qapı mesajları konkret rəqəmlərlə («bu işdə 6 nəfər yazılıb, amma 16.08 davamiyyətində 4 nəfər gəlib») + hara getməli olduğunu deyir; norma-altı bloku mənbəyini açıqlayır («norma reyestrdə əl ilə təyin edilib»); doza kənarlaşması faizlə.
**Problemlər:**
- [nit] Tamamla modalında məcburi sahələr dolduqca «İşi tamamla» düyməsinin niyə hələ işləmədiyi görünmür (səssiz guard) — hansı sahənin əskik olduğu (məs. tapşıran) yalnız axtarışla tapılır.
  Əsaslandırma: form-dizayn tədqiqatları (Baymard): uzun formalarda inline tamamlanma göstəricisi xəta axtarışını azaldır; mobil birinci.
  Təklif: düymə sönük halda MÖVCUD toast mexanizmi ilə ilk əskik sahənin adını desin (klikdə). Yeni element yox — davranış əlavəsi.

### Reyestr → Tənzimləmələr
**Yaxşı işləyən:** hər konfiqin altında nə etdiyini deyən izah sətri; ✓/blur persist; terminologiyanın bütün başlıqlara canlı yayılması.
**Problem:** [nit] dəyər dəyişdirilib blur/✓ edilməzsə səssiz itir (sənədli #69 davranışı) — riskli deyil, amma «Yadda saxlanıldı» təsdiqi yalnız blur-da gəlir. Dəyişiklik təklif olunmur (sənədli qərar); qeyd Mərhələ-2 protokolu üçündür.

### Tara bölməsi (N1)
**Yaxşı işləyən:** qəbz-əsaslı model izahı («hərəkət yalnız qəbzlə — balansı sistem törədir»); mənfi-balans blokları hər iki istiqamətdə konkret rəqəmlə.
**Problemlər:**
- [risk] Növ modalında vahid dəyəri tip-yoxlamasız yazılır (M1-v2 tapıntısı) və zibil dəyər balans mətnlərinə sızır («0 [object Object]») — UI istifadəçini bura gətirməz, amma müdafiə qatı yoxdur.
  Əsaslandırma: bu layihənin öz K1 prinsipi (yükləmə validatoru) — yazı nöqtəsində də eyni intizam.
  Təklif: ttSave-də unit-i string-ə məcbur et (`String(unit)`) — kod-səviyyə, UI dəyişmir.

### Rollar / Sistem girişi
**Yaxşı işləyən:** rol matrisi (✓/◐/·) oxunaqlıdır; U3 scope Operator-da tam işləyir (bağ seçici təkbağlı, kənar bağlar görünmür).
**Problem:** [bug — M1-v2-də qeydə alındı] baza istifadəçidə rol körpüsü qırıq → «Baxır» matris təyinatı təsirsiz. Dizayn tərəfi: matris «Baxır» seçimi sahibə İŞLƏYƏN nəzarət təəssüratı verir — körpü düzəlməsə matris hüceyrəsinin yanında «bu istifadəçiyə tətbiq olunmur» dürüstlük işarəsi lazımdır. Əsas həll kod düzəlişidir (təsdiq gözləyir).

## Ardıcıllıq problemləri (ekranlar arası)
1. Kassa-çatışmazlıq görünüşü: Məsrəf drawer-ində qırmızı BLOK mesajı var, Anbar alışında yoxdur (yuxarıda).
2. Uğur/xəta sətirlərinin tonu: R-29 mesajı səbəb+həll deyir, seksiya-cəm mesajı isə uğurda da tələb dilində qalır.
3. Blok səbəbinin YERİ: lot-close və ödənişli-ləğv modalları səbəbi modalın İÇİNDƏ deyir (əla); alış-kassa bloku isə heç yerdə demir.

## Prioritet siyahısı (təsirə görə)
1. Rol körpüsü düzəlişi (bug — matris təhlükəsizlik təəssüratı yaradır, işləmir).
2. «Yeni bağ» düzəlişi (M1 bug №1 — 1 sətir).
3. Anbar alışında kassa-blok mesajı (mövcud Məsrəf pattern-inin köçürülməsi).
4. Tamamla düyməsinin səssiz guard-ı → ilk əskik sahə toastı.
5. Blokda köhnə «Yadda saxlanıldı» toastının söndürülməsi.
6. Seksiya-cəm mesajının şərti mətni.
7. Lot «+ ?» izah sətri.
8. ttSave unit tip-yoxlaması.

## Toxunulmamalı olanlar
Ödə modalının qeyd-qeyd açıqlaması · lot-close təsdiq mətni · N2 qapı mesajları · R-29 xəta dili · Tənzimləmələr izah sətirləri · tara qəbz-model izahı · «100 ₼ + ?» dürüstlük prinsipi · itki modalının kontekst çipləri.

## Rədd etdiyim öz fikirlərim (2.3 məhdudiyyətlərinə görə)
- «Lot kartına status-timeline əlavə et» — yeni UI elementi, MVP sadəliyinə zidd; mövcud maddə cədvəli yetərlidir.
- «Davamiyyət yazılmayan gündə iş formasında banner göstər» — yeni element; mövcud toast onsuz da yolu deyir.
- «Konfiq dəyişikliyində avto-save» — #69 blur/✓ qərarı sahiblə verilib, təkrar qaldırmıram.
- «Tara balans cədvəlinə rəng-kodlu yaş zolağı» — yeni vizual dil, siqnal onsuz da Xəbərdarlıqlardadır.

---
**Qeyd:** funksional tapıntılar (bug/risk) Mərhələ 1 hesabatındadır; bu sənəd yalnız dizayn qatıdır. Hər iki sənəd `hesabat/` qovluğundadır.
