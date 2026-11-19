# Sahibə suallar: qrup AU (Reyestr tərəflərində qalanlar, bağ seçicisi, giriş və başlıq)

> **2026-11-19: bu faylı cavablamayın.** Açıq qalan suallar yenidən yoxlanıb və bir faylda toplanıb: `docs/questions/OPEN-2026-11-19.md`. Həll olunanlar orada cədvəldədir.

Yazılıb: 2026-11-19 («Group run order», addım 2, repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Nömrələr Q421-dən başlayır: son sual Q406 idi (`MORNING_QUESTIONS.md:1819`), başqa sessiya bu arada Q407 .. Q420
əlavə edə bilər deyə onlar boş saxlanılıb.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur. «mənbə cavablayır» yazılan sualda cavabı siz və ya backend artıq vermisiniz; yalnız məlumat
üçündür, istəsəniz dəyişə bilərsiniz.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla (Sahib,
Quba Bağı; həmçinin «Bütün bağlar», Operator `kamran@`, Mühasib `test@`, QA Aqronom, QA Baxış), 1280 və 390:
`scripts/parity/s3-au/out/au1-proto-*.txt` .. `au5-proto-*.txt`. Deaktiv hesab və dondurulmuş təşkilat sizin datanızda
yoxdur: onları yalnız test brauzerinin yaddaşına yazıb yoxladım (fayl dəyişməyib). App-in bu günkü vəziyyəti (mock,
`sahib@shoomla.az`, yazı edilmədən): `out/au-app-today-1280.txt`, `-390.txt`. Draft-lar `docs/inventory/drafts/`: AU1
`registry-party-open-au1.md`, AU2 `registry-party-form-au2.md`, AU3 `shell-farm-switcher-au3.md`, AU4
`auth-forgot-refusals-au4.md`, AU5 `shell-global-search-au5.md`. Qısa yollar: `3.xx-*.md` =
`sources/uploads/agri/texniki-hesabat/03-modullar/`.

## Təklif olunan iş

### Q421 - [AUQ-0] Qrupu necə bölək

Element sətirləri: AU1 12, AU2 20, AU3 22, AU4 16, AU5 20 (cəmi 90; AU5-siz 70). Hər slice bir ekran hissəsidir:

1. AU1 (Reyestr, audit AR-07, AR-08): cədvəldə hər mətn xanası, telefonda bütün kart tərəfin detalını açır (indi yalnız
   ad).
2. AU2 (Reyestr, audit AR-12 .. AR-15): tərəf formasında «Əlavə et» 2 simvoldan aktivləşir, telefonda hərflər yazılarkən
   silinir, təchizatçı və torpaq sahibinin öz nümunə mətnləri, eyni ad olanda mövcud tərəfin seçilməsi (Q422).
3. AU3 (başlıq, audit AR-19, AR-01-in forma hissəsi): bağ seçicisinin sətirləri bir xətdə, «Yeni bağ yarat» və «Yeni bağ»
   pəncərəsi. Lisenziya, «7 / 8 bağ» sayğacı və açar Super Admin mərhələsində qalır (sizin N1 a).
4. AU4 (giriş, audit AR-25, AR-26): «Parolu bərpa et» girişdə yazılan e-poçtla açılır; deaktiv hesaba düzgün paroldan
   sonra öz mesajı (sizin OQ-7 a).
5. AU5 (başlıq, audit AR-17, böyük): ümumi axtarış mock-da: kvartal, əkmə, material, iş qeydi, maliyyə sənədi, tərəf.

- a) beş slice, bir qrup gate-i, bir push.
- b) dörd slice (AU1 .. AU4) indi; AU5 sonra, öz qrupu və gate-i ilə.
- c) yalnız AU1 .. AU4; AU5 (axtarış) İdarə paneli və Xəbərdarlıqlar modulları qurulandan sonra.

