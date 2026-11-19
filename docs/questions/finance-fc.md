# Sahibə suallar: qrup FC (Maliyyə: yarımçıq qalan funksiyalar və xırda fərqlər)

> **2026-11-19: bu faylı cavablamayın.** Açıq qalan suallar yenidən yoxlanıb və bir faylda toplanıb: `docs/questions/OPEN-2026-11-19.md`. Həll olunanlar orada cədvəldədir.

Yazılıb: 2026-11-19 («Group run order», addım 2, repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Nömrələr Q371-dən başlayır: son sual Q360 idi (`MORNING_QUESTIONS.md`), başqa sessiya bu arada yeni sual əlavə edə
bilər deyə Q361 .. Q370 boş saxlanılıb.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur. «mənbə cavablayır» yazılan sualda cavabı siz və ya backend artıq vermisiniz; yalnız məlumat
üçündür, istəsəniz dəyişə bilərsiniz.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla (Sahib,
Quba Bağı; həmçinin «Bütün bağlar», Mühasib `test@agroshefa.az`, QA-S Baxış, Operator), 1280 və 390:
`scripts/parity/s3-fc/out/`. Draft-lar `docs/inventory/drafts/`: FC1 `finance-date-fix-fc1.md`, FC2
`finance-income-tara-fc2.md`, FC3 `finance-exports-fc3.md`, FC4 `finance-weights-tons-fc4.md`, FC5
`finance-nits-fc5.md`. Qısa yollar: `3.xx-*.md` = `sources/uploads/agri/texniki-hesabat/03-modullar/`.

## Təklif olunan iş (5 slice, cəmi 82 element sətri)

1. FC1 (audit M-13): qeyd detalında «TARİXİ DÜZƏLT» işləyir — tarix, «Tarixi saxla», kilid və ödəniş xətaları, audit,
   toast. 18 sətir. Sizin cavabınız: «prototip kimi qur», OQ-1 a.
2. FC2 (audit D-10): «Yeni gəlir» pəncərəsində tara bloku — «Qayıdır / Qayıtmır», anbar qalığı, saxlayanda TA-qəbzlər
   və qayıtmayan taranın avtomatik «Qablaşdırma» məsrəfi. 22 sətir. Tara modulu B11-də qurulub, «Tezliklə» köhnəlib.
3. FC3 (audit F-16, Y-10): ixracın `fin`, `maya`, `mayaiz` faylları. `audit` tipi Audit modulu olmadığı üçün «gözlənilir»
   qalır. 16 sətir.
4. FC4 (audit F2-07): saxlama lotları və göndərmələrdə 1 000 kq-dan ton (sizin OQ-15). 14 sətir.
5. FC5: xırda fərqlər — mənfi marja qırmızı (OQ-4 a), maaş mətnləri, status siyahıları, boş cədvəl mətni, ləğv statusu,
   Maya sətir pəncərəsinin eni, Ziyan düyməsi və qeydi, wiki-də «demo lot yoxdur» səhvi. 12 sətir.

Bir qrup gate-i (82 sətir iki raunda sığır). Hesablama (marja, qalıq, FIFO, kilid, ödəniş tarixi, ixrac sətirləri)
backend-dədir; app yalnız göstərir.

## Faktlar (sual deyil)

- Prototipdə Baxış rolu (yalnız baxış) detalda tarixi dəyişməyə çalışanda iki toast görür: «Rolunuz bu modulda YALNIZ
  BAXIR — dəyişiklik yazılmadı.» və dərhal sonra «Tarix yeniləndi: 01.10.2026», tarix isə dəyişmir (P:16101-16104
  `fdEditSave` rədd cavabına baxmır; canlı `fc1-proto-1280-roles.txt`). Bu prototip xətasıdır, köçürülmür (Q372).
- Prototipdə qayıtmayan tara üçün avtomatik məsrəf «köhnə qeyd» kimi yazılır, kassaya toxunmur və satışın partiya
  kartına «Göndərmə xərci» kimi düşür (canlı: MS-120 «Export tarası — 1 Taxta palet (TA-035) · satış: GS-041 · köhnə qeyd
  15 ₼»). Backend qaydası eynidir: `3.08-finance.md:185`.
- `audit` ixracı prototipdə bütün audit siyahısını verir (1882 sətir, bağa baxmır), işarədə isə «Quba Bağı» yazır. App-də
  Audit modulu yoxdur, `/v1/audit/export` backend-də də yoxdur (`3.15-audit.md:53`): bu tip «gözlənilir (AN-174)» qalır.
- M-17 (Materiallar, toplu qiymət pəncərəsində «{bağ} anbarı») bu qrupa daxil edilmədi: Materiallar ekranıdır, A4
  planında LF4 slice-ındadır (`docs/inventory/drafts/A4-open-2026-11-19.md` §6).

## FC1 «TARİXİ DÜZƏLT»

### Q371 - [FCQ-FC1-1] Saxlayandan sonra bir toast, yoxsa iki

Prototip tarixi saxlayanda iki toast göstərir: əvvəl «Yadda saxlanıldı», sonra «Tarix yeniləndi: 20.10.2026»
(P:16101-16104: `persistUser` mesajsız çağırılır və öz «Yadda saxlanıldı»-sını verir, P:7587; canlı
`fc1-proto-1280-save.txt` S2). İkincisi nəyin dəyişdiyini deyir.

- a) bir toast: «Tarix yeniləndi: {tarix}».
- b) prototip kimi iki toast.

