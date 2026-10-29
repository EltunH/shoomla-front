# AQRESİV QA — 2 MƏRHƏLƏLİ TAPŞIRIQ (Claude Design üçün prompt)

> Bu faylın məzmununu bütöv şəkildə Claude Design-ə ver. İki mərhələ var və **sıra pozulmamalıdır**.

---

# 0.0. ƏVVƏLCƏ WIKI-NI OXU (məcburi ilk addım)

Layihənin wiki-si sənin əlindədir. **İşə başlamazdan əvvəl bu faylları bu sıra ilə oxu** — onsuz aşağıdakı tapşırığı düzgün icra edə bilməzsən:

| Sıra | Fayl | Niyə lazımdır |
|---|---|---|
| 1 | `wiki/index.md` | Xəritə — hansı səhifə nədir |
| 2 | `wiki/Product Overview.md` | Modul siyahısı, rollar, dizayn sistemi |
| 3 | `wiki/Backend Handoff.md` | **Qayda kataloqu R-01…R-45** + varlıq sahələri + axınlar. Ən vacib fayl |
| 4 | `wiki/Regression Checklist.md` | **133 hazır yoxlama** — nə artıq test olunub |
| 5 | `wiki/Decisions.md` | Niyə belə qurulub; hansı davranış qəsdəndir |
| 6 | `wiki/Backlog.md` | Nə açıqdır, nə bilərəkdən təxirə salınıb |
| 7 | `wiki/concepts/` və `wiki/modules/` | Konkret modula toxunanda həmin səhifə |

## Bu üç qayda hər şeydən üstündür

**1. Mövcud reqressiya siyahısını ƏVVƏLCƏ qaçır.** `Regression Checklist.md`-də 133 yoxlama var və onların əksəriyyəti keçmiş sayılır. Sən əvvəlcə onları icra et — **keçmiş sayılan yoxlama indi keçmirsə, bu ən ciddi tapıntıdır (reqressiya)**. Yalnız ondan sonra siyahıda olmayan yeni ssenarilərə keç.
Hesabatda ikisini AYIR:
- «Mövcud siyahı: N yoxlama icra olundu, M keçdi, K keçmədi»
- «Siyahıdan kənar yeni tapıntılar»

**2. Qaydalarda wiki üstündür.** Bu sənəddə qaydaları sadə dillə yazmışam (məs. «kassa mənfiyə düşə bilməz»). Kanonik mətn `Backend Handoff.md` §2-dədir (R-01…R-45). Ziddiyyət görsən **wiki-yə tabe ol** və ziddiyyəti ayrıca qeyd et.

**3. Sənədləşmiş məhdudiyyəti bug kimi yazma.** `Backlog.md`-nin sonunda «Kiçik məhdudiyyətlər (sənədləşib, qəsdən)» bölməsi, `Decisions.md`-də isə bilərəkdən verilmiş qərarlar var (məsələn: alış qeydində redaktə yolunun qəsdən olmaması, gündəlik iş qeydlərinin dəyişməzliyi, «Fərq» sütununun çıxarılması, sahibkar çıxışı kartının ləğvi). Bunları «bug» kimi yazsan hesabat zibillənir.
Belə hal görəndə: **`sual`** ciddiliyi ilə yaz və hansı qərara istinad etdiyini göstər — «bu qəsdəndir, amma X səbəbdən yenidən baxıla bilər».

---

# 0. KONTEKST VƏ TƏHLÜKƏSİZLİK QAYDALARI (əvvəlcə oxu, sonra başla)

Sən `agri` adlı bağ/əkin idarəetmə prototipi üzərində işləyirsən — tək fayllıq Design Component, məlumat `localStorage`-da `agriUserData.v1` açarında saxlanılır. Tenant: AgroŞəfa MMC, valyuta AZN (₼), interfeys Azərbaycanca.

## Toxunulmaz qaydalar

