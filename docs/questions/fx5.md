# FX5 qrupu - suallar (2026-12-02)

Qrup FX5 (`task_plan.md` «Phase FX5»): backend müqaviləsinin qalan xəta mətnləri və hədləri
(`docs/backend/main-2026-11/FRONTEND_FIXES.md:81`, `:131`, `:134`, `:135`, `:137`, `:139`, `:142`) və üç sahib default-u
(Q385 a, Q646 a, Q651 a). İnventarlar: `docs/inventory/drafts/fx5a-error-mappings.md`, `fx5b-import-amount-caps.md`,
`fx5c-geometry-loss-salary.md`, `fx5d-owner-defaults.md`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub.
- «Default:» sətrini də dəyişə bilərsiniz; fayl diff ilə oxunur.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Burada yalnız mənbələrin cavab vermədiyi suallar var. Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq
olunur): mənfi «Mənfəət» qırmızı (Q385 a), Kassada «son hərəkət» (Q646 a; prototip Alacaq sətrində elə yazır, P:2123),
«Bütün bağlar» ixracının bir bağa yüklənməsi (Q651 a), itki və köçürmə üçün ayrı təkrar açarı (backend qaydası,
`api/openapi.json:8933`), Günəmuzd qiymətinin yuxarı həddi 1 000 000 ₼ (`api/openapi.json:35566`). Bu qaydaların heç
birinin prototipdə mətni yoxdur: prototipdə e-poçt, fayl həddi, məbləğ həddi, backend açarı yoxdur (grep boş).

Cəmi: 7 sual (Q652 .. Q658).

---

### Q652 - Su saatı olan iş növünü «Suvarma» qrupundan çıxarmaq

Mənbə: `docs/inventory/drafts/fx5a-error-mappings.md` FX5a-1

- Kontekst: backend «Suvarma» qrupundakı iş növünü başqa qrupa keçirməyə icazə vermir, əgər onun tamamlanmış işində su
  saatı yazılıbsa (422 `3.10.5-water-facts`, `api/openapi.json:35218`); «Suvarma»ya keçmək sərbəstdir. App bu gün ümumi
  «Xəta baş verdi. Yenidən cəhd edin.» göstərir. Prototipdə qrup dəyişməsi yoxlanmır (P:16510), amma eyni məntiqli vahid
  bloku var: ««{ad}» üzrə N tamamlanmış iş var — vahid dəyişmir … Yeni vahid lazımdırsa, yeni iş növü yaradın.»
  (P:16506; app-də `unitLocked`, az.json:1171).
- a) «Qrup» sahəsinin altında: «Qrup dəyişmir: bu növdə su saatı yazılmış tamamlanmış iş var. Başqa qrup lazımdırsa,
  yeni iş növü yaradın.»
- b) eyni mətn toast kimi.
- Tövsiyəm: a (vahid xətası da sahənin altındadır, eyni dil) [Ehtimal].
- Default: a
- Built: a (FX5a, `TaskTypeFormDialog.tsx:142`)

Cavab:

### Q653 - Gündəlik məktub limiti (100 / 24 saat)

Mənbə: `fx5a-error-mappings.md` FX5a-7 .. FX5a-9

- Kontekst: təşkilatın Sahib tərəfindən göndərilən hesab məktubları (dəvət, təkrar dəvət, şifrə linki) 24 saatda 100 ilə
  məhduddur; keçəndə 429 `3.2.5-mail-limit`, heç nə yazılmır, hesab yaranmır (`api/openapi.json:24389`, `:25501`,
  `:25612`). App bu gün hər 429 üçün «Çox sayda cəhd — bir az sonra yenidən yoxlayın.» deyir (az.json:43); bu, bir linkin
  təkrar göndərmə intervalı üçün də işlənir.
- a) öz mətni: «Bu gün üçün məktub limiti doldu (24 saatda 100: dəvət, təkrar dəvət, şifrə linki). Bir az sonra yenidən
  cəhd edin.» — yaratmada formanın üstündə toast, dialoq açıq qalır; düymələrdə toast.
- b) ümumi 429 mətni qalsın.
- Tövsiyəm: a (istifadəçi niyə alınmadığını və nə vaxt alınacağını bilir) [Ehtimal].
- Default: a
- Built: a (FX5a, `UserFormDialog.tsx:95`, `:313`)

Cavab:

### Q654 - İmport faylının həddi: göndərmədən əvvəl yoxlama və mətnlər

Mənbə: `fx5b-import-amount-caps.md` FX5b-1 .. FX5b-9

- Kontekst: backend import CSV-sini ən çox 102 400 simvol (422) və 20 000 sətir (422 `IM-format`, həddi keçən ilk sətri
  adlandırır) qəbul edir (`api/openapi.json:30862`, `:53676`); 100 KB-dan böyük sorğu 400-dür. App bu gün heç yerdə
  əvvəlcədən yoxlamır; yalnız Material qalığı importu bütün cavabları «Fayl çox böyükdür (100 KB-dan çox) — hissələrə
  bölüb ayrı-ayrı import edin» mətninə bağlayır (az.json:727); sətir həddi isə «Fayl şablona uyğun deyil — sətir 20002»
  kimi görünür, bu da yanlış səbəb deyir.
- a) altı CSV importunda (tərəflər, qalıq, dörd kataloq) yoxlama göndərmədən əvvəl: simvol həddi → mövcud «Fayl çox
  böyükdür …» mətni; sətir həddi → «Faylda 20 000-dən çox sətir var — hissələrə bölüb ayrı-ayrı import edin»; backend
  yenə rədd etsə eyni mətnlər.
- b) yalnız backend cavabı mətnlərə bağlansın (əvvəlcədən yoxlama yox).
- Tövsiyəm: a (sorğu getmədən deyilir; backend yoxlaması yenə qalır) [Ehtimal].
- Default: a
- Built: a (FX5b, `src/shared/lib/importCaps.ts:27`, `:41`; altı CSV dialoqu və jurnalın 400-ü; gate FX5 G-4:
  göndərmədən əvvəl həm 102 400 simvol, həm də göndəriləcək JSON gövdəsinin UTF-8 baytı 100 KB ilə yoxlanır, çünki
  backend-in 400-ü 102 400 simvoldan əvvəl gəlir: «ə» 2 bayt, sətir sonu JSON-da 2 bayt)

Cavab:

### Q655 - Məbləğ hədləri: Günəmuzd qiyməti, alış və tara məbləği, gec qiymət

Mənbə: `fx5b-import-amount-caps.md` FX5b-12 .. FX5b-17

- Kontekst: Günəmuzd kateqoriyasının «Kişi ₼/gün» və «Qadın ₼/gün» qiyməti ən çox 1 000 000 ₼ ola bilər
  (`api/openapi.json:35566`, `:35580`); app forması yuxarı həddi yoxlamır. Backend-in BX1 oxusu
  (`docs/backend/main-2026-11/bx1-c-registry-land-finance.md:83`) material və tara alışının məbləğinə də hədd (SUMMED_AMOUNT_MAX)
  və gec qiymətə (`/v1/price-overrides`) 422 `3.0.9-2` qoyulduğunu deyir, amma openapi bu marşrutlarda qaydanın adını və
  sahəsini yazmır (yoxlanmayıb). App-də nümunə: zərər qeydində dəyər həddi keçəndə «Yaz» bağlıdır
  (`WriteOffRecordDialog.tsx:156`).
- a) Günəmuzd: həddi keçən qiymətdə «Yaz» bağlı, sahənin altında «Ən çox 1 000 000 ₼»; alış / tara: backend rədd edəndə
  «Məbləğ çox böyükdür — miqdarı və ya qiyməti azaldın», gec qiymətdə «Bu qiymət sistemin saxlaya biləcəyindən böyükdür»
  (qayda adı backend-dən BR ilə soruşulur).
- b) yalnız backend rədd edəndə mətn (formada hədd yox).
- Tövsiyəm: a (Günəmuzd həddi müqavilədə dəqiq yazılıb; alış həddi yalnız cavabdan oxunur, çünki məbləği backend
  hesablayır) [Ehtimal].
- Default: a
- Built: a (FX5b): Günəmuzd `WorkerCategoryFormDialog.tsx:117`, `:201`; gec qiymət `BulkPriceDialog.tsx:108`; alış / tara
  məbləği api-need AN-331, BR-105 (qayda adı openapi-də yoxdur, ümumi xəta qalır)

Cavab:

### Q656 - Kvartal ölçüsü dəyişəndə illik icarə məbləği həddi keçir

Mənbə: `fx5c-geometry-loss-salary.md` FX5c-1 .. FX5c-5

- Kontekst: kvartalın cərgə qrupları, cərgə arası, ağac arası, hissə uzunluqları və ya hissə arası dəyişəndə backend
  müqavilənin illik cəmini yenidən yoxlayır; saxlana bilməyən rəqəm olarsa 422 `3.4.5-amount`, birinci ölçü sahəsini
  adlandırır (`bx1-c-registry-land-finance.md:79`; openapi bu marşrutda yazmır). App bu gün ya icarə mətnini («Bu məbləğ
  … haqqı və ya müqavilə sahəsini azaldın», az.json:1788) cərgə qruplarının altında, ya da ümumi xətanı göstərir.
- a) adlanan ölçü sahəsinin altında, öz addımında: «Bu ölçü ilə illik icarə məbləği sistemin saxlaya biləcəyindən böyük
  olur — ölçünü və ya icarə haqqını azaldın.»
- b) icarə addımına keçib haqqın altında köhnə icarə mətni.
- Tövsiyəm: a (dəyişən sahə odur, istifadəçi səbəbi orada görür) [Ehtimal].
- Default: a
- Built: a (FX5c, `wizardErrors.ts:131-136`): cərgə arası, ağac arası, seksiya arası sahənin altında; cərgə qrupları və
  seksiyalar öz addımının qırmızı qutusunda. Mock həmişə göndərilən ilk ölçü açarını (`rowGroups`) adlandırır: BR-106

Cavab:

### Q657 - Maaş borcu olan işçi: «icazəniz yoxdur» əvəzinə öz mətn

Mənbə: `fx5c-geometry-loss-salary.md` FX5c-13

- Kontekst: maaşa baxa bilməyən rol (yalnız xüsusi rollar; Sahib və Mühasib baxır) maaş ayı borclu qalan işçini silə,
  işə giriş / çıxış tarixini dəyişə bilmir: 403 `3.10.5-pending-salary` (`bx1-c-registry-land-finance.md:84`; redaktə
  `api/openapi.json:36057`). App üç yerdə də (silmə, redaktə, status) ümumi «Bu əməliyyat üçün icazəniz yoxdur.»
  göstərir (az.json:37). Silmədə bu artıq işləyir; yalnız mock-da qayda yoxdur.
- a) üç yerdə öz mətn: «Bu işçinin ödənilməmiş maaş ayı var — bu dəyişikliyi yalnız maaşı görən rol (Sahib, Mühasib)
  edə bilər.»
- b) ümumi mətn qalsın.
- Tövsiyəm: a (kimə müraciət etməli olduğunu deyir) [Ehtimal].
- Default: a
- Built: a (FX5c): silmə `CatalogDeleteDialog.tsx:81`, redaktədə tarix sahələri `StaffFormDialog.tsx:220`, `:224`,
  status `StaffStatusCell.tsx:56`; maaş məbləği / ödəniş günü dəyişikliyi ümumi mətndə qalır (səbəb borclu ay deyil)

Cavab:

### Q658 - «Bağ» sütununda boş və ya tanınmayan bağ adı

Mənbə: `fx5d-owner-defaults.md` FX5d-13, FX5d-14

- Kontekst: Q651 a ilə kataloq importu «Bağ» sütununu oxuyur: seçilmiş bağın sətirləri yazılır, başqa bağınkılar
  ötürülür («başqa bağ — N»). Q651 iki halı demir: «Bağ» xanası boş olan sətir və təşkilatda olmayan bağ adı (məs. səhv
  yazılmış «Qəbələ Bağı»).
- a) boş xana = seçilmiş bağın sətri; tanınmayan ad = XƏTA «bu bağ tapılmadı» (ya hamısı, ya heç biri, Q160 b).
- b) boş xana = seçilmiş bağın sətri; tanınmayan ad da «başqa bağ» kimi ötürülür.
- c) boş xana da XƏTA.
- Tövsiyəm: a (səhv yazılmış bağ adı sükutla atılmır) [Ehtimal].
- Default: a
- Built: a (FX5d, mock `src/mocks/handlers/parties.ts` `farmScopedRecords`; mətn `registry.importRule.FARM_UNKNOWN`)

Cavab:
