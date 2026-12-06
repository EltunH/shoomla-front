# AG qrupu (Aqronomluq, `/agronomy`) - suallar (2026-12-03)

Qrup AG. Xəritə `wiki/prototype/Agronomy Logic.md` (`80801778`); inventarlar `docs/inventory/drafts/ag1..ag6-*.md`
(`e84f75a7`, `7357a79e`). Canlı: prototip `scripts/parity/ag/out/ag*-proto-*.txt`, real backend
`scripts/parity/ag/out/ag0-backend.txt`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub; «Tövsiyəm» «Built»dən
  fərqlidirsə, ona ayrıca fix slice açılır.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq olunur):

- Kim yazır, kim bağlayır: real backend qaydası (canlı: Menecer bağlayır amma yaratmır, Aqronom yaradır amma
  bağlamır, Mühasib və Operator 403; ikinci bağlama 409 STALE_UPDATE). RBAC backend-indir (sahib Q8, 2026-10-27).
- «İş qeydinə çevir»in tapşırıq növü: sahib Q537 a (fertiqasiya → «Fertiqasiya», çiləmə / kök altı → «Çiləmə»).
- «Bütün bağlar» yalnız baxışdır (OQ-2 c); səhifə düyməsi orada gizlənir (Q397 b), kartın yazı düymələri də («Görülüb»,
  «İş qeydinə çevir», «Təsirli oldu», «Təkrar lazımdır»; gate AG G-1); yazmaq üçün yuxarıdan bir bağ seçilir.
- Backend-də olmayan prototip funksiyaları (strukturlu tövsiyə, AQ-№, hədəf kataloqu, qiymətləndirmə, gecikmə) qalır
  və backend sənədi 2-yə BR yazılır (sahib 2026-11-30 «frontend məntiqi əvvəl»); backend verənə qədər çatmayan dəyər «—».

Cəmi: 15 sual (Q686 .. Q700; Q686 .. Q693 xəritədən, Q694 .. Q700 inventarlardan).

---

### Q686 - Strukturlu tövsiyə forması

Mənbə: xəritə Q1; P:3564-3591; canlı POST `ag0-backend.txt`

- Kontekst: prototipdə tövsiyənin kvartalı, hədəfi, preparatları (doza ilə), üsulu, son tarixi və sortları var. Real
  backend yalnız mətn, prioritet və istəyə bağlı sahə qəbul edir; əlavə sahələrə 422 «property … should not exist».
- a) prototip formasını qur, sahələr üçün backend sənədi 2-yə BR; backend verənə qədər real backend-də yalnız mətn
  hissəsi gedir.
- b) backend kimi yalnız mətn.
- Tövsiyəm: a (modulun əsas dəyəri strukturlu tövsiyədir; mətn ilə «İş qeydinə çevir» və gecikmə işləmir) [Ehtimal].
- Default: a
- Built: a qismən (AG2 2026-12-04: kartda hədəf, preparat + doza, üsul, son tarix, sortlar göstərilir; AG4 2026-12-04:
  formanın bütün sahələri; AG5 2026-12-04: yadda saxlama mock-da strukturlu sahələrlə, real backend-də yalnız mətn,
  sahə və prioritet gedir; BR-129, BR-135, BR-136, BR-137)

Cavab:

### Q687 - AQ nömrəsi

Mənbə: xəritə Q2; P:11825-11827; vault 3.11.2 «Sənəd № YOXDUR»

- Kontekst: prototip hər tövsiyəyə AQ-№ verir (təşkilat üzrə bir seriya). Backend vault-u nömrə nəzərdə tutmur.
- a) AQ-№ qalsın (backend-ə BR, gələnə qədər «—»).
- b) nömrə olmasın.
- Tövsiyəm: a (axtarış, «Təkrar: AQ-…» və iş qeydi əlaqəsi nömrəyə söykənir) [Ehtimal].
- Default: a
- Built: a (AG2 2026-12-04: kartda AQ-№; real backend-də «—»; BR-129)

Cavab:

### Q688 - Kvartal məcburidirmi

Mənbə: xəritə Q3

- Kontekst: prototipdə kvartal məcburidir. Backend-də sahə istəyə bağlıdır (boş = bütün bağ).
- a) prototip kimi məcburi.
- b) istəyə bağlı, «— bütün bağ» seçimi ilə.
- Tövsiyəm: b (bütün bağa verilən tövsiyə real haldır, backend də buna icazə verir) [Təxmin edirəm].
- Default: a
- Built: a (AG4 2026-12-04: «bütün bağ» seçimi yoxdur, kvartal məcburi işarəlidir; AG5 2026-12-04: kvartalsız
  «Doldurun: kvartal, …», yadda saxlama getmir; OA3 2026-12-06: b - kvartal istəyə bağlıdır, ilk seçim «— bütün bağ
  (hər {term})» (Parsel bağında «hər parsel»), kvartalsız yadda saxlama `parcelId` göndərmir (backend boş = bütün bağ,
  `create-agro-task-request.dto.ts:18-24`), «Doldurun» sətrində kvartal yoxdur; kartda bağın adından sonra «bütün bağ»
  yazılır və axtarış onu tapır; BR / AN lazım deyil)

Cavab: b (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q689 - Tövsiyə mətni

Mənbə: xəritə Q4; backend `text` ən az 5 hərf

- Kontekst: prototipdə «Qeyd» istəyə bağlıdır; backend mətni məcburi edir (≥ 5 hərf).
- a) strukturlu sahələr verilibsə mətn istəyə bağlı (backend-ə BR); bugünkü backend-də boş mətn 422 verir.
- b) mətn məcburi, ≥ 5 hərf.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (AG5 2026-12-04: «Qeyd» istəyə bağlıdır, mock strukturlu tövsiyəni boş mətnlə qəbul edir; real backend-də
  5 hərfdən az mətn 422 verir və xəta «Qeyd» altında görünür; BR-129)

Cavab:

### Q690 - Nəticənin qiymətləndirilməsi

Mənbə: xəritə Q5; P:11843-11845

- Kontekst: prototipdə bağlanmış tövsiyəyə «Təsirli oldu» / «Təkrar lazımdır» yazılır; backend-də route yoxdur.
- a) qur, backend-ə BR (`POST /v1/agro-tasks/{id}/evaluation`).
- b) çıxar.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (AG2 2026-12-04: «Nəticə: …» sətri, «İcradan N gün keçib», düymələr Sahib / Aqronom üçün görünür; AG6
  2026-12-04: «Təsirli oldu» nəticəni yazır, «Təkrar lazımdır» doldurulmuş «Yeni tövsiyə» açır və onun yazılışı köhnəni
  qiymətləndirir; yalnız mock-da, real backend-də icra olunmuş sətir gəlmir; BR-131, BR-133, BR-138)

Cavab:

### Q691 - Modallar Escape / kənara kliklə bağlansınmı

Mənbə: xəritə Q6 (canlı: prototipdə heç biri bağlamır)

- a) prototip kimi bağlamasın.
- b) Escape bağlasın.
- Tövsiyəm: a (yarımçıq forma təsadüfən itmir; Audit Q679 ilə eyni) [Subyektiv].
- Default: a
- Built: a (AG4 2026-12-04: «Yeni tövsiyə» Escape və kənara kliklə bağlanmır; AG5 2026-12-04: «Tövsiyə görülüb?» də
  bağlanmır; AG6 2026-12-04: «Təkrar» forması da bağlanmır, «Təsirli oldu»nun modalı yoxdur; «İş qeydinə çevir»in
  açdığı sahə işi paneli sahə işlərinin öz davranışındadır)

Cavab:

### Q692 - Axtarış müəllifi və bağlama qeydini də tapsınmı

Mənbə: xəritə Q7; P:11847 (canlı «Elçin» 0 nəticə)

- Kontekst: prototip `by` / `who` sahələrini oxuyur, amma qeydlərdə belə sahə yoxdur, ona görə müəllif və qeyd
  tapılmır.
- a) müəllif və bağlama qeydi də axtarılsın.
- b) prototip kimi.
- Tövsiyəm: a (prototipin niyyəti budur, sadəcə sahə adı səhvdir) [Ehtimal].
- Default: a
- Built: a (AG3 2026-12-04: axtarış müəllifi, bağlayanı və bağlama qeydini də tapır)

Cavab:

### Q693 - «Bütün bağlar»da siyahı

Mənbə: xəritə Q8; backend `farmId` məcburi (yoxsa 403)

- a) backend-ə BR: istifadəçinin bütün bağları üzrə siyahı; gələnə qədər hər bağa bir sorğu.
- b) həmişə hər bağa bir sorğu.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (AG1 2026-12-04: hər bağa bir sorğu, birləşdirilir; BR-130)

Cavab:

### Q694 - Səhifənin altındakı izah mətni

Mənbə: `ag1-agronomy-shell.md` AG1-38; P:2308, P:7859-7866

- Kontekst: prototipdə alt mətn demo hesabı «aqronom@agroshefa.az»-ı adlandırır, Aqronomun «YALNIZ bu səhifəni gördüyünü»
  deyir (QS-022-dən bəri köhnəlib) və «Rol icazələri backend-də sərtləşəcək (R-21)» qurma qeydi ilə bitir.
- a) yalnız rol cümləsi: «Aqronom tövsiyə yazır və müşahidə lentinə baxır; icra («İş qeydinə çevir» / «Görülüb») bağ
  rəhbərindədir.»
