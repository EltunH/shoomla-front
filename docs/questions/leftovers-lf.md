# Sahibə suallar: qrup LF (Torpaq, Sahə işləri və Materiallarda qalan işlər)

> **2026-11-19: bu faylı cavablamayın.** Açıq qalan suallar yenidən yoxlanıb və bir faylda toplanıb: `docs/questions/OPEN-2026-11-19.md`. Həll olunanlar orada cədvəldədir.

Yazılıb: 2026-11-19 («Group run order», addım 2, repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Nömrələr Q391-dən başlayır: son sual Q384 idi (`MORNING_QUESTIONS.md:1757`), başqa sessiya bu arada yeni sual əlavə
edə bilər deyə Q385 .. Q390 boş saxlanılıb.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur. «mənbə cavablayır» yazılan sualda cavabı siz və ya backend artıq vermisiniz; yalnız məlumat
üçündür, istəsəniz dəyişə bilərsiniz.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla (Sahib,
Quba Bağı; həmçinin Şamaxı, Test, QA-SEZON, «Bütün bağlar»; Operator `kamran@`, QA Operator, Aqronom, Baxış, Mühasib),
1280 və 390: `scripts/parity/s3-lf/out/`. App-in bu günkü vəziyyəti (mock, `sahib@shoomla.az`, yazı edilmədən):
`out/lf-app-today-1280.txt`, `-390.txt`. Draft-lar `docs/inventory/drafts/`: LF1 `land-term-toggle-lf1.md`, LF2
`land-live-trees-lf2.md`, LF3 `fieldwork-staff-complete-lf3.md`, LF4 `fieldwork-plan-orchard-lf4.md`, LF5
`materials-stock-leftovers-lf5.md`. Qısa yollar: `3.xx-*.md` = `sources/uploads/agri/texniki-hesabat/03-modullar/`.

## Təklif olunan iş

### Q391 - [LFQ-0] Qrupu necə bölək

Element sətirləri: LF1 20, LF2 16, LF3 17, LF4 16, LF5 22 (cəmi 91). Son FC qrupu 82 sətir idi. Hər slice bir modulun
bir ekran hissəsidir:

1. LF1 (Torpaq, audit LND-13): «TERMİNOLOGİYA» düymələri «Tezliklə» olmaqdan çıxır və bağın səviyyə adını yazır —
   Tənzimləmələrdəki eyni ayar (RS4a).
2. LF2 (Torpaq, audit LND-11): KPI, cədvəl, xülasələr, telefon kartı və kvartal detalında canlı ağac sayı, tutum yanında
   (sizin N4 a).
3. LF3 (Sahə işləri, audit FW-15, FW-16, FW-20): daimi işçilər cədvəlində sürücü günləri, işçinin ay pəncərəsinin eni
   (880) və rəngli kvadratlı izahı, «Tamamla» pəncərəsinin alt qeydi.
4. LF4 (Sahə işləri, audit FW-22): plan pəncərəsində «Bağ» seçimi və info sətrinin qalın hissələri.
5. LF5 (Materiallar, audit M-10, M-11, M-12, M-17): axtarışda «N qeyd» çipi, «Anbarda» 0 qalıqlı material, Operator
   banneri, toplu qiymətdə yer sətri.

AR-18 (zəngin üstündə say) qrupa daxil edilmir: Q401.

- a) beş slice, bir qrup gate-i, bir push.
- b) iki qrup: LF-A = LF1, LF2, LF5 (Torpaq + Materiallar), LF-B = LF3, LF4 (Sahə işləri), hər birinin öz gate-i.
- c) öz bölgünüz.

Default: a.
Tövsiyəm: a. 91 sətir FC-nin 82-si kimi iki raunda sığır; slice-lar bir-birinə toxunmur (LF1 yalnız termin ayarını yazır,
qalanları oxuyur). Risk: üç modul bir gate brief-ində; LF1-in yazdığı termini 61 fayl oxuyur, gate onların bir hissəsini
canlı yoxlamalıdır (LF1 draft-ında siyahı var).
Cavab:

## Faktlar (sual deyil)

- Prototipdə termin istifadəçi üzrə birdir: Quba-da «Parsel» seçiləndə Şamaxı, Test və «Bütün bağlar» da «Parsel» olur
  (canlı `lf1-proto-1280-farms.txt`). Siz bağ-bağ seçmisiniz (N5 a, `MORNING_QUESTIONS.md:85`): app hər bağın öz adını
  yazacaq.
- Prototipdə öz adı («Sahə») yazılmış düyməyə klik onu «Kvartal»a qaytarır (P:8841; canlı S2). Prototip kimi qalır; öz
  ad Tənzimləmələrdə yenidən yazılır.
- Düyməyə iki dəfə tez klik: prototip iki dəfə yazır və əvvəlki ada qayıdır (canlı B3); app bir yazı edir (sizin «sorğu
  düymələri» qaydanız, 2026-11-09).
- Prototipdə termin dəyişəndə bəzi sabit mətnlər dəyişmir (cədvəl başlığı «KVARTAL», boş bağ kartı «Bu bağda hələ kvartal
  yoxdur»); app-də bütün mətnlər termin ilə yazılır (sizin Q128). Dəyişmir.
- Materiallar axtarışında böyük hərflə «PARSİNKA» prototipdə heç nə tapmır (brauzerin «İ» kiçiltməsi), «parsinka» 16
  qeyd tapır (canlı `lf5-proto-1280-search.txt`). App hər ikisini tapır; belə qalır.
- İşçinin ay pəncərəsi prototipdə Escape və kənar klikdə bağlanmır (P:1338); app bağlayır (sizin OQ-24 / OQ-18). Dəyişmir.

## LF1 «TERMİNOLOGİYA» düymələri

### Q392 - [LFQ-LF1-1] «Bütün bağlar»da düymələr

App-də termin bağ-bağdır; «Bütün bağlar»da bir neçə bağ birlikdə görünür və hər kvartal öz bağının termini ilə yazılır.
Prototipdə termin bir dənədir və «Bütün bağlar»da da düymə yazır (canlı F «Bütün bağlar»: «Parsel · Seksiya»). Sizin OQ-2 c:
«Bütün bağlar» yalnız baxışdır. Tənzimləmələrdə eyni ayar «Bütün bağlar»da «Bağ seçin — hər bağın öz dəyəri» yazır.

- a) «Bütün bağlar»da düymələrin yerində mətn: «Bağ seçin — hər bağın öz dəyəri»; heç nə yazılmır.
- b) «Bütün bağlar»da sıra gizlənir.
- c) düymə görünən bütün bağların adını birdən dəyişir.

Default: a.
Tövsiyəm: a. OQ-2 c ilə və RS4a-nın eyni vəziyyətdəki mətni ilə eynidir; b sətri izahsız yox edir; c bir klikdə başqa
bağların adlarını dəyişir, bağ-bağ qərarınıza ziddir.
Mənbə: P:489-495, P:8840-8843; canlı `lf1-proto-1280-farms.txt`; N5 a (`MORNING_QUESTIONS.md:85`); OQ-2 c
(`docs/OWNER_QUESTIONS_2026-11-03.md:11`); `src/features/registry/components/SettingsView.tsx:159`, `az.json:941`.
Cavab:

### Q393 - [LFQ-LF1-2] Oxuyan rollar (Mühasib, Baxış, Aqronom)

Prototipdə bu rollar düymələri görür, klikdə «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» toastı çıxır, ad
dəyişmir (P:7579-7585; canlı R: qa-baxis, qa-aqronom, qa-muhasib, test@). App-də bu rollar üçün səhifənin başında «Bu
modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib.» banneri var. Yazanlar Sahib və Menecerdir (Q340 a, mənbə
cavablayır; BW4 2026-11-19: Q340 b — default yalnız Sahib yazır); Operatorun Torpaq modulu yoxdur.