Default: b.
Tövsiyəm: b. AU1 .. AU4 kiçik, bir-birindən ayrı komponentlərdir (70 sətir LF-in 91-indən az, iki gate raunduna sığır).
AU5 altı modulun datasını oxuyur: gate onları da canlı yoxlamalı olur, brief iki dəfə böyüyür; üstəlik onun üç açıq
sualı var (Q432 .. Q434). c axtarışı səbəbsiz gecikdirir: axtarılan modulların hamısı artıq qurulub. Risk: AU2 formasını
Reyestrdən başqa altı «+ Yeni …» düyməsi də açır (Gəlir, Məsrəf, Sərmayə, Alış, Tara, kvartal bələdçisi); gate onların
hamısını canlı yoxlamalıdır (AU2 draft-ında siyahı var). A4 skanı yeni qrupu RC və RS gate-lərindən sonra başlamağı
məsləhət görür (`docs/inventory/drafts/A4-open-2026-11-19.md:229-231`): AU2 eyni Reyestr kodunu dəyişir.
Cavab:

## Faktlar (sual deyil)

- Prototipdə cədvəlin «Balans» xanası detalı açmır (yalnız onun linki Maliyyəyə aparır), Status və qələm xanaları da
  açmır; telefonda isə balans daxil bütün kart açır (P:9783-9788, P:2833; canlı `au1-proto-1280.txt` T, `-390.txt` C). App
  eyni bölgünü quracaq.
- Klaviatura üçün ad düymə olaraq qalır; sətrin qalan hissəsi yalnız siçan hədəfidir (iç-içə düymə olmasın deyə).
- Tərəf formasında, bağ formasında, seçicidə və axtarışda prototip Escape və kənar klikdə bağlanmır; app bağlayır (sizin
  OQ-18 / OQ-24, `docs/OWNER_QUESTIONS_2026-11-03.md:22`, `:43`). Dəyişmir.
- Prototipdə «Əlavə et» düyməsinə iki dəfə tez klik bir tərəf yazır (canlı N); app-də də bir sorğu gedir (sizin «sorğu
  düymələri» qaydanız, 2026-11-09).
- Prototipdə yeni bağa eyni ad («quba bağı») yazmaq olur, yoxlama yoxdur (P:8641-8646; canlı D). App ön tərəfdə yoxlamır;
  backend rədd etsə, mətni sahənin altında göstərir.
- Prototipdə şifrə ümumiyyətlə yoxlanmır: `test@` «yanlış» şifrə ilə daxil olur (canlı W). App backend-in yoxlamasını
  saxlayır.
- Prototipdə giriş ekranında heç bir toast görünmür: deaktiv hesabın qırmızı mesajı yalnız növbəti adam daxil olanda onun
  ekranında çıxır (P:4014; canlı X). Ona görə Q429-da yer soruşulur.

## AU2 Tərəf forması

### Q422 - [AUQ-AU2-1] Eyni adlı tərəf yazılanda

Sizin Q9 a: ad bir bağda üç növ arasında unikaldır, ə/e, i/ı və boşluq fərqi sayılmır (`MORNING_QUESTIONS.md:143-146`).
Prototip iki halı ayırır (P:16525-16531, P:16447-16472; canlı `au2-proto-1280.txt`):

- Eyni növdə eyni ad («bakı marketləri asc»): heç nə yazılmır, mövcud tərəf seçilir, yaşıl toast ««Bakı Marketləri ASC»
  artıq var — mövcud müştəri seçildi.», pəncərə bağlanır. «+ Yeni …» ilə Gəlir, Alış və s. formadan açılıbsa, həmin
  formaya mövcud ad düşür.
- Başqa növdə eyni ad (müştəri kimi «agrokimya mmc», o təchizatçıdır): qırmızı toast ««AgroKimya MMC» bu bağda artıq
  təchizatçı kimi var — eyni ad iki tərəfdə balansı qarışdırar. Fərqli ad yazın (məs. «agrokimya mmc (torpaq)»).»,
  pəncərə açıq qalır. Nümunədəki «(torpaq)» sözü prototipdə həmişə eynidir, müştəri üçün də.
- Adı dəyişəndə: ««Fermer Kooperativi» adlı qeyd artıq var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad
  sayılır).» və ««Yara Azerbaijan» bu bağda artıq təchizatçı kimi var — ad dəyişdirilmədi.», pəncərə açıq qalır.

App bu gün hər üç halda sahənin altında eyni xəta yazır: «Bu bağda bu adda qeyd artıq var.», pəncərə açıq qalır (canlı
`au-app-today-1280.txt` D, X).