- b) prototip mətni hərfbəhərf.
- c) alt mətn olmasın.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (AG1 2026-12-04: yalnız rol cümləsi, `agronomy.footer`)

Cavab:

### Q695 - Müşahidə lentinin sırası

Mənbə: `ag3-agronomy-search-feed.md` AG3-26; P:11874

- Kontekst: prototip sıralamır, yazılma sırası ilə ilk 8 sətri göstərir (canlı «03.05.2026 · Sİ-081» «23.09.2026 ·
  Sİ-064»-dən yuxarıda). Backend jurnalı ən yeni iş günü birinci verir.
- a) ən yeni iş günü birinci.
- b) ən yeni yazılan birinci (backend-də `createdAt` sıralaması lazımdır).
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (AG3 2026-12-04: ən yeni iş günü birinci, eyni gündə böyük Sİ-№ birinci; ilk 8 sətir)

Cavab:

### Q696 - Axtarış sözü səhifədən çıxanda qalsınmı

Mənbə: `ag3-agronomy-search-feed.md` AG3-13

- Kontekst: prototip axtarışı ümumi state-də saxlayır (canlı: Sahə işləri → Aqronomluq keçidindən sonra qalır).
- a) URL-də `?q=`: bağ dəyişəndə, yeniləmədə və «geri»də qalır; menyudan təzə giriş boş başlayır.
- b) bütün sessiya boyu qalsın.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (AG3 2026-12-04: `?q=`; bağ dəyişəndə və «geri»də qalır, menyudan təzə giriş boş başlayır)

Cavab:

### Q697 - Bağ dəyişəndə preparat sətirləri

Mənbə: `ag4-agronomy-new-fields.md` AG4-12; P:11908; canlı AG5 S4

- Kontekst: «Bağ» dəyişəndə kvartal və sortlar sıfırlanır, preparat sətirləri qalır və köhnə bağın preparatı yeni
  bağın tövsiyəsinə yazılır (canlı: QA-SEZON-un Kaptan-ı Quba Bağı tövsiyəsində). Backend-də preparat bir bağın
  kataloquna aiddir.
- a) sətirlər bir boş sətrə sıfırlansın.
- b) yalnız adlar silinsin.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (AG4 2026-12-04: Bağ dəyişəndə kvartal, sortlar və preparat sətirləri bir boş sətrə qayıdır)

Cavab:

### Q698 - Doza rəqəm deyilsə

Mənbə: `ag5-agronomy-save-done.md` AG5-10; P:11922

- Kontekst: prototip «abc», «-3» və «0» dozanı səssizcə «dozasız» yazır.
- a) «Doza düzgün deyil» göstərilsin, yadda saxlama getməsin.
- b) prototip kimi səssizcə atılsın.
- Tövsiyəm: a [Əminəm].
- Default: a
- Built: a (AG5 2026-12-04: «abc», «-3», «0» sətrin altında «Doza düzgün deyil», düymə boz qalır; boş doza = dozasız)

Cavab:

### Q699 - «Başqa» hədəf başqa hərf ölçüsü ilə

Mənbə: `ag5-agronomy-save-done.md` AG5-19 (canlı S2)

- Kontekst: «unlu şeh» yazanda «Unlu şeh»-in yanında ikinci hədəf yaranır, öz jurnal sətri ilə.
- a) hərf ölçüsündən asılı olmayan müqayisə (az qatlama): siyahıdakı hədəf götürülür, yenisi əlavə olunmur.
- b) prototip kimi hərf ölçüsünə həssas.
- Tövsiyəm: a [Əminəm].
- Default: a
- Built: a (AG4 2026-12-04: hədəf siyahısında bir ad bir dəfə, `nameKey` qatlaması ilə; AG5 2026-12-04: «Başqa»da
  siyahı adı başqa hərf ölçüsü ilə yazılanda siyahı hədəfi götürülür, yeni ad bir dəfə əlavə olunur, jurnal sətri ilə;
  real backend-də siyahı yoxdur, BR-135)

Cavab:

### Q700 - «Təkrar: AQ-…» nömrə olmadan

Mənbə: `ag6-agronomy-worklog-eval.md` AG6-26

- Kontekst: «Təkrar lazımdır» yeni tövsiyənin qeydinə köhnənin AQ-№-sini yazır; backend-də nömrə yoxdur (Q687).
- a) «Təkrar: {GG.AA.İİİİ} tövsiyəsi» (köhnə tövsiyənin tarixi ilə).
- b) qeyd boş qalsın.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (AG6 2026-12-04: nömrəsiz tövsiyənin təkrarında Qeyd «Təkrar: {GG.AA.İİİİ} tövsiyəsi», `agronomy.repeat.noteNoNumber`)

Cavab:
