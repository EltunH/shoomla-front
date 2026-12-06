# Cavab gözləyən bütün suallar - bir yerdə (2026-12-05)

Bu fayl sizin cavablamağınız üçündür. Hər sual burada sadə dillə izah olunub: nə soruşulur, niyə soruşulur, hansı
seçimlər var, mənim tövsiyəm və onun səbəbi, bu gün app-də nə qurulub və başqa cavab versəniz nə dəyişəcək.

Cəmi 29 sual. Hamısı «Default» ilə artıq qurulub, yəni heç biri işi bloklamır. Amma 9 sualda mənim tövsiyəm qurulandan
fərqlidir: onlara «Fərq var» yazılıb və ilk bölmədədir. Onlara cavab vermək ən çox dəyər verir.

## Necə cavablamalı

- Hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüzü yazın.
- Boş buraxdığınız sual = «Tövsiyəm» qəbul olunub deməkdir. Diqqət: «Fərq var» olan sualı boş buraxsanız, tövsiyə
  olunan variant ayrıca düzəliş slice-ı kimi qurulacaq. Bu gün qurulan qalsın istəyirsinizsə, «Built» variantının
  hərfini açıq yazın.
- Cavabları bu faylda yazmaq kifayətdir; mən onları öz qrup fayllarına (`ff.md`, `lg.md`, `ag.md`, `tx.md`, `am.md`,
  `cf.md`, `av.md`, `MORNING_QUESTIONS.md`) köçürəcəyəm.
- Etibarlılıq işarələri: [Əminəm], [Ehtimal], [Təxmin edirəm], [Subyektiv] - zövq məsələsi.

## Qısa cədvəl

| Sual | Mövzu                                                      | Default / Built | Tövsiyəm | Fərq var |
| ---- | ---------------------------------------------------------- | --------------- | -------- | -------- |
| Q685 | Audit: sıralama xətasından sonra istifadəçi ilişib qalır   | a               | b        | bəli     |
| Q703 | `feat/finance-17i` branch-ı `main`-ə nə vaxt               | b               | a        | bəli     |
| Q611 | Pul düyməsi bağlı rol Maliyyədə pulu görsünmü              | b (qurulub)     | a        | bəli     |
| Q674 | İdarə paneli «Verəcək» təchizatçısız borcu saysın          | a               | b        | bəli     |
| Q684 | «Bütün bağlar»da «Təchizatçısız» bir sətir, yoxsa hər bağa | a               | b        | bəli     |
| Q678 | Başlıqdakı bağ seçimi Audit jurnalına təsir etsin          | a               | b        | bəli     |
| Q679 | Audit təfsilatı Escape / kənar kliklə bağlansın            | a               | b        | bəli     |
| Q688 | Aqronomluq: kvartal məcburidirmi                           | a               | b        | bəli     |
| Q677 | Audit: əlavə süzgəclər (modul, əməliyyat, «Rədd»)          | a (qurulmayıb)  | a        | xeyr     |
| Q675 | «Təchizatçısız» sətrinin yeri                              | a               | a        | xeyr     |
| Q676 | Audit axtarışı 3 hərfdən                                   | a               | a        | xeyr     |
| Q680 | Audit 50 sətirlə başlasın                                  | a               | a        | xeyr     |
| Q681 | Audit dəyişiklik mətnində id-lər                           | a               | a        | xeyr     |
| Q682 | Audit sütun sıralaması bugünkü backend-də                  | a               | a        | xeyr     |
| Q683 | Audit: adı olmayan modul kodları                           | a               | a        | xeyr     |
| Q701 | Aqronomluq: strukturlu sahələr real backend-də             | a               | a        | xeyr     |
| Q702 | Sort importu: söndürülmüş məhsul                           | a               | a        | xeyr     |
| Q704 | Aqreqat tarixçəsində «traktor:» telefonda                  | a               | a        | xeyr     |
| Q705 | Yanacaq: yeni kənar şəxsin tipi                            | a               | a        | xeyr     |
| Q706 | Operator: texnikanın modeli                                | a               | a        | xeyr     |
| Q707 | Kassa ödəniş qrafiki çipi                                  | a               | a        | xeyr     |
| Q708 | Maya: sezon keçidi sətrində «Tam qeydə bax»                | a               | a        | xeyr     |
| Q709 | Kiçik təsdiq pəncərələrinin eni                            | a               | a        | xeyr     |
| Q710 | Təsdiq pəncərəsi Escape / kənar kliklə                     | a               | a        | xeyr     |
| Q711 | Bağlı sezon xərci: «Yadda saxla» düyməsi                   | a               | a        | xeyr     |
| Q712 | Ziyan: yazılmış dəyəri düzəltmək                           | a               | a        | xeyr     |
| Q713 | Tövsiyəsiz dərmanlama xəbərdarlığı                         | a               | a        | xeyr     |
| Q714 | Xərc: başqa bağın göndərmələri                             | b               | b        | xeyr     |
| Q715 | PHI sətrinin tam mətni                                     | a               | a        | xeyr     |

