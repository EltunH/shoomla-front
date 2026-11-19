# Sahib qeydləri: 29 task (30.09.2026)

Hər task sizin qeydinizin sırası ilə gedir. Hər birində bunlar var: **Növ** (İzah / Səhv / Dəyişiklik / Araşdırma), **Prioritet** (P1 pul-data · P2 gündəlik iş · P3 redizayn · P4 aqronom cavabından asılı), **Ölçü** (S/M/L), indiki vəziyyət, nə edirik, nə etmirik və sizə suallar.

Status: **hamısı təsdiq gözləyir.** Kodda heç nə dəyişməyib.

---

## Task 1: İntensiv söhbəti qarışıqdır
**Növ:** Dəyişiklik · **P3** · **M**
- **İndi:** kvartalda intensivlik sıxlıqdan avtomatik hesablanır: 10 000 ÷ (cərgə arası × ağac arası). 400-dən az = Ənənəvi, 400–1499 = İntensiv, 1500 və çox = Super-intensiv. [Ehtimal: sizin dediyiniz ekran budur]
- **Edirik:** ekranı sizinlə birlikdə sadələşdiririk.
- **Etmirik:** hədləri (400/1500) aqronomsuz dəyişmirik.
- **Suallar:** ① Hansı ekrandır? Skrinşot göndərin. ② Nə qarışıqdır: terminlər, rəqəmlər, yoxsa yerləşmə?

## Task 2: Tozlandırıcı ağaclar və cərgə uzunluğu — ☑ İZAH VERİLDİ (07.10, kod yoxdur; sual aqronoma)
**Növ:** İzah · **P4** · **S**
- **Cavab [Ehtimal]:** cərgənin uzunluğu fiziki ölçüdür və dəyişmir (150 m olaraq qalır). Tozlandırıcı ya cərgədəki ağacın yerini tutur (məsələn hər 10-cu ağac), ya da eyni aralıqla əkilir. 150 m cərgəyə 10 əlavə ağac ancaq aralığı kiçildəndə sığa bilər. Sistemdə tozlandırıcı cərgəyə ikinci sort kimi yazılır, bu imkan artıq var.
- **Edirik:** koda toxunmuruq. Sualı aqronoma əlavə edirik.
- **Sual:** Sizin bağda tozlandırıcı ağacın yerini tutur, yoxsa ayrıca yerə əkilir?

## Task 3: Kişi və qadın üçün iş ortalaması — ☑ İZAH ƏLAVƏ OLUNDU (07.10)
> **Klik tur:** Reyestr → Əməliyyatlar → istənilən iş növü → detal → «Necə hesablanır» sətri: adambaşı/gün = həcm ÷ nəfər; median = son 10 qeyd; kişi/qadın ayrılmır.
>
**Növ:** İzah · **P4** · **S**
- **İndi [Ehtimal]:** ortalama belə hesablanır: eyni iş növündə son qeydlərdə bir nəfərin gündəlik işinin medianı. Cins üzrə ayrılmır. Gündəlik haqq isə cinsə görə fərqlidir (kişi 25 / qadın 18, kataloqdan).
- **Edirik:** ekranda «necə hesablanır» izahı. Cins üzrə ayırmağı yalnız məhsuldarlıq fərqi təsdiqlənsə edirik.
- **Sual:** Kişi və qadın eyni işdə fərqli normada işləyir? Bunu siz deyirsiniz, yoxsa aqronom?

## Task 4: İşi bitməmiş texnikanı başqa işə təyin etmək — ☑ İCRA OLUNDU (06.10)
> Cavab: motor-saat hər işdə ayrıca. Özüm yoxladım: 2/2.
> **Klik tur:** 1. Sahə işləri → «+ Yeni» → Texnika: tamamlanmamış («gözləyir») işi olan texnikanı seçin → altında sarı yazı: «… bitməmiş işdədir: Sİ-№ · iş · tarix. Saxlamaq olar — motor-saat hər işin Tamamlamasında ayrıca yazılır.» 2. Başqa (boş) texnikanı seçin → sarı yazı itir. Saxlama bloklanmır.
**Növ:** Dəyişiklik · **P2** · **S**
- **İndi:** kodda yoxlanacaq.
- **Edirik:** icazə veririk, amber xəbərdarlıqla: «bu texnika Sİ-№ işindədir».
- **Etmirik:** sərt blok qoymuruq. Səbəb: pul bütövlüyü məsələsi deyil (dizayn dili belə deyir).
- **Sual:** Motor-saat iki iş arasında necə bölünsün? Hər işdə ayrıca yazılsın?

## Task 5: Kassadan kim pul verə və ya qəbul edə bilər — ☑ İCRA OLUNDU (30.09)
> Cavablar: 1A · 2 bəli · 3 köçürmə yalnız sistem istifadəçisi · 4A (gizlənir) · 5 bəli. Yer: Reyestr → Sistem girişi & Rollar / İşçilər → «Kassa icazəsi».
>
> **Klik tur (Sahib kimi daxil olun; üst seçicidə Quba Bağı):**
> 1. Reyestr → Sistem girişi & Rollar. «Kassa icazəsi» sütununda hamıda «İcazə yoxdur» yazılmalıdır, Sahibdə «Sahib — hər yerdə».
> 2. Sahib sətrindəki yazıya klikləyin → «Sahib həmişə icazəlidir» bildirişi çıxır, modal açılmır.
> 3. Rəşad Hüseynov → «İcazə yoxdur» → modal açılır. Quba Bağı → «Pul verir» açın → bildiriş çıxır, cədvəldə «verir» yazılır.
> 4. Maliyyə → Məsrəf → Yeni → «Ödəyən» siyahısı: Sahib + Rəşad görünür, başqa heç kim görünmür.
> 5. Maliyyə → Gəlir → Yeni (nağd) → «Qəbul edən» siyahısı: yalnız Sahib (Rəşadın qəbul icazəsi yoxdur).
> 6. Reyestr → İşçilər → bir işçidə «Kassa icazəsi» → modalda yalnız işçinin öz bağı görünür + «köçürmədə seçilmir» qeydi. «Pul qəbul edir» açın.
> 7. Addım 5-i təkrarlayın → həmin işçi indi «Qəbul edən» siyahısındadır.
> 8. Kassa & Balanslar → bağlararası köçürmə → «Ödəyən» siyahısı: işçi YOXDUR, yalnız sistem istifadəçiləri (Sahib, Rəşad).
> 9. Üst seçicini ikinci bağa keçirin → Məsrəf → Yeni → «Ödəyən»: Rəşad YOXDUR (icazə yalnız Qubadadır).
> 10. Audit jurnalı → «kassa icazəsi verildi» sətirləri (kim · bağ · istiqamət) görünür.
> 11. Brauzer səhifəsini yeniləyin → Reyestrdə icazələr yerindədir (yaddaşda qalıb).
> 12. Test icazələrini söndürün, ya da real işçilərə real icazə verin.
**Növ:** Dəyişiklik · **P1** · **M**
- **Edirik:** İstifadəçilər bölməsində hər şəxs üçün iki icazə: «Pul verə bilər» və «Pul qəbul edə bilər». İcazəsi olmayan üçün sərt blok. Səbəb: bu pul bütövlüyüdür.
- **Suallar:** ① İcazə hər bağ üçün ayrıca olsun? ② Bağlararası köçürmə də bu icazəyə daxildir?

## Task 6: Ağacı çıxarıb başqa yerdə basdırmaq
**Növ:** Araşdırma + Dəyişiklik · **P4** · **M**
- **Cavab [Ehtimal]:** ağac yaşayırsa, bu ziyan deyil, yerdəyişmədir: köhnə yerdə −1, yeni yerdə +1, dəyəri də onunla gedir. Ağac sonra quruyarsa, onda itki yazılır.
- **Edirik:** kvartalda «Ağacı köçür» əməliyyatı. Səbəb «Köçürüldü» olur, itki sayılmır.
- **Etmirik:** köçürməni itki kimi yazmırıq. Səbəb: ziyan hesabatını şişirdir.
- **Suallar:** ① Bu nə qədər tez-tez olur? ② Yalnız say köçsün, yoxsa dəyər (maya) də?

## Task 7: «Məhsuldarlıq ili» özündən 25/18 yazır — ☑ ARTIQ VAR (06.10)
> Kod dəyişmədi: Əkmə formasında sahə «Məhsuldar ömür (il) — istəyə görə» adlanır, 25/18 dəyər kimi yazılmır. Boz «boşsa standart: 25 il — Alma» göstərilir; redaktədə yalnız əllə yazılmış dəyər doldurulur.
> **Klik tur:** Əkmələr → «+ Əkmə» → «Məhsuldar ömür (il)» xanası boşdur, içində boz «boşsa standart: 25 il» → dəyişmək üçün rəqəm yazın.
**Növ:** Səhv (etiket) · **P2** · **S**
- **İndi [Ehtimal]:** 25 (alma) və 18 (şaftalı) ağacın ömrünün defolt dəyəridir, məhsuldarlıq ili deyil. Məhsuldar il ayrıca hesablanır: əkmə ili + 3 (ənənəvi almada + 5). Etiket yanlış yönləndirir.
- **Edirik:** etiketi «Məhsuldar ömür (il)» edirik. Defolt dəyər boz rəngdə «standart» kimi görünür.
- **Sual:** Defolt dəyər ümumiyyətlə olsun, yoxsa sahə boş qalsın?

## Task 8: Sürücü günəmuzd işçi də ola bilər — ☑ İCRA OLUNDU (06.10)
> Cavab: A (adla) · ödəniş gündəlik və motor-saat, hər ikisi. Özüm yoxladım: 3/3.
> **Klik tur:** 1. Reyestr → İşçilər → «Yeni qeyd» → Aylıq maaşlı → «Sürücü» quşu → Ödəniş rejimi: «Günəmuzd (₼/gün)» → «₼/gün» xanası (məcburi). 2. Sahə işi → texnika + bu sürücü → «Tamamla» → mavi «Sürücü haqqı: 40 ₼ — … 40 ₼/gün (günəmuzd)». 3. Eyni gün ikinci işdə: «bu günün günəmuzdu başqa işdə artıq yazılıb; ikinci dəfə yazılmır». Günəmuzd sürücü aylıq maaş siyahısına və davamiyyət seçiminə düşmür.
**Növ:** Dəyişiklik · **P2** · **M**
- **Ziddiyyət:** günəmuzd işçilər sistemdə adsızdır (09.07 qərarı). Sürücü isə adla yazılır.
- **Variantlar:** A. Günəmuzd sürücü adla qeydə alınır. İstisna yalnız sürücülər üçündür. B. Sürücü sahəsi sərbəst mətndir.
- **Tövsiyə: A.** Səbəb: B-də motor-saat və əmək borcu şəxsə bağlanmır.
- **Suallar:** ① A, yoxsa B? ② Günəmuzd sürücü necə ödənilir: gündəlik, yoxsa motor-saatla?

## Task 9: Kvartal redaktəsində materiala toxunmaq olmur — ☑ İCRA OLUNDU (06.10)
> Cavab: yararsızda hər dəfə soruşulsun — ziyan, yoxsa maya. Özüm yoxladım: 5/5.
> **Klik tur:** 1. Bağlar & Torpaq → kvartal → cərgə seçin → material sətirlərinin altında «Anbara qaytar» · «Yararsız» (yalnız sizin yazdığınız qeydlərdə). 2. «Yararsız» → başlıq «Yararsız — ziyan, yoxsa maya?», düymə boz «Seçin». 3. «Maya» → «Mayaya yaz» → yazılan miqdar ayrılır, qalanı sahədə qalır; audit «yararsız → maya … (60 ₼)». Maliyyə → Maya → kvartalın izahatında «Yararsız material» sətri (cavan kvartalda sərmayəyə gedir). 4. «Ziyan» → Ziyan jurnalında «Kvartaldan yararsız — …». 5. «Anbara qaytar» → miqdar anbara keçir, qeyd «kvartaldan qaytarılıb». Qiymətsiz materialda dəyər 0-dır (Toplu qiymət ilə düzəlir).
**Növ:** Dəyişiklik · **P2** · **M**
- **İndi:** bu qəsdəndir (21.07 qərarı). Materialın sayını redaktədə dəyişmək anbarı pozur.
- **Edirik:** kvartal detalında hər material sətrinə «Anbara qaytar» və «Yararsız» düymələri. Yararsız material Ziyan jurnalına «Material» kimi düşür.
- **Etmirik:** redaktə formunda materialın sayını açmırıq.
- **Sual:** Yararsız material həmişə ziyan sayılsın?