1. **BAŞLAMAZDAN ƏVVƏL** `localStorage['agriUserData.v1']`-in tam surətini götür və özündə saxla. İş bitəndə istifadəçiyə bu surəti geri qaytarmaq imkanı təklif et.
2. **Mövcud demo bağlarına (Quba, Şamaxı) YAZMA.** Bütün test işini **yeni yaratdığın bağda** apar. Mövcud qeydlərə yalnız OXU məqsədi ilə bax.
3. Yaratdığın hər qeydin adında **`QA-` prefiksi** olsun (bağ adı, kvartal adı, müştəri adı, material adı və s.) ki, sonra təmizlənə bilsin.
4. **Heç nə uydurma.** Tapdığın hər problemi əvvəlcə təkrar-istehsal et (reproduce), sonra yaz. Təkrar-istehsal edə bilmirsənsə «təkrarlana bilmədi» kimi qeyd et.
5. **Öz səhvini app-ın səhvi kimi yazma.** Bu layihənin tarixində dəfələrlə «FAIL» kimi görünən hallar əslində test skriptinin öz səhvi olub. Hər tapıntıda özündən soruş: «bunu səhv istifadə etdimmi?»
6. Bütün iş boyunca `window.onerror` və konsol xətalarını topla. **Keçid meyarı: sıfır JS xətası.**
7. Hər böyük addımdan sonra **səhifəni yenilə (reload)** və yazdığın məlumatın qaldığını yoxla. Bu layihədə ən çox təkrarlanan bug sinfi məhz **saxlanmayan məlumatdır**.

## Hesabat dili və formatı

- Cavab dili: **Azərbaycanca**. Kod, funksiya adları, açar adları ingiliscə qalsın.
- **Emoji, simvol, işarə İSTİFADƏ ETMƏ.** Ciddilik dərəcəsini sözlə yaz: `bug` · `risk` · `nit` · `sual`.
- Hər tapıntı bu formatda:

```
[bug|risk|nit|sual] · <modul> · <qısa başlıq>
Addımlar: 1) ... 2) ... 3) ...
Gözlənilən: ...
Faktiki: ...
Təsir: (məlumat itkisi / yanlış rəqəm / bloklanma / kosmetik)
Sübut: (konsol xətası, ekran təsviri, localStorage açarı)
```

- **Heç nə tapmadığın sahəni də yaz** («X modulunda N ssenari yoxlandı, tapıntı yoxdur»). Sükut «yoxlanmadı» sayılır.

---

# MƏRHƏLƏ 1 — SIFIRDAN QURULUŞ VƏ MƏNTİQ YOXLAMASI

> Məqsəd: yeni bağı sıfırdan yaradıb sistemin **bütün mümkün əməliyyatlarını və bütün mümkün variantlarını** icra etmək, bu zaman məntiq xətalarını və bug-ları tapmaq.

## 1.1. Qurma ardıcıllığı (bu sıra ilə get)

Hər addımda **həm düzgün, həm səhv** giriş sına.

### A. Bağ və konfiqurasiya
1. Yeni bağ yarat (`QA-Bağ`). Boş bağın onboarding ekranını yoxla.
2. Reyestr → Tənzimləmələr: başlanğıc nöqtəsi default-u, cərgə arası default-u, səviyyə adlarını (**sərbəst mətn yaz, sadəcə hazır çipləri seçmə**), doza kənarlaşma həddi, norma kənarlaşma həddi, icarə xəbərdarlıq günü, intensivlik hədləri, tara qayıtma günü.
3. Hər konfiqi dəyişəndən sonra **reload** et — dəyər qaldımı?
4. Konfiqi dəyişdikdən sonra **köhnə qeydlərin dəyişmədiyini** yoxla (konfiq yalnız yeni qeydlərə default verməlidir).

### B. Reyestr (kataloqlar) — hamısını doldur
Müştəri · Təchizatçı · Məhsul · Sort · Vahid · Material · İşçi kateqoriyası · İşçi · Göl · Maliyyə kateqoriyası · Əməliyyat növü · İstifadəçi və Rol.