Default: a.
Tövsiyəm: a. Birinci toast eyni əməliyyatın təkrarıdır, ayrıca qərarla yazılmayıb; app-də hər yazı bir toast verir.
Mənbə: P:7587, P:16104; canlı L-5 (`docs/inventory/drafts/finance-date-fix-fc1.md`).
Cavab:

### Q372 - [FCQ-FC1-2] Tarixi kim düzəldir, «Bütün bağlar»da nə görünür — mənbə cavablayır

Prototipdə tarix qutusu detalı açan hər kəsə görünür (Baxış da), «Bütün bağlar»da da (canlı L-8, L-9). Backend-də
maliyyə qeydini yalnız Sahib və Mühasib yazır; tarixin dəyişməsi R-52 kilidinə tabedir.

- a) qutu yalnız Sahib və Mühasibə görünür; Menecer və Baxış üçün qutu yoxdur; «Bütün bağlar»da qutu yoxdur (yalnız
  baxış).
- b) prototip kimi hamıya.

Default: a.
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil.
Mənbə: `3.08-finance.md:56` — «POST `/v1/finance/events` … | ✓ | ✓ | — | — | — | —» (S, Mü); `:189` — «tarix
dəyişimi (köhnə VƏ yeni tarix) … server-də rədd olunur»; sizin OQ-2 c «Bütün bağlar yalnız baxışdır»
(`docs/OWNER_QUESTIONS_2026-11-03.md:11`); app qaydası `src/features/finance/permissions.ts:5`.
Cavab:

## FC2 Gəlir pəncərəsində tara

### Q373 - [FCQ-FC2-1] «Qayıtmır» seçiləndə, say hələ yazılmayıbsa hansı sətir

Prototipdə «Qayıtmır» basılıb say boş olanda qiyməti olan növ üçün də «Kataloqda qiymət yoxdur — maya sətri
yazılmayacaq; növə qiymət verin.» yazılır (dəyər 0 olur, P:15694-15695; canlı T-2: Plastik yeşik 3 ₼ ikən). Say 3
yazılanda «Dəyəri mayaya yazılacaq: 9 ₼ (Qablaşdırma · kassa hərəkətsiz — pul alışda çıxıb)» çıxır.

- a) say > 0 olana qədər dəyər sətri yoxdur; «qiymət yoxdur» yalnız növün həqiqətən qiyməti olmayanda.
- b) prototip kimi.

Default: a.
Tövsiyəm: a. Prototipin mətni qiyməti olan növ üçün səhv məlumat verir (istifadəçi kataloqa gedib qiymət axtarar).
Mənbə: P:15694-15695; canlı `fc2-proto-1280-block.txt` T2, T3.
Cavab:

## FC3 Maliyyə ixracı

### Q374 - [FCQ-FC3-1] «Bütün bağlar»da Maya faylları

Prototipdə «Bütün bağlar»da `maya` (10 sətir) və `mayaiz` (200 sətir) faylında «Bağ» sütunu yoxdur, kvartal adları isə
bağlar arasında təkrarlanır («Alma bağı · 1-ci kvartal · Fuji · 5 600 kq» hansı bağındır, bilinmir; canlı X-4,
`fc3-proto-1280-allfarms.txt`). `fin` faylında hər sətrin bağı yazılır. Backend-in Maya oxunuşu bağ istəyir
(`3.08-finance.md:62` «`farm` MƏCBURİ»).

- a) «Bütün bağlar»da hər iki faylın əvvəlinə «Bağ» sütunu əlavə olunur (bağ-bağ).
- b) prototip kimi, «Bağ» sütunu olmadan.
- c) «Bütün bağlar»da bu iki tip «bağ seçin» deyib bağlı qalır.

Default: a.
Tövsiyəm: a. b faylı oxunmaz edir (eyni kvartal adı bir neçə bağda); c faydalı faylı gizlədir. Bir bağ seçiləndə fayl
prototip kimi qalır.
Mənbə: P:14250-14251 (sütunlar), canlı X-4; `3.08-finance.md:62`.
Cavab:

### Q375 - [FCQ-FC3-2] Baxış ixrac edəndə — mənbə cavablayır

Prototipdə Baxış faylı yükləyir, sonra audit yazısı rədd olunur və «CSV yükləndi» əvəzinə «Rolunuz bu modulda YALNIZ
BAXIR — dəyişiklik yazılmadı.» görünür (canlı X-5).

- a) Baxış faylı alır, toast «CSV yükləndi — Excel-də açılır»; ixrac audit sətrini backend özü yazır.
- b) prototip kimi.

Default: a.
Tövsiyəm: a — mənbə cavablayır.
Mənbə: `3.08-finance.md:68` — «POST `/v1/finance/export` … auditə "ixrac" sətri | ✓ | ✓ | ✓ | — | — | ✓» (Baxış ✓);
`3.15-audit.md:51` «ixrac özü auditə «ixrac» sətri yazır».
Cavab:

## FC5 Xırda fərqlər

### Q376 - [FCQ-FC5-1] Məsrəf status filtrində «təsdiqlənmiş» (audit F-6)

Prototipin siyahısı: «veriləcək, qismən, ödənilib, təsdiqlənmiş, ləğv, köhnə qeyd» (P:9136). «təsdiqlənmiş» yalnız
köhnə demo sətirlərinə uyğun gəlir, sizin qeydlərinizdən heç birini tapmır (`wiki/prototype/Finance Expenses
Logic.md:94`). Backend-də «təsdiqlənmiş» (CONFIRMED) hər canlı qeydin vəziyyətidir, ödəniş vəziyyəti deyil
(`3.00-evrensel-qaydalar.md:117`). App-də 5 seçim var, «təsdiqlənmiş» yoxdur.

- a) app kimi qalsın (seçim yoxdur).
- b) prototip kimi əlavə olunsun (heç nə tapmayacaq).
- c) əlavə olunsun və «ləğv olunmamış hər qeyd» mənasını versin.

Default: a.
Tövsiyəm: a. b boş nəticə verən seçimdir; c «Status — hamısı»dan yalnız ləğvləri çıxarır, bunu «ləğv»-siz baxış kimi
ayrıca istəsəniz yazın.
Mənbə: P:9136; `3.00-evrensel-qaydalar.md:117`; app `src/features/finance/components/RecordFilterBar.tsx:8`.
Cavab:

### Q377 - [FCQ-FC5-2] Sərmayə status filtrində «köhnə qeyd (ödəniş izlənmir)» (audit C-2)

Prototipdə bu seçim yalnız status nişanı olmayan (demo) sətir olanda görünür və həmin sətirləri tapır (P:10947);
sizin datanızda görünmür. App-də həmişə var və «köhnə qeyd» (retro) sərmayələri tapır: retro sərmayə app-də «Köhnə
qeyd» ödənişli və «Sərmayə» təsnifatlı anbar alışından yaranır (mock `src/mocks/handlers/finance.ts:1758-1759`).

- a) app kimi: həmişə görünür, retro sətirləri tapır.
- b) yalnız siyahıda retro sətir olanda görünür (backend deyir).
- c) prototip kimi: sizin qeydlərdə heç vaxt görünmür.

Default: a.
Tövsiyəm: a. App-də bu seçimin tapacağı real sətirlər var; c onları filtrləmək yolunu bağlayır, b səhifələnən siyahıda
backend-dən əlavə sahə tələb edir.
Mənbə: P:10947; app `src/features/finance/components/CapexView.tsx:38-39`; canlı A-4.
Cavab:

### Q378 - [FCQ-FC5-3] Boş nəticədə cədvəl mətni (audit C-3)

Prototipdə Sərmayə (və Gəlir) cədvəli filtrə uyğun sətir olmayanda yalnız başlığı göstərir, mətn yoxdur (P:3209-3227,
`wiki/prototype/Finance Income Logic.md:146`). App-də üç cədvəldə (Gəlir, Məsrəf, Sərmayə) «Bu filtrə uyğun qeyd
yoxdur» yazılır (canlı A-5).

- a) app kimi üç cədvəldə də mətn qalsın.
- b) prototip kimi üçündən də mətn çıxsın.

Default: a.
Tövsiyəm: a. Mətnsiz boş cədvəl «yüklənmədi» kimi görünür; mətn filtrin səbəb olduğunu deyir. Yalnız Sərmayədən
çıxarmaq üç cədvəli bir-birindən fərqli edər.
Mənbə: P:3209-3227; app `CapexView.tsx:106-110`, `ExpenseTable.tsx:70`, `IncomeView.tsx:217`.
Cavab:

## Mənbə cavab verdiyi üçün soruşulmayanlar

- FC1: boz «Tarixi saxla» app-də basılmayan düymədir (`cursor:not-allowed`), prototipdə əl işarəsi qalır amma heç nə
  etmir (canlı L-3): app qaydası (sorğu düymələri, `docs/inventory/drafts/request-buttons.md`).
- FC1: gələcək tarix qadağan deyil — prototipdə yoxlama yoxdur (P:16095-16098), app-in yeni qeyd pəncərələrində də yoxdur.
- FC1: kilid xətası ödəniş xətasından əvvəl göstərilir (P:16099); hər ikisinin tarixi backend-dən gəlir (AN-108).
- FC2: tara sayında onluq qəbul olunur — prototip (canlı T-4) və app-in tara qəbzi forması (min hissə) eynidir.
- FC2: qayıtmayan taranın pulu: məsrəf «köhnə qeyd», kassa toxunulmur (`3.08-finance.md:185`); anbarda olmayan sayı
  backend rədd edir (`3.07-materials.md:243` «mənfi yazı BLOK»).
- FC2 / FC3: iki dəfə basılan düymə bir yazı edir (app qaydası «sorğu düymələri»).
- FC3: pul tipləri (`fin`, `maya`, `mayaiz`, `audit`) yalnız Maliyyəni görən rollara (sizin Q131 b, R-63).
- FC4: hansı xanada ton, hansında kq: prototipin `qtyKgStr` xanaları tona keçir, cədvəl daxilindəki «{n} kq» xanaları
  kq qalır (P:8212, P:4352-4370); 1 000-dən yuxarı minliklər boşluqla «1 000 t» (sizin OQ-15, prototipin «1000 t»-sı
  əvəzinə); 1 000 kq-dan aşağı iki onluğa qədər «2,5 kq» (P:8212).
- FC5: F-9 mənfi marja qırmızı (sizin OQ-4 a); F-13 maaş izahının tam mətni (P:4058); F-14 erkən ay qutusunda ayın adı
  «Noyabr 2026 hələ bitməyib» (P:17027); M-21 səbəb yoxdursa yalnız «LƏĞV EDİLİB» (P:9391); Y-6 Maya sətir pəncərəsi
  960 px-dən 880 en (P:59); F2-03 «yalnız jurnala düşür» qeydi yalnız Məhsul və Digər üçün (P:16918); F2-09 Ziyan
  başlıq düyməsi «Yeni» (P:8684, P:16758); D-18 wiki mətni düzəlir (`docs/OWNER_QUESTIONS_2026-11-03.md:454`).

## Əvvəlki sessiyalardan açıq suallar

`MORNING_QUESTIONS.md`-də cavabı yazılmamış suallar (2026-11-19 yoxlanılıb): Q180, Q181, Q345 .. Q360 aşağıdadır. RC
qrupunun Q197 .. Q277 sualları `docs/questions/registry-catalog-rc.md`, RS qrupunun Q300 .. Q344 sualları
`docs/questions/registry-staff-settings-rs.md` faylındadır və cavab gözləyir; onları orada cavablayın.

### Q180 - IM1a: Excel faylı oxunmayanda mətn

Prototip `.xlsx` oxumur (Q166 b yenidir), ona görə xarab faylın prototip mətni yoxdur. Qurulan: toast «Excel faylı
oxunmadı. Faylı yoxlayın və ya cədvəli kopyalayıb yapışdırın.», yapışdırılmış mətn qalır.

- a) belə qalsın. b) öz mətniniz.

Default: a.
Tövsiyəm: a. Mətn səbəbi və çıxış yolunu deyir.
Cavab:

### Q181 - IM1a: müştəri şablonunda iki «Hüquqi» nümunə

Sizin `2-musteriler.csv`-də «Araz Market ASC» və «Xaçmaz Meyvə MMC» şirkətdir, şablon ikisinə də «Hüquqi» yazır,
«Fiziki» nümunəsi yoxdur.

- a) belə qalsın. b) «Fiziki» ilə üçüncü sətir (adı siz verirsiniz).

Default: a.
Tövsiyəm: a. Uydurma ad yazmaram.
Cavab:

### Q345 - RCV: mövcud adla «Yeni kateqoriya»

Digər kataloqlar ad toqquşmasına 422 `3.10.5-unique` qaytarır (`3.10-registry.md:93`); məhsul kateqoriyası üçün həmin
sətir «dublikat 422 yox — mövcuda yönəlir» deyir. Ayrıca «Yeni kateqoriya» / ad dəyişmə forması isə 409 qaytarır və
««{ad}» kateqoriyası artıq var.» yazıb açıq qalır (Q215 a / Q219 a).

- a) belə qalsın. b) backend mövcud kateqoriyanı qaytarır, forma «{ad} artıq var — o seçildi» ilə bağlanır. c) digər
  tablar kimi 422.

Default: a.
Tövsiyəm: a (vault sətri məhsul formasına aiddir).
Cavab:

### Q346 - RCV: sistem vahidlərinin adları, qısaltmaları, növləri

«Vahidlər»in sistem sətirləri seçimlərdəki vahidlərdir: ədəd · əd · Say, metr · metr · —, kq · kq · Çəki, litr · L · —,
dəst · dəst · Say, cərgə · cərgə · —, ha · ha · Sahə, t · t · Çəki, ₼ · ₼ · Pul. Prototip yalnız kq, t, əd, ha, ₼ üçün
qısaltma və növ verir (P:7114-7116); metr, litr, dəst, cərgə üçün növ «—».

- a) belə qalsın. b) tabda uzun adlar («Kiloqram» …), seçimlərdə qısaltma. c) öz siyahınız.

Default: a.
Cavab:

### Q347 - RCV: canlı əkmədə olan ting materialı silinmir

Prototipdə bu blok yoxdur, mətn yenidir: «Material silinmir — tingi canlı əkmədədir. Hələlik status açarı ilə deaktiv
edə bilərsiniz — seçimlərdə görünməz, tarixçə qalır.» (Q278 b, `3.07-materials.md:34`).

- a) mətn qalsın. b) öz mətniniz.

Default: a.
Cavab:

### Q348 - RS1a: işdən çıxan necə görünür, çıxma günü harada yazılır

Prototipdə işdən çıxan yalnız «İşdən çıxıb · {gün}» göstərir (açar yox), gün düzəliş formasında yazılır (P:10048,
P:16384). Qurulan: açar hər sətirdə qalır; söndürəndə təsdiq pəncərəsi çıxma gününü soruşur («boş = bu gün», bu gündən
sonra olmaz); sətir sönük açar + «İşdən çıxıb · {gün}» göstərir; yandırmaq bir klikdir və günü silir.

- a) belə qalsın. b) prototip kimi yalnız mətn, yenidən aktivləşdirmə formadan. c) öz variantınız.

Default: a.
Cavab:

### Q349 - RS1b: kassa ödəyən / qəbul edən seçimindən yeni işçi