- a) prototip kimi: eyni növdə mövcud seçilir + yaşıl toast + pəncərə bağlanır (çağıran formaya mövcud tərəf düşür);
  başqa növdə və ad dəyişəndə prototipin mətnləri, pəncərə açıq; «(torpaq)» nümunəsi tərəfin öz növünə görə dəyişir (məs.
  müştəri üçün «(müştəri)»).
- b) a, amma «(torpaq)» nümunəsi prototipdəki kimi sözbəsöz.
- c) bu günkü kimi: hər halda sahə xətası, amma mövcud adı və növünü deyən mətnlə («Bu bağda «AgroKimya MMC» adlı
  təchizatçı var.»).

Default: a.
Tövsiyəm: a. Alış və ya Gəlir formasından «+ Yeni təchizatçı» açan adam mövcud adı yazanda tərəfi seçib işinə davam edir
(prototipin 18.10 düzəlişi bunun üçündür: P:16529 şərhi «balans iki ada bölünürdü»); b müştəriyə «(torpaq)» təklif edir,
mənasızdır; c-də adam pəncərəni bağlayıb siyahıdan özü seçməlidir. Backend-dən mövcud tərəfin id-si, adı və növü lazımdır
(yeni API ehtiyacı AN-AU-1; kataloq cavabında bu artıq var, `src/features/registry/uniqueClash.ts:3-8`).
Mənbə: P:16525-16531, P:16447-16472; canlı `au2-proto-1280.txt` D, X, S, O, R; app `au-app-today-1280.txt` D, X; Q9 a;
`3.10-registry.md:93`; AN-11 (`docs/API_NEEDS.md:24`).
Cavab:

## AU3 Bağ seçicisi və «Yeni bağ»

### Q423 - [AUQ-AU3-1] «Bütün bağlar» sətrinin sözü və seçili bağın rəngi

Prototipdə «Bütün bağlar» sətrinin sağında «Org» yazılır, seçili bağ menyuda heç nə ilə fərqlənmir (P:8651, P:184; canlı
M). App-də «Təşkilat» yazılır və seçili bağın sətri açıq yaşıl fondadır (`az.json:116`; canlı `au-app-today-1280.txt` S).
Sətirlər hər iki halda bir xətə düşəcək (audit AR-19).

- a) «Təşkilat» və seçili bağın yaşıl fonu qalır.
- b) prototip kimi: «Org», fon yoxdur.
- c) «Təşkilat», fon yoxdur.

Default: a.
Tövsiyəm: a. Ekranın qalanı azərbaycancadır və prototipin özü İdarə panelində «Təşkilat üzrə ümumi göstəricilər» yazır
(P:8657); «Org» ingiliscə qısaltmadır. Fon hansı bağın açıq olduğunu menyunun içində göstərir, ekran oxuyucu da onu
«seçili» kimi oxuyur.
Mənbə: P:184-188, P:8651, P:8657; canlı `au3-proto-1280.txt` M; `src/features/farm-scope/components/FarmSwitcher.tsx:19`, `:62`.
Cavab:

### Q424 - [AUQ-AU3-2] Hər bağın rəngli nöqtəsi

Prototipdə hər bağın öz rəngli nöqtəsi var: Quba yaşıl, Şamaxı bənövşəyi, sonra yaradılan bağlar sırayla mavi, narıncı,
çəhrayı, firuzəyi, bənövşəyi-çəhrayı; altıncı yeni bağ yenə mavi olur (canlı: «AU Xaçmaz Bağı» Test ilə eyni mavi)
(P:6981-6984, P:7392; canlı S). Rəng bağın sırasından çıxır, harada saxlanmır. Backend bağları «yeni əvvəl» sırası ilə
verir (`3.01-auth.md:45`), yəni hər yeni bağda köhnə bağların rəngi dəyişərdi. App-də bütün nöqtələr yaşıldır, arxiv
bağı boz.

- a) bu günkü kimi: bir rəng (arxiv boz).
- b) prototipin 7 rəngi backend-in sırası ilə (yeni bağ gələndə rənglər sürüşür).
- c) backend hər bağa sabit rəng versin (yeni API ehtiyacı), app onu göstərsin.

Default: a.
Tövsiyəm: a. Rəng başqa heç bir ekranda bağı tanıtmır (prototipdə yalnız bu menyuda işlənir, P:185); b-də rənglər yeni
bağdan sonra dəyişir, adamı çaşdırır; c kiçik bir bəzək üçün backend işidir.
Mənbə: P:185, P:6981-6984, P:7392; canlı `au3-proto-1280.txt` M, S; `3.01-auth.md:45`; `FarmSwitcher.tsx:22-25`.
Cavab:

### Q425 - [AUQ-AU3-3] Bağ limiti dolanda «Yeni bağ yarat»

Prototipdə limit dolubsa «Yeni bağ yarat» lisenziya pəncərəsini açır: «Bağ limitiniz dolub», «Lisenziyanıza 8 bağ daxildir
və hazırda hamısı istifadədədir (8 / 8). Hər yeni bağ ayrıca biznes kimi lisenziyaya əlavə olunur — əlavə bağ açmaq üçün
bizimlə əlaqə saxlayın.», telefon, e-poçt və açar sahəsi (P:8623, P:6840-6866; canlı L). Siz lisenziya hissəsini Super
Admin mərhələsinə saxlamısınız (N1 a, `MORNING_QUESTIONS.md:81`). Backend limiti artıq yoxlayır: limit dolubsa `POST
/v1/farms` 422 `R-51` qaytarır; limiti yalnız super admin dəyişir (`3.03-land.md:136`).

- a) «Yeni bağ yarat» həmişə açılır; saxlayanda backend limit dolub desə, formada qırmızı mətn: «Bağ limitiniz dolub —
  əlavə bağ üçün Shoomla ilə əlaqə saxlayın.» (yeni mətn), forma açıq qalır.
- b) limit dolanda «Yeni bağ yarat» sətri gizlənir (bunun üçün app say və limiti bilməlidir: Super Admin hissəsi).
- c) a + mətnin altında prototipin əlaqə sətirləri (telefon və e-poçt Super Admin-də müəyyən olunanda).

Default: a.
Tövsiyəm: a. Yalnız backend-in artıq verdiyi cavabı işlədir və N1 a-ya toxunmur; b sayğacı (Super Admin hissəsini) indi
tələb edir; c üçün Shoomla-nın əlaqə məlumatı hələ yoxdur (prototipdəkilər AgroŞəfa-nın demo nömrəsidir, sizin OQ-6 a).
Mənbə: P:8623, P:8641, P:6840-6866; canlı `au3-proto-1280.txt` L; `3.03-land.md:39`, `:136`; N1 a; OQ-6 a
(`docs/OWNER_QUESTIONS_2026-11-03.md:264`).
Cavab:

### Q426 - [AUQ-AU3-4] «Yeni bağ yarat»ı kim görür — mənbə cavablayır

Prototipdə bağ əhatəsi olmayan hər istifadəçi görür, Mühasib `test@` da (P:16966; canlı R). Backend-də bağı yalnız Sahib
və Menecer yarada bilir (`3.03-land.md:39` «S M»); bağ əhatəli istifadəçi yarada bilməz, çünki yeni bağ onun əhatəsinə
düşməz (prototipin şərhi P:8641 «U3»).

- a) Sahib və bağ əhatəsi olmayan Menecer görür; qalanlar görmür.
- b) prototip kimi: əhatəsi olmayan hər kəs (Mühasib və Baxış saxlayanda backend rədd edir).

Default: a.
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil.
Mənbə: P:16966, P:8641; canlı `au3-proto-1280.txt` R; `3.03-land.md:39`.
Cavab:

### Q427 - [AUQ-AU3-5] «7 / 8 bağ» sayğacı və «Lisenziya» sətri — mənbə cavablayır

Prototipdə «Yeni bağ yarat» və «Lisenziya» sətirlərinin sağında «7 / 8 bağ» yazılır (P:192-199; canlı M). Sizin N1 a:
lisenziya və bağ limiti hissəsi Super Admin mərhələsini gözləyir.

- a) AU3-də sayğac və «Lisenziya» sətri yoxdur; Super Admin mərhələsində gəlir.
- b) indi qurulsun.

Default: a.
Tövsiyəm: a — mənbə cavablayır (N1 a).
Mənbə: P:190-200, P:16967; `MORNING_QUESTIONS.md:81`; `task_plan.md:784-786`.
Cavab:

## AU4 Giriş

### Q428 - [AUQ-AU4-1] «Yenidən göndər» düyməsi

Prototipdə «E-poçt göndərildi» ekranındakı «Yenidən göndər» heç nə göndərmir, «Parolu bərpa et» formasına e-poçtla
qaytarır (P:153, P:16739; canlı P). Backend sənədi deyir: «Yenidən göndər» `forgot-password`-u yenidən çağırır, limit
altında (`3.01-auth.md:95`). App bu gün yerindəcə yenidən göndərir, ekran dəyişmir (canlı `au-app-today-1280.txt` P).

- a) bu günkü kimi: yerindəcə yenidən göndərir.
- b) prototip kimi: formaya e-poçtla qaytarır, adam düzəldib yenidən göndərir.

Default: a.
Tövsiyəm: a. Backend sənədi belə yazır və adam bir kliklə məktubu təkrar alır; e-poçtu səhv yazıbsa «Girişə qayıt» və
«Parolu unutmusunuz?» onu formaya qaytarır (formada həmin e-poçt yazılı olacaq, AU4 P-1).
Mənbə: P:153, P:16739; `3.01-auth.md:95`; canlı `au4-proto-1280.txt` P; `src/features/auth/components/ForgotPasswordFlow.tsx:64-73`.
Cavab:

### Q429 - [AUQ-AU4-2] Deaktiv hesabın mesajı harada çıxsın

Sizin OQ-7 a: düzgün paroldan sonra deaktiv hesaba öz mesajı. Mətn prototipdən: «Bu hesab deaktiv edilib — giriş
bağlıdır. Sahiblə əlaqə saxlayın.» (P:16722). Prototipdə bu qırmızı toastdır və giriş ekranında görünmür, yalnız növbəti
adam daxil olanda onun ekranında çıxır (canlı X). App-də yanlış e-poçt / parol mesajı formanın üstündə qırmızı qutudadır
(`LoginForm.tsx:59-63`); modulsuz rol mesajı isə giriş ekranında yaşıl toastdır (sizin Q62 a).

- a) formanın üstündəki qırmızı qutuda, yanlış parol mesajının yerində.
- b) giriş ekranında qırmızı toast (modulsuz rol kimi, amma qırmızı).

Default: a.
Tövsiyəm: a. Mesaj adamın girə bilmədiyi səbəbdir: qutu qalır, toast 6 saniyədə yox olur; yanlış parol mesajı da eyni
yerdədir, adam bir yerə baxır.
Mənbə: P:16722, P:4014, P:7538; canlı `au4-proto-1280.txt` X; OQ-7 a (`docs/OWNER_QUESTIONS_2026-11-03.md:270-290`, cavab `:12`); Q62 a
(`MORNING_QUESTIONS.md:636-644`); `src/features/auth/components/LoginForm.tsx:59-63`.
Cavab:

### Q430 - [AUQ-AU4-3] Kilidlənmiş hesab (5 səhv cəhd)

Backend-də 5 səhv cəhddən sonra hesab 15 dəqiqəlik kilidlənir (`3.01-auth.md:18`); kilid üçün ayrıca mesaj sizin açıq
sualınızdır (`3.01-auth.md:107`). Prototipdə kilid yoxdur. App bu gün kilidli hesaba (`elsen@`, düzgün parol) da «E-poçt
və ya parol yanlışdır.» yazır (canlı L).

- a) bu günkü kimi: ümumi mesaj.
- b) düzgün paroldan sonra «Hesab müvəqqəti kilidlənib — {N} dəqiqə sonra yenidən yoxlayın.» (yeni mətn, backend kodu
  lazımdır).

Default: a.
Tövsiyəm: a. Kilid şifrə təxmin edənə qarşıdır: düzgün şifrəyə ayrıca mesaj versək, təxmin edən kilid vaxtı da şifrənin
düz olduğunu öyrənir və kilid mənasını itirir. Adamın öz hesabını Sahib Reyestrdə açır (kilidi aç, 3.02).
Mənbə: `3.01-auth.md:18`, `:51`, `:107`; canlı `au-app-today-1280.txt` L; `src/mocks/users.ts:48-53`.
Cavab:

### Q431 - [AUQ-AU4-4] Dondurulmuş təşkilat — mənbə cavablayır

Prototipdə təşkilat dondurulanda giriş formasında qırmızı kart «Hesabınız dondurulub … Səbəb: …» çıxır, giriş bağlanır,
açıq sessiyalar 15 saniyədə çıxarılır (P:123-129, P:16726, P:8391; canlı Z). Bu, Super Admin məhsulunun müştəri
tərəfidir: plan onu Super Admin mərhələsinin ilk addımına yazır (`task_plan.md:794-796` «frozen login P:7554»).

- a) AU4-də yoxdur; Super Admin mərhələsində (kart, mesaj və backend kodu birlikdə).
- b) AU4-də qurulsun (mock-da).

Default: a.
Tövsiyəm: a — mənbə cavablayır.
Mənbə: P:123-129, P:16726, P:8391; `task_plan.md:784-796`; `docs/OWNER_QUESTIONS_2026-11-03.md:433` (AR-29).
Cavab:

## AU5 Ümumi axtarış

### Q432 - [AUQ-AU5-1] Axtarış kimə nəyi göstərsin

Prototipdə qayda sabit yazılıb: Aqronoma heç nə, Operatora yalnız Sahə işləri və Materiallar; qalan rollara hər şey
(P:14329). Nəticədə Sahə işləri modulu olmayan Mühasib iş qeydlərini görür, QA-SEZON əhatəli Baxış Quba-nın iş
qeydlərini və bütün bağların satışlarını görür (canlı `au5-proto-1280.txt` R).

- a) backend yalnız istifadəçinin görə bildiyi modulları, pul qaydasını və bağ əhatəsini qaytarır.
- b) prototip kimi sabit qayda.

Default: a.
Tövsiyəm: a. b modul və əhatə qadağasını axtarışdan keçirir (Baxış başqa bağın sənədini görür); a bütün başqa
ekranların qaydasıdır (AN-12).
Mənbə: P:14329; canlı `au5-proto-1280.txt` R; AN-12 (`docs/API_NEEDS.md:25`); AN-25 (`:38`).
Cavab:

### Q433 - [AUQ-AU5-2] Axtarış hansı bağda

Prototipdə yalnız materiallar seçili bağa baxır; kvartal, iş qeydi, maliyyə və tərəf bütün bağlardan gəlir (P:7521,
P:14330-14342; canlı Q, A: Quba-da «Ting» yalnız Quba materiallarını, «Bütün bağlar»da Şamaxı və QA-SEZON-unkunu da
tapır). Kvartal nəticəsinə klik bağı da dəyişir, satış nəticəsinə klik dəyişmir: Maliyyə başqa bağın siyahısını açır
(canlı C).

- a) seçili bağda axtarır; «Bütün bağlar»da əhatənin bütün bağlarında; klik lazım olsa bağı dəyişir.
- b) prototip kimi.
- c) həmişə bütün bağlarda; hər nəticə bağın adını yazır, klik bağı dəyişir.

Default: a.
Tövsiyəm: a. App-də hər modul seçili bağa baxır; adam «Bütün bağlar»a keçib hamısında axtara bilər. b-də satış nəticəsi
başqa bağın ekranını açır. c də işləyir, amma Quba-da işləyən adama Şamaxı-nın qeydlərini qarışdırır.
Mənbə: P:7521, P:14330-14342; canlı `au5-proto-1280.txt` Q, A, C.
Cavab:

### Q434 - [AUQ-AU5-3] Böyük hərf və ə / i hərfləri

Prototipdə «BAKI» və «aaf meyve» heç nə tapmır (P:14328: brauzerin kiçiltməsi, ə/e, ı/i birləşmir; canlı Q). Ad
unikallığında siz ə/e, i/ı və boşluq fərqini saymamağı seçmisiniz (Q9 a).

- a) axtarış da Q9 a kimi: böyük / kiçik hərf, ə/e, i/ı/İ fərqi sayılmır («BAKI», «aaf meyve» tapır).
- b) prototip kimi.

Default: a.
Tövsiyəm: a. Adam telefonda və ya latın klaviaturasında «e» yazır; Materiallar axtarışında app artıq «PARSİNKA»nı tapır
(LF faktı, `docs/questions/leftovers-lf.md:59-60`).
Mənbə: P:14328; canlı `au5-proto-1280.txt` Q; Q9 a (`MORNING_QUESTIONS.md:143-146`).
Cavab:

## Mənbə cavab verdiyi üçün soruşulmayanlar

- AU1: hansı xananın detal açdığı prototipdən gəlir (P:9799, P:9783-9788, P:2833); kursor yalnız açan xanalarda «əl»
  olur (sizin «pointer cursor» qaydanız).
- AU2: «Əlavə et» 2 simvoldan (P:16430); telefonda rəqəm, «+», boşluq, mötərizə və tiredən başqa hər şey yazılarkən silinir
  (P:16423); təchizatçı telefonu «məs. +994 12 555 00 11», torpaq sahibinin ünvanı «şəhər / rayon, kənd…», qeydi «sərbəst
  qeyd — müqavilə şərtləri, əlaqə vaxtı…» (P:16338-16339).
- AU3: bağın «Bölgə»si backend-də `location` sahəsidir (`3.03-land.md:26`); yeni bağ saxlananda o bağ seçilir və «Bağlar
  & Torpaq» onun boş vəziyyəti ilə açılır, toast «Yadda saxlanıldı» (P:8641-8646); qeyddəki «kvartal» sözü yeni bağın baza
  terminidir (sizin Q128).
- AU4: yanlış e-poçt, yanlış parol və dəvəti qəbul edilməmiş hesab bir mesaj alır (sizin OQ-7 a); bərpa formasının
  nümunəsi şirkət adı daşımır, «ad@sirket.az» (sizin OQ-6 a); prototipin girişdə yazılı demo e-poçt və parolu məhsul deyil.
- Yeni API ehtiyacları (nömrəsi commit-də veriləcək): AN-AU-1 (tərəf dublikatında mövcud tərəfin id / ad / növü), AN-AU-2
  (düzgün paroldan sonra deaktiv hesab üçün 403 `rule: '3.1-deactivated'`; Super Admin üçün `'3.1-suspended'` + səbəb);
  AN-155-ə `location` və 422 `R-51`; AN-25-ə axtarış cavabının forması.

## Əvvəlki sessiyalardan açıq suallar

`Cavab:` sətri boş olanlar (2026-11-19, fayllarda yoxlanılıb). İki yerdə cavab olmasın deyə onları öz fayllarında cavablayın:

- `docs/questions/leftovers-lf.md`: Q391 .. Q401 (qrup LF), Q379 .. Q384.
- `MORNING_QUESTIONS.md`: Q345 .. Q360 (RS), Q379 .. Q385 (FC), Q402 .. Q406 (LF qurulanda yaranan).
- `docs/questions/finance-fc.md`: Q371 .. Q378, Q180, Q181.
- `docs/questions/registry-catalog-rc.md`: Q197 .. Q282 (RC), Q180, Q181.
- `docs/questions/registry-staff-settings-rs.md`: Q300 .. Q344 (RS).
- `docs/questions/land-b16-b17.md`: Q123 .. Q126 (faylda «Cavab:» boşdur; 2026-11-14 qaydanız ilə default qəbul olunmuş
  ola bilər, yoxlamadım).

## Q-nömrəsi və draft uyğunluğu

| Q-nömrəsi | draft id  | draft faylı                               |
| --------- | --------- | ----------------------------------------- |
| Q421      | AUQ-0     | hamısı                                    |
| Q422      | AUQ-AU2-1 | registry-party-form-au2.md (F-12 .. F-17) |
| Q423      | AUQ-AU3-1 | shell-farm-switcher-au3.md (S-2, S-4)     |
| Q424      | AUQ-AU3-2 | shell-farm-switcher-au3.md (S-3)          |
| Q425      | AUQ-AU3-3 | shell-farm-switcher-au3.md (N-12)         |
| Q426      | AUQ-AU3-4 | shell-farm-switcher-au3.md (N-2, S-10)    |
| Q427      | AUQ-AU3-5 | shell-farm-switcher-au3.md (N-3)          |
| Q428      | AUQ-AU4-1 | auth-forgot-refusals-au4.md (P-3)         |
| Q429      | AUQ-AU4-2 | auth-forgot-refusals-au4.md (L-4)         |
| Q430      | AUQ-AU4-3 | auth-forgot-refusals-au4.md (L-6)         |
| Q431      | AUQ-AU4-4 | auth-forgot-refusals-au4.md (L-8)         |
| Q432      | AUQ-AU5-1 | shell-global-search-au5.md (G-16)         |
| Q433      | AUQ-AU5-2 | shell-global-search-au5.md (G-17)         |
| Q434      | AUQ-AU5-3 | shell-global-search-au5.md (G-18)         |