Hər kataloqda bunları sına:
- Yeni qeyd əlavə et → **formada dərhal seçilə bilirmi?**
- Qeydi redaktə et → **köhnə qeydlərdə ad dəyişdimi?** (dəyişməməlidir)
- Qeydi deaktiv et → **yeni seçimlərdən çıxdımı, köhnə qeydlərdə qaldımı?**
- Qeydi silməyə çalış → təsdiq soruşurmu, istifadədə olan qeyd üçün xəbərdarlıq verirmi?
- Eyni adı **təkrar** əlavə et → dublikat qoruması varmı?
- Baza (seed) qeydini silməyə çalış → bloklanırmı?
- Sistem qeydlərini (Əmək, Məhsul yığımı və s.) deaktiv etməyə çalış → bloklanırmı?

Xüsusi hallar:
- İşçi kateqoriyasında **kişi və qadın qiyməti ayrı** — hər ikisini doldur, birini boş burax.
- İşçi qeydlərində: aylıq maaşlı · günəmuzd · **saatlıq sürücü** (ödəniş rejimi) — üçünü də yarat.
- Materialda: adi material · **dozalı preparat** (doza norması + vahid + PHI) · **minimum qalıq həddi olan** material.
- Əməliyyat növündə: vahidli iş · **müşahidə işi (vahidsiz)** · **material tələb edən iş** · əl norması yazılmış iş.

### C. Torpaq quruluşu
1. Kvartal yaratma sehrbazı — 4 addımın hamısı:
   - **Fərqli uzunluqlu cərgə qrupları** (məs. 15×150 m + 5×180 m)
   - Seksiyalı **və** seksiyasız kvartal
   - Seksiya arası boşluq (texnika dönüş zolağı) sıfır **və** sıfırdan böyük
   - İcarəli kvartal (başlama + bitmə tarixi) və mülkiyyət
   - Başlanğıc nöqtəsini **boş burax** → bloklanmalıdır
   - Material addımını **tam keç** və **normaları geri qaytar**
2. Sərhəd yoxlamaları:
   - Cərgə uzunluğunu ağac sayına sığmayacaq qədər azalt → bloklanmalı və izah verməli
   - Seksiya cəmi ən uzun cərgəyə bərabər deyil → xəbərdarlıq
   - Qısa cərgə son seksiyaya çatmır → bu xəta deyil, normal davranışdır
3. Kvartalı **redaktə et**: cərgə sayını azalt (əkmə varkən) → təsir modalı çıxmalı, təsdiq olunmadan heç nə yazılmamalıdır. Məhsulu dəyiş (əkmə varkən) → bloklanmalı.
4. Kvartalı sil → neçə əkmə və iş qeydi silinəcəyini xəbərdarlıq etməlidir.

### D. Əkmələr
- **Mövcud əkinin qeydi** (retro — anbara toxunmamalı) və **yeni əkin** (ting anbardan çıxmalı)
- Çox-intervallı cərgə təyinatı (1-9, 11-19, tək cərgələr)
- Seksiya-hədəfli əkmə → bütöv cərgəli köhnə qeydin **avtomatik bölünməsi**
- Eyni seqmentə eyni sortu təkrar yazmağa çalış → bloklanmalı
- **Cərgədə çoxsortluluq** — dolu cərgəyə fərqli sort əl sayı ilə
- Ağac/cərgə **əl override**-ı → hər yerdə həndəsi hesabı üstələməlidir
- Gələcək tarixli əkmə → bloklanmalı
- **İtki qeydi**: tək cərgə · cərgə aralığı · cərgəsiz; sayı canlıdan çox yaz → bloklanmalı
- **Replant** (yenidən əkin): boş yer limiti, ikiqat doldurma qoruması, dolduran əkmə silinəndə itkinin yenidən açılması
- Məhsuldar ömür: boş (standart) və dolu

