# BF qrupu - suallar (2026-12-02)

Qrup BF (`task_plan.md` «Phase BF»): BF1 material kataloqunun «İmport» / «İxrac»-ı (Q250 a), BF2 «Xəbərdarlıqlar»
ekranı və zəngin sayı (`GET /v1/alerts`), BF3 təchizatçısız nisyə tara alışı (Q631 a). Prototipin xəritəsi:
`wiki/prototype/Alerts Logic.md`; inventarlar: `docs/inventory/drafts/bf1-materials-import.md`,
`bf2a-alerts-screen.md`, `bf2b-alerts-finance.md`, `bf2c-alerts-field-land.md`, `bf2d-alerts-stock-machinery.md`,
`bf3-q631-tara-credit.md`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub.
- «Default:» sətrini də dəyişə bilərsiniz; fayl diff ilə oxunur.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Burada yalnız mənbələrin cavab vermədiyi suallar var. Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq
olunur): pul görməyən rol «Maliyyə» siqnallarını ümumiyyətlə görmür (P:14656); idxalda «ya hamısı, ya heç biri» və eyni
adlı material toxunulmur (Q160 b, OWNER-QERARLAR §18 Q1 a / Q2 a); «İmport» yalnız yaza bilənə, «İxrac» hər oxuyana
(Q161 b, Q162 a, Q131 b); Aqronomun Xəbərdarlıqları oxuması (BR-14).

Cəmi: 8 sual (Q632 .. Q639).

---

### Q632 - Xəbərdarlıqda «Görüldü» düyməsi: indi qurulsunmu, kimin üçündür

Mənbə: `docs/inventory/drafts/bf2a-alerts-screen.md` S-5, S-18

- Kontekst: prototipdə hər sətirdə «Görüldü» var: sətir siyahıdan çıxır, zəngin sayı bir azalır, ««Görüldü» olanlar: N —
  göstər» ilə görülənlərə baxılır, «Geri qaytar» qaytarır (P:14765-14784, P:2329-2353; canlı: 23 → 22 → 23). Açar
  rəqəmsiz başlıqdır, yəni «gecikib 31 gün» sabah «32 gün» olanda da görülmüş qalır (P:14767). Prototipdə bu siyahı
  hamı üçün birdir (`userAlertSeen` istifadəçiyə görə ayrılmır, P:14768-14771): Sahib «Görüldü» basanda Mühasib də onu
  görmür. Backend-də görülmə vəziyyəti yoxdur (vault `3.13-alerts.md` 3.13.10.6 №18 «owner §40 Q3 = a — cədvəl yoxdur»);
  siz 2026-11-04-də Z-12-də «Görüldü sonra» demisiniz (`OWNER-QERARLAR-2.md:304`). 2026-11-30 qaydanız isə deyir:
  prototipdəki sağlam funksiya backend-də yoxdursa da frontend-də qalır, backend-ə tələb yazılır.
- a) indi qurulur, hər istifadəçinin öz «Görüldü» siyahısı (bir nəfərin gördüyü başqasından gizlənmir); backend-ə
  tələb: görülmə qeydi istifadəçi üzrə; mock indi saxlayır.
- b) indi qurulur, prototip kimi bütün təşkilat üçün bir siyahı.
- c) Z-12 kimi sonra; indi düymə yoxdur.
- Tövsiyəm: a (2026-11-30 qaydası Z-12-dən sonradır; «gördüm» hər insanın öz diqqətidir: Sahibin görməsi Mühasibin
  işini gizlətməməlidir) [Ehtimal].
- Default: a
- Built: a (BF2a: `PUT /v1/alerts/seen`, `seen` view, BR-90; the mock keeps the marks per user)

Cavab:

### Q633 - Suvarma siqnalları üçün kateqoriya çipi

Mənbə: `docs/inventory/drafts/bf2a-alerts-screen.md` S-2, S-19

- Kontekst: prototipdə çiplər sabitdir: «Hamısı, Maliyyə, Sahə, Torpaq, Anbar, Texnika, Göllər, Aqronom» (P:14774).
  Suvarma siqnalları isə «Suvarma» kateqoriyası ilə gəlir (P:14688) və heç bir çipə düşmür: yalnız «Hamısı»da sayılır.
  «Göllər» həmişə 0-dır, çünki göl siqnalları N5-də çıxarılıb (P:14687). Canlı: qa-aqronom «Hamısı · 46», çiplərin cəmi
  45, bir «SUVARMA» sətri heç bir çipdə yoxdur. Backend kateqoriyası `IRRIGATION`-dır, xülasədə `irrigation` sayı var
  (`api/openapi.json:31737`, `:54504`).
- a) «Göllər» çipinin yerinə «Suvarma · N» çipi (backend `IRRIGATION`).
- b) prototip kimi: «Göllər · 0», suvarma yalnız «Hamısı»da.
- Tövsiyəm: a (prototipdə bu səhvdir: süzgəc öz siqnalını tapmır, 0 göstərən çip yanıldır) [Ehtimal].
- Default: a
- Built: a (BF2a: chips «Hamısı, Maliyyə, Sahə, Torpaq, Anbar, Texnika, Suvarma»)

Cavab:

### Q634 - «Aqronom» çipi və onun iki siqnalı

Mənbə: `docs/inventory/drafts/bf2d-alerts-stock-machinery.md` D-10, D-11

- Kontekst: prototipdə iki aqronom siqnalı var: «AQ-008 — tövsiyə gecikib 35 gün» və «AQ-009 — nəticə
  qiymətləndirilməyib (42 gün)» (P:14699-14700, P:11836, P:11846; canlı). App-də Aqronomluq modulu yoxdur (placeholder),
  backend-də də aqronom tövsiyəsi marşrutu, siqnal kodu və `AGRONOMY` kateqoriyası yoxdur (`api/openapi.json:53920-53969`).
  Yəni bu siqnalların mənbə datası heç yerdə yoxdur.
- a) çip və iki siqnal Aqronomluq modulu ilə birlikdə gəlir; indi çip göstərilmir.
- b) indi qurulur: backend-ə kodlar və kateqoriya tələbi, mock tövsiyə datası ilə (amma klik boş placeholder-ə aparır).
- c) çip indi 0 ilə göstərilir.
- Tövsiyəm: a (datası yaradılmayan siqnal üçün mock icad etmək olmaz; 0 göstərən çip yanıldır) [Ehtimal].
- Default: a
- Built: a (BF2a: no «Aqronom» chip, the two agronomy alerts wait for the Aqronomluq module)

Cavab:

### Q635 - Norma-altı dövrü: kim dəyişir və «Bütün bağlar»da hansı dövr

Mənbə: `docs/inventory/drafts/bf2a-alerts-screen.md` S-4

- Kontekst: «Sahə» çipi seçiləndə «Bu gün / Son 7 gün / Son 30 gün / Hamısı» dövr düymələri çıxır (P:2315-2322,
  P:14764). Seçim Tənzimləmələrdəki «Norma-altı siqnal pəncərəsi» ilə eyni açardır (`cfgNaPeriod`, P:10022). Prototipdə
  bütün təşkilat üçün bir dəyərdir və oxuyan rolun seçimini yazma qapısı rədd edir (P:7580-7585). Backend-də bu bağın
  ayarıdır (`belowNormWindowDays`, BR-07, `docs/backend/FINAL-2026-12.md:1140`), siyahı isə tək `belowNormDays`
  parametri alır (`api/openapi.json:31686-31699`). App-də Tənzimləmələr sətri «tezliklə» gözləyir (Q339 b,
  `SettingsView.tsx:384-406`). «Bütün bağlar»da hər bağın ayarı fərqli ola bilər, siyahı isə bir dəyər alır.
- a) dövr bağın ayarıdır: dəyişə bilən yalnız Tənzimləmələri yaza bilən (Sahib); başqaları düymələri yalnız göstəriş
  kimi görür; «Bütün bağlar»da hər bağ öz ayarı ilə sayılır, düymələr sönükdür (backend-ə tələb: parametr gəlməyəndə
  bağın öz ayarı).
- b) dövr hər istifadəçinin öz seçimidir (yalnız ekranı süzür, yadda brauzerdə qalır); Tənzimləmələrdəki sətir bağın
  standart dəyəridir.
- Tövsiyəm: a (prototip bir açar işlədir, backend onu bağ ayarı edib; Tənzimləmələrdəki sətir də elə canlanır) [Ehtimal].
- Default: a
- Built: a (BF2a: the Sahib's pick writes the farm's `belowNormWindowDays`, the Tənzimləmələr row is live; others and
  «Bütün bağlar» read only, BR-92)

Cavab:

### Q636 - Xəbərdarlıq siyahısı səhifələnsinmi

Mənbə: `docs/inventory/drafts/bf2a-alerts-screen.md` S-11

- Kontekst: prototip bütün siqnalları bir siyahıda göstərir (canlı «Bütün bağlar» 98 sətir, P:2345). Backend siyahını
  səhifələyir: `limit` ən çox 100, standart 20 (`api/openapi.json:31702-31723`). Prototipin öz qaydası «böyük siyahılar
  səhifələnir»dir (`sources/CLAUDE.md`, DOM qaydası 21.09).
- a) 20-lik səhifələr, app-in digər siyahılarındakı səhifələyici ilə; zəng və başlıq ümumi sayı göstərir.
- b) bir uzun siyahı: app səhifələri 100-lük oxuyub birləşdirir.
- Tövsiyəm: a (backend standartı, app-in digər siyahıları kimi; 98 sətir telefonda çox uzundur) [Ehtimal].
- Default: a
- Built: a (BF2a: pages of 20 with «Daha çox göstər»; the head and the bell show the total)

Cavab:

### Q637 - Material importunda «Vahid» və «Doza vahidi» mətni

Mənbə: `docs/inventory/drafts/bf1-materials-import.md` M-12, M-13

- Kontekst: prototipdə «Vahid» sərbəst mətndir: «litr», «qutu» nə yazılsa saxlanır, boşdursa «ədəd» (P:9536; canlı).
  «Doza vahidi» də sərbəstdir, doza var vahid yoxdursa «ml/100L» (P:9503, P:9536). App-də vahid bağın Vahidlər
  kataloqundan bir sətirdir (`unitId`, `api/openapi.json:38370-38372`), doza vahidi isə dörd dəyərdən biridir
  (ml/100L, g/100L, L/ha, kq/ha; `:38430-38440`). Sizin şablonunuzda «litr», «metr», «ml/100L» var
  (`sources/import-sablonlar/4-materiallar.csv`).
- a) «Vahid» bağın aktiv vahidinin adı və ya qısa adı olmalıdır (böyük-kiçik hərf fərqsiz), boşdursa «ədəd»; tanınmasa
  sətir XƏTA «vahid tanınmadı: «X» — əvvəl Reyestr → Vahidlər». «Doza vahidi» dörd dəyərdən biri olmalıdır, boşdursa
  «ml/100L», başqa mətn XƏTA.
- b) tanınmayan vahid import zamanı Vahidlər kataloquna yeni vahid kimi əlavə olunur.
- Tövsiyəm: a (anbar ilkin qalığı importu da kataloqda olmayan materialı XƏTA edir, P:9479; b səhv yazılmış vahidlə
  kataloqu zibilləyir) [Ehtimal].
- Default: a
- Built: a (BF1: doza vahidi «ml/100L», «g/100L» / «q/100L», «L/ha», «kq/ha» / «kg/ha», hərf fərqsiz; BR-96)

Cavab:

### Q638 - Material importunda «PHI (gün)» sütunu avtomatik tanınmır

Mənbə: `docs/inventory/drafts/bf1-materials-import.md` M-5

- Kontekst: prototip sütun başlığını müqayisədən əvvəl «I» hərfini «ı»-ya çevirir (P:9441), ona görə «PHI (gün)»
  başlığı «phı (gün)» olur və «phi» sinonimi ilə tutmur. Canlı: sizin şablonunuzun «Bordo qarışığı;litr;20;14;300;ml/100L»
  sətrində PHI 14 itir, yazılan materialın PHI-si boş qalır, ixracda da boşdur. Sütunu əl ilə seçmək olar, amma ilk
  baxışda görünmür.
- a) app «PHI (gün)» başlığını PHI sütunu kimi tanıyır (şablonunuz olduğu kimi işləyir).
- b) prototip kimi: avtomatik tanınmır, istifadəçi əl ilə seçir.
- Tövsiyəm: a (öz şablonunun sütununu itirmək səhvdir; PHI yığım təhlükəsizliyi üçündür) [Əminəm].
- Default: a
- Built: a (BF1: «phı» sinonimi, `src/features/registry/importConfig.ts`)

Cavab:

### Q639 - Təchizatçısız nisyə tara alışına təchizatçı sonra harada və necə yazılır

Mənbə: `docs/inventory/drafts/bf3-q631-tara-credit.md` T-7 .. T-11

- Kontekst: Q631 a (default): borc hadisənin üzərində «veriləcək» qalır, sonra təchizatçı yazılanda adi borc olur.
  Prototipdə tərəfi sonra yazmaq yolu yoxdur: qeydin detalında «Məbləğ, tərəf və kateqoriya dəyişmir» yazılıb
  (P:16104). Canlı: belə alış Sərmayədə «ödənilib», detalda «QALIQ 0 ₼» görünür (heç kim ödəməyib; prototipin FIFO-su
  boş tərəfi başqa ödənişlərlə bağlayır), «Ödə» yoxdur. App bu gün sətri «veriləcək», tərəfi «—» göstərir, «Ödə» yoxdur
  (`ExpenseTable.tsx:198`). Backend-də hadisəyə tərəf yazan marşrut yoxdur (`api/openapi.json:16134` yalnız GET).
- a) Sərmayə qeydinin detalında («Ətraflı bax») «Təchizatçı» seçimi və «Yadda saxla»: yalnız tərəfsiz, ödənişsiz
  «veriləcək» qeyddə, yalnız maliyyəni yaza bilənə (Sahib, Mühasib), «Bütün bağlar»da yox; bir dəfə yazılır, sonra
  dəyişmir; siyahı tara formundakı kimi bağın təchizatçı və müştəriləri.
- b) a kimi, üstəlik Sərmayə sətrində «Ödə»-nin yerində «Təchizatçı seç» düyməsi.
- c) tərəf hər zaman dəyişə bilər (ödəniş olmayana qədər).
- Tövsiyəm: a (bir yer, bir dəfə: borc zənciri pozulmur; detal onsuz da qeydin düzəliş yeridir) [Ehtimal].
- Default: a
- Built: a (BF3: «TƏCHİZATÇI YAZ» bloku detalda; arxiv bağda da, hesablaşma yazısı kimi, qərar 6a; BR-98)

Cavab:

### Q646 - Kassada «son ödəniş» əslində son hərəkətin tarixidir

Mənbə: gate BF round 1 (`docs/inventory/gates/bf-group.md` bf3 bölməsi, A-q1)

- Kontekst: Kassa balans sətrində «son ödəniş {tarix}» yazılır (P:2153), amma tarix son hərəkətindir (son qeyd və ya
  ödəniş: prototip P:8325 `lastIso`, backend `lastMovementDate`, `docs/backend/FINAL-2026-12.md:5517`, mock
  `src/mocks/handlers/finance.ts:473-479`). Ona görə ödəniş olmadan da dəyişir: təchizatçısız nisyə tara qeydinə Box Pak
  yazılanda «son ödəniş 15.09.2026» → «02.12.2026» oldu (canlı, `scripts/parity/gates/bf/out/A-bf3-SA-1280.txt`).
- a) mətn «son hərəkət {tarix}» olsun (rəqəm eyni qalır).
- b) yalnız son ödənişin tarixi göstərilsin (backend-ə yeni sahə lazımdır).
- c) prototip kimi qalsın.
- Tövsiyəm: a (yazı rəqəmi düz adlandırır, backend dəyişmir) [Ehtimal].
- Default: a
- Built: a (FX5d, `PayablesSection.tsx:164-165`, açar `finance.balances.lastMovement`)

Cavab:

### Q647 - Arxivdəki bağda təchizatçısız nisyə qeydinə təchizatçı yazmaq

Mənbə: gate BF round 1 (A-q2, inventar T-9)

- Kontekst: Q639 a təchizatçının qeydin detalında bir dəfə yazılmasını deyir, arxiv bağ haqqında heç nə demir. App onu
  arxiv bağda da icazə verir: qərar 6a arxivdə yalnız hesablaşma yazılarına icazə verir, bu yazı borcu ödənilə bilən
  edir, ona görə hesablaşma sayıldı (canlı: arxiv qeydi görünür, bir PATCH, «Tərəf Box Pak MMC», sətirdə «Ödə»).
- a) icazəli qalsın (yoxsa arxiv bağdakı bu borc heç vaxt ödənə bilməz).
- b) arxivdə yazılmasın; borc «veriləcək» olaraq qalır.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a

Cavab:

### Q648 - Təchizatçısız nisyə borcu Kassa «Verəcək — kənar»da görünsünmü (Q631 konteksti natamam idi)

Mənbə: gate BF round 1 (G-5, A-q3)

- Kontekst: Q631 soruşulanda prototipin Kassada belə borcu göstərmədiyi yazılmışdı; bu yanlış idi. Açılmış siyahıda
  prototip onu «—» təchizatçı sətri kimi göstərir: «son ödəniş 02.12.2026 · 9 ₼ · Ödə» (P:8325 `r.party||'—'`, canlı
  `scripts/parity/gates/bf/out/A-bf3-proto.txt`). App Q631 a ilə onu heç bir Kassa siyahısında və cəmində göstərmir,
  təchizatçı yazılandan sonra onun qalığına düşür.
- a) Q631 a qalsın (Kassada görünmür, təchizatçı yazılanda adi borc olur).
- b) a, üstəlik Kassa «Verəcək — kənar»da «Təchizatçısız — 9 ₼» sətri «Ödə»siz görünsün (cəmə daxil).
- c) prototip kimi: «—» sətri «Ödə» ilə (kimə ödəndiyi bilinmir).
- Tövsiyəm: b (borc cəmdən itmir, səhv tərəfə ödəniş də yoxdur) [Təxmin edirəm].
- Default: a
- Built: a

Cavab: b (sahib 2026-12-03). App hələ a ilə qurulub: düzəliş FF-g-7 (növbəti iş); backend sənədi 1 OD-g-6 = b.

### Q649 - Arxivdəki kvartal üçün xəbərdarlıqlar («N cərgə sortsuz», PHI, icarə)

GERİ GÖTÜRÜLDÜ (2026-12-02, gate BF round 2 G-23): cavabı backend vault verir, sahib sualı deyil.
`sources/uploads/agri/texniki-hesabat/03-modullar/3.13-alerts.md` #15: «cərgə sortsuz» yalnız ACTIVE kvartal; #22:
arxivdəki kvartal sahə siqnallarını (norma, doza, plan, PHI) və icarəsini saxlayır. App indi belədir (`10242f6d`).
Aşağıdakı mətn tarixçə üçün qalır.

Mənbə: gate BF round 1 düzəlişi (G-15), `src/mocks/alerts.ts` `rowsAlerts` / `sprayAlerts` / `leaseAlerts`

- Kontekst: prototip «N cərgə sortsuz», çiləmə pəncərələri və icarə xəbərdarlıqlarında arxivdəki kvartalları
  çıxarmır (P:14751-14759; `wiki/prototype/Land Tenure Archive Logic.md:52`), kliklə siyahını açır. App yalnız aktiv
  kvartallara xəbərdarlıq verir (icarə sətirləri artıq belə idi), klik kvartal səhifəsini açır. Nümunə: «Böyük Bağ»
  44 kvartaldan 43 sətir (arxivdəki f5k44 yox).
- a) yalnız aktiv kvartallar (arxivdəki kvartalda iş görülmür, xəbərdarlıq səs-küydür).
- b) prototip kimi arxivdəki kvartallar da.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a

Cavab:
