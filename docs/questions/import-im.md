# Sahibə suallar: qrup IM (import üçlüyü: Reyestr AR-16, Anbar ilkin qalığı M-04, Sahə işləri jurnalı FW-14)

Yazılıb: 2026-11-17, sessiya 36 («Group run order», repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur.

Nəticə (2026-11-17, sahib «cavabladım»): Q160 b, Q161 b, Q162 a, Q163 b, Q164 a, Q165 b (defaultdan fərqli: əsl torpaq
sahibi importu / ixracı), Q166 b (defaultdan fərqli: `.xlsx` faylı brauzerdə oxunur), Q167 a, Q168 a, Q169 a, Q170 b,
Q171 a, Q172 a, Q173 a, Q174 a, Q175 a, Q176 a, Q177 a, Q178 a, Q179 a.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla (Sahib,
Quba Bağı, «Bütün bağlar», baxış rolu), 1280 və 390: `scripts/parity/s3-im/out/`. Əsas: N2 a (Reyestr İmport / İxrac
mock üzərində), N6 a (köhnə qeyd importları mock üzərində, format `sources/import-sablonlar`).

## Təklif olunan iş (5 slice, inventarlar `docs/inventory/drafts/`-dadır)

1. IM1a Reyestr import pəncərəsi: düymə, yapışdırma qutusu, fayl, «Nümunə şablon», «İlk sətir başlıqdır», sütun
   uyğunlaşdırma. `registry-import-modal-im1a.md`, 22 element.
2. IM1b Reyestr önizləmə (YENİ / YENİLƏMƏ / XƏTA), «Yaz — N qeyd», rollar. `registry-import-save-im1b.md`, 23 element.
3. IM2 Reyestr «İxrac» CSV. `registry-export-im2.md`, 22 element.
4. IM3 Materiallar «İmport — Anbar ilkin qalığı». `materials-import-anb-im3.md`, 26 element.
5. IM4 Sahə işləri «İmport — Sahə işləri jurnalı». `fieldwork-import-fwj-im4.md`, 22 element.

Hesablama (sətrin statusu, xəta mətni, sayğaclar, yazılış) backend-dədir; app yalnız mətni / faylı oxuyur, sütunları
uyğunlaşdırır və backend-in (indi mock-un) cavabını göstərir.

## Faktlar (sual deyil)

- Kənara klik: prototipdə pəncərə yalnız «Bağla» ilə bağlanır (P:4642). Sizin OQ-18 / OQ-24 qaydanız («qırağa basanda
  bağlansın») bütün pəncərələrə aiddir, ona görə import pəncərəsi də kənara klik və Escape ilə bağlanacaq. Yapışdırılmış
  mətn itə bilər; istəsəniz sonra dəyişərik.
- Reyestrin kataloq tabları (Günəmuzd kateqoriyaları, Materiallar, Sortlar, Əməliyyat növləri) app-də hələ yoxdur;
  onların importu həmin tablarla birlikdə gələcək (OQ-1 a, `docs/OWNER_QUESTIONS_2026-11-03.md:132-133`, AR-02).
- Prototipdə «BAZA — keçilir» statusu sizin datanızla heç yerdə görünmür (tərəflər girişdə köçürülür); app-də olmayacaq.
- `sources/import-sablonlar`-da anbar şablonu yoxdur; prototipin öz başlıq sətri istifadə olunacaq:
  «Material;Miqdar;Qiymət (₼/vahid);Qeyd».

## Bütün importlar üçün ümumi suallar

### Q160 - «Yaz» nə yazsın: yararlı sətirlər, yoxsa «ya hamısı, ya heç biri»

Prototip XƏTA olmayan hər sətri yazır, eyni adlı mövcud qeydin yalnız boş sahələrini doldurur (YENİLƏMƏ; P:9523-9564,
canlı B-7). Backend üçün isə siz 2026-09-26-da başqa cavab vermisiniz: «ya hamısı, ya heç biri» (bir XƏTA sətri varsa
heç nə yazılmır, Q1 a) və eyni adlı mövcud qeyd «toxunulmur, ötürüldü siyahısında» (Q2 a; prototipin yolu b variantı
idi, seçilməyib) — `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:899-911`.

- a) prototip kimi: yararlı sətirlər yazılır, boş sahələr doldurulur (backend qərarı dəyişir, yeni AN).
- b) backend qərarınız kimi: «Yaz» yalnız XƏTA sətri olmayanda aktivdir; eyni adlı mövcud qeyd «DƏYİŞİKSİZ — ötürülür»
  kimi göstərilir və heç vaxt doldurulmur; pəncərənin izah mətni buna görə dəyişir.

Default: b (sizin sonrakı, açıq backend cavabınız; üç importa eyni qayda).
Cavab:b

### Q161 - Baxış rolu (Baxış, Aqronom, Operator yazma hüququ olmayan modulda) «İmport» düyməsini görsün?

Prototip düyməni hamıya göstərir, önizləmə işləyir, «Yaz» isə «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik
yazılmadı.» ilə rədd edir (canlı B-17, B-48). App-də yazma düymələri («Yeni müştəri», «Yeni iş qeydi») yazma hüququ
olmayan rola görünmür (OQ-25 a; `src/features/registry/components/PartiesView.tsx:33`).

- a) prototip kimi: görünür, «Yaz» rədd mesajı verir.
- b) yazma hüququ olmayan rola görünmür, app-in digər yazma düymələri kimi.

Default: b (yazıla bilməyən önizləmə istifadəçinin vaxtını yeyir). «İxrac» hər oxuyana görünür (Q131 b).
Cavab:b

### Q162 - «Bütün bağlar»da «İmport»

Prototip üç importda üç cür edir: Reyestr pəncərəni açır və «Yaz»da «Əvvəl bağ seçin — tərəflər bağa məxsusdur.»
deyir (canlı B-16); Anbar hər sətri «əvvəl yuxarıdan bağ seçin» XƏTA-sı edir (canlı); Sahə işləri birinci bağa (`f1`)
yazır (canlı B-46). App-də «Bütün bağlar» yalnız baxışdır (OQ-2 c) və yazma düymələri orada gizlənir
(`PartiesView.tsx:33`).

- a) üçündə də düymə gizli, digər yazma düymələri kimi.
- b) düymə görünür, «Yaz» «Əvvəl bağ seçin» mesajı ilə dayanır (Reyestr prototipi kimi).

Default: a.
Cavab:a

### Q163 - Rəqəm xanaları

Prototip xananın başındakı rəqəmi götürür: «12abc» → 12, «5kq» → 5, «1.000» → 1, «1,234» → 1,234, işçi sayı «2.5» də
olur (P:8379-8381; canlı). App-in rəqəm sahələri «12abc»-ni qəbul etmir.

- a) prototip kimi.
- b) bütün xana rəqəm olmalıdır (rəqəmlər, bir «,» və ya «.» onluq, boşluqla minlik), əks halda ««{sütun}» rəqəm
  deyil»; «İşçi sayı» tam ədəd.

Default: b (yazı səhvi miqdara çevrilməməlidir).
Cavab:b

### Q164 - Nümunə şablon faylı

Prototipin «Nümunə şablon (CSV)» düyməsi yalnız sütun adları olan bir sətir verir (P:9572-9573). Sizin
`sources/import-sablonlar` fayllarınızda başlıq və nümunə sətirlər var (təchizatçı, müştəri, sahə işləri jurnalı).

- a) sizin faylınız (olan yerdə), olmayan yerdə (anbar) prototipin başlıq sətri.
- b) hər yerdə prototip kimi yalnız başlıq.

Default: a.
Cavab:a

## Reyestr (IM1, IM2)

### Q165 - «Torpaq sahibləri» tabında «İmport» / «İxrac»

Prototipdə torpaq sahibi importu yoxdur: bu tabda «İmport — Təchizatçılar» açılır və sətirlər Təchizatçılar siyahısına
düşür, «İxrac» da təchizatçıları verir (P:9423, canlı T2-T5). Backend importu yalnız müştəri / təchizatçı qəbul edir.

- a) prototip kimi (bu tabdan təchizatçı importu / ixracı).
- b) əsl torpaq sahibi importu / ixracı (Ad, Telefon, Ünvan, VÖEN, Qeyd; backend-ə yeni AN).
- c) bu tabda düymələr gizli.

Default: a. Qeyd: a-da sətirlər ekranda görünən siyahıya yox, başqa siyahıya yazılır; mənim tövsiyəm b-dir.
Cavab:b

### Q166 - Excel faylı

Siz backend sualında «excell importda mumkun olsun» yazmısınız (`OWNER-QERARLAR.md:905`). Prototip yalnız `.csv` /
mətn faylı qəbul edir (P:4652); Excel-dən kopyalayıb yapışdırmaq işləyir (canlı B-13).

- a) prototip kimi: CSV faylı və ya Excel-dən yapışdırma.
- b) `.xlsx` faylını da brauzerdə oxumaq (yeni kitabxana, bundle böyüyür).

Default: a.
Cavab:b

### Q167 - Müştərinin «Növ» sütunu və sizin şablonunuz

İmport yalnız «Fiziki» / «Hüquqi» qəbul edir (P:9491). Sizin `2-musteriler.csv` şablonunuzda «Pərakəndə», «Topdan»
var: hər iki nümunə sətir XƏTA olur (canlı B-25).

- a) qayda qalır, şablon köhnə nümunədir (Q164 a-da düzəldilmiş nümunə verilir).
- b) bu dəyərlər müştərinin kateqoriyasına yazılır (app-də sahə var, formada görünmür).

Default: a.
Cavab:a

### Q168 - Ad qaydası importda

Prototip yalnız eyni növdə, kiçik hərflə müqayisə edir: «Aaf Meyve MMC» «Aaf Meyvə MMC»-nin yanında yeni tərəf olur,
təchizatçı «AgroKimya MMC» yeni müştəri olur (canlı B-9); ad 90 simvola qədər. App formasında sizin Q9 qaydanız var
(bağ üzrə bütün tərəf növləri arasında unikal, ə/ı fərqi nəzərə alınmır, 120 simvol; AN-11).

- a) forma qaydası: eyni növdə uyğun ad = mövcud tərəf, başqa növdə XƏTA «bu ad başqa tərəfdə var», 120 simvol.
- b) prototip kimi.

Default: a.
Cavab:a

### Q169 - İxrac olunan telefonlar və geri import

AN-195 təhlükəsizlik üçün «+» və «-» ilə başlayan hər xanaya `'` əlavə edir, ona görə «+994 12 555 10 20» faylda
«'+994 12 555 10 20» olur və importun telefon qaydası (P:9492) onu geri qəbul etməz.

- a) import hər xananın başındakı bir `'`-u atır (fayl təhlükəsiz qalır).
- b) telefonlar AN-195-dən azaddır.

Default: a.
Cavab:a

### Q170 - İxracda «Mənbə» sütunu

Prototip hər tərəfə «əlavə · {bağ}» yazır (P:14297). App tərəfin detalında import olunmuşu «import» kimi göstərir
(sizin Q142 a cavabınız).

- a) prototip kimi: hamısı «əlavə · {bağ}».
- b) import olunmuş tərəf «import · {bağ}», qalanı «əlavə · {bağ}» (detal ilə eyni).

Default: b (detal ilə fayl eyni şeyi desin).
Cavab:b

## Anbar ilkin qalığı (IM3)

### Q171 - İmport olunmuş partiyanın tarixi və FIFO yeri

Prototipdə import partiyasının tarixi və sənədi yoxdur, FIFO-da ən köhnə sayılır və birinci xərclənir (P:9419-9420,
P:7506-7516); yeri «Quba Bağı anbarı». App-də anbar sətri «{sənəd} · {tarix}» göstərir.

- a) prototip kimi: tarixsiz, sətir «Quba Bağı anbarı», FIFO-da birinci.
- b) import günü tarix olur, FIFO o günə görə.
- c) faylda tarix sütunu.

Default: a.
Cavab:a

### Q172 - «Tara» seqmentində «İmport»

Prototip «İmport»-u Anbar və Tara seqmentlərinin ikisində də göstərir, Tara-da da material qalığı importunu açır
(canlı H2 / H3, P:17125-17126).

- a) prototip kimi, iki seqmentdə.
- b) yalnız Anbar seqmentində.

Default: a.
Cavab:a

## Sahə işləri jurnalı (IM4)

### Q173 - Naməlum və ya boş kvartal

Prototip bağda olmayan kvartalı mətn kimi saxlayır («9-cu kvartal» yazıldı, canlı B-8), boş kvartal «—» olur (B-41).
App-də iş qeydinin kvartalı məcburidir.

- a) boş olar («—»), doldurulmuş naməlum kvartal XƏTA «kvartal tanınmadı: «{dəyər}»».
- b) prototip kimi (sərbəst mətn, backend-ə AN).
- c) kvartal məcburi və tanınmalıdır.

Default: a.
Cavab:a

### Q174 - İki kvartala uyğun gələn ad («3-cü kvartal»: Quba Bağında Alma və Şaftalı)

Prototip birincini götürür (canlı B-6, P:9468). Sizin şablonunuzun ikinci nümunə sətri məhz «3-cü kvartal»-dır.

- a) XƏTA «kvartal birmənalı deyil: «{dəyər}» — tam adı yazın».
- b) prototip kimi, birincisi.

Default: a.
Cavab:a

### Q175 - Müşahidə işləri (Scouting, vahidsiz)

Prototip onları «iş növü tanınmadı» ilə rədd edir (canlı B-25), çünki kataloqda vahidi boşdur (P:7630); reyestrin
iş növü importu eyni səhvi düzəldib (P:9519).

- a) qəbul olunur (məlum iş növü), miqdar nəzərə alınmır.
- b) prototip kimi, rədd.

Default: a (prototipin səhvi).
Cavab:a

### Q176 - Fakt mətnində vahid və rəqəm

Prototip hər işə «cərgə» yazır (məhsul yığımı 50 → «50 cərgə», canlı B-40, P:9551) və nöqtəli onluq «2.5 cərgə».

- a) işin öz vahidi («50 kq») və jurnalın rəqəm formatı («2,5»).
- b) prototip kimi.

Default: a (prototipin səhvi).
Cavab:a

### Q177 - Təkrar qeyd: nə və harada yoxlanır

Prototip açar: tarix + iş + kvartal + miqdar, bütün bağların qeydlərində, ləğv olunmuş qeydlər də sayılır (canlı B-30,
B-31).

- a) yalnız seçilmiş bağda, eyni açar, ləğv olunmuş qeydlər sayılmır.
- b) prototip kimi.

Default: a.
Cavab:a

### Q178 - Mümkün olmayan tarixlər («31.02.2026», «31.09.2026»)

Prototip yalnız gün 1-31, ay 1-12 yoxlayır və belə tarixi yazır (canlı B-11).

- a) XƏTA «tarix ağlabatan deyil: {dəyər}».
- b) prototip kimi.

Default: a.
Cavab:a

### Q179 - «Kvartal» sütun adı bağın öz termini ilə

Q128 / Q132 b ixrac sütununa bağın terminini verib.

- a) uyğunlaşdırma etiketi və xəta mətnləri bağın termini ilə («Seksiya»), sinonimlər termini də qəbul edir.
- b) həmişə «Kvartal».

Default: a.
Cavab:a

## Əvvəlki sessiyalardan cavabsız suallar

Yoxdur: Q127 .. Q159 cavablanıb (`MORNING_QUESTIONS.md`, `docs/questions/`). Q139 a (maliyyə mock scope) cavablıdır və
növbəti qrup kimi gözləyir.
