# Sahibə suallar: qrup F2 (başqa modulların «kvartal» / «seksiya» mətnləri bağın öz termini ilə)

Yazılıb: 2026-11-16, sessiya 33 («Group run order», repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur.

Nəticə (2026-11-16, sahib «cavabladim»; «Cavab:» sətirləri boş, iki sualın defaultu sahib tərəfindən dəyişdirilib):
Q147 b, Q152 b; qalanları default: Q146 c, Q148 a, Q149 a, Q150 a, Q151 a, Q153 a, Q154 a, Q155 b, Q156 a, Q157 a,
Q158 a, Q159 a, Q145 a.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla (Sahib,
Quba Bağı, «Bütün bağlar»), iki rejimdə: əsas terminlər və «Parsel / Blok» (yalnız səhifənin yaddaşında, faylınıza heç nə
yazılmayıb): `scripts/parity/s3-f2/out/term-proto-*.txt`, 1280 və 390.

Qayda sizindir (Q128, Q138 a): termin olan hər mətn bağın öz terminini daşıyır və terminin arxasına hal şəkilçisi
gəlmir; «Bütün bağlar»da əsas termin (Q137 a). «T» aşağıda bağın termini deməkdir (Kvartal / Parsel / öz yazdığınız).

## Təklif olunan iş (7 slice, 133 mətn, hər birinin inventarı `docs/inventory/drafts/`-dadır)

1. F2a Əkmələr: siyahı, panel, kart, KPI, sezon bağlama, əkmə silmə + yuxarıdakı axtarış. `plantings-term-list-f2a.md`,
   14 sətir.
2. F2b Əkmə pəncərəsi + itki / köçürmə pəncərəsi. `plantings-term-drawer-f2b.md`, 22 sətir.
3. F2c Sahə işləri plan pəncərəsi. `fieldwork-term-plan-f2c.md`, 19 sətir.
4. F2d Sahə işləri tamamlama pəncərəsi (PHI, çıxış müddəti, su, yanacaq, doza). `fieldwork-term-complete-f2d.md`, 21
   sətir.
5. F2e Materiallar (anbar, sahə materialı, cərgə payı) + Ziyan forması + Kassa «Məxaric». `materials-term-writeoff-f2e.md`,
   24 sətir.
6. F2f Məsrəf və Sərmayə pəncərələri. `finance-term-expense-f2f.md`, 21 sətir.
7. F2g Maya: F2g1 cədvəl və «Diqqət» siyahısı (`finance-term-maya-f2g1.md`, 16 sətir), F2g2 xərc-izahat və sətir
   pəncərəsi (`finance-term-maya-f2g2.md`, 17 sətir).

Hər mətnin bu günkü və təklif olunan forması (az / en) inventarın «element» sütunundadır.

## Faktlar (sual deyil)

- Prototip bu 133 mətnin demək olar hamısını hərfi yazır: «Parsel» rejimində də «Kvartallar», «‹ Kvartallar», «Hara —
  kvartal», «bu kvartala vurulub», «Kvartallar üzrə» qalır (canlı, hər iki en). Termin yalnız `T()` ilə bükülmüş
  yerlərdə dəyişir və orada şəkilçi yapışıq qalır: «parselda 8 400 metr» (P:10826), «qeydin bu parsela düşən» (P:12552),
  «Parsel bölgüsü maya dəyərinə gedir» (P:16663). Sizin qaydanız (şəkilçisiz) bunların hamısını eyni formaya salır.
- Prototip bir ekranda özü ilə ziddiyyətlidir: «Blok» rejimində kart «1-ci blok» yazır, yanındakı itki pəncərəsi «1-ci
  seksiya» (P:13601-13602). Qayda ikisini də termin ilə yazır.
- Bir bağa aid pəncərələr (əkmə, plan, tamamlama, Ziyan, Məsrəf, Sərmayə, Kassa əməliyyatı) «Bütün bağlar»da da öz
  seçilmiş bağının terminini götürür. Bu, əkmə pəncərəsində artıq belədir (gate G-4); sual etmirəm.
- Tapılan səhv (düzəldəcəm): Ziyan, Məsrəf və Sərmayə formalarında «Bağ» olaraq Şamaxı seçiləndə də kvartal siyahısı
  «1-ci kvartal» yazır, çünki ad seçilmiş bağa görə yox, ekranın bağına görə qurulur. F2e / F2f-də formanın bağına
  bağlanacaq.
- Ölü açar yoxdur: istifadə olunmayan görünən 15 açarın hamısı dinamik qurulur və ekranda görünür.

## Yeni suallar

### Q146 - «Bütün bağlar»da Əkmələr panelində hansı termin

- Kontekst: «Bütün bağlar»da Əkmələr siyahısı bir neçə bağın kvartallarını birlikdə göstərir. Bu gün panel başlığı və
  siyahı sətirləri əsas termini yazır («… · 1-ci kvartal»). Kartın mətnləri isə qeydin öz bağının terminini götürsə,
  «Blok» yazan kart «kvartal» başlığının altında görünər. Torpaq ekranında «Bütün bağlar» sətirləri artıq hər qeydin öz
  termini ilə yazılır («Armud bağı · 4-cü parsel»).
- Prototip: termin bağa görə yox, istifadəçiyə görədir (P:8829-8842), ona görə prototipdə qarışıq siyahı olmur
  (P:16683-16685).
- Seçimlər: a) yalnız kartın mətnləri qeydin termini, başlıq və sətirlər əsas termin (bir paneldə qarışıq); b) «Bütün
  bağlar»da Əkmələrdə hər yerdə əsas termin; c) hər qeyd öz bağının termini ilə: başlıq, sətirlər və kart (torpaq ekranı
  kimi).
- Default: c.
- Cavab:

### Q147 - «Bütün bağlar»da hansı bağa aid olduğu bilinməyən sətirlər (Maya, Ziyan detalı)

- Kontekst: Maya cədvəlinin sətri, xərc-izahat sətri və Ziyan qeydinin detalı backend-dən bağ nömrəsi (`farmId`) olmadan
  gəlir. Ona görə «Bütün bağlar»da onların mətnində hansı bağın termini olduğunu bilmək olmur.
- Prototip: bir termin bütün istifadəçi üçün (P:8829).
- Seçimlər: a) bu ekranlarda «Bütün bağlar»da əsas termin, bir bağ seçiləndə onun termini (Q137 a); b) backend hər
  sətirə `farmId` versin (yeni API ehtiyacı), mətn sətrin öz bağının terminini götürsün.
- Default: b.
- Cavab:

### Q148 - Serverdən gələn adlarda hərfi «Kvartal»

- Kontekst: bəzi adları backend hazır mətn kimi verir: Maya cədvəlində «Üzüm bağı · Kvartal 1» (Şamaxı «Parsel»
  bağıdır), anbarın yer sətirləri, itki təsviri, Məsrəf siyahısının sətirləri. Mock bunları hərfi «Kvartal» ilə yazır
  (`src/mocks/handlers/finance.ts:1484`, `src/mocks/handlers/materials.ts:317`).
- Prototip: Maya cədvəlində və «Diqqət»də adlar hərfidir (P:12205), izahatda termin ilə (P:12640, P:12659).
- Seçimlər: a) yalnız backend üçün qeyd (API_NEEDS: «adlar bağın termini ilə»), mock indi dəyişmir; b) mock-u indi
  dəyişmək (bütün maliyyə ekranlarına toxunur, qrup böyüyür).
- Default: a.
- Cavab:

### Q149 - İngilis dilində cəm forma

- Kontekst: bu gün en mətnlər «4 kvartals», «Show 20 more kvartals», «Young kvartals: …» yazır. Sərbəst yazılan
  termini (məs. «Sahə») ingiliscə cəm etmək olmur.
- Prototip: ingilis dili yoxdur (tətbiqin öz mətni).
- Seçimlər: a) say ilə cəmsiz forma: «Tc: 4», «Tc: show 20 more (23 left)», «Young Tc: 2 · …»; b) yalnız əsas terminlərə
  ingiliscə «s» əlavə et, öz yazdığınız termin tək qalsın; c) en mətnlər olduğu kimi qalsın.
- Default: a.
- Cavab:

### Q150 - Əkmələr siyahısının başlığı

- Kontekst: «Kvartallar» cəm şəkilçisi daşıyır. Torpaq ekranında siz «kvartal siyahısı» formasını qəbul etmisiniz
  (Q140 a).
- Prototip: P:1072 «Kvartallar», mobil geri düyməsi P:1102 «‹ Kvartallar».
- Seçimlər: a) «T siyahısı» və «‹ T siyahısı»; b) sadəcə «T» və «‹ T».
- Default: a (390-da geri düyməsinin başlığı ikinci sətrə itələməsini canlı yoxlayacam).
- Cavab:

### Q151 - Plan pəncərəsində «Kvartal(lar)» başlığı

- Kontekst: bir planda bir neçə kvartal sətri ola bilər; «(lar)» cəm şəkilçisidir.
- Prototip: P:5319 hərfi, «Parsel» rejimində də.
- Seçimlər: a) «T» (yanındakı ipucu «— hər T: əməliyyat + plan» çoxluğu deyir); b) «T sətirləri»; c) «T (bir və ya bir
  neçə)».
- Default: a.
- Cavab:

### Q152 - PHI və sahəyə çıxış xəbərdarlıqları

- Kontekst: «… {tarix}-də bu kvartala vurulub …» yönlük halıdır.
- Prototip: P:15036, P:15047 hərfi.
- Seçimlər: a) «bu T üzrə vurulub»; b) «bu T sahəsinə vurulub» (şəkilçi «sahə» sözünə keçir).
- Default: b.
- Cavab:

### Q153 - Yanacaq sətri

- Kontekst: bu gün «… iş qeydinə (Sİ-n) və kvartala avto-bağlanır — maya bu kvartala düşür» (P:16864, canlı hərfi).
- Seçimlər: a) «… iş qeydinə (Sİ-n) avto-bağlanır — maya bu T üzrə yazılır»; b) «… iş qeydinə (Sİ-n) və bu T üzrə maya
  hesabına avto-bağlanır».
- Default: a.
- Cavab:

### Q154 - Suvaran göl seçimi

- Kontekst: bu gün «{göl} — bu kvartalı suvarır» (təsirlik hal). Telefonda qısa olması yaxşıdır.
- Prototip: P:15155, canlı seçim kimi.
- Seçimlər: a) «{göl} — bu T üzrə suvarma»; b) «{göl} — bu T üçün su mənbəyi».
- Default: a.
- Cavab:

### Q155 - Böyük hərflə yazılan Ziyan mətni

- Kontekst: bu gün «… SEÇİLƏN KVARTALDAKI sahə materialından çıxır …» (P:13832, canlı hərfi).
- Seçimlər: a) «SEÇİLƏN parsel üzrə …» (termin kiçik hərflə); b) «SEÇİLƏN PARSEL ÜZRƏ …» (termin də böyük hərflə); c) böyük
  hərfləri götürmək: «seçilən parsel üzrə …».
- Default: b.
- Cavab:

### Q156 - Cərgə payında «kvartalda 8 400 metr»

- Kontekst: kvartal detalındakı cərgə kartının dar sütunu (132 px). Prototip «Parsel» rejimində «parselda 8 400 metr»
  yazır (P:10826): termin dəyişir, şəkilçi qalır.
- Seçimlər: a) «parsel üzrə 8 400 metr»; b) «Parsel: 8 400 metr»; c) «bütün parsel: 8 400 metr».
- Default: a.
- Cavab:

### Q157 - Məsrəf pəncərəsində qrup seçiminin ipucu

- Kontekst: bu gün «Bütün kvartallara aiddir — sonradan sortlara yığım çəkisi ilə bölünəcək» (P:5966).
- Seçimlər: a) «Qrupdakı hər T üzrə — …»; b) «T: hamısı — …»; c) «Bütün T üzrə — …».
- Default: a.
- Cavab:

### Q158 - Maya-da çatışmayan ipucu (P:1662)

- Kontekst: açılmış Maya sətrinin sort cədvəlinin altında prototip «Sort sətrinə basanda aşağıdakı xərc-izahat həmin
  kvartal + sorta süzülür.» yazır (P:1662). Tətbiqdə bu mətn yoxdur; əvvəlki Maya slice-ından kəsilib qalıb (səbəbi
  qeyd olunmayıb). Sort sətrinə basanda süzmə özü tətbiqdə işləyir.
- Seçimlər: a) F2g1-də əlavə etmək, termin ilə: «Sort sətrinə basanda aşağıdakı xərc-izahat həmin T + sort üzrə
  süzülür.»; b) əlavə etməmək.
- Default: a.
- Cavab:

### Q159 - Qalan bütün təklif olunan mətnlər

- Kontekst: yuxarıdakılardan başqa hər mətnin təklifi inventarlardadır. Nümunələr: «+ Əkmə bu kvartala» → «+ Bu T üzrə
  əkmə»; «Kvartal tapılmadı.» → «T tapılmadı.»; «kvartalın mayasına düşür» → «bu T üzrə mayaya düşür»; «Kvartal-daxili
  ORTAQ xərc» → «T daxilində ORTAQ xərc»; «Bütün kvartallar» → «T: hamısı»; «(kvartalda 12 cərgə var)» → «(T: 12
  cərgə)»; seksiya mətnlərində «seçilmiş blok hissəsində». «da / də» heç yerdə terminin arxasına qoyulmur.
- Seçimlər: a) təklif olunduğu kimi; b) düzəlişlərim var (hansı mətn, necə).
- Default: a.
- Cavab:

## Əvvəlki sessiyalardan açıq qalan sual

### Q145 - «Bütün bağlar»da deaktiv tərəfin telefon kartı: «Aktiv» yoxsa «Deaktiv»

- Kontekst: telefonda «Bütün bağlar»da söndürülmüş tərəfin kartında prototip «Aktiv» yazır (gate-in canlı ölçüsü). Tətbiq
  «Deaktiv» yazır: tərəfin həqiqi vəziyyəti, bir bağ seçiləndə də belədir.
- Prototip: gate registry-parties-rp G-19, inventar `registry-allfarms-rp3` I-14.
- Seçimlər: a) «Deaktiv» qalsın (həqiqi vəziyyət); b) prototip kimi «Aktiv».
- Default: a (qurulub).
- Cavab:

Başqa cavabsız sual yoxdur: Q127 .. Q144 cavablanıb (`MORNING_QUESTIONS.md`, `docs/questions/followups-f1.md`,
`docs/questions/registry-parties.md`).
