# Sahibə suallar: qrup F1 follow-ups (termin mətnləri, briqada mətni, Ziyan / anbar scope-u)

Yazılıb: 2026-11-15 («Group run order», repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur.

Nəticə (2026-11-15, sahibin cavabları): Q134 a, Q135 b, Q137 a, Q138 a, Q139 a, Q140 a (boş = default); Q136: «Çiləmə
jurnalı aqronoma mütləq görünməlidir» = a (Sahə işləri oxuyanlar, Aqronom daxil; artıq belə qurulub,
`src/test/fieldWorkExport.test.tsx:179`).

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla və
tətbiqin mock datası ilə: `scripts/parity/s3-f1/out/`.

Təklif olunan iş (5 slice, hər birinin inventarı `docs/inventory/drafts/`-dadır):

1. F1a1: kvartal yaratma / redaktə pəncərəsinin mətnləri bağın termini ilə, şəkilçisiz (Q128 qaydası).
   `land-term-wizard-f1a1.md`, 17 element (14 mətn).
2. F1a2: «Bağlar & Torpaq» siyahısı, boş vəziyyət, detal, cərgə kartı (gate G-10), sort axtarışı, təsir pəncərəsi və
   Əkmələrdəki mövsüm kartı. `land-term-list-f1a2.md`, 17 element (15 mətn).
3. F1a3: Sahə işləri jurnalı: «KVARTAL» sütunu, «Bütün kvartallar» süzgəci, axtarış mətni, bölgü qeydi, `fw`
   faylının başlığı (gate G-11). `fieldwork-term-texts-f1a3.md`, 9 element.
4. F1b: briqada mətni backend-dən gəlir və hər yerdə eyni görünür: jurnal sütunu, axtarış, tamamlama və ləğv
   pəncərələrinin başlıq sətri, kvartal tarixçəsi. `fieldwork-crew-text-f1b.md`, 10 element.
5. F1c: Ziyan jurnalı və anbar (Materiallar, Taralar) mock-da istifadəçinin öz bağlarını oxuyur; üstəlik G-16 (0
   cərgəli kvartalın faylda «Cərgə» xanası boş). `scope-ziyan-stock-f1c.md`, 9 element.

Faktlar (sual deyil):

- Prototipdə termin dəyişəndə («Parsel / Blok») bu mətnlərin demək olar hamısı hərfi «kvartal / seksiya» qalır:
  sehrbaz başlığı «Yeni kvartal», qeydlər, Əkmələrdə «Kvartallar», jurnalda «Kvartal»; dəyişən yerlərdə isə şəkilçi
  səhv yapışır: «Bağlar, parsellar və onların sahəsi» (canlı: `out/term-proto-1280.txt`). Sizin Q128 qaydanız bunu
  əvəz edir.
- Briqada: prototip saxlanmış mətni olduğu kimi göstərir, çox kateqoriyada «A + B · 5 nəfər» (P:14185, P:11043;
  canlı yoxlama `out/crew-proto-probe-1280.txt`). Tətbiq indi «A 3 nəfər, B 2 nəfər» yazır. Prototip kimi quracağam.
- Briqadasız işdə prototipin tarixçəsi «Sahə işi» yazır (`e.crew || 'Sahə işi'`, P:10496). Prototip kimi quracağam.
  Düzəliş (2026-11-15, gate followups-f1 G-5): bu səhv idi. P:10496 göl suvarma sətirləridir; kvartal tarixçəsində
  briqadasız işdə heç nə yazılmır (P:10732 `w.crew||''`, `who:''`). Tətbiq də prototip kimi heç nə yazmır (F1b).
- Ziyan / anbar: canlı ölçmə göstərdi ki, teskilat@ «Bütün bağlar»da (bağları yalnız Sezon Bağı və Böyük Bağ) Quba və
  Şamaxının 4 Ziyan sətrini (6 800 ₼) və 19 anbar sətrini görür, sezon@ isə öz bağlarında heç nə görmür
  (`out/scope-app-before-1280.txt`). Bu yalnız mock xətasıdır, backend istifadəçiyə görə süzür.
- Götürülməyən nit: G-13 (başqa moduldan açılan tabel faylına ay getmir). Bunun üçün tabelin ayı bütün tətbiqdə ortaq
  vəziyyət olmalıdır; ucuz deyil, ona görə bu qrupa salmıram. Pəncərə açılanda iki dəfə gedən preview sorğusunu F1c
  zamanı araşdıracağam: ucuzdursa düzəldəcəm, deyilsə ayrıca qeyd edəcəm.

## Yeni suallar

### Q138 - Termin qaydası başqa modullardakı «kvartal» / «seksiya» mətnlərinə də aiddirmi

- Kontekst: Q128 «hər mətn» deyir. Bu qrup «Bağlar & Torpaq», mövsüm kartı və Sahə işləri jurnalını əhatə edir (~35
  mətn). Tətbiqdə bundan başqa 133 mətn də hərfi «kvartal / seksiya» yazır: Əkmələr pəncərəsi, siyahısı və itki
  pəncərəsi (33), Sahə işləri plan / tamamlama pəncərələri (34), Materiallar (9), Maliyyə: xərc bölgüsü, Ziyan, Maya (56),
  yuxarıdakı ümumi axtarış («Axtarış: müştəri, kvartal, sənəd №…») (1) (sayım: `node scripts/parity/s3-f1/term-keys.mjs`).
  Prototip bunların hamısını hərfi yazır.
- Seçimlər: a) bəli, eyni qayda ilə, bu qrupdan sonra ayrıca qrupda (F2); b) bəli, bu qrupun içində (qrup 2-3 dəfə
  böyüyür); c) yox, yalnız torpaq və sahə işləri ekranları.
- Default: a. Səbəb: qayda sizindir, amma 133 mətn bir qrupa sığmır; ayrıca qrup kiçik slice-larla daha az səhv verir.
- Cavab:

### Q139 - Maliyyənin qalan oxumaları da istifadəçinin bağlarına görə olsunmu (mock)

- Kontekst: F1c yalnız Ziyan və anbarı düzəldir. Maliyyənin digər 30-dan çox oxuması (Maya, kassa, xərclər və s.) da
  eyni köhnə siyahı ilə (yalnız Quba və Şamaxı) işləyir, yəni teskilat@ «Bütün bağlar»da orada da başqa bağların
  rəqəmlərini görür. Bu yalnız mock-dur (backend istifadəçiyə görə süzür).
- Seçimlər: a) bu qrupda yalnız Ziyan və anbar; qalan maliyyə oxumaları ayrıca kiçik slice-da, testləri ilə; b) hamısı
  indi F1c-də.
- Default: a. Səbəb: 35 oxuma çox ekrana toxunur, onların testləri ayrıca yoxlanmalıdır.
- Cavab:

### Q140 - Şəkilçisiz mətnlərin təklif olunan forması

- Kontekst: Q128 qaydası ilə hər mətni yenidən yazmışam, siyahı inventarlardadır («proposal az» sütunu). Nümunələr
  («T» bağın termini: Kvartal / Parsel / öz yazdığınız):
  - «Kvartalı redaktə et» → «T redaktəsi»; «Kvartalı yarat» / «İlk kvartalı yarat» → «T yarat»
  - «Kvartal seksiyalara bölünür» → «Seksiya bölgüsü var»; «Seksiyasız» → «Seksiya bölgüsü yoxdur»
  - «Bağlar, kvartallar və onların sahəsi» → «Bağlar, kvartal siyahısı və sahələr»
  - «Araya salanda sonrakı kvartallar avtomatik yenidən nömrələnir» → «Araya salanda sonrakı kvartal nömrələri
    avtomatik yenilənir»
  - «hansı kvartalda, hansı cərgələrdə» → «hansı kvartal, hansı cərgələr»
  - «cavan kvartalda yığım var» → «cavan kvartal üzrə yığım var»; «Kvartallar (5)» → «Kvartal: 5»
  - jurnal: «Bütün kvartallar» → «Kvartal: hamısı»; «… 3 kvartala bölünüb — bu kvartalın əmək payı» → «… 3 kvartal
    arasında bölünüb — bu kvartal üzrə əmək payı»
  - «da / də» hissəciyi terminin arxasına qoyulmur (Parsel də / Kvartal da fərqlidir), cümlə ona görə dəyişib.
- Seçimlər: a) təklif olunduğu kimi; b) düzəlişlərim var (hansı mətn, necə).
- Default: a.
- Cavab:

## Əvvəlki sessiyalardan açıq qalan suallar (default ilə qurulub, cavabınız yoxdur)

### Q134 - Q128 qaydası B17-dən kənar «kvartal» / «seksiya» mətnlərinə

- Kontekst: B17r yalnız silmə / arxiv mətnlərini dəyişdi. Siz növbəti qrup kimi F1-i seçdiniz («ne tovsiyye edirsense o
  olsun»), bu da Q134 a deməkdir: torpaq ekranı və sahə işləri mətnləri bu qrupda (F1a1 .. F1a3).
- Seçimlər: a) ayrıca sweep (bu qrup); b) hərfi qalsın.
- Default: a (seçiminizlə uyğundur). Başqa modullar üçün Q138-ə baxın.
- Cavab:

### Q135 - Arxiv bölməsinin başlığı şəkilçisiz

- Kontekst: prototip «Arxiv kvartallar (n)» (P:13263) cəm şəkilçisi istəyir. Qurulan: «Arxivdə: 3 kvartal».
- Seçimlər: a) «Arxiv — Kvartal (3)»; b) «Arxivdə: 3 kvartal» (rəqəmdən sonra tək say, şəkilçi lazım deyil).
- Default: b, qurulub.
- Cavab:

### Q136 - «Çiləmə jurnalı» ixracı (`cilame`) hansı modula aiddir

- Kontekst: Q131 b ilə hər fayl növünü yalnız öz modulunu oxuyan rollar endirir. `cilame` faylı (tamamlanmış çiləmə
  işləri, preparatlar, PHI / REI, P:14239-14245) hələ qurulmayıb (501).
- Seçimlər: a) Sahə işləri oxuyanlar (sətirlər iş qeydləridir); b) Aqronomiya oxuyanlar.
- Default: a, qurulub: Operator və Aqronom siyahıda görür, Mühasib görmür.
- Cavab: Cileme jurnali aqronoma mutleq gorunmelidir

### Q137 - «Bütün bağlar»da fərqli terminli bağlar olanda bir sözlük mətnlər hansı termini işlədir

- Kontekst: «Bütün bağlar»ın tək bağı yoxdur. Qurulan: əsas termin. Məsələn teskilat@ «Bütün bağlar»: arxiv başlığı
  «Arxivdə: 1 kvartal», sətri «Armud bağı · 4-cü parsel». Prototip hər yerdə «Kvartal» yazır (P:13263, P:14254). Bu
  qrupda da jurnal sütunu, süzgəc, `fw` faylının başlığı «Bütün bağlar»da eyni qaydaya tabe olacaq.
- Seçimlər: a) «Bütün bağlar»da əsas termin (qurulub); b) bütün bağların termini eynidirsə o termin, deyilsə əsas termin.
- Default: a.
- Cavab:

Soruşulmayanlar (mənbə cavab verir): briqada mətninin forması (P:14185), tarixçədə briqadasız işdə boş yer (P:10732; əvvəl səhvən «Sahə işi», P:10496 yazılmışdı), 0 cərgədə boş
xana (P:14256), «Bütün bağlar» yalnız baxışdır (OQ-2 c).
