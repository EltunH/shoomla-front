# QA v2 · Mərhələ 1 · gediş hesabatı
Başlanğıc: 15.10.2026. Prompt: `hesabat/QA v2 - Merhele 1 - QA - 2026-10-15.md`.

## Hissə 1a — smoke (yalnız oxu, real data) · 15.10
Snapshot sessionStorage-da (`__qa1510snap`, localStorage-a yedək yazılmadı). Giriş → 12 modul nav kliki ilə (masaüstü + telefon önizləməsi).

| Ekran | DOM | JS xətası |
|---|---|---|
| İdarə paneli | 505 | 0 |
| Bağlar & Torpaq | 622 | 0 |
| Əkmələr & Mövsümlər | 415 | 0 |
| Sahə işləri | 669 | 0 |
| Materiallar & Anbar | 746 | 0 |
| Maliyyə | 1 080 | 0 |
| Aqronomluq | 416 | 0 |
| Göllər | 421 | 0 |
| Texnika | 289 | 0 |
| Reyestr | 461 | 0 |
| Xəbərdarlıqlar | 734 | 0 |
| Audit jurnalı | **2 533** | 0 |

Bərpa: giriş 1 audit sətri yazdı (1219 → 1220, +1 düzgün). Bərpa bayt-dəqiq (339 364, hash eyni) → reload → yenə eyni; localStorage açar sayı 3/3 (yeni açar yoxdur).

## Tapıntılar
**[risk] · Audit jurnalı · DOM 2 533 > 1 500 hədəfi**
Addımlar: giriş → Audit jurnalı (filtr yoxdur). Gözlənilən: ≤ ~1 500 (CLAUDE.md performans qaydası). Faktiki: 2 533; «göstərilir 100» sətri, bir sətir ~24 element. Təsir: yavaşlama şikayəti riski (21.09 dərsi). Təklif: səhifə ölçüsü 100 → 50. Əminlik: **Əminəm** (ölçüldü); təsirin hiss olunması **Ehtimal**.

**[risk] · Başlıq (telefon önizləməsi) · zəng və avatar kəsilir**
Addımlar: telefon önizləməsi (412 px) → başlıq scrollWidth 469 > 403; zəng (28) yarım, avatar görünmür. Ehtimal səbəb: yalnız prototipdə olan «Masaüstü / Telefon» düyməsi (~75 px) — real mobil faylda yoxdursa problem də yoxdur. Əminlik: kəsilmə **Əminəm**; real telefonda təkrarlanması **Təxmin edirəm** — `mobil/agri-mobil-telefon.html`-də yoxlanmalı.

**[sual] · Giriş ekranı · «11 modul»**
Nav-da 12 bənd var (Göllər 02.10-da əlavə olunub). Checklist #1 «11 modul» gözləyir. İdarə paneli modul sayılırmı? Hansı düzdür — sahib qərarı.

**[sual] · Audit · «495 / 1226 qeyd» ↔ yaddaşda 1220**
Fərq 6 sətir. Ehtimal: sistem/sessiya sətirləri ayrıca mənbədən qoşulur. Növbəti hissədə kod izi ilə yoxlanacaq. Əminlik: **Təxmin edirəm**.

## Hissə 1b — Checklist core (#3–#11), real kliklə, QA-Bağ · 15.10
Üsul: DOM-hadisələri (input/click), forma real yerindən açılır; nəticə yaddaşdan oxunur (yeni qeyd id-ləri snapshot ilə müqayisə). Qeyd: ekran şəkli alətində `select` və `date` dəyərləri köhnə görünür — dəyərlər DOM-dan oxundu.

| # | Yoxlama | Nəticə | Sübut |
|---|---|---|---|
| 3 | Gəlir nağd 100 kq × 1,5 | **PASS** | GS-031, 150 ₼, bağ/kassa QA-Bağ, Qəbul edən yazıldı, audit +1 |
| 4 | Gəlir nisyə — tarix | **PASS** | boş → yazılmır · 01.10 → qırmızı «keçmişdə ola bilməz», yazılmır · 15.11 → GS-032, dueDate saxlandı; Alacaq kartı 0 → 20 |
| 5 | Məsrəf overdraft + 75 ₼ | **PASS** | 99 999 999 → «Kassada bu məbləğ yoxdur (qalıq 4 256 ₼) — BLOKLANIB», yazılmır · 75 → MS-079, kassa 4 256 → 4 121 (75 + SR 60) |
| 6 | Məsrəf veriləcək | **PASS** | tərəfsiz yazılmır · tərəf + yalnız tapşıran → MS-080, Veriləcəklər 770 → 803 |
| 7 | Sərmayə 60 ₼ | **PASS** | SR-007, kart 160 → 220 |
| 8 | Kassa «pul gətir» 40 | **PASS** | yalnız tapşıranla yazılmır (F-6) · ikisi ilə KS-018, f1 → QA, debt; Verəcək bağlararası 5 000 → 5 040; kassa 4 121 → 4 161 |
| 9 | Ödəniş həyat dövrü | **QİSMƏN — REQRESSİYA** | aşağıda bug · ödəniş ləğvi → borc yenidən açıldı (Alacaq 0 → 20) ✓ · hədəfli yol və ödənişli qeydin birbaşa ləğvi hələ yoxlanmayıb |
| 11 | Anbar alışı 10 × 2 nağd | **PASS** | şəxssiz yazılmır · iki şəxslə userMaterials +1, İnventar 141 → 161, anbar dəyəri 217 → 237 |
| 10, 12–28 | — | icra olunmadı (növbəti hissə) | |

Audit: 9 yazı əməliyyatı + 1 giriş = 1219 → 1229, hər biri +1 ✓. Bərpa bayt-dəqiq (339 364) → reload → eyni; açar sayı 3/3.

**[bug] · Maliyyə → Kassa → Alacaq → «Ödəniş al» (ümumi) · ödəniş borcdan əvvəlki tarixlə yazılır (Checklist #9 reqressiyası)**
Addımlar: 1) QA-Müştəriyə 15.10 tarixli nisyə (GS-032, 20 ₼) — tərəfin yeganə açıq borcu. 2) Alacaq → QA-Müştəri → «Ödəniş al». 3) Tarix 10.10 → «Ödənişi qeyd et».
Gözlənilən: blok — «ödəniş tarixi borcun yaranma tarixindən əvvəl ola bilməz» (R-24; kod şərhi: «ümumidə tərəfin ən köhnə AÇIQ borcunun tarixi»).
Faktiki: ÖD-066 10.10 tarixi ilə yazıldı; tarix sahəsinin min-i 16.08.
Səbəb (kod, ~sətir 8628): gəlir nisyələri siyahıya açıq/bağlı yoxlamasız düşür (`r2.pay==='borc'`), xərc sətrindəki `_debtAlloc[r2.id]!=='full'` şərti burada yoxdur → avqustda ödənmiş köhnə nisyənin tarixi minimum olur.
Təsir: yanlış xronologiya — borc yaranmamış ödəniş; kassa jurnalı və yaş hesabları pozula bilər. Pul məbləği düzgündür.
Təklif: gəlir sətrinə də `_debtAlloc[r2.id]!=='full'` şərti.
Əminlik: **Əminəm** — real kliklə təkrarlandı, səbəb kodda görünür.

**[nit] · Gəlir / Məsrəf / Sərmayə formaları · boz düyməyə klikdə izah yoxdur**
Məcburi sahə boşdursa «qeyd et» düyməsi bozdur, klikdə heç nə baş vermir (yeni DOM mətni 0). Tamamla pəncərəsində (#159) ilk çatışmayan sahə toast ilə deyilir; bu formalarda deyilmir. Əminlik: **Ehtimal** (toast başqa yolla göstərilə bilər, MutationObserver tutmadı).

**[sual] · Giriş ekranı · «2 bağ»** — sistemdə 4 bağ var (Quba, Şamaxı, Test, QA-Bağ), lisenziya 4/4. Mətn statikdir, yoxsa yalnız real bağları sayır?

**[sual] · Alacaq sətri · «son ödəniş 15.10.2026»** — QA-Müştərinin ödənişi 10.10 tarixli idi və ləğv olundu; 15.10 nisyənin tarixidir. Etiket «son ödəniş» yanlış məna verir, ya da ləğv olunmuş ödəniş sayılır — yoxlanacaq.

## Hissə 1c — Checklist #12, #13, #15 · QA-Bağ · 15.10

| # | Yoxlama | Nəticə | Sübut |
|---|---|---|---|
| 12 | Sayım | **PASS** | fərqsiz (73 = 73) → audit «sayım», maliyyəyə toxunmur · 70 → «Əskik 3 metr», səbəbsiz və 2 hərflə yazılmır · səbəblə → Ziyan +1, İnventar 141 → 135 (3 m × 2 ₼), maliyyə qeydləri dəyişmir |
| 13a | Əkmə — gələcək tarix | **PASS** (kod izi + yazılmadı) | eyni anda cərgə konflikti də var idi, səbəbi ayırmaq olmadı; kodda toast qaydası var (~12467) |
| 13b | Əkmə — boş cərgəyə | icra olunmadı | QA-Bağ kvartalının 9 cərgəsi doludur |
| 13c | Əkmə — dolu cərgə | **PASS** | «Cərgə 3–5: Golden onsuz da bu cərgədədir — üst-üstə yazılmır» |
| 15 | İş qeydi — plan | **Qapı düzgün işləyir; plan yazılmadı** | «15.10.2026 üçün davamiyyət yazılmayıb — əvvəl Davamiyyət tabelində yaz» (N2 sərt qapısı). Növbəti hissədə əvvəl davamiyyət yazılacaq |

Audit: 3 yazı + giriş = 1219 → 1222, hər biri +1 ✓. Bərpa bayt-dəqiq (339 364) → reload ✓.

**[bug] · Əkmələr → «+ Yeni əkmə» və Sahə işləri → «Yeni iş qeydi» · forma aktiv bağı yox, Quba Bağını açır**
Addımlar: 1) Başlıqda bağ = QA-Bağ. 2) Əkmələr → «+ Yeni əkmə» (və ya Sahə işləri → «Yeni iş qeydi»).
Gözlənilən: Bağ = QA-Bağ, kvartal QA-Bağın kvartalı (Gəlir formu belə edir).
Faktiki: Bağ = Quba Bağı, kvartal «Alma bağı · 1-ci kvartal» (84 cərgə — Quba). DOM dəyəri ilə təsdiqləndi, ekran şəkli artefaktı deyil.
Səbəb (kod): əkmə formu ilkin vəziyyətdən gəlir — `plantForm:{ farm:'f1', kvartal:'f1k1' … }` (~6575); başlıq düyməsi formu aktiv bağa sıfırlamır. Kvartal sətrindən açılan yollar (addEkme, addGo, plantHere) düzgündür — `farm:kv.farm` verir. İş qeydi formunda da eyni əlamət.
Təsir: istifadəçi bağ sahəsinə baxmasa, əkmə və ya iş qeydi başqa bağa yazılır → səhv bağın anbarı, mayası və davamiyyəti. Briqadir telefonda bunu çətin görər.
Təklif: başlıqdakı «Yeni …» düymələri formu `activeFarm` ilə açsın («Bütün bağlar»da isə seçim məcburi olsun).
Əminlik: **Əminəm** (iki formada təkrarlandı; əkmə üçün səbəb kodda görünür). İş qeydi üçün səbəb: **Ehtimal** — eyni naxış, kod sətri hələ baxılmayıb.