---

## Bölmə 1 - Tövsiyəm qurulandan fərqli olan suallar (ən vacib)

### Q685 - Audit jurnalı: real backend-də sütuna görə sıralayanda istifadəçi ilişib qalır

Mənbə: `MORNING_QUESTIONS.md` Q685; ölçmə `scripts/parity/lg/out/lg2-audit-table-backend.txt`; gate
`docs/inventory/gates/lg-group.md` G-6

- Nə baş verir: Audit jurnalında sütun başlığına (məs. «Vaxt») klikləyəndə app backend-dən sıralanmış siyahı istəyir.
  Bugünkü real backend sıralamanı hələ bilmir və xəta qaytarır (422). Siyahı xəta ekranına keçir və bu zaman cədvəlin
  başlıqları da itir. İstifadəçi sıralamanı geri ala bilmir. Axtarış, tarix seçimi və «× Təmizlə» də kömək etmir, çünki
  sıralama yadda qalır. Jurnal yalnız səhifədən çıxıb yenidən girəndə qayıdır.
- Bu yalnız real backend-də olur; mock-da sıralama işləyir. Backend `sort` əlavə edəndə (BR-120) problem özü yox olacaq.
  Amma bu, nə vaxt olacaq - bilinmir.
- a) Belə qalsın, backend `sort` əlavə edəndə özü düzələcək.
- b) Xəta ekranında da cədvəl başlıqları qalsın və ya «Sıralamanı sıfırla» düyməsi olsun ki, istifadəçi bir kliklə
  çıxa bilsin.
- Tövsiyəm: b. Səbəb: real backend-ə qoşulan ilk istifadəçi bu tələyə düşəcək və «jurnal sındı» düşünəcək. Düzəliş
  kiçikdir: bir düymə və ya başlıqların xəta ekranında qalması, testlə birgə bir slice. Backend-i gözləmək bu müddətdə
  istifadəçini cəzalandırır [Ehtimal].
- Default / Built: a (LG2).
- b seçsəniz: ayrıca kiçik fix slice; başqa ekranlara təsir etmir.

Cavab:a ve en esasi ne isdiyirikse backendden teleb edekde bu cavablarimi yadinda saxka backendden teleb edek

### Q703 - `feat/finance-17i` branch-ı nə vaxt `main`-ə birləşsin

Mənbə: `MORNING_QUESTIONS.md` Q703; backlog `docs/process/BACKLOG-2026-12-04.md` sətir 55

- Nə baş verir: GitHub-da `main` hələ köhnə vəziyyətdədir (`f2a02ca5`, Materiallar 16h / 16i). O vaxtdan bəri görülən
  bütün iş (Maliyyə, Audit jurnalı, Aqronomluq, Texnika, təsdiq pəncərələri, AV qrupu və s.) `feat/finance-17i`
  branch-ındadır. Hər şey push olunub, itməyib. Sadəcə `main`-də yoxdur.
- Niyə vacibdir: `main` əsas versiyadır. Kimsə (backend komandası, yeni developer, cloud sessiya) `main`-i açsa, 3 həftə
  əvvəlki app-i görəcək. Branch nə qədər böyüsə, birləşdirmə bir o qədər ağır olur.
- a) İndi Pull Request açım (`feat/finance-17i` → `main`). Siz baxıb birləşdirirsiniz. Mən birləşdirmirəm.
- b) Super Admin və backend sənədi göndərilənə qədər branch-da qalsın.
- c) Başqa vaxt (siz deyirsiniz).
- Tövsiyəm: a. Səbəb: `main`-də bu müddətdə başqa dəyişiklik olmayıb, ona görə indi birləşdirmə ziddiyyətsiz olacaq.
  Gözləmənin heç bir qazancı yoxdur: Super Admin ayrıca branch-da da qurula bilər [Ehtimal].
- Default / Built: b (heç nə dəyişmir).
- a seçsəniz: PR-ı açıram, linkini verirəm. Birləşdirmə sizin işinizdir.

Cavab:sen ozun birlesdirde guya indiye qeder men pull falan elememisemki hamisin sen elemisende

### Q611 - Maliyyəni «Baxır» səviyyəsində görən, amma «Pul məbləğlərini görür» düyməsi bağlı olan rol

Mənbə: `MORNING_QUESTIONS.md` Q611; backend sənədi `docs/backend/FINAL-2026-12.md:26-36` (OD-X-1)

- Nə baş verir: rollarda «Pul məbləğlərini görür» adlı ayrıca düymə var (sizin Q488 a qərarınız). Bağlı olanda Sahə
  işləri, Materiallar və ixraclarda məbləğlər gizlənir. Amma bir boşluq qalıb: Sahib Operatoru Maliyyə modulunda
  «Baxır» səviyyəsinə qaldırsa və pul düyməsini bağlı saxlasa, Operator Maliyyənin Gəlir, Məsrəf, Kassa və Maya
  tablarında bütün məbləğləri görür. İdarə paneli və Xəbərdarlıqlardakı məbləğlər də eyni haldadır.
- Prototip burada heç nə demir: orada ayrıca pul düyməsi yoxdur, pul = «Maliyyəni görür» (P:7871). Backend də eyni
  məntiqlə işləyir (`seesMoney` = Maliyyə oxuma hüququ).
- a) Maliyyə tablarında da məbləğlər «—» olsun; backend pul düyməsi bağlı olanda Maliyyə cavablarında pul sahələrini
  göndərməsin (R-63).
- b) Maliyyəni «Baxır» səviyyəsində görən Maliyyə tablarında pulu görsün; pul düyməsi yalnız başqa modullara aiddir.
- Tövsiyəm: a. Səbəb: düymənin adı «Pul məbləğlərini görür»dür. Bağlı olub, Maliyyədə bütün pulu göstərməsi Sahibi
  aldadır: Sahib məbləğləri gizlətdiyini düşünür, amma gizlətməyib. Bu, məxfilik məsələsidir [Subyektiv].
- Default: a. Built: hələ b, çünki a böyük işdir: Maliyyə sxemlərində 146 pul sahəsini «boş ola bilər» etmək 37 faylda
  192 tip xətası verir (2026-12-02 sınağı). Mühasib «Tam» səviyyəsində, amma pul bağlı olanda ödəniş və maaş
  pəncərələrində qalığın necə görünəcəyi də ayrıca qərar istəyir.
- Sizdən əlavə lazımdır: a seçsəniz, bir də deyin: belə rol ödəniş edə bilərmi? Mənim təklifim: Maliyyədə yazı hüququ
  olan rola pul düyməsi avtomatik açılsın, çünki pulu görmədən ödəniş etmək mümkün deyil [Təxmin edirəm].
- a seçsəniz: ayrıca böyük slice (bir neçə gün) və backend sənədinə R-63.

Cavab:Eger maliyyeye baxir seviyyesinde rol varsa onda pul meblegini gizlet duymesi olmamalidir. Cunki maliyye bolmesi onsuzda haqq hesab ucndurde maliyyeye baxir qoyursan hansisra rola sonra pulu gormur nece ede bilersen bu mentqsizdir axi. Pul meblegini gormurse avtomaik maliyye onda bagli olur eger maliyyeni acmaq isdese onaa toastda cixarirki bu rol pul meblegini gormur maliyyeni gore bilmez falan bu kimi bir cumle olsun. Sert deil bu cumlenin eynisi olsun cumlenide ozun duzelt.

### Q674 - İdarə panelindəki «Verəcək» kartı təchizatçısız borcu da saysınmı

Mənbə: `docs/questions/ff.md` Q674

- Nə baş verir: təchizatçı göstərilmədən nisyə alınan malın borcu (sizin Q648 b qərarınız) indi Kassa → «Verəcək —
  kənar» kartında ayrıca «Təchizatçısız» sətri kimi görünür və cəmə daxildir. İdarə panelindəki «Verəcək» kartı isə onu
  saymır, çünki backend-in panel cəmi yalnız tərəfli borcları yığır.
- Nəticə: eyni borc iki ekranda fərqli cəm verir. Məsələn, Kassada 9 ₼ çox görünür, paneldə yox. Prototipdə hər iki
  kart eyni sətirləri sayır (P:8703, P:8325).
- a) Yalnız Kassa saysın, panel olduğu kimi qalsın.
- b) Panel də saysın: backend panel cəminə təchizatçısız borcu əlavə etsin (`payable.noParty`), backend sənədi 2-yə BR.
- Tövsiyəm: b. Səbəb: iki ekranda eyni borcun fərqli cəmi Sahibdə etibarsızlıq yaradır («hansı rəqəm düzdür?»).
  Prototip də belədir [Ehtimal].
- Default / Built: a.
- b seçsəniz: mock-da panel cəmi düzəlir, backend-ə BR yazılır; real backend əlavə edənə qədər real-da fərq qalır.

Cavab:b

### Q684 - «Bütün bağlar» rejimində «Təchizatçısız» borc bir sətir, yoxsa hər bağa bir sətir

Mənbə: `docs/questions/ff.md` Q684; gate `docs/inventory/gates/ff-group.md` G-2

- Nə baş verir: «Bütün bağlar» seçiləndə Kassanın «Verəcək» siyahısında tərəf sətirləri bağ adı ilə gəlir (məs.
  «Aqro MMC · Quba Bağı»). «Təchizatçısız» isə bir sətirdir: bütün bağların cəmi, bağ adı olmadan. Prototipdə hər bağın
  öz «—» sətri var, bağ adı ilə (P:8317).
- a) Bir sətir, cəm (indiki kimi).
- b) Hər bağa bir sətir, bağ adı ilə (backend-dən bağ üzrə bölgü lazımdır, BR).
- Tövsiyəm: b. Səbəb: digər sətirlərlə eyni qayda olur və Sahib borcun hansı bağda olduğunu görür. Bir sətirlik cəm
  «bu borc haradandır?» sualını cavabsız qoyur [Ehtimal].
- Default / Built: a.
- b seçsəniz: mock + BR; real backend bağ bölgüsü göndərənə qədər real-da bir sətir qalır.

Cavab:b

### Q678 - Başlıqdakı bağ seçimi Audit jurnalına təsir etsinmi

Mənbə: `docs/questions/lg.md` Q678

- Nə baş verir: app-in bütün ekranları yuxarıdakı bağ seçiminə görə işləyir. Audit jurnalı isə prototipdə bağı nəzərə
  almır: istənilən bağda eyni sətirlər görünür (canlı ölçmə: hər bağda 1882 sətir). Backend bağa görə süzə bilir
  (`farmId`).
- a) Prototip kimi: bağ seçimi jurnala təsir etmir, oxucunun bütün bağlarının qeydləri görünür.
- b) Seçilmiş bağın qeydləri; «Bütün bağlar»da hamısı.
- Tövsiyəm: b. Səbəb: istifadəçi «Quba Bağı» seçib jurnalda başqa bağın qeydlərini görəndə çaşır; digər ekranların
  hamısı bağa görədir [Təxmin edirəm]. a-nın üstünlüyü: bütün dəyişiklikləri bir yerdə görmək üçün bağı dəyişmək
  lazım deyil, amma bunu «Bütün bağlar» onsuz da verir.
- Default / Built: a (LG1; ixrac da bağ göndərmir).
- b seçsəniz: kiçik slice; backend artıq dəstəkləyir, BR lazım deyil.

Cavab:b

### Q679 - Audit qeydinin təfsilat pəncərəsi Escape və kənara kliklə bağlansınmı

Mənbə: `docs/questions/lg.md` Q679

- Nə baş verir: «Audit qeydinin təfsilatı» pəncərəsi yalnız oxumaq üçündür, içində yazı sahəsi yoxdur. Prototipdə
  yalnız × ilə bağlanır; Escape və kənara klik onu açıq saxlayır.
- a) Prototip kimi: yalnız ×.
- b) Escape və kənara klik də bağlasın.
- Tövsiyəm: b. Səbəb: itəcək məlumat yoxdur; sizin Q710 a qaydanız (sadə təsdiq Escape / kənar kliklə bağlanır) ilə də
  eyni məntiqdir. Yalnız oxunan pəncərəni × axtararaq bağlamaq artıq əziyyətdir [Subyektiv].
- Default / Built: a (LG4).
- b seçsəniz: bir neçə sətirlik dəyişiklik + test.

Cavab:b

### Q688 - Aqronomluq: tövsiyə yazanda kvartal məcburidirmi

Mənbə: `docs/questions/ag.md` Q688

- Nə baş verir: prototipdə aqronom tövsiyəsi yazanda kvartal seçmək məcburidir. Backend-də kvartal istəyə bağlıdır:
  boş qalsa, tövsiyə bütün bağa aiddir.
- a) Prototip kimi: kvartal məcburi.
- b) İstəyə bağlı, siyahıda «— bütün bağ» seçimi ilə.
- Tövsiyəm: b. Səbəb: bütün bağa verilən tövsiyə real haldır (məs. «bütün bağda göbələyə qarşı profilaktik
  çiləmə»). Kvartal məcburi olanda aqronom ya eyni tövsiyəni 38 dəfə yazmalı, ya da təsadüfi bir kvartal seçməlidir;
  ikincisi məlumatı korlayır [Təxmin edirəm].
- Default / Built: a (AG4, AG5).
- b seçsəniz: kiçik slice; backend artıq dəstəkləyir.

Cavab:b

---

## Bölmə 2 - Tövsiyəm qurulanla eyni olan suallar

Bunlarda boş buraxsanız, heç nə dəyişmir. Fikriniz fərqlidirsə, hərfi yazın.

### Kassa

#### Q675 - Kassada «Təchizatçısız» sətri siyahının harasında olsun

Mənbə: `docs/questions/ff.md` Q675

- Nə baş verir: prototipdə «—» (təchizatçısız) sətri digər sətirlərlə birlikdə məbləğə görə sıralanır və tipi
  «Təchizatçı»dır. App-də siyahını backend səhifələyir və sıralayır, təchizatçısız cəm isə ayrıca gəlir, ona görə
  siyahının içinə qoyula bilmir.
- a) Sətir siyahının sonunda; «Hamısı» və «Təchizatçı» çiplərində görünür, başqa tip seçiləndə gizlənir.
- b) Sətir siyahının əvvəlində, hər çipdə görünür.
- Tövsiyəm: a. Səbəb: prototipin tipinə uyğundur və backend-in sırasını pozmur [Ehtimal].
- Default / Built: a.

Cavab:a

### Audit jurnalı

#### Q676 - Axtarış neçə hərfdən işləsin

Mənbə: `docs/questions/lg.md` Q676

- Nə baş verir: prototipdə axtarış istənilən uzunluqda və azərbaycanca mətnə görə işləyir. Real backend ən az 3 hərf
  istəyir və yalnız ingiliscə kodlara baxır (məs. «giriş» yazanda 0 nəticə).
- a) 3 hərfdən backend-ə göndərilir, az hərfdə sahənin altında ipucu; azərbaycanca axtarış üçün backend-ə BR.
- b) Yalnız ekranda yüklənmiş sətirlər arasında brauzerdə axtarış.
- Tövsiyəm: a. Səbəb: b yalnız görünən 50 sətri axtarır, köhnə qeydi tapmır və istifadəçi «yoxdur» deyə səhv nəticə
  çıxarır [Ehtimal].
- Default / Built: a (LG3; BR-123).

Cavab:a

#### Q677 - Backend-in verdiyi, amma prototipdə olmayan süzgəclər

Mənbə: `docs/questions/lg.md` Q677

- Nə baş verir: prototipdə yalnız tarix aralığı və axtarış var. Backend əlavə olaraq modul, işçi, əməliyyat və «Rədd»
  (yalnız rədd edilən cəhdlər) süzgəclərini verir.
- a) Yalnız prototipin süzgəcləri (tarix + axtarış).
- b) Üstəlik modul, əməliyyat və «Rədd» seçimləri.
- Tövsiyəm: a. Səbəb: prototip sizin son UI-ınızdır; b sonra ayrıca əlavə edilə bilər [Ehtimal]. Qeyd: təhlükəsizlik
  yoxlaması üçün «Rədd» süzgəci faydalıdır (kim icazəsi olmayan yerə girməyə çalışıb); onu istəyirsinizsə, b yazın.
- Default / Built: a (əlavə süzgəc qurulmayıb).

Cavab:b amma ui nezere alinmalidir ele olmalidirki ne mobileda ne desktopda problem cixmamamlidir

#### Q680 - Çıxışdan sonra yenidən girəndə jurnal neçə sətirlə başlasın

Mənbə: `docs/questions/lg.md` Q680

- Nə baş verir: prototip jurnalı 50 sətirlə açır, amma hesabdan çıxanda bu say 100-ə qalxır və eyni tabda yenidən
  girəndə jurnal 100 sətirlə açılır (P:16735). Bu, koddan oxunub, canlı yoxlanmayıb.
- a) Hər açılış 50 sətirlə.
- b) Prototip kimi: çıxışdan sonra 100.
- Tövsiyəm: a. Səbəb: b prototipin təsadüfi yan təsirinə oxşayır, heç bir məqsədi görünmür [Ehtimal].
- Default / Built: a.

Cavab:a

#### Q681 - Dəyişiklik mətnində id-lər və xam dəyərlər

Mənbə: `docs/questions/lg.md` Q681

- Nə baş verir: backend dəyişikliyi xam saxlayır (məs. məhsulun uzun id-si, «400» sm, «ACTIVE»). Prototip hazır mətn
  yazırdı («Məhsul: Alma → Armud»). Adlar üçün backend-ə BR yazılıb.
- a) App adlandıra bildiyini adlandırsın (bağ adları, bilinən vahidlər: sm → metr, məbləğ → ₼, tarix), qalanı xam qalsın.
- b) Adlandıra bilmədiyi id «—» olsun.
- c) Belə sahələr backend adları göndərənə qədər göstərilməsin.
- Tövsiyəm: a. Səbəb: məlumat itmir; b və c auditdə «nə dəyişdi» sualına cavabı gizlədir, audit üçün bu pisdir
  [Subyektiv].
- Default / Built: a (LG4; BR-122, BR-125).

Cavab:a

#### Q682 - Sütuna görə sıralama bugünkü backend-də

Mənbə: `docs/questions/lg.md` Q682 (Q685 ilə bağlıdır)

- Nə baş verir: dörd sütun başlığı sıralama üçün qalıb. App sıralamanı backend-dən istəyir. Bugünkü backend bunu
  bilmir və xəta verir (nəticəsi Q685-dədir).
- a) Sıralama backend-dən istənsin (mock cavab verir); real backend-də backend əlavə edənə qədər xəta.
- b) Backend əlavə edənə qədər yalnız ekrandakı sətirlər brauzerdə sıralansın.
- c) a kimi, üstəlik backend-dən azərbaycanca ada görə sıralama da istənsin.
- Tövsiyəm: a, amma Q685 b ilə birlikdə (xəta olanda istifadəçi ilişib qalmasın). Səbəb: b yalnız görünən 50 sətri
  sıralayır və istifadəçini aldadır («ən köhnə qeyd» əslində ən köhnə deyil) [Ehtimal].
- Default / Built: a (LG2; BR-120).

Cavab:tovsiyye etdiyin kimi

#### Q683 - Prototipdə adı olmayan modul kodları

Mənbə: `docs/questions/lg.md` Q683

- Nə baş verir: backend-in iki modul kodunun (`tenure`, `platform`) prototipdə adı yoxdur; backend sonra yeni kod əlavə
  etsə, onun da adı olmayacaq.
- a) `tenure` → «Bağlar & Torpaq», `platform` → «Shoomla dəstək», tanınmayan kod olduğu kimi, boz rəngdə.
- b) `tenure` → «İcarə», `platform` → «Sistem», tanınmayan kod «—».
- Tövsiyəm: a. Səbəb: tanınmayan kodu göstərmək «—»dan yaxşıdır, heç olmasa nə olduğu bilinir [Subyektiv].
- Default / Built: a.

Cavab:a sadece baglar ve torpaq prototipde avr axi amma sistem deyesen tenzimemelerdi he ya nece? Bunu daha aydin mene sual seklinde ver sonra ise davam edek

### Aqronomluq və kataloq

#### Q701 - Real backend-də tövsiyənin strukturlu hissələri (hədəf, preparat, üsul, son tarix) hara getsin

Mənbə: `MORNING_QUESTIONS.md` Q701; BR-129

- Nə baş verir: tövsiyə forması prototip kimi hədəf, preparat, üsul və son tarix istəyir. Bugünkü backend yalnız mətn
  qəbul edir; qalan sahələri göndərəndə xəta verir. Əvvəl app bu seçimləri real backend-də səssizcə atırdı.
- a) Real backend-də seçilənlər bir oxunaqlı sətir kimi mətnə əlavə olunur (heç nə itmir); backend strukturlu sahələri
  əlavə edəndə (BR-129) ayrıca göndərilir. Mətn backend limitini aşsa, forma xəbərdarlıq edir.
- b) Real backend-də bu sahələr məcburi olmasın, yalnız mətn.
- Tövsiyəm: a. Səbəb: aqronomun seçimi itmir, sonra backend strukturlu sahələri alanda forma dəyişmir [Ehtimal].
- Default / Built: a.

Cavab:eger mecburidirsen backendden o formada duzelis isteyek yadnda saxla kod duzgun sekilde oxunaqli olmalidir agzina gelen formada yox ister backend ister front

#### Q702 - Sortlar importunda söndürülmüş məhsulun sortu

Mənbə: `MORNING_QUESTIONS.md` Q702

- Nə baş verir: prototipdə «Məhsullar»da söndürülmüş məhsulun sortu importda «YENİ» kimi qəbul olunur. Real backend
  belə sətri rədd edir; seçicilər də söndürülmüş məhsulu göstərmir.
- a) Rədd edilsin, aydın mətnlə: «məhsul «Nar» deaktivdir».
- b) Prototip kimi qəbul edilsin (backend-ə BR lazım olar).
- Tövsiyəm: a. Səbəb: söndürülmüş məhsula yeni sort yazmaq çox güman ki, səhvdir və ya fayl köhnədir [Ehtimal].
- Default / Built: a.

Cavab:a

### Texnika

#### Q704 - Aqreqatın iş tarixçəsində «traktor: …» sətri telefonda

Mənbə: `docs/questions/tx.md` Q704

- Nə baş verir: aqreqat (məs. çiləyici) kartının iş tarixçəsində kompüterdə «traktor: {ad}» yazılır. Prototip telefonda
  bu sətri göstərmir.
- a) Telefonda da göstərilsin.
- b) Prototip kimi telefonda gizlənsin.
- Tövsiyəm: a. Səbəb: hansı traktorla işləndiyi telefonda da lazımdır; prototipdə çox güman ki, yer üçün kəsilib
  [Ehtimal].
- Default / Built: a (TX3).

Cavab:a

#### Q705 - Yanacaq verəndə yeni «kənar şəxs»in tərəf tipi

Mənbə: `docs/questions/tx.md` Q705

- Nə baş verir: prototipdə «Kənar şəxs» sərbəst mətndir (məs. «Qonşu Rasim»). Backend yanacağı kənar şəxsə yalnız
  bağın tərəfi kimi verir, tərəfin isə bir tipi olmalıdır. Yeni ad yazılanda ona tip lazımdır.
- a) Yeni ad Müştəri kimi yaradılsın (yanacağı geri borcludur, alıcı kimi).
- b) Təchizatçı kimi.
- c) Sürətli əlavə olmasın: yalnız mövcud tərəflər; yenisi üçün tam forma açılır, tipi istifadəçi seçir.
- Tövsiyəm: a. Səbəb: borc istiqaməti müştəri ilə eynidir (o bizə borcludur); sürətli əlavə işi yüngülləşdirir
  [Ehtimal].
- Default / Built: a (TX8).

Cavab:a

#### Q706 - Operatorun Materiallar ekranında texnikanın modeli

Mənbə: `docs/questions/tx.md` Q706

- Nə baş verir: Operatorun Texnika modulunu oxumaq hüququ yoxdur, ona görə Materiallarda texnika sətri model olmadan
  görünür: «Traktor · Quba Bağı».
- a) Belə qalsın.
- b) Backend modeli də göndərsin (BR).
- Tövsiyəm: a. Səbəb: Operator üçün tip və bağ kifayətdir; ayrıca BR-ə dəyməz [Təxmin edirəm]. Bağda eyni tipli iki
  traktor varsa, Operator onları ayıra bilmir; belədirsə, b yazın.
- Default / Built: a (TX1).

Cavab:a

### Maliyyə

#### Q707 - Kassa «Verəcək» sətrindəki ödəniş qrafiki çipi

Mənbə: `docs/questions/am.md` Q707

- Nə baş verir: prototipdə briqada sətrindəki çipə klikləyəndə ödəniş dövrü dəyişir: həftəlik → 2 həftəlik → aylıq →
  həftəlik. Bu, briqadanın öz istisnası kimi saxlanır. Backend-də belə istisna yoxdur: yalnız kateqoriyanın öz qrafiki
  (hər N gündən bir / həftə günləri) və bağın ümumi qrafiki var.
- a) Prototip kimi: çip briqadanın ayrıca dövrünü yazır; backend-dən yeni sahə istənir (BR); kateqoriyanın öz qrafiki
  varsa, o üstündür.
- b) Çip kateqoriyanın öz qrafikini dəyişir (həftəlik → həftə günü, 2 həftəlik → hər 14 gün, aylıq → backend-ə yeni rejim).
- c) Çip klik olunmur; klik Reyestrdə kateqoriya redaktəsini açır.
- Tövsiyəm: a. Səbəb: prototipin davranışı və mətnləri olduğu kimi qalır; b iki fərqli anlayışı (ödəniş dövrü və iş
  qrafiki) qarışdırır [Ehtimal].
- Default / Built: a (AM1; BR-149). Çipi yalnız Sahib dəyişir (backend qaydası); prototipdə Mühasib də dəyişir.

Cavab:a

#### Q708 - Maya izahatında sezon keçidi sətrində «Tam qeydə bax» hara aparsın

Mənbə: `docs/questions/am.md` Q708

- Nə baş verir: Maya izahatında hər sətrin «Tam qeydə bax» düyməsi var (audit: həmişə görünsün). Backend-də iki sətir
  növünün ayrıca qeydi yoxdur: əvvəlki sezondan keçən xərc və növbəti sezona keçən xərc.
- a) Düymə keçidin gəldiyi / getdiyi sezonun Maya görünüşünü açır.
- b) Bu sətirlərdə düymə olmasın.
- c) Düymə görünsün, amma söndürülsün, izahla («sezon keçidi — ayrıca qeydi yoxdur»).
- Tövsiyəm: a. Səbəb: istifadəçi xərcin haradan gəldiyini görür [Təxmin edirəm].
- Default / Built: a (AM2). Backend sətirdə sezon id-si göndərmir (BR-151); o gələnə qədər düymə görünür, amma
  söndürülüb.

Cavab:a

#### Q711 - Bağlı sezona düşən xərc: «Yadda saxla» düyməsi

Mənbə: `docs/questions/av.md` Q711

- Nə baş verir: tarix bağlı sezona düşürsə, xərc səbəbsiz yazılmır - bu qayda hər iki variantda qalır. Sual yalnız
  görünüşdədir. Prototipdə «Qeyd» etiketi «(istəyə görə)» qalır, düymə aktivdir, səbəb yazılmadan kliklədikdə toast çıxır
  və heç nə yazılmır.
- a) Prototip kimi: düymə aktiv, saxlamada toast.
- b) Əvvəlki app kimi: etiket «Qeyd *», mətn sahənin altında, düymə qeyd yazılana qədər bağlı.
- Tövsiyəm: a, prototipə uyğunluq qaydanıza görə [Ehtimal]. b-nin üstünlüyü: səbəb tələbi kliksiz görünür,
  «(istəyə görə)» etiketi yanıltmır [Subyektiv].
- Default / Built: a (AV2).

Cavab:a

#### Q712 - Ziyan siyahısında yazılmış ₼ dəyəri düzəltmək

Mənbə: `docs/questions/av.md` Q712

- Nə baş verir: prototipdə ziyanın dəyəri yazılıbsa, o sadə mətndir, dəyişmək olmur. App-də yazma hüququ olan rol
  üçün dəyər düymədir, klikləyəndə dəyər pəncərəsi açılır və rəqəmi düzəltmək olur.
- a) App-dakı kimi: düzəltmək olur.
- b) Prototip kimi: sadə mətn, dəyişmək yoxdur.
- Tövsiyəm: a. Səbəb: səhv yazılmış rəqəmi düzəltmək real ehtiyacdır, görünüş prototiplə eynidir [Subyektiv].
- Default / Built: a (AV4; pəncərənin eni prototip kimi 360).

Cavab:a

#### Q714 - Xərci göndərməyə bağlayanda başqa bağların göndərmələri siyahıda olsunmu

Mənbə: `docs/questions/av.md` Q714

- Nə baş verir: prototipdə «+ başqa göndərməni də bağla…» siyahısı bütün bağların açıq göndərmələrini göstərir. Lot
  üçün isə prototip başqa bağın lotunu qadağan edir (R-42). Başqa bağın göndərməsinə xərc bağlansa, xərc bir bağda,
  maya başqa bağda olur.
- a) Prototip kimi: bütün bağlar.
- b) Yalnız formanın bağı.
- Tövsiyəm: b. Səbəb: maya hesabı qarışmasın; lot üçün prototip özü eyni qaydanı qoyur [Ehtimal].
- Default / Built: b (AV4).

Cavab:b

#### Q715 - PHI xəbərdarlığı sətrinin tam mətni

Mənbə: `docs/questions/av.md` Q715

- Nə baş verir: prototipdə PHI (dərmanlamadan sonra yığıma qədər gözləmə müddəti) sətri tam mətndir: «… «{dərman}»
  {tarix}-də bu kvartala vurulub, gözləmə {n} gündür — təhlükəsiz yığım {tarix}-dən başlayır». Backend səpilmə
  tarixini və gözləmə gününü hələ göndərmir.
- a) Sahələr əlavə olunur, mock göndərir, tam mətn görünür; backend göndərməyəndə qısa mətn; BR.
- b) Backend əlavə edənə qədər qısa mətn.
- Tövsiyəm: a. Səbəb: istifadəçi nə vaxt yığmağın təhlükəsiz olduğunu birbaşa görür; bu, qida təhlükəsizliyidir
  [Ehtimal].
- Default / Built: a (AV2; BR-154).

Cavab:a backendden lazimi saheleri lazimi datani istemeyide yaz backend senedine

### Sahə işləri

#### Q713 - «Tövsiyəsiz dərmanlama» xəbərdarlığı

Mənbə: `docs/questions/av.md` Q713; Q34

- Nə baş verir: Q34-də dediniz: «tövsiyəsiz hal aqronomluq modulu ilə açılsın». Aqronomluq artıq qurulub. Prototipdə
  dərmanlama növlü iş aqronom tövsiyəsinə bağlı deyilsə, xəbərdarlıq qutusu çıxır və səbəb (ən az 3 hərf) istənir;
  qeyd yenə yazılır. Real backend bu halı hələ göndərmir.
- a) İndi aç: mock göndərir, app qutunu göstərir, backend-ə BR.
- b) Backend göndərənə qədər gözlə.
- Tövsiyəm: a. Səbəb: Q34-ün şərti yerinə yetib; «əvvəl frontend məntiqi» qaydanıza görə backend-in olmaması gözləmə
  səbəbi deyil [Əminəm - qaydaya görə].
- Default / Built: a (AV1; BR-153).

Cavab:a backendden lazimi saheleri lazimi datani istemeyide yaz backend senedine

### Ortaq təsdiq pəncərəsi

#### Q709 - Kiçik təsdiq pəncərələrinin ölçüsü

Mənbə: `docs/questions/cf.md` Q709

- Nə baş verir: sizin qaydanıza görə (ləğv, silmə, geri alma, deaktiv, bərpa həmişə təsdiqlə) app 14 yerdə təsdiq
  soruşur ki, prototipdə orada pəncərə yoxdur. Əvvəl hamısı 1280-də 880 px enində idi. Prototipin öz qaydası: kiçik kart
  genişlənmir (P:57-59).
- a) Reyestr silmə görünüşü (ikon, «Ləğv et»), en 400; içində sahə olan (tarix, rol seçimi) 880.
- b) Həmişə 880.
- c) Sadə kart: 440, ikonsuz.
- Tövsiyəm: a. Səbəb: 3 hissəli kiçik sualın 880 enə yayılması həm prototipə, həm auditə ziddir [Ehtimal].
- Default / Built: a (CF1b).

Cavab:a

#### Q710 - Təsdiq pəncərəsi Escape və kənara kliklə bağlansınmı

Mənbə: `docs/questions/cf.md` Q710

- Nə baş verir: prototipdə heç bir təsdiq Escape / kənar kliklə bağlanmır. App-də əvvəl qarışıq idi.
- a) Bir qayda: səbəb və ya sahə olmayan sadə təsdiq Escape / kənar kliklə bağlanır (sizin OQ-18 / OQ-24); səbəb yazılan
  və ya sahəsi olan bağlanmır (yazı itməsin).
- b) Prototip kimi: heç biri bağlanmır.
- c) Əvvəlki kimi qarışıq.
- Tövsiyəm: a. Səbəb: bir qayda, istisnasız; sadə təsdiqdə bağlamaq heç nəyi silmir [Subyektiv].
- Default / Built: a (CF1b, CF1F).

Cavab:a. amma bir sey varki bezi modallar kenara klikle baglanir bezileri yox bu zaman istifadeci casir axi. Dusunuremki butun modallar kenara klik edende baglanmalidir yada eksine