## Task 10: Ağac itkisinin səbəbi Reyestrdə yoxdur — ☑ İCRA OLUNDU (06.10)
> Cavab: hər bağ üçün ayrı. Özüm yoxladım: 4/4.
> **Klik tur:** 1. Reyestr → «İtki səbəbləri» → 5 baza səbəb. 2. «Yeni qeyd» → məs. «Dolu» → sətir «istifadəçi əlavəsi». 3. «Quruma» açarını söndürün → Əkmələr → itki formasında «Quruma» yoxdur, yeni səbəb var. 4. Başqa bağa keçin → yeni səbəb yoxdur, «Quruma» var. İtki formasında «+ Başqa səbəb…» ilə yazılan da bu bağın siyahısına düşür.
> **Yan tapıntı (düzəldi):** «Başqa səbəb» siyahısı səhifə yenilənəndə oxunmurdu (22.07-dən), Aqronom hədəf siyahısı (06.10) da itirdi. Hər ikisi düzəldi; real datada boş idi, itki yoxdur.
**Növ:** Dəyişiklik · **P2** · **S**
- **İndi:** 5 baza səbəb var, üstəlik formada yeni səbəb əlavə etmək olur. Reyestrdə ayrıca tab yoxdur.
- **Edirik:** Reyestrə «İtki səbəbləri» tabı əlavə edirik.
- **Sual:** Səbəblər hər bağ üçün ayrı olsun (25.09 Faza 2 qaydası kimi), yoxsa ortaq?

## Task 11: Kağız-dəftər prinsipi səhvə yol açarmı? — ☑ İCRA OLUNDU (30.09)
> Cavablar: 1B · 2 bəli · 3 tərəf, maliyyə kateqoriyası, material, sort. Özüm yoxladım: 7/7.
>
> **Klik tur:**
> 1. Maliyyə → Kassa & Balanslar → «Verəcək — kənar» → Təchizatçı: «Yara Azerbaijan» 25 ₼, «gecikib 75 gün». Cəmi yadda saxlayın (507 ₼).
> 2. Reyestr → Təchizatçılar → Yara Azerbaijan → qələm. Aşağıda sarı izah: «Köhnə qeydlər dəyişdirilmir… hesabatda BİR sətirdə». Adı «Yara AZ MMC» edin → Yadda saxla.
> 3. Kassa & Balanslar → Təchizatçı: tək sətir «Yara AZ MMC» 25 ₼, köhnə ad yoxdur. Cəm yenə 507 ₼.
> 4. Maliyyə → Məsrəf → cədvəl: Yara sətirlərində «Yara AZ MMC», altında boz «qeyddə köhnə ad: Yara Azerbaijan».
> 5. Xəbərdarlıqlar: «Yara AZ MMC — ödəniş gecikib» və «Yara AZ MMC — tara … kənarda». Köhnə ad yoxdur.
> 6. Audit jurnalı: «redaktə edildi · təchizatçı: Yara Azerbaijan → Yara AZ MMC · Quba Bağı».
> 7. Səhifəni yeniləyin → 3–5 eyni qalır.
> 8. İstəsəniz adı geri qaytarın — köhnə qeydlər onsuz da köhnə adla yazılı qalıb.
**Növ:** İzah + Dəyişiklik · **P1** · **M**
- **Cavab [Əminəm]:** prinsip pul və tarixçə üçün düzgündür. Mühasibatda da belədir: yazılmış qeyd dəyişmir, səhv ləğv qeydi ilə düzəldilir.
- **Risk [Ehtimal]:** qeydlər adı mətn kimi saxlayır. Reyestrdə ad dəyişəndə axtarış və hesabat eyni şeyi iki ad altında bölür.
- **Edirik:** qeyd ID-yə bağlanır, hesabat ID üzrə toplayır. Qeyddə yazıldığı andakı ad da saxlanır.
- **Sual:** Təsdiq edirsiniz?

## Task 12: Maliyyə kateqoriyalarında «Kanal» nədir? — ☑ İCRA OLUNDU (06.10)
> **Klik tur:** Reyestr → Maliyyə kateqoriyaları → çip «Satış kanalı · N» + altında bir cümlə izah. Maliyyə → Gəlir: filtr «Satış kanalı — hamısı», cədvəl sütunu və satış formasında «Satış kanalı». Cədvəlin «Tip» sütununda «Kanal» sözü qalıb (daxili açar).
**Növ:** İzah · **P2** · **S**
- **Cavab [Əminəm]:** kanal satış yoludur: bazar, topdan, ixrac və s. Gəlir qeydində seçilir, hesabatda «hansı yolla nə qədər satdıq» sualına cavab verir.
- **Edirik:** tabın adını «Satış kanalı» edirik, üstünə bir cümləlik izah yazırıq.
- **Sual:** Ad dəyişsin?

## Task 13: Texnikanın benzin sərfi — ☑ SƏBƏB TAPILDI + İZAH (06.10)
> Səbəb [Əminəm, kod]: bağda yanacaq çəni yoxdursa sahə səssizcə gizlənirdi. İndi Tamamlamada boz izah çıxır.
> **Klik tur:** çəni olmayan bağda texnikalı işi «Tamamla» → «Yanacaq (L) sahəsi yoxdur, çünki bu bağda yanacaq çəni qeydə alınmayıb. Texnika → Yanacaq → «+ Çən yarat»…». Quba Bağında «Əsas çən» var — orada sahə görünür.
**Növ:** İzah (artıq var) · **P2** · **S**
- **İndi [Əminəm, wiki]:** texnikalı işi tamamlayanda «yanacaq (L)» sahəsi çıxır. Çən seçilir, yanacaq həmin işə bağlanır və mayaya düşür.
- **Edirik:** sahənin niyə görünmədiyini yoxlayırıq. Ehtimal ki, bağda çən qeydə alınmayıb.
- **Sual:** Bu sahəni görmüsünüz?

## Task 14: Tamamlamada bir neçə material yazmaq — ☑ ARTIQ VAR (01.10)
> Klik tur: Sahə işləri → material tələb edən iş (məs. Dərmanlama) → «İşi tamamla» → «Material sərfi» → «+ material» bir neçə dəfə → hər sətirdə partiya seç + miqdar. Görünmürsə: Reyestr → Əməliyyatlar → həmin iş növündə «material tələbi» açılmalıdır. Test: 2 sətir ✓.
**Növ:** Dəyişiklik · **P2** · **M**
- **İndi:** kodda yoxlanacaq.
- **Edirik:** «+ material» ilə çox-sətirli sərf. Hər sətrin öz partiyası olur, defolt ən köhnə partiyadır (FIFO).
- **Sual:** Yoxdur.

## Task 15: Ting və inventar anbardan necə ayrılır? — ☑ YOXLANDI + 2 DÜZƏLİŞ (01.10)
> Qayda: kateqoriya materialın adından gəlir (ting / calaq / şitil → Ting; gübrə-dərman açar sözləri → Gübrə-dərman; qalanı → İnventar).
> Düzəliş: ① «İşi tamamla» sərf siyahısında ting artıq görünmür — ting yalnız Əkmə formasından ağaca çevrilir. ② Əkmə forması indi anbarla eyni qaydanı işlədir (əvvəl yalnız «Ting…» adını tanıyırdı).
> Klik tur: 1. Material tələb edən işi tamamla → «+ material» → siyahıda «Ting (alma)» YOXDUR, Parsinka var. 2. Əkmələr → Yeni əkmə → Alma → anbardakı ting sayı görünür.
> Hesabat: 1 ✓ · 2 kodda (canlı keçilmədi). Risk: adında açar söz olmayan ting İnventar sayılar — v2 təklifi: alışda kateqoriya seçimi.
>
> **15b (sahib 01.10 «addan seçməsin, kateqoriyadan seçsin») — ☑ İCRA:**
> 3. Reyestr → Materiallar → «+ Yeni» (və ya Anbar alışında «+ Yeni material») → «Kateqoriya *»: İnventar / Gübrə-dərman / Ting.
> 4. Ting seç → «Hansı bitkinin tingi *» çıxır (Alma…). Gübrə-dərman seç → PHI və doza sahələri çıxır.
> 5. Adında «ting» olmayan ad yaz (məs. «Golden 2 yaş»), Ting/Alma seç → Əlavə et.
> 6. Anbar → həmin materialı al → Ting kartında say +1 artır.
> 7. Əkmələr → Yeni əkmə (Alma) → bu ting siyahıda görünür.
> 8. Sahə işi tamamlama → «+ material» → bu ting görünmür.
> Hesabat: 3 ✓ · 4 ✓ · 5 ✓ · 6 ✓ (4→5 qeyd) · 7 ✓ (50 ədəd) · 8 ✓. Storage bayt-dəqiq + reload.
> Əlavə tapıntı: əvvəl alınan ting partiyasına bitki yazılmırdı → Əkmədə heç görünmürdü. Düzəldi.
**Növ:** İzah · **P2** · **S**
- **Cavab [Ehtimal]:** sistem materialın növünü kataloqdan bilir. Ting əkməyə gedir, inventar sərfə.
- **Edirik:** kodda yoxlayıb təsdiqləyirik. Boşluq varsa, düzəldirik.
- **Sual:** Yoxdur.

## Task 16: Texnika və aqreqatın anbar və iş prinsipi
**Növ:** Redizayn · **P3** · **L** · (Task 17 ilə bağlıdır)
- **İndi:** texnika Anbar bölməsinin içində kart kimidir.
- **Edirik:** prinsipi sizinlə yenidən qururuq: harada yaşayır, necə işə bağlanır, motor-saat, baxım.
- **Sual:** Texnika Anbardan çıxıb ayrıca bölmə olsun?

## Task 17: Texnika bölməsinin UI-ı pisdir, özügedən və aqreqat ayrılsın
**Növ:** Redizayn · **P3** · **L**
- **Edirik:** «Özügedən» və «Aqreqat» ayrıca tablara ayrılır, UI yenidən qurulur. Əvvəl 2 variant göstərəcəyəm, sonra siz seçəcəksiniz.
- **Sual:** Ən çox nə pisdir? Skrinşot və ya bir cümlə yazın.

## Task 18: Gübrə suvarma ilə verilir (fertiqasiya) — ☑ İCRA OLUNDU (08.10)
> Sahib: B (fertiqasiya = Suvarma + material) + iş növlərinə 3 qrup (Adi iş / Suvarma / Dərman-gübrə). Özüm keçdim: 7/7 PASS.
>
> **Klik tur:**
> 1. Reyestr → Əməliyyatlar → «Qrup» sütunu: Dərmanlama və Gübrələmə «Dərman-gübrə», material tələbi «həmişə»; «Fertiqasiya» sətri yoxdur.
> 2. Sahə işləri → «Yeni iş qeydi» → iş növü siyahısında «Fertiqasiya» yoxdur.
> 3. Jurnal → yeni filtr «Bütün iş qrupları / Adi işlər / Suvarma / Dərman-gübrə» → yalnız seçilən qrupun işləri qalır.
> 4. Suvarma işi → «Tamamla» → su blokunun üstündə «Suya gübrə / dərman qatılıb (fertiqasiya)» (söndürülü). İşarələ → material bölməsi və doza yoxlaması açılır, material məcburidir.
> 5. Material + saat yaz → «İşi tamamla». Jurnalda «Suvarma · fertiqasiya», bir qeyddə su + material, haqq bir dəfə.
> 6. Aqronomluq → üsulu «fertiqasiya» olan tövsiyə → «İş qeydinə çevir» → iş növü «Suvarma»; Tamamla-da açar artıq işarəlidir.
> 7. Göllər → göl kartında düymə «Suvarma yaz» (Sahə işləri formasını açır).
>
> **Hesabat:** 1 ✓ · 2 ✓ · 3 ✓ (3 + 4 + 0 = 7/7) · 4 ✓ · 5 ✓ (Sİ-070: fert + 80 m³ + 2 əd) · 6 ✓ (AQ-006 → Sİ-071) · 7 ✓. Test datası bayt-dəqiq bərpa olundu.

**Növ:** Dəyişiklik · **P4** · **M**
- **Variantlar:** A. Bir iş: «Suvarma» və materialda gübrə. B. İki ayrı iş, bir-birinə bağlı.
- **Tövsiyə: A.** Səbəb: əslində bir əməliyyatdır, B-də əmək iki dəfə yazılar.
- **Gözləyir:** aqronom və göl cavabları, çünki su mənbəyi buna bağlıdır.
- **Sual:** A, yoxsa B?

## Task 19: Bağı və kvartalı silmək bir OK ilə olur — ☑ İCRA OLUNDU (01.10)
> Cavablar (sahib 01.10): ①–④ hamısı «bəli». Özüm yoxladım: 8/9 PASS, 9-cu bənd canlı keçilmədi (aşağıda).
>
> **Tapıntı:** sistemdə BAĞ (ferma) silmə düyməsi ümumiyyətlə yoxdur — risk yalnız kvartal silməsində idi. Bağ arxivi lazım olsa ayrıca task.
>
> **Klik tur:**
> 1. Bağlar & Torpaq → qeydi olan kvartalı seç → «Sil». Görməlisən: «Kvartalı arxivə göndər?» + bağlı qeydlərin sayı (əkmə · iş · material · maliyyə).
> 2. Səbəb boşdur → «Arxivə göndər» boz; basanda toast «səbəbini yazın», heç nə dəyişmir.
> 3. Səbəb yaz → düymə amber olur → bas. Toast «… arxivə göndərildi»; kvartal siyahıdan və KPI-lardan çıxır.
> 4. Siyahının altında «Arxiv kvartallar (1)» → aç: ad · bağ · kim/nə vaxt · səbəb.
> 5. Yeni iş / əkmə / məsrəf formasında kvartal siyahısında arxiv kvartal YOXDUR (köhnə qeydin redaktəsində cari dəyər qalır).
> 6. Maya və hesabatlar dəyişmir (köhnə xərc arxiv kvartalda qalır).
> 7. Audit jurnalı: «arxivə göndərildi · … · səbəb: …».
> 8. «Geri qaytar» (yalnız Sahibdə görünür; başqa rolda «yalnız Sahib» yazısı) → kvartal siyahıya qayıdır, audit «arxivdən qaytarıldı».
> 9. Boş kvartal (heç bir qeydi yoxdur) → köhnə qırmızı «Sil» — tam silinir.
>
> **Hesabat (real kliklər, Test bağı · Alma 1-ci kv):** 1 ✓ (3 əkmə · 6 iş · 7 maliyyə) · 2 ✓ · 3 ✓ · 4 ✓ · 5 ✓ (yeni formada yox, redaktədə cari qalır) · 6 ✓ (24 maya açarı hash eyni) · 7 ✓ · 8 ✓ (Sahib rolunda) · renderVals 5 görünüş xətasız. **Keçilmədi:** 9 (boş kvartal yox idi; kod yolu köhnədir) · 8-in qeyri-Sahib hissəsi. Storage bayt-dəqiq bərpa 296 615 + reload.
> **Qayda:** arxiv tarixindən SONRA yazılan «kvartal qrupu» xərci arxiv kvartala bölünmür; əvvəlki xərclər olduğu kimi qalır.
>
**Növ:** Dəyişiklik · **P1** · **M**
- **Edirik [Ehtimal, qəbul olunmuş praktika]:** qeydi olan obyekt silinmir, arxivə keçir. Data qalır, siyahıda görünmür. Tam silmək yalnız boş obyekt üçündür. Təsdiq pəncərəsində təsir göstərilir: «N iş, M satış bağlıdır». Agromanager-də necə olduğunu da yoxlayacağam.
- **Etmirik:** məlumatı olan obyekti tam silmirik.
- **Sual:** Arxivdəki kvartal köhnə hesabatlarda görünsün? Tövsiyə: bəli.

## Task 20: PHI, 4 interval — ☑ İCRA OLUNDU (08.10)
> Sahib: amber + məcburi səbəb · variant a (PHI + işçi girişi + suvarma; gübrə yox — dərman etiketlərində belə müddət yoxdur). Özüm keçdim: 6/6 PASS.
>
> **Klik tur:**
> 1. Reyestr → Materiallar → dərman (Gübrə-dərman) → Redaktə: «PHI (gün)», «Sahəyə çıxış — əl işləri (gün)», «Sahəyə çıxış — maşınla işlər (gün)», «Suvarma (saat)» sahələri (08.10 sahib: çıxış günlə, əl/maşın ayrı).
> 2. Əl işləri yaz (məs. 7) → saxla. Texnika seçilmiş işdə «maşınla işlər» müddəti yoxlanır.
> 3. Həmin dərmanla kvartalda Dərmanlama tamamla.
> 4. Eyni kvartalda eyni gün Budama (və ya istənilən əl işi) → Tamamla: sarı «İŞÇİ GİRİŞİ XƏBƏRDARLIĞI … X-dən təhlükəsizdir».
> 5. Səbəbsiz «İşi tamamla» → iş tamamlanmır; səbəb yaz → tamamlanır, auditdə «gözləmə müddəti pozuldu: …».
> 6. Suvarma: yalnız yağış tipli suvarmalı kvartalda xəbərdarlıq çıxır; «Damla» kvartalda çıxmır.

