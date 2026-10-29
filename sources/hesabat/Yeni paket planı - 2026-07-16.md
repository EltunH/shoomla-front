# Yeni dəyişiklik paketi (16.07) — analiz, prioritet, plan

> **17.07 əlavəsi:** sonda **S2c — BEH** bölməsi (sahibin əl-test istəyi).

**Mənbə:** sahibin 24 bəndlik siyahısı. D-15 («1 cərgədə test üçün 2+ sort») = D-01 dublikatı → birləşdirildi → **23 unikal bənd**.
**Effort şkalası:** S ≤1 saat · M yarım sessiya · L tam sessiya+.

---

## 0. Mövqe — əvvəl TAM reqressiya (S0) [Əminəm]

1. Son TAM run 10.07 (#1–48). Sonrakı 6 sessiyada #49–76 yalnız nöqtəvi/scripted yoxlanıb — tam zəncir yox.
2. Bu paketin ən iri blokları (D-07 kassa/balans redizaynı, D-13 anbar bölgüsü, D-22 jurnal birləşdirmə) məhz son günlərdə ən çox dəyişmiş sahələrə toxunur. Köhnə bug redizayndan SONRA çıxsa, «yeni işin səhvi, yoxsa köhnə?» diaqnozu ikiqat baha.
3. Paket ~7-9 sessiyalıqdır — çirkli baza ilə hər sessiyaya şübhə daşınır.

**Qərar sahibindir.** Effort: 1 sessiya (scripted #1–76).

---

## 1. Dərhal cavablanan suallar (koddan tapılan faktlar)

**D-04 — «Header bildirişlər = Bildirişlər tabı?»** → Bəli, hər ikisi eyni `_alerts` mənbəyindən qidalanır — bu, düzgün dizayndır (tək həqiqət mənbəyi), amma İKİ tam siyahı saxlamaq artıqdır. **Tövsiyə:** header 🔔 = say + son 5 + «hamısına bax» keçidi; tam siyahı yalnız tabda. Effort S.

**D-08 — «Təsdiqlənmiş statusu nəyə yarayır?»** → Heç nəyə [Əminəm]: istifadəçi qeydləri héç vaxt «qaralama» olmur — status yalnız «ləğv»i fərqləndirir; «qaralama» ancaq köhnə demo seed-lərdədir. **Tövsiyə:** sadələşdir — «təsdiqlənmiş» etiketi çıxsın, yalnız «ləğv» görünsün. Real təsdiq axını (qaralama→təsdiq) rol modelinə girir — backend mərhələsinin işidir, MVP-də tövsiyə etmirəm. Sahib qərarı. Effort S.

**D-09 — «İcarə bitməsinə neçə gün qalmış xəbərdarlıq?»** → **180 gün** qalmış amber; vaxtı keçibsə qırmızı. **Tövsiyə:** 180 Tənzimləmələrə konfiq çıxsın (icarə müqavilələri 10-15 illikdir, planlaşdırma üfüqü sahibdən sahibə dəyişir). Effort S.

**D-16 — «Normaaltı qeydlər neçə gün əvvələ qədər?»** → Pəncərə **YOXDUR** — ləğv olunmamış bütün norma-altı qeydlər siqnalda müddətsiz qalır. (Hesablama: son 10 tamamlanmış qeydin ortalamasından ≥20% aşağı, ≥5 qeyd varsa.) **Tövsiyə:** siqnal siyahısına «son N gün» pəncərəsi (default 30, konfiq) — əks halda siyahı zamanla zibillənir. Effort S.

**D-22 — «Ödəniş tarixçəsi vs Kassa kitabı?»** → Tarixçə = yalnız ÖD qəbzləri (borc ödənişləri); Kitab = bütün pul hərəkətləri. 14.07-də izah əlavə olunub, amma sahib hələ də çaşırsa — izah işləməyib, struktur problemidir. **Tövsiyə:** TƏK jurnal + «növ» filtri (qəbz / hərəkət) + tarix aralığı + səhifələmə (böyük bağ üçün uzunluq problemi onsuz da həll olunmalıdır). Effort M. → S2.

---

## 2. Sessiya xəritəsi və səbəblər

### S1 — «Cavablar + xırda düzəlişlər» (1 sessiya)
*Niyə birinci: hamısı S effort, risk minimal, 5 sualın cavabı dərhal çıxır; iri redizaynlardan əvvəl stol təmizlənir.*

| # | İş | Qeyd |
|---|---|---|
| D-04 | 🔔 dropdown → say + son 5 + keçid | dublikat siyahı ləğvi |
| D-08 | status sadələşdirmə | sahib seçimindən asılı |
| D-09 | icarə həddi konfiq (default 180) | |
| D-16 | normaaltı siqnal pəncərəsi (default 30 g, konfiq) | |
| D-03 | briqada sətrində cins default «Kişi» | ⚠ risk: cins qiymətə təsir edir (rateF) — default səhv qalsa qadın günəmuzdu kişi qiyməti ilə yazılar. Sahib qəbul edirsə tətbiq olunur |
| D-17 | meyvə ikonlarının ləğvi | Fakt: emoji deyil, lucide ikonudur; alma→apple, üzüm→grape, **şaftalı→cherry (onsuz da yanlış!)**, hər yeni meyvə→apple. Hardcoded 3 meyvə skalyar deyil — neytral ikona keçirilir (8 istifadə yeri) |
| D-18 | verəcək borcda tarix OPSİONAL | A6 məcburi etmişdi; istək: yazıla bilsin, məcbur olmasın. Tarix varsa gecikmə çipləri işləyir |
| D-19 | ödəniş GÜNÜ siqnalı | hazırda yalnız keçəndən sonra «gecikib»; əlavə: tarix=bu gün → «bu gün ödəniş günüdür» — hər iki istiqamət (alacaq+verəcək) |

### S2 — «Kassa & Balanslar 2.0» (1-2 sessiya)
*Niyə bir paket: D-05/07/10/20/22 eyni səhifə/kod sahəsidir — 5 ayrı sessiyada eyni yerə girmək baha və hər dəfə reqressiya riski. Niyə S1-dən sonra: D-18/D-19 semantikası əvvəl otursun, sonra vizual yenidənqurma.*

- **D-07 redizayn** — sahibdən konkret ağrı nöqtələri gözlənilir. İlkin diaqnoz [Ehtimal]: 14.07-dən bəri səhifə 5 bölmə + kartlar + 2 jurnal + kanalları BİR axında daşıyır — sıxlıq; həll istiqaməti: alt-bölmə naviqasiyası + proqressiv açılma.
- **D-20 aging bucket-lər** — alacaqlarda 0-30 / 31-60 / 61-90 / 90+ filtr çipləri + qabarıq «N gün» + sort. Sənaye standartı (AR aging, 30 günlük intervallar; 90+ = ən yüksək risk). Mənbə: Stripe/NetSuite/Chaser.
- **D-22 jurnal birləşdirməsi** — yuxarıda.
- **D-05 işçi borcu ana ekranda** — dashboard sigCards-a «İşçilərə borc» kartı (cəm ₼ + n işçi) → klik Balanslar/İşçilər. **Ayrıca nav tabı ƏLEYHİNƏYƏM:** nav 11-dir, 12-ci tab informasiya arxitekturasını şişirdir; kart + keçid eyni dəyəri verir. Sahib israr edərsə tab da mümkündür.
- **D-10 ödəyən icazəsi** — işçi/istifadəçi reyestrində «kassadan ödəyə bilər» bayrağı; pul-çıxan bütün modallarda «Ödəyən» siyahısı = yalnız bayraqlılar + cari istifadəçi. (14.07 (v) qərar nöqtəsinin cavabı — o vaxt qəsdən süzgəcsiz idi.) «Tapşıran» siyahısı toxunulmaz.

### S3 — «Anbar strukturu + Texnika» (1 sessiya)
- **D-13 anbar bölgüsü** — kateqoriyalar: **İnventar · Gübrə-dərman · Ting · Texnika · Aqreqat**. Tətbiq: materiala `storeCat` (kataloq təsnifatından avto) + Materiallar səhifəsində kateqoriya seçici + anbar ₼ dəyəri kateqoriya-kateqoriya. Data modeli dəyişmir (transfer/FIFO işləyir) — görünüş+təsnifat qatı. ⚠ **Tənqidi qeyd:** texnika/aqreqat FİZİKİ maşınlardır və Texnika reyestrində uçotdadır — onları material stoku kimi İKİNCİ dəfə saymaq ikili uçot səhvi olar. Anbar görünüşündəki «Texnika/Aqreqat» bölməsi reyestrə güzgü-keçid olacaq, ayrıca stok YARADILMIR.
- **D-06 texnika tamamlama** — aqreqat modeli: reyestrə `növ: özügedən / aqreqat` + aqreqatda «qoşulduğu texnika»; iş qeydində texnika+aqreqat cütü seçimi. Qalan boşluqlar sahibin «nə çatışmır» cavabına bağlıdır (sual formda).

### S4 — «Aqro paket» (1-2 sessiya)
- **D-01 (=D-15) cərgədə çoxsortluluq** — kod tarixində «seqmentdə 2 sort» 03.07-də bağlanıb → dəstək qismən VAR [Ehtimal — sessiya başında yoxlanır]. İş: limiti 2→N qaldır + cərgə detalında sort-sort bölgü + «test cərgəsi» ssenarisi. **Aqronomik əsas:** cərgə içinə fərqli sort/tozlayıcı əkmək real praktikadır — tozlayıcılar cərgə İÇİNDƏ ~1:16 nisbətində, «hər 3-cü ağac hər 3-cü cərgədə» sxemləri, 7-10% tozlayıcı payı (Penn State, Dalival, MU Ext.) + sınaq (trial) əkmələri.
- **D-11 ağac çıxarılması** — mövcud «ağac itkisi» (03.07) üstünə: səbəb kataloqu («məhsuldar deyil — çıxarıldı», «xəstəlik», «mexaniki zədə»…) + tarix + kvartal ağac sayı/cərgə xəritəsinə təsir + audit izi. D-23 ilə opsional link (çıxarılma ziyan qeydi doğura bilər).
- **D-21 wizard 4-cü addım** — statik material siyahısı → tam redaktə (sətir sil/əlavə/miqdar) + hamısı opsional + «keç» yolu. Fəlsəfə: sistem təklif edir, məcbur etmir.
- **D-14 intensivlik** — **CAVAB (araşdırma):** təsnifat sıxlıqladır: ənənəvi (~180-400 ağac/ha, tam məhsul 12-14 ilə), intensiv (gavalıcalı calaqaltı, 3-cü ildən məhsul), super-intensiv (≥1500-2500+ ağac/ha); məhsuldarlıq fərqi dramatikdir (ənənəvi 6-8 t/ha vs yüksək sıxlıq 40-60 t/ha). **Lazımdırmı: BƏLİ, yüngül formada** — bizdə rowSpace+treeGap onsuz da var → sistem ağac/ha-nı ÖZÜ hesablayır → kvartal kartında avto-etiket («İntensiv · ~1250 ağac/ha») + istəyə bağlı əl override. Yeni məcburi input SIFIR. Dərin model (calaqaltı, şpaler) — backend-sonrası. Fayda: AKEA subsidiya/benchmark dili (H3 subsidiya işinə hazırlıq).

### S5 — «Proqnoz + Ziyan» (1 sessiya)
- **D-12 gözlənilən məhsul → maya proqnozu** — ⚠ **Tənqidi qeyd:** 13.07-də proqnoz-bar demo etibarı üçün QALDIRILMIŞDI (yalnız fakt). Bu istək onu geri gətirməməlidir: fakt göstəriciləri toxunulmaz; Maya jurnalına AYRICA, açıq «PROQNOZ» etiketli blok: əkmə/mövsümdə «gözlənilən məhsul (t)» — ƏL inputu (sahib/aqronom) → **proqnoz maya = cari yığılmış xərc ÷ gözlənilən ton**; fakt gəldikcə «fakt vs proqnoz» müqayisəsi. Avto-proqnoz YOX — məhsuldarlıq intensivlikdən kəskin asılıdır, uydurma rəqəm etibarı öldürür.
- **D-23 ziyan jurnalı** — **Uçot mövqeyi (araşdırma):** qəza itkiləri (casualty loss) adi əməliyyat xərcindən AYRI kateqoriyadır və ayrıca hesabat olunur — sahibin «bu məsrəf deyil» intuisiyası mühasibat praktikası ilə üst-üstə düşür. Model: ayrıca **Ziyan** jurnalı — tarix, bağ/kvartal, obyekt (ağac / material / texnika / infrastruktur — məs. parşinka), miqdar, dəyər ₼ (partiya qiymətindən avto və ya əl), səbəb, məsul (opsional), iş qeydi linki (opsional). Hesabat: haqq-hesabda aylıq «Ziyan» sətri — Məsrəfdən ayrı, **maya hovuzuna GİRMİR**. İnteqrasiya: «yararsız» stok köçürməsi ziyan qeydi təklif edir; D-11 çıxarılma linki.

### S6 — «Import» (1-2 sessiya) — QƏSDƏN SONDA
- **D-02 Excel import** — *niyə sonda:* import hədəf data modellərinə yazır; D-13/D-01/D-11 modeli tərpədir — import onlardan SONRA yazılmalıdır, yoxsa iki dəfə yazılar. İstəsən qabağa çəkilə bilər, amma bu texniki borc yaradır.
- **Texniki qərar (sahib təsdiqinə):** v1 = **CSV faylı + Excel-dən birbaşa COPY-PASTE** (yapışdırılan cədvəl oxunur) — real Excel iş axınını kitabxanasız örtür, mobil buildə problemsiz girir. Native .xlsx parsing prototipdə böyük risk/həcmdir (build ~2× böyüyər) → backend specinə (H3-ün mövcud «.xlsx yoxlanır, olmasa backend» xətti ilə üst-üstə).
- **Axın (sənaye standartı):** fayl → sütun uyğunlaşdırma (header əsaslı; avto-təklif + əl düzəlişi) → TAM validasiya (yazmazdan əvvəl bütün fayl; sətir-sətir xəta) → önizləmə → yazma; nümunə şablon faylı düymənin yanında. (csvbox / Flatfile / appmaster mənbələri.)
- **Hədəf növləri (sahib seçimi):** ən dəyərli — Reyestr (işçi/material/sort/kontragent); kassa əməliyyatları maliyyə semantikasına görə riskli → 2-ci mərhələ.

---

## 3. Xülasə sıra

**S0 reqressiya (təsdiqlə) → S1 cavab+xırda (D-03/04/08/09/16/17/18/19) → S2 Kassa&Balanslar 2.0 (D-05/07/10/20/22) → S3 Anbar+Texnika (D-06/13) → S4 Aqro (D-01/11/14/21) → S5 Proqnoz+Ziyan (D-12/23) → S6 Import (D-02).**

Hər sessiyanın sonu: canlı test + Checklist # (davamı #77+) + MOBİL rebuild ×2 + wiki/log. Ümumi: ~7-9 sessiya.

---

## 4. Mənbələr (web araşdırması)

- **Aging:** Stripe, NetSuite, Chaser, Emagia — 0-30/31-60/61-90/90+ standart 30-günlük bucket-lər; 90+ ən yüksək risk.
- **İntensivlik:** NC State Extension (yüksək sıxlıq >150-180 ağac/akr, 2-3 ildə məhsul); elmi icmal (intensiv ≥2500 ağac/ha); agrifarming.in (ənənəvi 178-400 ağac/ha, 6-8 t/ha vs 40-60 t/ha); Virginia Tech (ənənəvi tam məhsul 12-14 il).
- **Cərgədə çox sort / tozlayıcı:** Penn State Extension (cərgə içi crabapple ~1:16; «hər 3-cü ağac hər 3-cü cərgədə»), Dalival/INRAE (7-10% tozlayıcı), MU Extension (cərgədə 8-10 ağacdan bir).
- **Ziyan uçotu:** IRS Pub 225 / Form 4684, universitet extension mənbələri (USU, UNL, OSU) — casualty loss adi əməliyyat xərci deyil, ayrıca hesablanır/hesabat olunur.
- **Import UX:** csvbox, Flatfile/Smashing, appmaster, ImportCSV — file→map→validate→submit; header-əsaslı mapping; tam-fayl validasiyası; şablon fayl.

---

## 5. Sahib cavabları — 16.07 (form) ✅

1. **S0 reqressiya: BƏLİ, birinci** — bu sessiyada icra olunur. **Sıra S1→S6: OK.**
2. **D-07:** «çaşdıran bir şey yoxdur, düzəlib demək olar — yenə də gözdən keçir»: senior QA + senior Developer + senior Dizayner + adi istifadəçi + mütəxəssis biznesmen kimi ÇOXROLLU AUDİT + səbəbli tövsiyələr (S2-nin ilk addımı).
3. **D-06:** sahib özü də bilmir → «webdə araşdır, gör necə olmalıdır» — S3 başında FMS texnika-modulu benchmark araşdırması.
4. **D-02:** hədəflər — HAMISI (İşçilər · Materiallar/qalıqlar · Sortlar · Kontragent+borclar · Kassa əməliyyatları · Əkmələr/kvartallar); format — **CSV + Excel-dən yapışdırma** təsdiqləndi.
5. **D-08:** sadələşdir (etiket çıxsın, yalnız «ləğv») ✅ · **D-03:** «kişi default» interpretasiyası təsdiq ✅ · **D-22:** birləşdir — tək jurnal + növ filtri ✅ · **D-09:** konfiq, default 180 ✅.
6. **D-16 normaaltı — DƏYİŞDİ:** sabit pəncərə YOX — **dövr seçici (günlük / həftəlik / aylıq)**: istifadəçi dünən 7 qeyd görüb, bu gün 8 görəndə fərqi yadda saxlamalı olmasın — dövrü özü seçir, siqnal siyahısı ona uyğun süzülür. (S1-də UI seçici kimi qurulacaq.)
7. **«Fable»** — model seçimi imiş, mövzu bağlandı.

---

## S2c — BEH (nisyə satışda ilkin ödəniş) — sahib istəyi 17.07 [PLAN]

**Nə:** nisyə verəndə müştəri çox vaxt beh atır — indi yazmağa yer yoxdur (satışı borc yazıb ayrıca ÖD almaq = 2 addım + unutqanlıq riski).
**Necə (R-24 təkrar istifadəsi — «qismən maaş ödənişi» pattern-i, 13.07):**
1. Gəlir modalı, pay=Nisyə: **«Beh — indi alınan»** opsional məbləğ (0 ≤ beh < satış məbləği; beh=məbləğ → «nağd seç» bloku).
2. Beh > 0 → **«Qəbul edən» məcburi** (R-26: pul kassaya girir).
3. Save: satış TAM məbləğlə borc + avto **HƏDƏFLİ ÖD** (dir=in, recId=satış) beh məbləği ilə — FIFO pozulmur, zəncir çipi düz qalır (satışlar Y − ödənişlər Z).
4. Jurnalda 2 sətir: satış (pul hərəkəti yox) + ÖD qəbzi; qeyd detalında «BU QEYDİN ÖDƏNİŞLƏRİ»ndə beh görünür; F-N1 due çipi qalıq üstündə işləyir.
5. **Sahib cavabı (17.07):** alış nisyəsində də OLSUN — «məcbur deyil, amma belə olması ehtimalı yüksəkdir» → hər iki istiqamət: satışda beh alırıq (ÖD dir=in), alışda beh veririk (ÖD dir=out, «Ödəyən» məcburi).
**Effort:** M (yarım sessiya). **Yoxlama:** beh-li satış → nisyə qalığı = məbləğ − beh · kassa qalığı +beh · ləğv zənciri (satış ləğvi → ÖD-yə xəbərdarlıq).

---

## S2d — İŞÇİ ÖDƏNİŞ QRAFİKİ (pay schedule) — web-araşdırma 17.07 [SAHİB TƏSDİQİ GÖZLƏYİR]

**Problem:** işçi borclarının due tarixi yoxdur → «bu tarixə qədər nə verməliyəm» cəmi, «BU GÜN ödəniş günü» siqnalı və gecikmə çipi işçilərdə işləmir.
**Araşdırma nəticəsi:** dünya payroll standartı = qeyd-qeyd due YOX, **ödəniş qrafiki** (dövr + təyin olunmuş ödəniş günü): iş dövr ərzində yığılır, razılaşdırılmış gündə ödənilir; kənd təsərrüfatında ən yayğını HƏFTƏLİK. Sahibin təsviri ilə birəbir («əvvəl danışıq olur — həftəlik veriləcək»).
**Təklif:**
1. Tənzimləmələr: **default işçi qrafiki** — dövr (həftəlik / 2 həftəlik / aylıq) + gün (həftənin günü / ayın günü); default: həftəlik · Cümə.
2. Tərəf-səviyyəli override (Balanslar sətrindən / Reyestr işçi kartından) — briqada fərqli razılaşıbsa.
3. Sistem hər açıq işçi borcu üçün due-nu ÖZÜ törədir: qeyd tarixindən SONRAKI ilk qrafik günü. Manual giriş yoxdur.
4. Bununla avto işə düşür: F-N5 aralıq cəmi (işçilər daxil) · D-19 «BU GÜN ödəniş günü» (qrafik günü = bu gün → amber + cəm) · gecikmə çipi (qrafik günü keçib, borc açıqdır).
5. Aylıq maaşlılara toxunulmur (öz ay mexanizmi var); qrafik günəmuzd/briqadalara aiddir.
**Niyə bu, niyə qeyd-qeyd due yox:** razılaşma daimidir, qeyd-qeyd deyil — hər iş qeydinə tarix yazdırmaq real istifadədə boş qalacaqdı; qrafik 1 dəfə qurulur, hər şey törəyir.
**Effort:** M–L. **Status:** ✅ SAHİB TƏSDİQLƏDİ (17.07): «hə əla, bu cür dəyişərik» — S2c (Beh) ilə birlikdə növbəti kod sessiyasında. Açıq detal: həftəlik günün defaultu (Cümə?) — sahibdən soruşulacaq.
8. Köhnə açıqlar qüvvədə: B1–B5 (15.07 sənədi) · aqronom 3 cavabı · G3 qalıq hesabatı (#72, #64–67 telefonda).