- a) oxuyan rola iki ad düyməsiz, sadə mətn kimi (Tənzimləmələrdə oxuyan rol kimi, Q341 a).
- b) düymələr görünür, amma sönük (basılmır).
- c) prototip kimi: düymə + rədd toastı.

Default: a.
Tövsiyəm: a. Banner «yazı düymələri gizlədilib» deyir, basılan düymə və rədd mesajı ona ziddir; b «tezliklə» kimi görünür;
Tənzimləmələr oxuyan rola dəyəri mətn kimi göstərir.
Mənbə: P:7579-7585, P:285-287; canlı `lf1-proto-1280-roles.txt`; Q340 a, Q341 a
(`docs/questions/registry-staff-settings-rs.md:731-758`); `SettingsView.tsx:211-217`; `3.16-cross-cutting.md:41` (PATCH
Sahib, Menecer ⏳).
Cavab:

## LF2 Canlı ağac sayı

### Q394 - [LFQ-LF2-1] Canlı ağac və tutum harada yanaşı durur

Sizin N4 a: «torpaq ekranları canlı ağacı tutumun yanında göstərsin» (`MORNING_QUESTIONS.md:84`). Prototipdə hər yerdə
canlı ağac (əkilmiş minus itki) var: KPI «Ümumi ağac 18 262», cədvəldə «Ağac» sütunu, bağ və meyvə xülasələri («8 kvartal
· 21,3 ha · 18 262 ağac»), telefon kartı. Tutum yalnız kvartal detalında, «Ölçü» sətrində və yalnız canlı ağac tutumun
98 %-dən az olanda yazılır: «0,1 ha · 580 ağac · tutum ≈665 · 4 cərgə», «6,7 ha · 1 930 ağac · tutum ≈16 000 · 100 cərgə»;
tam əkilmiş kvartalda «3,9 ha · 5 925 ağac · 84 cərgə» (P:10680; canlı `lf2-proto-1280-detail.txt`). App bu gün hər yerdə
tutumu göstərir: «Ağac (tutum)», «AĞAC (TUTUM)», detalda «tutum 5 880 ağac», xülasədə isə tutumu «… ağac» kimi yazır
(yanlış məlumat).

- a) prototip kimi: hər yerdə canlı ağac, tutum yalnız detalda (98 % qaydası ilə); KPI-nin «Tutum — …» izahı silinir.
- b) a + cədvəl sətrində və telefon kartında canlı ağacın yanında boz «tutum ≈N», eyni 98 % qaydası ilə; KPI və
  xülasələr yalnız canlı ağac.
- c) hər yerdə iki rəqəm həmişə: KPI, sütun, xülasə və kart.

Default: b.
Tövsiyəm: b. Yarımçıq və boş kvartal cədvəldə görünür (QA-SEZON 3-cü: 1 930 / tutum ≈16 000; 4-cü: 0 / ≈3 290), tam
əkilmiş kvartalda artıq rəqəm yoxdur, 5 kartlıq KPI dəyişmir. a sizin N4 a-nızı yalnız detala salır; c hər rəqəmi
ikiqat edir. 98 % qaydası backend-də işləyir (göstərilsin / göstərilməsin backend-dən gəlir), app hesablamır.
Mənbə: P:759-775, P:808, P:10594, P:10680; canlı `lf2-proto-1280-list.txt`, `-detail.txt`, `lf2-proto-390-list.txt`;
app `lf-app-today-1280.txt`; AN-13 (`docs/API_NEEDS.md:26`).
Cavab:

## LF3 Davamiyyət tabeli və «Tamamla»

### Q395 - [LFQ-LF3-1] Sürücünün işlədiyi günlər

Prototip «Daimi işçilər» cədvəlində sürücünü də sayır: texnika qeydində «sürücü» yazılan adam həmin gün «işdə» olur, iş
sayına düşür, ay pəncərəsində bənövşəyi «işdə (davamiyyət yazılmayıb)» xanası və həmin iş qeydi sətri çıxır, vəzifəsi
«Sürücü» yazılır (P:1292, P:1297-1300, P:14533-14540). Canlı: Mirzə Hüseynli oktyabrda «Sürücü · 1 gün işdə · · 1 iş»,
«gəlib» yoxdur; pəncərədə «06.10.2026 Sİ-069 Budama». Eyni iş qeydində həm iştirakçı, həm sürücü olan adam iki dəfə
sayılır: avqustda «1 gün işdə · · 2 iş». App yalnız iştirakçıları sayır, mətndən «sürücülər texnika qeydindəki «sürücü»
sahəsindən» hissəsi çıxarılıb; mock-da sürücü Elnur Məmmədov «aylıq maaşlı» yazılır.

- a) sürücü günləri sayılır (backend rəqəmi), vəzifə «Sürücü», mətn tam; bir iş qeydi bir adam üçün bir dəfə sayılır.
- b) prototip kimi, iki dəfə sayılmaqla.
- c) sürücü sayılmır; mətn bu günkü kimi qalır (audit FW-16 bağlanır).

Default: a.
Tövsiyəm: a. Sürücü maaşlı işçidir və həmin gün işləyib: saymamaq tabeldə boş gün göstərir. İkiqat say («1 gün, 2 iş»)
bir işi iki dəfə yazır. Mətn ancaq sayıldıqda doğrudur, ona görə c-də mətn də qısa qalmalıdır.
Mənbə: P:1292, P:1297-1300, P:14533-14540; canlı `lf3-proto-1280.txt` (S 2026-10, S 2026-08, M Mirzə); app
`lf-app-today-1280.txt`; `src/mocks/attendance.ts:233-243`; AN-60.
Cavab:

## LF4 Plan pəncərəsində «Bağ»

### Q396 - [LFQ-LF4-1] «Bağ» seçilə bilsin, dəyişəndə nə sıfırlanır

Prototipdə «Yeni iş qeydi» pəncərəsində «Bağ» açıqdır (Sahib 7 bağ görür, Operator yalnız öz bağını). Bağ dəyişəndə kvartal
sətri yeni bağın ilk kvartalına keçir, iş və plan boşalır, texnika silinir, amma aqreqat, sürücü və işçi sətirləri
(köhnə bağın günəmuzd kateqoriyası və qiyməti) qalır (P:14122; canlı `lf4-proto-1280.txt` F0-F2). App-də «Bağ» bağlıdır,
yalnız başlıqdakı bağ. Backend-də reyestrlər (günəmuzd kateqoriyaları, qiymətlər) və texnika bağ-bağdır. Əkmə
pəncərəsində «Bağ» artıq seçilir (PL-36).

- a) «Bağ» seçilir (əhatənizdəki bağlar); dəyişəndə kvartal, iş, plan, texnika, aqreqat, sürücü və işçi sətirləri yeni
  bağın defoltlarına qayıdır; eyni bağ təkrar seçiləndə heç nə dəyişmir.
- b) prototip kimi: aqreqat, sürücü və işçi sətirləri qalır.
- c) «Bağ» bu günkü kimi bağlı qalır.

Default: a.
Tövsiyəm: a. Köhnə bağın aqreqatı, sürücüsü və günəmuzd kateqoriyası yeni bağda yoxdur: b ilə plan başqa bağın
reyestrindən sətirlə yazılar, backend rədd edər. c audit FW-22-ni açıq saxlayır.
Mənbə: P:5216, P:13961, P:14122; canlı `lf4-proto-1280.txt`; `3.10-registry.md:18` («reyestrlər BAĞ-BAĞ»); OQ-10 a
(`docs/OWNER_QUESTIONS_2026-11-03.md:362`); `docs/inventory/plantings-drawer-place.md` I-16.
Cavab:

### Q397 - [LFQ-LF4-2] «Bütün bağlar»da «Yeni iş qeydi»

Sizin OQ-2 c: «Bütün bağlar» hər ekranda yalnız baxışdır, yazmaq üçün yuxarıdan bağ seçilir. Əkmələr və Materiallarda
belədir. Sahə işlərində isə FW-01 dilimində «Bütün bağlar»da «Yeni iş qeydi» saxlanılıb: pəncərə əhatədəki ilk bağda
açılır (prototip kimi, P:16653-16655; canlı A: prototipdə Quba, «Bağ» seçilə bilir). Eyni ekrandakı «İmport» isə
«Bütün bağlar»da gizlidir: sizin Q162 a cavabınız OQ-2 c-yə əsaslanır (`docs/questions/import-im.md:67-72`,
`FieldWorkView.tsx:354-357`).

- a) «Bütün bağlar»da «Yeni iş qeydi» qalır; Q396 a ilə pəncərədə bağ açıq seçilir.
- b) OQ-2 c kimi: «Bütün bağlar»da «Yeni iş qeydi» gizlənir, plan üçün yuxarıdan bağ seçilir.

Default: b.
Tövsiyəm: b. Bu sizin OQ-2 c cavabınızdır və başqa bütün ekranlar belədir; FW-01 onu nəzərə almadan qurulub. a seçsəniz də
plan səhv bağa düşmür (bağ pəncərədə görünür və seçilir), amma OQ-2 c-dən istisna olur.
Mənbə: OQ-2 c (`docs/OWNER_QUESTIONS_2026-11-03.md:11`, seçim c `:179`); P:16653-16655; canlı `lf4-proto-1280.txt` A;
`src/features/field-work/components/FieldWorkView.tsx:240`, `:378`; `docs/inventory/fieldwork-all-farms-journal.md` I-6;
Əkmələr `PlantingsView.tsx:397`.
Cavab:

## LF5 Materiallar & Anbar

### Q398 - [LFQ-LF5-1] Axtarışda «N qeyd» çipi və qrup sayları

Prototip axtarış yazılanda yanında yaşıl «N qeyd» çipi göstərir, qrup başlıqlarında «{n} qeyd» qalır (P:2967-2968,
P:2976). Canlı Quba: «parsinka» 16, «anbarı» 11, «7» 5, «zzz» 0, «0,5» 0; «Bütün bağlar» «parsinka» 18. Heç nə
tapılmayanda yalnız «0 qeyd» çipi qalır, başqa mətn yoxdur; yalnız boşluq yazılanda çip də, «Təmizlə» də yoxdur. App-də
çip yoxdur, axtarışda qrup sayları gizlənir (backend həmin say üçün rəqəm vermir), boş nəticədə app-in öz mətni
«Axtarışa uyğun material tapılmadı.» çıxır, boşluqda «Təmizlə» görünür. App-də sətirlər partiyalardır (sizin Q40 a),
prototipdə yer + qiymət üzrə birləşmiş sətirlər.

- a) çip və qrup sayları ekrandakı siyahıdan sayılır: N = tapılan materialların görünən partiya sətirləri; boş nəticədə
  yalnız «0 qeyd» (app mətni silinir); boşluq = axtarış yoxdur.
- b) a kimi, amma saylar backend-dən gəlir (axtarışla birlikdə, yeni API ehtiyacı); gələnə qədər çip yoxdur.
- c) bu günkü kimi.

Default: a.
Tövsiyəm: a. Bu biznes rəqəmi deyil, ekranda görünən sətirlərin sayıdır (xəritə: «a client filter on the loaded page
only», `wiki/prototype/Materials Stock Logic.md:285`). Yer üzrə axtarış («anbarı») partiyanın yerini backend göndərəndə
işləyəcək (M-17 ilə eyni API ehtiyacı, AN-new-LF-3).
Mənbə: P:2967-2968, P:2976, P:10282, P:10307; canlı `lf5-proto-1280-search.txt`; app `lf-app-today-1280.txt`;
`src/features/materials/components/StockView.tsx:527`, `:539-542`, `:553`.
Cavab:

### Q399 - [LFQ-LF5-2] «Anbarda» qalığı 0 olan material

Prototip «Anbarda» qrupunda qalığı 0 olan materialı da göstərir ki, sayım başlamaq olsun: Test bağında «QA-Boru · Sayım ·
0 metr», Quba Ting «Ting (nar) · 1 yer · Sayım · 0 ədəd» (P:10282, P:10301; canlı `lf5-proto-1280.txt` Z). «Transfer» 0-da
görünmür (P:10302). Heç alınmamış kataloq materialı siyahıda yoxdur. App 0 olanları gizlədir; app-də material sətrinin
altında partiyalar var (Q40 a) və tam sərf olunmuş partiyalar çox ola bilər.

- a) 0 olan material «0 {vahid}» və «Sayım» ilə görünür, altında sərf olunmuş partiyalar yoxdur; yalnız əvvəl partiyası
  olmuş material.
- b) a kimi, amma sərf olunmuş partiyalar da altında «0» ilə.
- c) bu günkü kimi (gizli).

Default: a.
Tövsiyəm: a. Sayım üçün material sətri bəsdir; b uzun illərin sərf olunmuş partiyalarını siyahıya yığır; c-də sıfıra
düşmüş, amma anbarda tapılan materialı sayıma salmaq olmur (audit M-11).
Mənbə: P:10282, P:10301-10302, `wiki/prototype/Materials Stock Logic.md:197-199`; canlı Z; `StockView.tsx:296`;
`src/mocks/materials.ts:424-428` (mock bütün kataloq materiallarını qaytarır).
Cavab:

### Q400 - [LFQ-LF5-3] Operatora «yalnız baxış» banneri — mənbə cavablayır

Audit yazırdı ki, prototip Operatora banner göstərmir (M-12). Bu, prototipin standart matrisidir (P:7865: Operator 2);
sizin datanızda Operatorun Materiallara hüququ 1-dir və prototip boz banneri göstərir, yalnız «İxrac» qalır (canlı
`kamran@`, `qa-operator@`). App eyni şeyi göstərir.

- a) app bu günkü kimi qalır (banner, yalnız «İxrac»); audit M-12 «n-a» ilə bağlanır.
- b) banner gizlənir, yazı düymələri yenə yoxdur.

Default: a.
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil.
Mənbə: canlı `lf5-proto-1280.txt` R; `3.07-materials.md:133` («Operator = yalnız baxış (R-21: alış, sayım, transfer
YOX)»); sizin Q39 a (`MORNING_QUESTIONS.md:436-442`); `src/features/materials/components/MaterialsView.tsx:158`.
Cavab:

## Qrupdan kənar

### Q401 - [LFQ-AR18] Zəngin üstündə xəbərdarlıq sayı (AR-18)

Prototipdə zəngin üstündə qırmızı say var: bağ əhatəsindəki aktiv xəbərdarlıqlar (Quba 25, «Bütün bağlar» 104); Operator
və Aqronomda say yoxdur (P:226-229, P:16879; `wiki/prototype/Shell Logic.md:56`, `:267-279`). App-də boz «–» (başlığı
«Tezliklə», AN-6); Xəbərdarlıqlar modulu hələ qurulmayıb, zəng boş səhifəyə aparır (`src/app/router.tsx:15-22`).

- a) say Xəbərdarlıqlar modulu ilə birlikdə gəlir; LF-ə daxil deyil, «–» qalır.
- b) indi mock-da say (AN-6), siyahı olmadan.

Default: a.
Tövsiyəm: a. Açılmayan siyahının sayı istifadəçini aldadır; say bütün modulların xəbərdarlıq qaydalarından asılıdır və
həmin qaydalar Xəbərdarlıqlar modulunun işidir.
Mənbə: P:226-229, P:16879; `src/app/layout/TopBar.tsx:77-85`; AN-6 (`docs/API_NEEDS.md:19`); app `lf-app-today-1280.txt`.
Cavab:

## Mənbə cavab verdiyi üçün soruşulmayanlar

- LF1: termini Sahib və Menecer yazır (Q340 a; BW4 2026-11-19: Q340 b — yalnız Sahib); xüsusi ad klikdə baza ada qayıdır (P:8841); boş ad = baza ad
  (`3.16-cross-cutting.md:73`); alınmayan yazı və köhnə versiya (409) Tənzimləmələr kimi idarə olunur.
- LF3: ay pəncərəsi 960 px-dən 880 en (P:57-59), izah rəngli kvadratlarla (P:1345); «Tamamla» alt qeydi tam mətn və `info`
  işarəsi ilə (P:4966); Escape pəncərəni bağlayır (sizin OQ-24).
- LF4: info sətrinin qalın hissələri və “Tamamla” (P:5358).
- LF5: toplu qiymətdə yer sətri prototip kimi «{yer} · {miqdar}», yer backend-dən (sizin cavabınız
  `docs/OWNER_QUESTIONS_2026-11-03.md:446`; API ehtiyacı AN-new-LF-3); sahədəki qiymətsiz sətirlər üçün AN-172 artıq var;
  «Bütün bağlar»da «Toplu qiymət ver» yoxdur (OQ-2 c).

## Əvvəlki sessiyalardan açıq suallar

`MORNING_QUESTIONS.md`-də cavabı yazılmamış suallar (2026-11-19 yoxlanılıb). Q180, Q181, Q345 .. Q360 və FC qrupunun
Q371 .. Q378 sualları `docs/questions/finance-fc.md` faylındadır (bu gün yazılıb, cavab gözləyir); RC qrupunun Q197 ..
Q277 sualları `docs/questions/registry-catalog-rc.md`, RS qrupunun Q300 .. Q344 sualları
`docs/questions/registry-staff-settings-rs.md` faylındadır. İki yerdə cavab olmasın deyə onları orada cavablayın. FC
qurularkən yaranan Q379 .. Q384 heç bir sual faylında yoxdur, aşağıdadır.

### Q379 - FC1: tarix düzəlişinin həddini yalnız çıxan ödənişlər qoyur

Prototip yeni tarixi qeydi adı ilə göstərən ən erkən ÇIXAN ödənişdən sonraya qoymur (`fdMinPay`, `p.dir==='out'`,
P:16095); satışın gələn ödənişləri (beh, adlı «Ödəniş al») hədd qoymur. AN-108 istiqamət demədən «ən erkən hədəfli
ödənişdən sonra yox» yazır. Qurulub: a (mock-un `dateFix.latestAllowed` yalnız çıxanları oxuyur).

- a) prototip kimi, yalnız çıxan ödənişlər.
- b) adı çəkilən hər ödəniş: satış behindən və ya yığımından sonraya keçə bilməz.

Default: a.
Cavab:

### Q380 - FC2: eyni tara növünün sətirləri bağın qalığına cəm halında baxılır

Prototip hər tara sətrini ayrıca bağın qalığı ilə yoxlayır (P:15565, P:15691): bağda 43 «Plastik yeşik» varkən 30-luq iki
sətir keçir və qalıq −17 olur. Backend mənfi qalığı bloklayır («mənfi yazı BLOK», `3.07-materials.md:243`). Qurulub: a
(baxış eyni növün sətirlərini toplayır və qalığı aşan sətrə «Anbarda bu qədər yoxdur.» yazır).

- a) belə qalsın.
- b) prototip kimi sətir-sətir (backend yenə də saxlamanı rədd edər).

Default: a.
Cavab:

### Q381 - FC2: backend tara sətirlərini rədd edəndə mətn

Prototipdə rədd olunan yazı yoxdur (yerli data). Qalıq bu arada dəyişibsə app «Tara anbarda çatmır — sətirləri yoxlayın,
qalıq yeniləndi.» toastını göstərir, baxışı yenidən soruşur (sətirə «Anbarda bu qədər yoxdur.» düşür) və pəncərəni
sətirləri ilə saxlayır. Qurulub: a.

- a) mətn belə qalsın.
- b) öz mətniniz («Cavab»a yazın).

Default: a.
Cavab:

### Q382 - FC2: telefonda tara sətri

390 px-də prototip sətri bir xətdə saxlayır (növ, say 78, iki düymə, «anbarda» 90, ×: 312 px-lik sətirdə 351 px sabit
hissə), növ seçimi sıfıra qədər daralır (`scripts/parity/s3-fc/out/fc2-proto-390-block.txt`, 342 × 219). App sətri
telefonda iki xətə bölür: seçim oxunan endə qalır, qalanı ikinci xətdə (342 × 253, yana sürüşmə yoxdur,
`out/fc2-app-390-block.txt`). Qurulub: a.

- a) iki xət qalsın.
- b) prototip kimi bir xət.

Default: a.
Cavab:

### Q383 - FC2: yükə bağlı məsrəfin Məsrəf siyahısındakı mətni

Prototip avtomatik tara məsrəfini «Göndərmə xərci — GS-041 · satışın partiya kartına düşür · qeyd: Export tarası — …»
kimi göstərir (canlı T-8). App yükə bağlı hər məsrəfi (`shipmentIds`: bu və «+ Xərc əlavə et»-in yazdıqları) ümumi «Ümumi
bağ xərci — Quba Bağı · qeyd: …» ilə göstərir (`scripts/parity/s3-fc/out/fc2-app-1280-save.txt`); yükün kartı onu
göstərir («MS-062 · Qablaşdırma»). FC2-də qurulmayıb (bu tara bloku deyil, hər yük xərcinin Məsrəf mətnidir).

- a) sonrakı slice yükə bağlı sətirlər üçün prototipin mətnini qurur (backend təsviri, AN-93).
- b) ümumi mətn qalsın.

Default: a.
Cavab:

### Q384 - FC3: `fin` faylında kassa əməliyyatı və satış ödənişi sözlə

Prototip maliyyə CSV-sinə xam kodları yazır: kassa sətrinin «Kateqoriya»sı əməliyyat kodudur (`r.op`, məs. «transfer»,
«sayim», P:14273), satışın «Ödəniş»i ödəniş kodudur (`r.pay`, «nagd» / «borc», P:14273). App-in mock-u ekrandakı sözləri
yazır: «Mədaxil (digər)», «Məxaric (digər)», «Bağlararası köçürmə», «Sahibkar çıxışı», «Açılış qalığı», «Kassa sayımı»,
dəyərli material transferi («Anbar transferi», P:15474 `op:'transfer'`) «Köçürmə»; satış «ödənilib» / «nisyə» / «köhnə
qeyd» (Gəlir cədvəlinin sözləri). Qurulub: a.

- a) ekrandakı sözlər.
- b) prototipin kodları.

Default: a.
Cavab:

## Q-nömrəsi və draft uyğunluğu

| Q-nömrəsi | draft id  | draft faylı                                   |
| --------- | --------- | --------------------------------------------- |
| Q391      | LFQ-0     | hamısı                                        |
| Q392      | LFQ-LF1-1 | land-term-toggle-lf1.md (T-14)                |
| Q393      | LFQ-LF1-2 | land-term-toggle-lf1.md (T-15)                |
| Q394      | LFQ-LF2-1 | land-live-trees-lf2.md (L-3, L-5, L-8, L-15)  |
| Q395      | LFQ-LF3-1 | fieldwork-staff-complete-lf3.md (A-1 .. A-7)  |
| Q396      | LFQ-LF4-1 | fieldwork-plan-orchard-lf4.md (P-5, P-6)      |
| Q397      | LFQ-LF4-2 | fieldwork-plan-orchard-lf4.md (P-3, P-13)     |
| Q398      | LFQ-LF5-1 | materials-stock-leftovers-lf5.md (S-1 .. S-4) |
| Q399      | LFQ-LF5-2 | materials-stock-leftovers-lf5.md (Z-1, Z-5)   |
| Q400      | LFQ-LF5-3 | materials-stock-leftovers-lf5.md (R-1)        |
| Q401      | LFQ-AR18  | qrupdan kənar (`TopBar.tsx:77-85`, AN-6)      |