**Növ:** Dəyişiklik + Araşdırma · **P4** · **M**
- **Edirik:** Reyestrdə hər dərmana 4 gün sahəsi: yığım, budama, suvarma, gübrə. Aralıq bitmədən həmin iş yazılanda amber xəbərdarlıq çıxır və səbəb məcburi olur. Real praktikanı və Agromanager-i araşdırırıq.
- **Sual:** Xəbərdarlıq amber olsun, yoxsa yığımda sərt blok? Tövsiyə: amber. Səbəb: sizin dizayn dili, sərt blok yalnız pul/məntiq bütövlüyü üçündür.

## Task 21: Kassa → 5-ci tab «Nisyə», «bu gün ödəniləcəklər» olsun — ☑ İCRA OLUNDU (07.10)
> **Klik tur (özüm keçdim, PASS):**
> 1. Maliyyə → Kassa & Balanslar → ilk kart «Bu gün» (defolt seçilidir). Görməlisən: «Verəcəyik — bu gün» və «Alacağıq — bu gün» blokları.
> 2. Verəcəyik: ödəniş günü bu gün və ya keçmiş olan açıq borclar — növ, «bu gün» (sarı) və ya «gecikib N gün» (qırmızı), qeyd sayı, işçidə qrafik adı, «Ödə».
> 3. Alacağıq: ödəniş tarixi çatan nisyə qeydləri, «Ödəniş al». Yoxdursa «Bu gün heç nə yoxdur».
> 4. «Nisyə — qeyd-qeyd» kartı yerindədir (silinməsi sizə sualdır).
>
**Növ:** Redizayn · **P3** · **L** · (Task 24 ilə birlikdə)
- **Edirik:** tab «Bu gün ödəniləcəklər» olur. İçində hər qrupun öz qrafikinə görə bu günə düşən işçi ödənişləri, üstəlik bu günə düşən borclar.
- **Sual:** Müştəri nisyəsi (satış borcu) bu tabda qalsın, yoxsa ayrıca olsun?

## Task 22: Məhsulun zay çıxması (90 t yığım, 30 t zay, 5 qəpikdən satış)
**Növ:** Araşdırma · **P1** · **M** · ★ vacib
- **İlkin fikir [Ehtimal]:** standarta görə normal itki mayaya girir, anormal itki ayrıca ziyan yazılır. 33% zay çox güman anormaldır. Onda ziyan = 30 tonun maya payı − 5 qəpikdən gələn gəlir.
- **Edirik:** dərin araşdırma aparırıq və 2 variant gətiririk: rəqəmli nümunə, hesabatda necə görünəcəyi. Qərar sizindir.
- **Suallar:** ① Zay həmişə satılır, yoxsa bəzən atılır? ② Zayın hansı sorta və kvartala aid olduğu bilinir?

## Task 23: Yeni tara növündə anbar qalığını yazmaq olmur — ☑ İCRA OLUNDU (01.10)
> Qərar (sahib 01.10): A — qayıdan tara amortizasiya ilə mayaya; ilkin qalıq say + qiymət. Özüm yoxladım: 7/8 PASS, 8-ci bənd canlı keçilmədi (aşağıda).
>
> **Klik tur:**
> 1. Materiallar & Anbar → Tara → «+ Tara növü». Görməlisən: yeni sahələr «Ömür (il)» (defolt 5) və «İlkin qalıq (say)».
> 2. Ad + ilkin qalıq yaz, qiyməti boş saxla → amber «İlkin qalıq üçün qiymət yazın», «Yadda saxla» boz.
> 3. Qiymət yaz → Yadda saxla. Toast «… əlavə olundu»; Balansda həmin bağda say görünür.
> 4. Maliyyə-də yeni pul qeydi YOXDUR (ilkin qalıq pul hərəkəti deyil).
> 5. Maliyyə → Maya dəyəri → Xərc-izahat: «Tara amortizasiyası — <növ> · AAAA-AA» sətirləri (say × qiymət ÷ (ömür × 12)).
> 6. Audit: «yaradıldı · … · ömür 5 il · ilkin qalıq N × Q ₼».
> 7. Qəbzi olan növü redaktə et → «İlkin qalıq» sahəsi görünmür (yalnız Ömür dəyişir).
> 8. İtki/satış qəbzi → növbəti aylardan amortizasiya azalır (FIFO, ən köhnə partiyadan).
>
> **Hesabat (Quba · «T23-Bim» 120 × 12 ₼):** 1 ✓ · 2 ✓ · 3 ✓ (TA-029 sayim · ilkin · f:f1) · 4 ✓ (maliyyə sayı eyni) · 5 ✓ (izahatda 10 amortizasiya sətri, Quba payı 12,57 ₼) · 6 ✓ · 7 ✓ (kod şərti) · renderVals 4 görünüş xətasız. **Keçilmədi:** 8 — kod yolu var, canlı itki qəbzi yazılmadı. Storage bayt-dəqiq 298 882 + reload.
> **Məhdudiyyətlər (sənədli):** itki ziyanı hələ TAM qiymətlədir (amortizasiya olunmuş hissə çıxılmır, v2) · amortizasiya yalnız keçmiş/cari ay üçün · qiymətsiz köhnə növlər amortizasiyasızdır (qiymət yazılmalıdır).
>
**Növ:** Səhv (məntiq) · **P1** · **S**
- **Edirik:** tara növü yaradılanda «İlkin qalıq» sahəsi. Sayıma ehtiyac qalmır.
- **Sual:** İlkin qalıq qiymətlə yazılsın (mayaya gedir), yoxsa yalnız say?

## Task 24: Ödəniş günü hər qrup üçün ayrı olsun — ☑ İCRA OLUNDU (07.10)
> **Klik tur (özüm keçdim, 7/7 PASS):**
> 1. Reyestr → Günəmuzd kateqoriyaları → «Həmyəlidən gələnlər» → qələm. Görməlisən: «Ödəniş qrafiki» (Ümumi / Hər N gündən bir / Həftə günləri).
> 2. «Hər N gündən bir» → «Neçə gündən bir» boşdursa «Yadda saxla» boz. 10 yaz, ilk ödəniş günü bu gün → Yadda saxla.
> 3. Audit: «… · ödəniş qrafiki: ümumi → hər 10 gündən bir · 07.10.2026-dən».
> 4. Kassa & Balanslar → Bu gün → «Həmyəlidən gələnlər 4 nəfər» sətrində «bu gün» + «qrafik: hər 10 gündən bir».
> 5. İdarə paneli → sarı kart «BU GÜN işçi ödəniş günüdür — Həmyəlidən gələnlər 4 nəfər»; zəng sayı +1; klik → «Bu gün».
> 6. Yenidən qələm → «Hər N…» və 10 dolu açılır → «Həftə günləri» → gün seçmədən saxla → «Ən azı bir həftə günü seçin.» → Cümə → saxla. Bu gün çərşənbədir → sarı kart itir.
> 7. Səhifəni yenilə → qrafik qalır.
>
**Növ:** Redizayn · **P3** · **L** · (Task 21 ilə birlikdə, köhnə S2d narazılığı)
- **İndi:** Tənzimləmələrdə bir ümumi qrafik var (həftəlik / 2 həftəlik / aylıq + gün).
- **Edirik:** qrafik qrup üzrə olur. Məsələn: Həmyeli 10 gündən bir, Dəvəçi 5 gündən bir.
- **Sual:** «Qrup» nədir: işçi kateqoriyası, kənd, yoxsa yeni «briqada» obyekti?

## Task 25: Dövr kilidini sahib başqasına həvalə edə bilsin — ☑ İCRA OLUNDU (30.09)
> Cavab: «nə tövsiyə edirsənsə» → yalnız irəli · icazə şəxs üzrə · geri çəkmədə səbəb · Sahibə xəbərdarlıq. Özüm yoxladım: 10/10.
>
> **Klik tur:**
> 1. Reyestr → Sistem girişi & Rollar → Test Testov → «Kassa icazəsi» → aşağıda sarı blok «Dövr kilidini idarə edir» → açın. Bildiriş çıxır, cədvəldə «dövr kilidi» yazılır.
> 2. Çıxış → test@agroshefa.az ilə daxil olun → Maliyyə → tab sırasının sağında «Dövr kilidi» çipi.
> 3. Modalda boz qeyd: «Sizə həvalə edilib: yalnız irəli…». «Kilidi götür» düyməsi yoxdur.
> 4. Tarix 31.08.2026 → Saxla → «Dövr bağlandı» bildirişi, çip «Kilid: 31.08.2026».
> 5. Çipi yenə açın → 31.07.2026 seçin → qırmızı «bunu yalnız Sahib edə bilər», Saxla sönükdür. Basanda kilid dəyişmir.
> 6. Çıxış → Sahib kimi daxil olun → Xəbərdarlıqlar → «Test Testov dövr kilidini dəyişdi» sətri.
> 7. Maliyyə → çip → 31.07.2026 → sarı «Səbəb *» sahəsi. Boş Saxla → «səbəb yazın» bildirişi.
> 8. Səbəb yazın → Saxla → kilid 31.07. Audit jurnalında səbəb görünür.
> 9. Çipi açın → sarı bildiriş sətrində «Gördüm» → Xəbərdarlıqlardan sətir itir.
> 10. Sonda: kilidi özünüzə uyğun tarixə qoyun (və ya götürün), Test Testov həvaləsini söndürün.
**Növ:** Dəyişiklik · **P1** · **S** · (Task 5 ilə eyni ekran)
- **Edirik:** İstifadəçilər bölməsində «Dövr kilidini idarə edir» icazəsi. Hər dəyişiklik audit jurnalına düşür.
- **Sual:** Həvalə alan şəxs kilidi açmağı da bacarsın, yoxsa yalnız bağlamağı?

## Task 26: Köhnə xəbərdarlıqlar qalır və artır — ☑ İCRA OLUNDU (06.10)
> Cavab: istisna yoxdur — hamısı həll olanda itsin. Faktiki: siqnallar canlı hesablanır, həll olunan onsuz da itir; yığılan tarixi siqnallardır (doza kənarı, norma altı). Özüm yoxladım: 3/3.
> **Klik tur:** 1. Xəbərdarlıqlar → hər sətirdə «Görüldü» → basın → sətir itir, sayğac 21 → 20, zəng sayı da azalır. 2. Yuxarıda «'Görüldü' olanlar: 1 — göstər» → solğun görünür, «Geri qaytar». 3. Gün sayı artanda («gecikib 39 → 40 gün») gizli qalır.
**Növ:** Səhv · **P2** · **S**
- **Edirik:** həll olunmuş xəbərdarlıq avtomatik itir. «Görüldü» düyməsi olur. Köhnə xəbərdarlıqlar yığılır.
- **Sual:** Heç vaxt avtomatik itməməli olan xəbərdarlıq var? (Məsələn: gecikmiş borc.)

## Task 27: Maya → göndərmələri sonlandırmaq olmur — ☑ İCRA OLUNDU (01.10)
> Dəqiqləşdirmə (sahib 01.10): saxlama lotunda bağlama artıq var idi; problem **Maliyyə → Gəlir → Göndərmələr**-dədir — satılıb çatan yük həmişə açıq qalırdı. Özüm yoxladım: 8/9 PASS, 7-ci bənd yalnız kodda yoxlandı (aşağıda).
>
> **Klik tur:**
> 1. Maliyyə → Gəlir → «Göndərmələr — partiya mayası» → sətrə klik → pəncərənin SAĞ AŞAĞISINDA, «Bağla»-nın yanında «Göndərməni sonlandır» (yalnız Sahibdə; lot kimi).
> 2. Bas → «Göndərmə bağlansın?» pəncərəsi: tam maya + net, nə olacağı yazılır → «Təsdiqlə».
> 3. Toast «GS-… bağlandı». Kartın başlığı «PARTİYA KARTI — BAĞLANIB (tarix)»; «+ Xərc əlavə et» itir; altda «Yenidən aç».
> 4. Göndərmələr cədvəlində tarixin yanında «· bağlı»; tam maya və net donmuş rəqəmlərdir (sezon mayası dəyişsə də qalır).
> 5. Yeni məsrəfdə «başqa göndərməni də bağla…» siyahısında bağlı göndərmə YOXDUR.
> 6. Audit: «göndərmə bağlandı · GS-… · tam maya … · net …».
> 7. Bağlı göndərməyə bağlanmış məsrəf saxlananda blok toast.
> 8. «Yenidən aç» → səbəbsiz «Təsdiqlə» boz; səbəb yaz → açılır, kart yenidən canlı, audit «yenidən açıldı · səbəb: …».
> 9. Maya natamam (istehsal mayası «?») olan yük bağlanmır — toast izah edir.
>
> **Hesabat (GS-030 · Şərab Zavodu №2 · 48 ₼):** 1 ✓ · 2 ✓ (tam maya 32 · net +16) · 3 ✓ · 4 ✓ («24.09.2026 · bağlı», 32 ₼ / +16 ₼) · 5 ✓ · 6 ✓ · 8 ✓ (səbəbsiz blok, səbəblə açıldı) · renderVals 3 görünüş xətasız. **Yalnız kodda yoxlandı:** 7 (save funksiyası testdən çağırıla bilmədi) · 9 (natamam yük seçilmədi). Storage bayt-dəqiq 299 438 + reload.
> **Qayda:** bağlamaq/açmaq yalnız Sahib (lot qaydası ilə eyni) · avto-bağlama yoxdur (əl ilə).
>
> **Əlavə (01.10 · Göndərmələr bölməsi) — klik tur:**
> 10. Maliyyə → «Göndərmələr» tabı. Görməlisən: «Açıq · N / Sonlandırılmış · N / Hamısı · N», axtarış, ≤20 sətir, çoxdursa «Daha çox — N qalıb».
> 11. Gəlir tabında göndərmə cədvəli artıq yoxdur.
> 12. «+ Yeni gəlir» → Məhsul satışı formasında «Göndərmə xatırlatması (gün)» = 30.
> 13. Göndərməyə klik → kartda «Xatırlatma: [30] gün…» → 5 yaz, sahədən çıx → toast «Xatırlatma: 5 gün», audit «… 30 → 5 gün».
> 14. Hədd keçən açıq göndərmədə sətirdə amber «N gündür açıqdır · hədd X».
> 15. Sonlandır → Açıq-dan çıxır, Sonlandırılmış-da görünür.
> 16. Xəbərdarlıqlar: ≤3 göndərmə → ayrıca; çox → bir sətir «N göndərmə xatırlatma həddini keçib».
> **Hesabat:** 10 ✓ (27 → 20 + «7 qalıb») · 11 ✓ · 12 ✓ (sahə DOM-da var) · 13 ✓ (GS-030) · 14 ✓ · 15 ✓ (26/1/27) · 16 ✓ («14 göndərmə…» Quba) · DOM 679 · storage bayt-dəqiq 301 542 + reload.
>
**Növ:** Səhv (yoxlanacaq) · **P1** · **S**
- **Edirik:** səbəbi tapırıq (düymə yoxdur və ya gizli şərt var) və düzəldirik.
- **Sual:** «Sonlandırmaq» nə deməkdir: lot satılıb bitdi, xərc artıq yazılmasın?

## Task 28: Qubadan Test bağına 12 parsinka göndərmək — ☑ YOXLANDI (01.10) · PASS
> Qərar (sahib): borc. Sistem artıq belə işləyir — kod dəyişmədi.
>
> **Klik tur:**
> 1. Materiallar & Anbar → Parsinka (stolba) → «Transfer» → Quba → Test, 12 ədəd, istəyən + təhvil verən → «Transfer et». Görməlisən: «Test, Quba Bağı-a 84 ₼ borclu yazılacaq».
> 2. Anbar: Quba-da 12 azalır, Test-də «12 ədəd · 7 ₼/ədəd» yaranır.
> 3. Kassa & Balanslar → kassa jurnalında TR-003 YOXDUR (pul hərəkəti deyil).
> 4. Balanslar → Bağlararası: «Quba Bağı → Test · 12 ədəd Parsinka» 84 ₼, Test borclu.
> 5. Audit: «transfer TR-003 … dəyər 84 ₼ — Test borclu».
>
> **Hesabat (real qeyd TR-003, 26.09):** 1 ✓ · 2 ✓ · 3 ✓ · 4 ✓ (net Test → Quba 85 ₼ = 84 + KS-017 1 ₼) · 5 ✓. Maya: transferdə heç bir bağa düşmür; Test-də işlədiləndə Test-ə düşür. Borc hələ qaytarılmayıb.
**Növ:** Araşdırma (yoxlama) · **P1** · **S**
- **Edirik:** transferi yoxlayırıq: pul hərəkət edirmi, dəyər hansı bağın mayasına düşür, bağlar arası borc yaranırmı. Nəticəni hesabat kimi verəcəyik, düzəliş lazım olsa ayrıca təklif edəcəyik.
- **Sual:** Bağlar arasında material verəndə bu borcdur (qaytarılmalıdır), yoxsa sadəcə yerdəyişmə?

## Task 29: Davamiyyət tabeli bir ildə çox uzanacaq — ☑ ARTIQ VAR (01.10)
> Klik tur: Sahə işləri → «Davamiyyət tabeli» → yuxarıda ay seçimi (defolt cari ay) → başqa ay seç → sayğaclar və günlük tabel həmin aya görə dəyişir. Kod dəyişmədi.
**Növ:** Dəyişiklik · **P2** · **S**
- **Edirik:** tabel aylara bölünür, defolt cari aydır. Səbəb: performans qaydası, element sayı ~1 500-dən az qalmalıdır.
- **Sual:** Yoxdur.

---

## Qısa xülasə
- **P1 (pul-data):** 5, 11, 19, 22, 23, 25, 27, 28
- **P2 (gündəlik):** 4, 7, 8, 9, 10, 12, 13, 14, 15, 26, 29
- **P3 (redizayn):** 1, 16, 17, 21, 24
- **P4 (aqronomdan asılı):** 2, 3, 6, 18, 20