Yeni işçinin kassa icazəsi yoxdur (P:9596), «Ödəyən» / «Qəbul edən» seçimləri isə yalnız icazəlini göstərir (R-53).
Qurulan: həmin seçimlərdə «+ Yeni işçi əlavə et… (tam forma)» qalır, forma işçini yazır, seçim boş qalır (prototip
kimi); digər şəxs seçimləri yeni işçini götürür.

- a) belə qalsın. b) kassa seçimlərində əlavə sətri olmasın. c) kassa seçimindən yaranan işçi o icazəni alsın (backend
  qaydası lazımdır).

Default: a.
Cavab:

### Q350 - RS1a: silmə xəbərdarlığı nəyi sayır

Prototip işçinin adı keçən iş sətirlərini sayır: «Bu qeydlə bağlı {n} iş qeydi var …» (P:9690). Qurulan eyni: maaş,
davamiyyət və ya ödənişi olub iş sətri olmayan işçi «sərbəst silinir», backend yenə yumşaq silir (AN-249).

- a) belə qalsın. b) hər növ qeyd bir rəqəmdə («{n} qeyd»). c) hər növ ayrıca sətirdə.

Default: a.
Cavab:

### Q351 - RS2b: plan pəncərəsində tam formaya işçinin adı yazıldı

Prototip kateqoriya adı bağın işçisinin adı ilə eyni olanda səssiz bağlanır və heç nə yazmır (canlı F-6). Qurulan:
mövcud canlı kateqoriya «‹x› artıq var — mövcud kateqoriya seçildi.» ilə sətrə düşür; mövcud işçi (və ya sönük
kateqoriya) «Kateqoriya adı» sahəsində xətadır, forma açıq qalır.

- a) belə qalsın. b) mövcud işçi adlı sətir kimi düşsün. c) prototip kimi (bağlan, heç nə yazma).

Default: a.
Cavab:

### Q352 - RS3a: «Sistem girişi & Rollar»ın yeni mətnləri

Prototip mətnlərinin əvəzinə qurulan mətnlər: banner «Yeni istifadəçi «Yeni istifadəçi» ilə yaradılır: e-poçtuna dəvət
linki gedir, parolu özü təyin edir.» (P:2709 əvəzinə); alt mətn «Rollar sabitdir (altı rol); giriş nəzarətini backend
icra edir.» (P:2719 əvəzinə); yaratma toast-u «{ad} əlavə edildi — dəvət linki {e-poçt} ünvanına göndərildi»; tutulmuş
e-poçt «Bu e-poçtla hesab yaratmaq olmur — başqa e-poçt yazın.»; tutulmuş ad «Bu adda istifadəçi artıq var — adı
fərqləndirin.»; deaktiv təsdiqi «Hesab silinmir: giriş bağlanır, şəxs seçim siyahılarından çıxır. İstənilən vaxt
yenidən aktiv edə bilərsiniz.»; icazə geri alma təsdiqləri «{ad} — {bağ}: pul vermə icazəsi alınsın?» / «{ad} — dövr
kilidi həvaləsi alınsın?»; kilid sətri «Hesab {vaxt}-dək kilidlidir (5 uğursuz giriş).».

- a) belə qalsın. b) öz mətnləriniz (burada yazın).

Default: a.
Cavab:

### Q353 - RS3a: istifadəçi hesabında «Qeyd (istəyə bağlı)»

Prototip formasında sərbəst qeyd var (P:16343), sətirdə e-poçtun altında 45 hərfə qədər görünür (P:10077); backend
`users` cədvəlində belə sahə yoxdur (`3.02-users.md:30-41`). Qurulan: qeyd qalıb (AN-261, mock).

- a) qalsın (backend sahə əlavə edir). b) formadan və sətirdən çıxsın.

Default: a.
Cavab:

### Q354 - RS3a: yeni istifadəçinin əhatəsi «Bütün bağlar» ilə başlayır

Prototipdə əhatə seçimi «Bütün bağlar» ilə başlayır və toxunulmasa onu yazır (P:16332). Backend-də əhatə üçün default
qaydası yoxdur (`04-rollar-rbac.md:197`). Qurulan: yaradanda «Bütün bağlar» işarəlidir.

- a) belə qalsın (prototip). b) heç nə işarəli deyil, seçim edilənə qədər saxlamaq olmur.

Default: a.
Cavab:

### Q355 - RS3a: istifadəçilər cədvəlində «Son giriş» sütunu

Backend-in UX axını «Son giriş» sütunu adlandırır (`3.02-users.md:120`, `last_login_at` :39); prototipdə yoxdur
(P:2712-2717). Qurulan: prototip kimi sütunsuz.

- a) belə qalsın. b) «Son giriş» əlavə olunsun (AN-260).

Default: a.
Cavab:

### Q356 - RS3b: matris app-in menyu səviyyələrini göstərir, backend cədvəli bəzi yerdə fərqlidir

Mock app-in bu günkü səviyyələrini qaytarır (prototip + sizin Q3 «Menecer = Sahib», FW-19, Q39 a). Backend cədvəli
(`04-rollar-rbac.md:67-79`) fərqlənir: Mühasib Əkmələr və Sahə işləri «O İ» (app görmür); Menecer Maliyyə,
Aqronomluq, Xəbərdarlıqlar, Audit «O» (app tam); Aqronom yalnız Aqronomluq; backend-də «Suvarma & Göllər» sətri yoxdur.

- a) belə qalsın, backend `/v1/roles` göndərəndə onun cavabı həm matrisi, həm menyunu təyin edir (AN-267, AN-12). b)
  sahibin cavabı olmayan xanalarda app menyusu və mock indi backend cədvəlinə keçsin.

Default: a.
Cavab:

### Q357 - RS3b: telefonda matrisin yapışqan başlıqları

Backend UX qeydi telefonda «sticky başlıqlar» istəyir (`3.02-users.md:121`); prototip matrisi kart daxilində yana
sürüşür (P:2727). Qurulan: prototip kimi.

- a) belə qalsın. b) «Modul» sütunu yerində qalsın, rollar sürüşsün.

Default: a.
Cavab:

### Q358 - RS4a: başlanğıc nöqtəsi, cərgə arası və doza sətirlərinin mətni

Prototip «Yeni kvartal formasına avto düşür; mövcud kvartallara toxunmur.» yazır (P:9998-9999), doza sətri «…
«Bütün bağlar»da yazılan dəyər hamısına tətbiq olunur.» ilə bitir (P:10004). App bağın öz terminini şəkilçisiz yazır
(Q128, Q138 a): «mövcud {termin} qeydlərinə toxunmur.»; «Bütün bağlar» yalnız baxış olduğu üçün (Q336 a) doza
mətnindən həmin hissə çıxıb.

- a) belə qalsın. b) öz mətniniz.

Default: a.
Cavab:

### Q359 - RS4a: cərgə arası onluq vergüllə

Prototip dəyəri yazıldığı kimi göstərir («3.8», P:9999); app tam sm saxlayır və metri app formatında göstərir
(«3,8»), kvartal forması kimi. Yazarkən vergül də, nöqtə də qəbul olunur.

- a) vergül qalsın. b) prototip kimi nöqtə.

Default: a.
Cavab:

### Q360 - RS4a: alınmayan yadda saxlamada yazılan dəyər qalır

Prototipdə alınmayan yazı yoxdur. App yazılan dəyəri xəta ilə saxlayır, ✓ aktiv qalır (təkrar bir klikdir).

- a) belə qalsın. b) saxlanmış dəyər geri qoyulsun, xəta göstərilsin.

Default: a.
Cavab:

## Q-nömrəsi və draft uyğunluğu

| Q-nömrəsi | draft id  | draft faylı                          |
| --------- | --------- | ------------------------------------ |
| Q371      | FCQ-FC1-1 | finance-date-fix-fc1.md (D-12)       |
| Q372      | FCQ-FC1-2 | finance-date-fix-fc1.md (D-15, D-16) |
| Q373      | FCQ-FC2-1 | finance-income-tara-fc2.md (T-11)    |
| Q374      | FCQ-FC3-1 | finance-exports-fc3.md (E-13)        |
| Q375      | FCQ-FC3-2 | finance-exports-fc3.md (E-11)        |
| Q376      | FCQ-FC5-1 | finance-nits-fc5.md (N-5)            |
| Q377      | FCQ-FC5-2 | finance-nits-fc5.md (N-6)            |
| Q378      | FCQ-FC5-3 | finance-nits-fc5.md (N-7)            |