### E. Anbar və materiallar
- Alış: **nağd · köçürmə · nisyə · köhnə qeyd** — dördü də
- Nisyə alışda gözlənilən ödəniş tarixi: boş · keçmiş · gələcək
- Kassada pul çatmayanda nağd alış → **bloklanmalı**
- Eyni materialdan **fərqli qiymətlə** ikinci partiya al → partiyalar ayrı qalmalı
- Qiymətsiz alış → sonra **toplu qiymət** ekranından qiymət ver
- **Sayım**: fərqsiz · əskik · artıq; səbəb məcburiliyini yoxla; pula toxunmadığını təsdiq et
- **Bağlararası transfer**: qismən miqdar, FIFO partiya bölgüsü, qiymətin daşınması, borc qeydinin yaranması, **kassaların dəyişmədiyi**
- Alışın **ləğvi**: kassa/borc/anbar təsiri geri qayıtdımı; sərf olunmuş partiyanı ləğv etməyə çalış → bloklanmalı
- Minimum qalıqdan aşağı düş → Xəbərdarlıqlarda siqnal çıxdımı

### F. Sahə işləri
- Səhər planı: tək kvartal · **çox kvartal** (sənəd nömrələri ardıcıl olmalı, haqq qəpik-dəqiq bölünməli)
- Kvartal sətrində **sort və cərgə hədəfi**; sortu həmin cərgələrdə olmayan sort seç → bloklanmalı
- Briqada: kişi/qadın seçimi → qiymət avtomatik dəyişməli; əl düzəlişi qalmalı
- Aylıq işçilərin adbaad seçimi; sürücünün ikiqat seçilməməsi
- **Davamiyyət**: gündəlik qeyd, boş gün, keçmiş günə yazı (təsdiq tələb olunmalı), davamiyyətdən çox işçi apar → bloklanmalı
- **Tamamla**: fakt miqdarı · material sərfi (partiya seçimi, qalıqdan çox sərf → blok) · **materialsız tamamla + səbəb** · norma yoxlaması (səbəb məcburiliyi) · **doza yoxlaması** (işçi məhlulu ilə və onsuz) · motor-saat · haqq (verildi / veriləcək / bağ salınması → sərmayə)
- Yığım işi: sort bölgüsü məcburiliyi; cəmin fakta bərabərliyi; kvartalın ən erkən əkmə tarixindən əvvəl yığım → blok
- Müşahidə işi: kəmiyyətsiz, nəticə qeydi məcburi
- **Davam et** → yeni qeyd prefill olunmalı, mənbə qeyd dəyişməməlidir
- Qeydin ləğvi → səbəb məcburi, təsirlər geri

### G. Maliyyə (bütün alt-tablar)
- **Gəlir**: nağd · nisyə (tarix məcburi) · retro · **beh (avans)** · xidmət/digər gəlir
- Yığımdan çox sat → xəbərdarlıq çıxmalı, bloklanmamalı
- **Məsrəf**: hədəf üç səviyyədə (bütün bağ · meyvə qrupu · kvartal); sort və cərgə hədəfi; uyğunsuz sort → blok
- **Sərmayə**; **Kassa**: köçürmə (hər iki istiqamət) · mədaxil · məxaric (səbəb məcburi) · sahibkar çıxışı
- Hər pul çıxan yolda: kassa çatmayanda blok; **iki şəxs** (tapşıran + ödəyən) məcburiliyi
- **Ödənişlər**: hədəfli (sətirdən) · ümumi (tərəfdən) · qismən · qalıqdan çox (avans) · ödənişin ləğvi → borcun yenidən açılması
- Ödənişi olan qeydi birbaşa ləğv etməyə çalış → bloklanmalı
- **Maaş hesabla**: tam · qismən · veriləcək; eyni ayı təkrar hesabla → dublikat qoruması
- **Maya dəyəri** tabı: sort seçilməyəndə orta maya göstərilməməli; kateqoriya barına klik siyahını süzməli, maya rəqəmini dəyişməməli
- **Ziyan**: ağac itkisi avtomatik düşürmü; material ziyanı real anbar əməliyyatıdırmı; ziyanın **mayaya və mənfəətə girmədiyini** təsdiq et

### H. Digər modullar
- **Texnika**: özügedən + aqreqat; aqreqatı traktorsuz iş qeydinə bağla → blok; motor-saat sayğacı; baxım həddi keçəndə xəbərdarlıq
- **Aqronomluq**: tövsiyə yaz → iş qeydinə çevir → görülüb
- **Tara**: növ reyestri, bütün qəbz növləri, sayım, depozit, satışla çıxış, «qayıtmır» siqnalı
- **Xəbərdarlıqlar**: **hər siqnal növünü ayrıca tetiklə** (gecikmiş borc, norma altı, tarixi keçmiş plan, PHI pəncərəsi, doza kənarı, texnika baxımı, icarə bitməsi, sortsuz cərgə, natamam maya, minimum qalıq, tara qayıtmaması, təsdiq gözləyən davamiyyət). Siqnal sətrinə klik → düzgün yerə aparırmı?
- **Audit**: hər əməliyyatın izi düşürmü; detal modalında sahə-sahə fərq görünürmü
- **İxrac**: hər hesabat tipi üçün CSV; sətir sayı filtrlə uyğundurmu
- **Axtarış**: kvartal · əkmə · material · sənəd nömrəsi · tərəf üzrə

### I. Rollar və icazələr
- Operator girişi: yalnız icazəli modullar görünürmü; alış/sayım düymələri gizlidirmi; Tamamla-da haqq addımı yoxdurmu
- Aqronom girişi: maliyyə gizlidirmi
- **«Baxır» (yalnız oxu) rejimi**: yazmağa cəhd et → rədd edilməli **və auditə düşməli**
- **Bağ əhatəsi**: məhdud əhatəli istifadəçi kənar bağa keçə bilirmi (bilməməlidir)
- Deaktiv edilmiş hesabla giriş → bloklanmalı

## 1.2. VARİANT MATRİSİ — hər ekranı bu ölçülərdə sına

Bu, «bütün mümkün versiyalar» tələbinin konkret açılışıdır. Hər siyahı və hər forma üçün:

| Ölçü | Sınanacaq variantlar |
|---|---|
| **Məlumat həcmi** | 0 qeyd (boş hal) · 1 qeyd · 50+ qeyd (çip divarı, scroll, səhifələmə) |
| **Rəqəm** | 0 · mənfi (yaz və yapışdır) · onluq (nöqtə və vergül) · çox böyük · boş |
| **Mətn** | boş · 1 simvol · limit qədər (250/500) · limitdən çox · xüsusi simvol |
| **Tarix** | keçmiş · bugün · gələcək · tərs aralıq (başlanğıc > son) |
| **Kassa** | pul kifayət · çatmır · **tam bərabər** (sərhəd hal) |
| **Bağ əhatəsi** | tək bağ · çox bağ · «Bütün bağlar» rejimi |
| **Kataloq** | aktiv qeyd · deaktiv qeyd · adı dəyişdirilmiş qeyd |
| **Həyat dövrü** | yarat → redaktə et → ləğv et → **ləğvi geri al** (mümkündürsə) |
| **Davamlılıq** | hər addımdan sonra reload → məlumat qaldımı |
| **Ekran** | masaüstü · mobil (cihaz önizləməsi) |

## 1.3. MƏLUM BUG SİNİFLƏRİ — bunları xüsusi axtar

Bu layihənin tarixində təkrarlanan səhvlərdir. Hər birini məqsədli yoxla:

1. **Saxlanmayan yeni məlumat.** Bu sistemdə yeni bir məlumat növü əlavə olunanda **üç yer** dəyişməlidir: ilkin vəziyyət, yükləmə validatoru və yazma xəritəsi. Biri unudulsa qeyd səssizcə itir. **Yoxlama üsulu: yarat → reload → hələ də var?**
2. **Forma doldurulanda tam çökmə.** Bəzi formalar açılanda işləyir, sahələr doldurulanda ağ ekran verir. Hər formanı **tam doldur**, sadəcə açıb bağlama.
3. **Saxlanmış status vs törəmə status.** Ödəniş statusu, qalıq, balans kimi rəqəmlər saxlanmamalı, qeydlərdən hesablanmalıdır. Yoxla: qeydi ləğv et → bağlı bütün rəqəmlər özü düzəlirmi?
4. **Qəpik itkisi.** Bölünən məbləğlərdə (çox kvartallı iş haqqı, xərc bölgüsü) payların cəmi ilkin məbləğə **dəqiq bərabər** olmalıdır. 125 ÷ 2 = 62.50 + 62.50.
5. **Pul çıxan yolda unudulmuş blok.** Kassanın mənfiyə düşməsinə imkan verən hər hansı yol varmı? Bütün çıxış nöqtələrini sına.
6. **Ləğv zəncirinin yarımçıqlığı.** Ləğv olunan qeyd bütün təsirlərini geri qaytarmalıdır: kassa, borc, anbar, maya, siqnal.
7. **Deaktiv qeydin sızması.** Söndürülmüş kataloq qeydi **yeni** seçim siyahılarında görünməməli, **köhnə** qeydlərdə qalmalıdır.
8. **Düymənin görünməməsi.** Yeni tab və ya bölmə əlavə olunanda «yeni qeyd» düyməsinin istisna siyahısı yenilənməyə bilər. Hər tabda əlavə etmə yolunun **UI-dan işlədiyini** yoxla.
9. **Mobil render fərqi.** Masaüstündə görünən cədvəl mobil görünüşdə boş qala bilər. **Hər siyahını mobil rejimdə də aç.**
10. **İkon sürüşməsi.** Siyahı filtrlə qısalanda ikonlar başqa sətirdə qala bilər. Filtri dəyişdikdən sonra sətir məzmununun ikonla uyğunluğunu yoxla.
11. **Boş hal mətnləri.** Hər boş siyahıda dürüst izah varmı, yoxsa sadəcə boşluq?
12. **Rəqəmin mənbəyi.** Ekranda görünən hər rəqəm canlı qeydlərdən gəlməlidir. Statik, sabit yazılmış rəqəm qalıbsa tap.

## 1.4. Mərhələ 1 hesabatı

Sonda ver:
0. **Mövcud reqressiya siyahısının nəticəsi** (0.0 bölməsindəki 1-ci qayda): neçə yoxlama icra olundu, neçəsi keçdi, neçəsi keçmədi. **Keçməyənlər ən yuxarıda, reqressiya kimi işarələnmiş.**
1. **İcra xülasəsi**: neçə ekran, neçə ssenari, neçə variant sınandı.
2. **Tapıntılar cədvəli** — ciddiliyə görə sıralanmış (bug → risk → nit → sual).
3. **Təmiz sahələr siyahısı** — nə yoxlandı və tapıntı çıxmadı.
4. **JS xətaları jurnalı** (varsa).
5. **Yaradılmış test məlumatının siyahısı** (təmizləmək üçün).
6. **Ekranların vəziyyəti**: hansı ekranlarda indi məlumat var. Bu, 2-ci mərhələ üçün giriş şərtidir.

---

# MƏRHƏLƏ 2 — DİZAYN VƏ İSTİFADƏÇİ TƏCRÜBƏSİ ANALİZİ

> **BAŞLAMA ŞƏRTİ:** Mərhələ 1 bitməlidir və **hər ekranda real məlumat görünməlidir**. Boş ekranın dizaynını qiymətləndirmək mümkün deyil. Əgər hansısa ekran hələ boşdursa, əvvəlcə onu dolduracaq məlumatı yarat.

## 2.1. Metod

Ekran-ekran get. Hər ekran üçün bu suallara cavab ver:

1. **İlk 5 saniyə.** Ekranı ilk dəfə görən bağ sahibi nə başa düşür? Ən vacib rəqəm gözə ilk çarpırmı?
2. **Məlumat iyerarxiyası.** Ən vacib element ən böyük və ən yuxarıdadırmı? Vacib olmayan nə yer tutur?
3. **Düymələrin yeri.** Hər düymə lazım olduğu anda əlin altındadırmı? Əsas əməliyyat (primary action) bir dənədirmi, yoxsa bir neçə düymə eyni vizual çəkidədir?
4. **Siyahı formatı.** Bu siyahı cədvəl olmalıdır, yoxsa kart? Sütunlar düzgün sıradadırmı? Hansı sütun lazımsızdır? Hansı sütun çatışmır?
5. **Forma axını.** Sahələrin sırası real iş axını ilə uyğundurmu? Məcburi sahələr aydındırmı? Xəta mesajı problemi **və həlli** deyirmi?
6. **Vəziyyətlər.** Boş hal · yüklənmə · xəta · uğur bildirişi — dördü də varmı və başa düşüləndirmi?
7. **Mobil.** Briqadir bunu telefonda dolduracaq. Toxunuş hədəfləri kifayət qədər böyükdürmü? Üfüqi sürüşmə varmı (olmamalıdır)?
8. **Ardıcıllıq.** Eyni tipli element bütün ekranlarda eyni görünürmü? (məsələn status nişanları, göz ikonu, tarix formatı)
9. **Dil.** Etiket real bağ dilindədirmi, yoxsa texniki jarqondur? İzah mətni lazımdırmı?

## 2.2. Hər təklif üçün ƏSASLANDIRMA MƏCBURİDİR

Bu, tapşırığın ən vacib hissəsidir. **«Mənim fikrimcə belə daha yaxşıdır» qəbul olunmur.**

Hər təklifi bu üç mənbədən ən azı biri ilə əsaslandır:

**(a) Veb araşdırması.** Tanınmış dizayn qaynaqlarına və istifadəçi tədqiqatlarına istinad et (Nielsen Norman Group, Material Design, Apple HIG, WCAG əlçatanlıq standartları, forma dizaynı üzrə tədqiqatlar). Konkret prinsipin adını və nə üçün tətbiq olunduğunu yaz.

**(b) Agromanager (agromanager.eu) — sahə rəqibi.** Meyvəçilik üçün istifadə olunan real sistemdir. Onların həmin ekranı necə həll etdiyinə bax və müqayisə et. **Diqqət:** Agromanager xidmət SATAN şirkətlərin sistemidir (onlar yetişdiricidən saxlama haqqı alırlar), bizim istifadəçi isə həmin xidmətin MÜŞTƏRİSİDİR. Ona görə onların **sənəd modelini deyil, yalnız ekran həllərini** nümunə götür.

**(c) Sahə reallığı.** İstifadəçi profili: bağ sahibi (Bakıda, həftə sonu bağda), briqadir (telefonla, sahədə, əlcəkli əllə), aqronom, mühasib. Təklifin bu profillərdən hansına xidmət etdiyini yaz.

Əsaslandıra bilmirsənsə təklifi yazma.

## 2.3. SƏRT MƏHDUDİYYƏTLƏR — bunları pozma

Bu prototipin sahibi tərəfindən qoyulmuş qaydalardır. Onlara zidd təklif avtomatik rədd olunur:

1. **MVP sadəliyi — yeni UI elementi əlavə etmə.** Sahibin öz sözü: «MVP üçündür, maksimum sadə olsun ki, çaşdırmasın». Əvvəllər əlavə edilmiş rahatlıq elementləri (sürətli təkrar çipləri) **məhz bu səbəbdən yığışdırılıb**. Sənin işin: **mövcud addımları yüngülləşdirmək** (ölçü, sıra, default dəyər), yeni element gətirmək yox. Yeni element təklif edirsənsə, onun **hansı mövcud elementi əvəz etdiyini** göstər.
2. **«detal» sözü qadağandır** — istifadəçi bu sözün onu çaşdırdığını bildirib. Əvəzinə «Ətraflı bax» və ya «Bax» işlədilir.
3. **Uydurma məlumat yoxdur.** Ekranda göstərilən hər rəqəm real qeyddən gəlməlidir. «Gözəl görünsün deyə» proqnoz, orta göstərici və ya nümunə rəqəm təklif etmə.
4. **Blok yerinə xəbərdarlıq.** Bu app-ın dili: səhv ola biləcək halda qırmızı ilə bloklamaq yox, kəhrəba xəbərdarlıq + məcburi səbəb. İstisna yalnız pul və məlumat itkisi hallarıdır. Bu dili poza biləcək təklif vermə.
5. **Mobil birinci.** Briqadir sahə işlərini telefonda özü yazır. Masaüstündə gözəl, telefonda pis olan heç bir həll qəbul olunmur.
6. **Kağız-dəftər prinsipi.** Gündəlik qeydlər dəyişməzdir; düzəliş üçün ləğv və yenidən yazma var. Bu prinsipi «redaktə düyməsi əlavə et» kimi təkliflərlə pozma.
7. Rəng sistemi mövcuddur: əsas yaşıl `#16a34a` / `#15803d`, slate neytrallar, Inter şrifti, rəqəmlərdə tabular-nums, lucide ikonları, yaratma formaları sağ tərəfdən açılan panel. Yeni rəng palitrası təklif etmə.
8. **`Decisions.md`-də artıq rədd edilmiş dizayn fikirlərini təkrarlama.** Orada bir sıra UI təklifi müzakirə olunub və qəsdən geri çəkilib (məsələn: sahibkar çıxışı üçün ayrıca kart və registr paneli — sahib modal istəmədiyi və jurnal dublikatı olduğu üçün ləğv edilib; «Fərq» sütunu — plan kəmiyyətsiz olduğuna görə çıxarılıb; meyvə ikonları — neytral «sprout»a keçib). Təklif verməzdən əvvəl həmin faylı yoxla. Eyni fikri yenidən qaldırırsansa, **niyə indi fərqli olduğunu** izah et.

## 2.4. Mərhələ 2 hesabatı

Ekran-ekran, bu formatda:

```
### <Ekran adı>
Cari vəziyyət: (nə görünür, necə qurulub)
Yaxşı işləyən: (toxunulmamalı olan)
Problemlər:
  [ciddiliyi] <problem> — <niyə problemdir>
  Əsaslandırma: <mənbə: veb prinsipi / Agromanager müqayisəsi / sahə reallığı>
  Təklif: <konkret dəyişiklik>
  Nəyi əvəz edir: <yeni element təklif olunursa məcburi>
```

Sonda:
1. **Prioritet siyahısı** — ən çox təsir edən 10 dəyişiklik, sıra ilə.
2. **Ardıcıllıq problemləri** — eyni şeyin fərqli ekranlarda fərqli görünməsi.
3. **Toxunulmamalı olanlar** — yaxşı işləyən və dəyişdirilməməli həllər.
4. **Rədd etdiyin öz fikirlərin** — düşündün, amma yuxarıdakı məhdudiyyətlərə görə təklif etmədin. Bu, sahibin qərar verməsi üçün faydalıdır.

---

# YEKUN QAYDA

İki mərhələni **qarışdırma**. Mərhələ 1-də dizayn barədə fikir bildirmə. Mərhələ 2-də yeni funksional bug axtarma (tapsan ayrıca qeyd et, amma əsas iş dizayndır).

Mərhələ 1 bitəndə dayan və nəticəni təqdim et. Mərhələ 2-yə keçmək üçün təsdiq gözlə.