## Hissə 1d — davamiyyət + #15, #16, #196, #26 · 15.10

| # | Yoxlama | Nəticə | Sübut |
|---|---|---|---|
| N2 | Davamiyyət yaz | **PASS** | «Hamısını seç» (2 aylıq) → userAttendance +1, kart «Bu gün: 2 daimi» |
| N2 | Davamiyyətdən çox işçi | **PASS** | günəmuzd 4 nəfər, davamiyyətdə 0 → «Gəlməyən işə təyin olunmur», yazılmır |
| 15 | Plan (aylıq işçi) | **PASS** | Sİ-073 «gözləyir», matDeltas dəyişmədi |
| 196 | Cərgə faktı > kvartal | **PASS** | 12 > 9 → «Kvartalda 9 cərgə var — fakt 9-dan çox ola bilməz», yazılmır |
| 16 | Tamamla (materialsız iş) | **PASS** | 9 cərgə → «tamamlandı», audit «tamamlandı». Material sərfi yolu Budamada yoxdur — növbəti hissədə materiallı işlə |
| 26 | Operator girişi | **QİSMƏN** | aşağıda |

Audit hər yazıda +1 ✓. Bərpa bayt-dəqiq → reload ✓ (2 dəfə).

**[sual] · Operator nav · Checklist #26 köhnəlib, yoxsa icazə səhvi?**
Rəşad (Operator) nav-ı: Sahə işləri · Materiallar & Anbar · **Maliyyə · Göllər**. #26 yalnız ilk ikisini gözləyir. `cfgRolePerms`-də Operator: dashboard 0, materiallar 1, maliyye 1 — Maliyyə sahibin matrisdə verdiyi icazədir (qəsdən ola bilər). Göllər matrisdə yoxdur, amma görünür. Hansı düzdür — sahib qərarı; #26 mətni yenilənməlidir.

**[risk] · Operator, «Baxır» rejimi · rədd edilən yazıda «Yadda saxlanıldı» bildirişi**
Addımlar: Operator → Materiallar → «Toplu qiymət ver» (baxır rejimində görünür və aktivdir) → qiymət 1 → «Qiymətləri yadda saxla».
Faktiki: qiymət yazılmadı ✓, audit «YALNIZ BAXIR rejimində yazı cəhdi — bloklandı» ✓ — yazı qapısı və audit düzgün. Amma ekranda tutulan yeganə bildiriş «Yadda saxlanıldı» idi (ehtimal ki, audit sətrinin yaddaşa yazılması üçün olan ümumi bildiriş).
Təsir: briqadir qiyməti saxladığını düşünür. Əlavə: baxır rejimində bu düymə ümumiyyətlə görünməməli ola bilər.
Əminlik: yazının bloklanması **Əminəm**; ayrıca rədd bildirişinin olmaması **Ehtimal** (MutationObserver tutmadı, ekran şəkli alınmadı).

**[nit] · Davamiyyət · günəmuzd «say» sahəsi number tipli deyil** — telefonda rəqəm klaviaturası açılmaya bilər. Əminlik: **Ehtimal** (inputmode yoxlanmayıb).

## Hissə 1e — #9 (qalan), #27 · 15.10

| # | Yoxlama | Nəticə | Sübut |
|---|---|---|---|
| 9 | Hədəfli ödəniş (qeyd sətrindən) | **KEÇMƏDİ — REQRESSİYA** | aşağıda bug |
| 9 | Ümumi ödənişlə örtülmüş nisyənin ləğvi | **PASS (qəsdən)** | GS-031 ləğv olundu — F-S3 qərarı: blok yox, pul avansa keçir (kod ~14990) |
| 27 | Aqronom girişi | **QİSMƏN** | nav: Aqronomluq + **Göllər** · ilk ekran Aqronomluq ✓ · maliyyə yox ✓ · tövsiyə AQ-007 → audit «tövsiyə» ✓ · gecikmə «Gecikib 4 gün» düz ✓ · **qlobal axtarış görünür** (#27 gizli gözləyir) — amma GS-№ və müştəri axtarışı 0 nəticə verir, maliyyə sızmır |

Audit hər yazıda +1 ✓. Bərpa bayt-dəqiq → reload ✓.

**[bug] · Kassa → Alacaq → müştəri → nisyə qeydi · «Ödəniş al» düyməsi yoxdur, izah mətni isə onu göstərir (Checklist #92 / #9 reqressiyası)**
Addımlar: QA-Müştəriyə nisyə (GS-031) → Kassa & Balanslar → Alacaq → göz ikonu → «GS-031» sətri.
Gözlənilən: qeydin pəncərəsində hədəfli «Ödəniş al» (recId = bu qeyd).
Faktiki: pəncərədə yalnız «Bağla» var (kod: nisyə pəncərəsinin şablonunda ödəniş düyməsi yoxdur, ~3122). İzah mətni isə «"Ödəniş al" düyməsi MƏHZ bu qeydi bağlayır» deyir (~11797). Gəlir siyahısının sətrində də yalnız «Ətraflı bax | Ləğv et» var. Tək yol — tərəf sətrindəki ümumi «Ödəniş al» (recId=null, FIFO).
Ehtimal səbəb: 07.10-da «Nisyə — qeyd-qeyd» kartı çıxarılanda gəlir nisyəsinin hədəfli yolu da getdi (xərc tərəfində `openPay` qalıb, ~8586).
Təsir: müştəri konkret satışı ödəyəndə pul köhnə borca düşür; müştəri ilə hesablaşma çaşır. Mətn istifadəyə yanlış yol göstərir.
Əminlik: düymənin olmaması **Əminəm** (DOM + şablon); səbəbin 07.10 dəyişikliyi olması **Ehtimal**.

**[sual] · Nisyə pəncərəsi · «QALIQ 20 ₼» ödənişdən sonra da** — pəncərə açıq ikən ümumi ÖD 20 ₼ yazıldı, kart 0 oldu, pəncərə 20 göstərməyə davam etdi. Yenilənmə gecikir, ya hesab fərqlidir — **Təxmin edirəm**, ayrıca yoxlanacaq.

**[sual] · Operator və Aqronom nav-ında Göllər** — hər iki rolda görünür, rol matrisində Göllər sətri yoxdur. Göllər rol icazəsinə tabe deyil? (02.10-da əlavə olunub, matrisə qoşulmayıb — **Ehtimal**.)

**[sual] · #27 axtarış** — axtarış görünür, amma rol filtrli. Checklist mətni köhnəlib, yoxsa gizli qalmalı idi?

**Mühit qeydi:** reload anında skript icrası bir dəfə donub (7 s timeout). Aqronom girişi ilə təkrar edildi — normal açıldı. App bugu deyil, test alətinin yarışıdır.

## Öz səhvim (düzəliş)
**14.10 «modal düymələri 39 px <44» tapıntısı YANLIŞDIR.** Kodda `@media(pointer:coarse){button{min-height:44px !important}}` (06.10) var; mən masaüstü siçanı ilə ölçmüşdüm, bu qayda orada işə düşmür. Real toxunuş cihazında düymələr ≥44 px-dir. Dərs: bu mühitdə toxunuş ölçüsü ölçülə bilmir — yalnız CSS qaydasının olması yoxlanır; div/span ilə qurulmuş kliklənən elementlər bu qaydaya düşmür (növbəti hissədə ayrıca axtarılacaq).

## Hissə 1f — Checklist qalanı · 16.10 · QA-Bağ (yalnız test, kod dəyişmədi)
Snapshot `sessionStorage.__qa1610snap` (339 364 bayt, audit 1219). Mühit: önizləmə tabı «hidden» olduğundan `setTimeout` donur — gözləmə MessageChannel ilə edildi; CSS animasiyaları da donur (drawer slayd-animasiyası yarıda qalır — ölçmədə nəzərə alındı).

| # | Yoxlama | Nəticə | Sübut |
|---|---|---|---|
| 1 | Login | **PASS** | dashboard + KPI; audit +1. «11 modul» / «2 bağ» sualı qüvvədədir |
| 1b | Sessiya | **qeyd** | reload → yenidən giriş ekranı; «Məni xatırla» işarəsi heç nəyə bağlı deyil (şablon ~110, handler yoxdur) |
| 2 | Maliyyə alt-tabları | **PASS** | 9 tab açılır, JS 0; «Yeni» düymələri düzgün drawer açır. Göndərmələr tabında başlıq düyməsi «Yeni gəlir» |
| 10 | Veriləcəklər zolağı | **PASS** | Quba: top-5 + «+2 tərəf» → modal, axtarış («Tara» → 0), modaldan «Ödə» ödəniş formasını açır (yazılmadı) |
| 13b | Əkmə — boş cərgə | **PASS** | yeni kvartalda cərgə 1–5 Golden, 50 ağac, audit +1 |
| 14 | Kvartal sehrbazı | **PASS** | başlanğıc boş → «Məcburidir»; 10 ağac × 3 m → uzunluq avto 30; 20 m → qırmızı xəta, keçid yoxdur; «Materialsız keç» → hamısı söndü; yaradıldı, audit +1 |
| 16 | Tamamla — materiallı | **PASS** | sərf sətri avto (QA-Boru, FIFO, 2 ₼); 100 > 63 → blok; 5 → `mats` yazıldı, anbar 63 → 58 |
| 17 | Material qapısı | **PASS** | sərfsiz → blok; səbəb «ab» → blok; səbəblə → «[materialsız: …]» |
| 18 | Norma | **PASS** | 5 × 9 cərgə → 3 cərgə: amber «3 vs 9», səbəbsiz blok, `normaAlti{n:5, src:median}`, jurnalda çip |
| 19 | Yığım | **QİSMƏN** | sortsuz blok ✓, «20 kq (Golden 20)» ✓. Ən erkən əkmədən əvvəlki tarix bloku yoxlanmadı (aşağıda sual) |
| 20 | Reyestr CRUD + switch | **PASS** | dublikat «artıq var» ✓; yeni kateqoriya Məsrəf formunda görünür; deaktiv → itir; audit «deaktiv edildi». Tarixi qeyddə qalması yoxlanmadı |
| 21 | Maaş hesabla | **PASS** | MS-079 `sal:{month:2026-10}`, kassa = işçinin bağı; təkrar açılışda «Bu ay üçün hesablanıb», yazı 0 |
| 22 | Audit detal | **PASS** | kim/rol/modul/vaxt + sənəd, status, tapşıran, kassa |
| 23 | K1 validator | **PASS** | `fwList:"x"`, `matDeltas:5` → app açılır, JS 0, jurnal demo (6), matDeltas `{}` |
| 24 | İxrac | **PASS** | CSV `agri-sahe-isleri-2026-10-16.csv`, audit «ixrac (27 sətir)» |
| 25 | Axtarış + tərs aralıq | **PASS** | «parsinka» aqreqasiyalı; jurnal və audit-də «Aralıq tərsdir» |
| 28 | Texnika | **PASS** | QA-T28 sayğac 100, baxım 105 → 6 m/saat → 106 «vaxtıdır» + Xəbərdarlıqda siqnal |

Audit hər yazıda +1 (1219 → 1247, 27 yazı + giriş). Reload sonrası QA qeydləri qaldı. Bərpa bayt-dəqiq (339 364, hash eyni) → reload → audit 1219; localStorage açarları 3/3.

**[bug] · Reyestr (telefon görünüşü) · cədvəllərin sağ sütunları və düymələri əlçatmazdır**
Addımlar: Mobil görünüş → Reyestr → Müştərilər / İşçilər / Materiallar / Günəmuzd kateqoriyaları / Maliyyə kateqoriyaları / Sortlar.
Gözlənilən: cədvəl kart və ya scroll-wrapper (CLAUDE.md mobil qaydası).
Faktiki: cədvəlin valideyni `overflow-x:hidden` (375 px); cədvəl 449–817 px. Müştərilərdə Status / Redaktə / Sil düymələri 655–780 px-dədir (çərçivə 403) — görünmür, sürüşdürmə yoxdur. Sahə işləri və Audit cədvəlləri isə düzgün scroll-wrapper-dədir.
Təsir: telefonda reyestr qeydini redaktə, deaktiv və silmək mümkün deyil.
Əminlik: prototipin telefon görünüşündə **Əminəm** (ölçüldü); `mobil/` fayllarında eyni olması **Ehtimal** (eyni şablondan qurulur).

**[bug] · Sahə işləri → «Yeni iş qeydi» · kvartal başqa bağdan qalır (bug 2-nin davamı)**
Addımlar: forma bir dəfə QA-Bağ ilə saxlanılandan sonra yenidən «Yeni iş qeydi».
Faktiki: Bağ = QA-Bağ, kvartal sahəsində xam id «f1k1» (Quba), plan təsvirində Quba-nın başlanğıc nöqtəsi «Kənd tərəfi». Saxlananda qeyd `farm:QA, block:"Alma bağı · 1-ci kvartal"` olur — ad üst-üstə düşdüyü üçün QA-nın kvartalı sayılır. Reload sonrası ilk açılışda isə yenə Bağ = Quba.
Təsir: adları fərqli bağlarda qeyd yanlış kvartala bağlana və ya kvartalsız qala bilər; istifadəçi xam id görür.
Əminlik: görüntü **Əminəm**; adları fərqli olanda nə yazılacağı **Təxmin edirəm** (yoxlanmadı).

**[risk] · İş qeydi · başqa bağın işçiləri seçim siyahısında**
QA-Bağ formasında «işçi/kateqoriya axtar…» siyahısında Quba (Elnur, Mirzə, QA-Nərmin), Şamaxı (Abbas) və Test (Tets) işçiləri var; Reyestr → İşçilər isə yalnız QA-Bağ-ın 2 işçisini göstərir (`userStaff.farm`). Maaş modalında «Tapşırıq verən» siyahısı da Quba işçilərini göstərir, QA-Bağ-ın öz işçilərini isə yox. Günəmuzd kateqoriyaları hər bağda eyni siyahıdır. Aylıq işçi davamiyyət qapısı yanlış adı bloklayır, ona görə təsir məhduddur. Əminlik: siyahı **Əminəm**; qəsdən olub-olmaması **sual** (Faza 2: işçi kateqoriyası bağa məxsus olmalı idi).

**[nit] · Tamamla · çatışmayan sahəyə uyğun gəlməyən toast**
Sərf sətri boş olanda toast «miqdar anbar qalığından çox olmasın» deyir (doğrusu: sərf yaz və ya materialsız tamamla); yığımda sort seçilməyəndə «faktiki kəmiyyəti yazın» deyir (doğrusu: sort seç). Bloklama düzgündür. Əminlik: **Əminəm**.

**[nit] · Veriləcəklər başlığı · «bütün bağlar»** — mətn belə deyir, cəm isə seçilmiş bağa görədir (Quba 1 563, QA-Bağ 770). Əminlik: **Əminəm**.

**[sual] · Keçmiş tarixli iş qeydi davamiyyət qapısından keçir** — 01.03.2026 tarixli plan 4 günəmuzd işçi ilə davamiyyətsiz yazıldı (100 ₼ haqq). Kod: qapı yalnız son 3 günə işləyir (~13130). Qəsdən «köhnə qeyd» davranışıdırsa, sənədləşdirilməlidir; deyilsə — risk. Eyni səbəbdən #19-un «ən erkən əkmədən əvvəl» bloku Tamamla-da yoxlanmadı.

**[sual] · Axtarış · «Parsinka — sahədə işlək 201 152 ədəd»** — 6 yerdə; real ölçüyə uyğun görünmür. Ehtimal köhnə test kvartallarının materialı. Data təmizliyi sualı.

**[sual] · Göndərmələr tabında başlıq düyməsi «Yeni gəlir»** — qəsdəndirsə (göndəriş satışla yaranır) problem yoxdur.

**Mühit qeydi (app bugu deyil):** kvartal sehrbazının telefon ölçüsü ölçülə bilmədi — drawer `translateX(403px)` vəziyyətində dondu, çünki gizli tabda animasiya getmir.

## Hissə 1g — 30.09–11.10 işləri (0.2 cədvəli) + rollar · 16.10 · real kliklə, QA-Bağ
Snapshot 339 364 / audit 1219 → test (60 yazı) → bərpa bayt-dəqiq → reload → audit 1219. JS xətası 0.

| Sahə | Nəticə | Sübut |
|---|---|---|
| Preparat PHI/reiH/reiM/wash sahələri | **PASS** (abc istisna — aşağıda) | redaktədə `phi:14, reiH:3, reiM:5, wash:24, dozaN:1 l/ha` saxlanır |
| R-01 kassa sərhədi | **PASS** | 5 000 > 4 106 → blok; tam bərabər 4 106 → yazılır, kassa 0 |
| Alış ləğvi | **PASS** | MA-012 ləğv → kassa 4 106-ya qayıtdı, anbardan çıxdı, audit +1 |
| PHI yığımda (c) | **PASS** | «təhlükəsiz yığım 30.10» amber, səbəbsiz blok, `phiKen` yazıldı, Xəbərdarlıqda siqnal, Quba-da görünmür |
| Sahəyə çıxış əl / maşın (b) | **PASS** | texnikasız Budama → 3 gün, QA-Traktor ilə Ot biçini → 5 gün |
| Suvarma gözləməsi (a) | **KEÇMƏDİ** | Damla kvartalında da xəbərdarlıq çıxır — aşağıda bug |
| Doza yoxlaması | **PASS** | 3 L / 1.01 ha → +197% amber + səbəb; 1 L → −1% |
| Tövsiyəsiz dərmanlama səbəbi | **PASS** | səbəb sahəsi məcburi |
| R-61 çox-sortlu iş | **QİSMƏN** | maya cədvəli ağac sayı ilə bölür, Xərc-izahat isə çəki ilə — aşağıda bug |
| Kassa icazəsi (R-53) | **PASS** | icazəsiz QA-Aygün «Ödəyən» siyahısında yox; «Pul verir» → görünür; icazə pəncərəsi yalnız işçinin bağını göstərir; Mühasib dəyişə bilmir |
| Dövr kilidi (R-52) | **PASS** | 15.10 kilid → 14.10 məsrəf və iş qeydi blok; köhnə MS ləğvi blok; geri çəkmə səbəbsiz blok (≥5 simvol), səbəblə götürülür |
| Kilid həvaləsi (R-54) | **PASS** | Rəşad irəli 10.10 ✓, geri 05.10 → «yalnız Sahib»; Sahibə xəbərdarlıq gəldi |
| Ad dəyişikliyi (R-55) | **PASS** | QA-Müştəri → QA-Müştəri-2: siyahıda yeni ad + «qeyddə köhnə ad», yaddaşda xam ad dəyişmədi, `userRenames` |
| Kvartal arxivi | **qismən** | qeydli kvartalda «Sil» → «Arxivə göndər?» + bağlı qeyd sayı + səbəb məcburi. Arxivə göndərilmədi (qalan testlərə mane olardı) |
| Ağac köçürmə (Task 6) | **PASS** | 100 > 90 blok; 4 cərgəli kvartala cərgə 9 blok; 10 ağac → audit «ziyan deyil, maya köçmür», Ziyan jurnalında yox (#200), sayılar 1 430 / 10 (#199) |
| Göllər v1 | **QİSMƏN** | yarat/redaktə ✓, səviyyə 150% blok ✓, doldurma tutumdan çox → xəbərdarlıq ✓, «Suvarma yaz» → Sahə işlərinə yönləndirir ✓, Tamamla göl/saat × nasos = 400 m³ ✓, 20% → «hədd 30%» siqnalı ✓. Mənfi və «abc» qəbul olunur — aşağıda |
| Fertiqasiya | **PASS** | çən sahələri gizli, doza L/ha, `fert:true` + material |
| Aqronom v1 | **PASS** | AQ-007 → «İş qeydinə çevir» (prefill) → «iş qeydində» → Tamamla → «icra olunub» + «Fakt: 1 litr», plan↔fakt fərq səbəbi, «Təkrar lazımdır» → hazır yeni tövsiyə |
| Göndərmə sonlandır | **PASS** | sonlandırılanda «+ Xərc əlavə et» gizlənir; Mühasibdə «Yenidən aç» yoxdur |
| Kassa «Bu gün» | **qismən** | gecikmiş işçi/təchizatçı borcları ✓; aylıq maaş borcu yoxdur — aşağıda sual |
| Operator (QA-Bağ əhatəli) | **KEÇMƏDİ** | nav düz (Sahə işləri · Materiallar · Maliyyə · Göllər), amma Quba-ya yazdı — aşağıda bug |
| Aqronom rolu | **PASS** | nav Aqronomluq + Göllər (matris ◐), icra düymələri yoxdur, Göllərdə yazı düymələri gizli |
| Mühasib | **PASS** | nav matrisə uyğun; yazı düymələri gizli; kassa icazəsi və matris dəyişmir |
| Deaktiv hesab | **PASS** | kamran@ deaktiv → giriş blok + audit «⛔ giriş cəhdi» |
| Sətir-ortası `//` (sinif 14) | 1 hal tapıldı | bütün faylda skan: yalnız ~13874 (aşağıdakı bug) |

**[bug] · Tamamla · Damla kvartalında «SUVARMA XƏBƏRDARLIĞI» çıxır (R-62 pozulur)**
Addımlar: QA-Bağ 1-ci kvartal (`irrigation:"Damla"`) → QA-Fungisid (wash 24 saat) ilə Dərmanlama Tamamla → eyni gün Suvarma → Tamamla.
Gözlənilən: Handoff R-62 — «kvartal irrigation Damla/damcı → yoxlanmır».
Faktiki: «SUVARMA XƏBƏRDARLIĞI… yağış tipli suvarma dərmanı yuya bilər», səbəb məcburi.
Səbəb (kod ~13874): Damla istisnası `if(g==='su'){…damla…return ''}` sətir-ortası `//` şərhinin içində qalıb, işləmir (bug sinfi 14).
Təsir: damla bağında hər suvarmada yalançı xəbərdarlıq və məcburi səbəb. Səbəb sahəsinin nümunəsi də «qoruyucu geyimlə»dir (əl işləri mətni).
Əminlik: **Əminəm** (canlı təkrarlandı, kod sətri görünür).

**[bug] · Operator bağ əhatəsindən kənara yazır (RBAC bağ qapısı)**
Addımlar: qa@ (Operator, əhatə: QA-Bağ) → Sahə işləri → Yeni iş qeydi → Bağ seçimində Quba / Şamaxı / Test / QA-Bağ → Quba seçilir, tarix 01.09.2026 → Yadda saxla.
Gözlənilən: #153 «bağ-əhatə — kənar bağ görünmür»; forma yalnız QA-Bağ-ı təklif etməlidir.
Faktiki: Sİ-081 `farm:"f1"` (Quba) yazıldı, audit «QA-İstifadəçi · Operator». Başlıqdakı bağ menyusu düzgün məhduddur, forma isə yox. Tara sayımı formasında da «Yer» siyahısında bütün bağlar var.
Təsir: briqadir başqa bağın jurnalına, haqq borcuna və mayasına yazır.
Əminlik: **Əminəm** (canlı yazıldı).

**[bug] · Maya → Xərc-izahat çox-sortlu iş qeydini maya cədvəlindən fərqli bölür (R-61 / #191)**
Addımlar: Sİ-078 Gübrələmə, sortlar Golden + QA-Aport, sərf QA-Fungisid 1 L × 5 ₼ → Maliyyə → Maya dəyəri → sort süzgəci.
Gözlənilən: R-61 — canlı ağac sayı ilə (Golden 90 / QA-Aport 1 340 ağac ≈ 6% / 94%); izahat cəmi = cədvəl.
Faktiki: izahatda Golden 34,1% (1.71 ₼), QA-Aport 65,9% — yığım çəkisinin payıdır (560 / 1 640 kq). Maya cədvəli isə ağac sayı ilə bölür: Golden 1.0154 ₼/kq; izahatın «orta maya» rəqəmi 1.0181 ₼/kq. Kod: maya hesabı `splitBySorts` işlədir (~11219), izahat başqa yoldan gedir.
Təsir: «necə hesablanıb» izahı cədvəldəki rəqəmlə üst-üstə düşmür (#191 footing).
Əminlik: rəqəmlər **Əminəm**; izahatın hansı funksiyadan gəldiyi **Ehtimal**.

**[bug] · Rəqəm sahələri anlaşılmayan dəyəri səssiz qəbul edir (#187 sinfi)**
- Material PHI = «abc» → xəbərdarlıqsız saxlanır, PHI yazılmır → preparat PHI qorumasız qalır.
- Göl həcmi = «abc» → «həcm yox» kimi saxlanır.
- Göl səviyyəsi = «−5 %» → 0% kimi yazılır. Bu, «son iki ölçü arası qeydsiz giriş +9 600 m³» yalançı siqnalını yaratdı.
Gözlənilən: #187 — anlaşılmayan dəyər 0 və ya boş deyil, xəta. Əminlik: **Əminəm**.

**[bug] · Baxır rejimi · Tara sayımında rədd edilən yazıdan sonra «Yadda saxlanıldı» (bug 4-ün ikinci yeri)**
Operator → Materiallar → Tara → Sayım (düymə baxır rejimində görünür) → saxla: audit «rədd edildi» ✓, ekranda «Yadda saxlanıldı», pəncərə bağlanır. Göllər baxır rejimində isə düymələr gizlidir — rejimlər arasında uyğunsuzluq. Əminlik: **Əminəm**.

**[bug] · Əkmə detalında Golden üçün «Cərgələr —»**
Əkmələr → 1-ci kvartal → Golden: «Cərgələr —», «Məhsuldar ömür: Cavan», halbuki əkmə 3–5 cərgədədir (itki pəncərəsi «3–5» göstərir) və kvartal əl ilə «məhsuldar 2026» edilib. Sort sətrində də «90 · —». Ehtimal səbəb: `rowRanges` üçüncü elementli (`[3,5,30]`) olanda format işləmir. Əminlik: görüntü **Əminəm**, səbəb **Ehtimal**.

**[risk] · Tamamla · material default-u işə uyğun gəlmir**
Dərmanlama / Gübrələmə Tamamla-da ilk sərf sətri həmişə ən köhnə material olur (QA-Boru, metr). Aqronom tövsiyəsindən çevrilmiş işdə də tövsiyənin preparatı (QA-Fungisid) prefill edilmir. Sonuncu halda «tövsiyə ilə fərq» səbəbi soruşulur, ona görə səhv görünür, amma briqadir boru «sərf edə» bilər. Əminlik: **Əminəm**.

**[risk] · Göllər · qalıq/itki hesabı eyni günün sırasını və tutumu nəzərə almır**
Səhər 400 m³ suvarma, sonra 20% ölçü (eyni gün) → «2 400 − suvarma 400 = 2 000» (suvarma ikinci dəfə çıxılır). «Son iki ölçü arası itki 12 200 m³» tutumu (12 000) aşan xam cəmdən hesablanıb. Əminlik: **Ehtimal** (gün dəqiqliyi dizayn qərarı ola bilər).

**[risk] · Yanacaq hərəkətlərində dd.mm.yyyy tarix (#195)** — `userFuelMoves`-da 2 qeyd (YN-012, 27.08, Sİ-inteqrasiyası) ISO deyil. Bu yolun bu gün də belə yazıb-yazmadığı yoxlanmadı (QA-Bağ-da çən yoxdur). Əminlik: data **Əminəm**, aktiv kod yolu **Təxmin edirəm**.

**[risk] · Şablonda `sc-for` daxilində dinamik `data-lucide` (#192)** — ~25 yerdə var (nav, alertRows, caret-lər). #192 dərsi bunu şərti blokda qadağan edir. Hazırda xəta yoxdur. Əminlik: **Ehtimal**.

**[nit]** Material redaktəsinin audit sətri dəyişən sahələri göstərmir («material: QA-Fungisid · QA-Bağ»); kilid həvaləsi auditində yalnız ad var · köçürmə rejimində «yeri doldurulanda yeni əkin kimi qeyd edin» mətni (itki mətni) · yeni tövsiyədə keçmiş son tarix qəbul olunur (dərhal «gecikib») · «Tapşırıq verən» siyahısı Məsrəfdə bağın öz işçilərini, Maaş modalında Quba işçilərini göstərir · tərəf adı «Təchizatçı» (placeholder) alışa yazılır.

**[sual]**
1. Aylıq maaş borcu (QA-Aygün, ödəniş günü 10, MS veriləcək) «Verəcəyik — bu gün»də və Xəbərdarlıqlarda görünmür. Qəsdəndir, yoxsa ödəniş günləri (11.10) siqnala qoşulmayıb?
2. «Sahəyə çıxış» və «suvarma gözləməsi» Xəbərdarlıqlarda siqnal kimi yoxdur (yalnız Tamamla-da var), PHI isə var. Prompt H üçünü də siqnal sayır.
3. Köçürülən ağaclar yeni kvartalda «cavan · 2028» olur (köhnə kvartal əl ilə məhsuldar idi). Doğrudur?
4. Sort «✓ bitdi · 23.09» olduğu halda yeni yığım xəbərdarlıqsız yazılır.

**Düzəliş (öz əvvəlki səhvim):** 15.10 sualı «Göllər rol matrisində yoxdur» YANLIŞDIR — matrisdə Göllər sətri var (Operator ✓, Aqronom ◐). Nav görünüşü matrisə uyğundur, sual bağlanır.

## Növbəti hissələr
- 1c — 0.2 cədvəli (30.09–11.10 işləri, örtüyü yoxdur) — B–J bölmələri
- 1d — bug sinifləri 1–18 + variant matrisi + rollar
