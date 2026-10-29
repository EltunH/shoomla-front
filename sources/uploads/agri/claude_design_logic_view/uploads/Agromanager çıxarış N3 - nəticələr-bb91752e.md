---
type: hesabat
updated: 2026-08-18
tags: [agromanager, demo, çıxarış, n3, yanacaq]
---
# Agromanager DEMO — çıxarış №2 (N3 Yanacaq) · nəticələr · 2026-08-18

> Mənbə: `https://tests.agromanager.eu` · pack **tests (1429)** · versiya **8.0 AGRO-1429** · giriş sahibin hesabı ilə (sessiya canlı idi, yenidən kod tələb olunmadı).
> Ekranlar: `agromanager-screens-n3/`. Tapşırıq: `Agromanager DEMO — Claude Code çıxarış tapşırığı №2 (N3 Yanacaq)`.
> 14.08 №1 çıxarışı (lot/close/ixrac) təkrarlanmır.

---

# YEKUN — bir cümlə ilə

**İş fərziyyəsi TƏSDİQLƏNDİ: Agromanager-də yanacaq/çən uçotu YOXDUR — nə anlayış, nə sahə, nə ekran.** Üstəlik **texnika reyestri də yoxdur**: onların «Maşın»ı yalnız **çiləyici cihazının qanuni yoxlama qeydidir** (motor-saat, alış qiyməti, sürücü, amortizasiya — heç biri yoxdur). N3 üçün rəqibdən **götürüləcək dizayn nümunəsi yoxdur**; bu, N3-ün bizim üçün fərqləndirici xüsusiyyət olduğunu göstərir.

---

# A. YANACAQ MÖVCUDLUĞU (fərziyyə yoxlaması)

## A1 — Qlobal axtarış: «brandstof / fuel / diesel / mazout / tank» → **YOXDUR**

Metod: hər səhifənin xam HTML-i `fetch` ilə çəkilib açar sözlərlə taranıb (render gecikməsindən asılı olmayan üsul). Axtarılan sözlər: `brandstof · fuel · diesel · mazout · benzine · yanacaq · motoruur · draaiuur · bedrijfsuren · tankinhoud · literperuur`.

**Taranan 25 səhifə — uyğunluq sayı: 0.**

| Səhifə | Ölçü | Nəticə |
|---|---|---|
| `/Spraybook/Instellingen` | 203 914 b | uyğunluq yoxdur |
| `/Harvest/Instellingen` | 202 669 b | uyğunluq yoxdur |
| `/ColdStorage/Instellingen` | 203 173 b | uyğunluq yoxdur |
| `/SortingAndGrading/Instellingen` | 204 635 b | uyğunluq yoxdur |
| `/Invoicing/Instellingen` | 200 678 b | uyğunluq yoxdur |
| `/MyCompany/Instellingen` | 194 416 b | uyğunluq yoxdur |
| `/TimeRegistration/Instellingen` | 201 565 b | uyğunluq yoxdur |
| `/GPS/Instellingen` | 196 008 b | uyğunluq yoxdur |
| `/Certification/Instellingen` | 200 772 b | uyğunluq yoxdur |
| `/Harvest/Fust` · `/Harvest/Category` · `/Harvest/Gewas` | ~50 KB | uyğunluq yoxdur |
| `/Invoicing/FacturatieOrderLineType` | 44 064 b | uyğunluq yoxdur |
| `/Spraybook/Locatie` · `/Spraybook/Uitvoerder` · `/Spraybook/Middel` | ~48 KB | uyğunluq yoxdur |
| `/Spraybook/Machine` · `/Machine/Create` · `/Behandeling/Executed` · `/Behandeling/IndexTankmix` | ~50–84 KB | uyğunluq yoxdur |
| `/TimeRegistration` · `/GPS` · `/GPS/GpsMachine` · `/GPS/Spuittaak` | ~44–55 KB | uyğunluq yoxdur |
| `/Harvest/HarvestMachine` · `/SortingAndGrading/Sorteermachine/IndexMachines` · `/ColdStorage/Frigo/IndexOverzicht` | ~48 KB | uyğunluq yoxdur |

**Menyu səviyyəsində:** 9 modulun (`Spraybook · Harvest · GPS · Certification · TimeRegistration · ColdStorage · SortingAndGrading · Invoicing · MyCompany`) tam naviqasiya ağacı çıxarılıb — yanacaq/çən/sərfiyyat adlı heç bir bənd yoxdur.

**ƏVƏZİNƏ mövcud olan yeganə «çən» anlayışı:** `Vatinhoud` («Baraban tutumu») — çiləyicinin **dərman barabanının** həcmi. Yanacaq çəni deyil.

> ⚠ Yalançı-müsbətlərin təmizlənməsi: xam HTML-də `flow` və `druk` uyğunluqları çıxdı, amma görünən mətndə yoxlananda bunlar CSS (`overflow`, `dropdown`) və holland sözü `afdruk` (çap) çıxdı. `liter` isə yalnız `GPS/Instellingen` → «Həcm göstərilməsi: **Liters / Gallons (U.S.)**» — ölçü vahidi seçimidir, yanacaq deyil.

## A2 — Yanacaq material/məhsul kimi əlavə oluna bilərmi? → **XEYR**

**Stok modeli yalnız bitki mühafizə vasitələri (middelen) üçündür və tənzimlənən dövlət kataloquna bağlıdır.**

**Kataloq (`/Spraybook/Middel/IndexLand?LandID=16`)** sütunları: `Kateqoriya · Ad · **Giriş nömrəsi (qeydiyyat/toelatingsnummer)** · Versiya nömrəsi · **Aktiv maddələr**`. Tenant-da 1 qeyd: `İnsektisid — Affirm — emamectin benzoaat`.

**Sərbəst əlavə YOXDUR.** «Məhsul tapılmadı?» düyməsi istifadəçini **ayrı domendəki müraciət formasına** aparır: `spuitschrift.agromanager.eu/MiddelAanvraag/Create`. Forma sahələri: bitkilər (quş) · e-poçt* · **MiddelName*** · ölkə* · **Toelatingsnummer (qeydiyyat nömrəsi)** · satıcı · **Samenstelling (tərkib)**. Yəni yeni məhsul Agromanager tərəfindən kataloqa əlavə olunur, istifadəçi tərəfindən yox.

**Stok hərəkət növləri** (`/Spraybook/MiddelLocatieLog/...`): `Giriş (Import)` · `Çıxış (Export)` · **`Qalıq maye (ResidualLiquid)`** · `İnventar sayı (VoorraadTelling)`.

**Giriş (alış) forması:** Yer · Tarix* · Treyder (+«Yeni tacir») · Şərhlər + sətir cədvəli `Ad · Miqdar · **Vahid qiyməti (€)**`. Sətrin məhsul seçicisi `MiddelID` **yalnız kataloqdan** doldurulur (tenant-da tək seçim: Affirm). **Vahid sahəsi yoxdur** — vahid məhsulun öz tərifindən gəlir (kq/l).

**Stok icmalı sütunları:** `Kateqoriya · Middel · Toelatingsnummer · Sayım tarixi · Sayım · Giriş · Sərf olunan · Miqdar`. İkinci cədvəl: planlaşdırılmış müalicələr üzrə `Stok · Sərfiyyat · **Sifariş ediləcək**`.

**Diqqətəlayiq fərqlər (bizim N1/anbar modeli ilə):**
- **Mənfi qalıq İCAZƏLİDİR** — canlı sətir: `Affirm … 0 kq giriş · −1.75 kq sərf · **−1.75 kq**`. Bizdə mənfi balans BLOK-dur.
- Stok **canlı törəmə deyil** — «Səhmləri yenidən hesablayın» düyməsi + «Son yaradılış: 18/08/2026 12:26» damğası (yığım stokunda gördüyümüz eyni snapshot pattern-i).

**Nəticə:** yanacağın nə qeydiyyat nömrəsi, nə aktiv maddəsi, nə tərkibi var — struktur olaraq bu kataloqa sığmır. **Yanacaq stok kimi qeyd edilə bilməz.**

> Ekran: `A2-01-middel-stock-overview.png` · `A2-02-middel-import-catalog-bound.png`

## A3 — Maşına xərc bağlamaq mümkündürmü? → **XEYR**

**Faktura sifarişlərinin xərc növləri SABİT KODLANIB** — kataloq deyil, əlavə edilə bilməz. Dörd sifariş növünün (`SaleOrder · PurchaseOrder · CoolingOrder · SortingOrder`) hamısında eyni dəst:

| Xərc növü (sahə adı) | Mənası |
|---|---|
| `IsFruit` | meyvə |
| `IsLeeggoed` | qayıdan tara |
| `IsTransport` | nəqliyyat |
| `IsNaoogstbehandelingen` | yığımdan sonrakı müalicələr |
| `IsStartvergoeding` | başlanğıc haqqı |
| `IsKoeling` *(yalnız CoolingOrder)* | soyutma |

**Maşın-saat sətri YOXDUR. Yanacaq sətri YOXDUR.**

Qruplaşdırma ölçüləri: `Varieteit · Maat · Klasse · Teelt · Teler · Verpakkingsnaam · Verpakkingswijze · Sorteerwijze · Gewichtcolli · Certificaat · LandvanOorsprong` — **maşın ölçüsü yoxdur**.

`/Invoicing/FacturatieOrderLineType` (fərdi faktura sətri növləri kataloqu) tenant-da **boşdur** — nəzəri olaraq buradan «Yanacaq» adlı sətir növü yaradıla bilər, amma o, **yalnız fakturalama sətridir**: maşına bağlanmır, sərfiyyat/qalıq izləmir, motor-saata bölünmür. Yanacaq uçotunun əvəzi deyil.

---

# B. MAŞIN REYESTRİ (N3 istinad dizaynı)

## B4 — Maşın reyestri → **VAR, amma bizim anladığımız mənada DEYİL**

**Yeri:** `MyCompany`-də **YOXDUR**. Reyestr `Spraybook` modulundadır: `/Spraybook/Machine` (eyni siyahı `/GPS/Machine`-də də görünür — paylaşılan varlıqdır).

**Yeni maşın forması (`/Spraybook/Machine/Create`) — tam sahə siyahısı:**

| Sahə (name) | Tip | Məcburi | Default | Qeyd |
|---|---|---|---|---|
| `BehandelingTypeID` | select | ✔ | Bağ Çiləyicisi | **Yalnız çiləyici növləri**: Bağ Çiləyicisi · Alaq otlarına qarşı çiləyici · Gübrə səpən · Müxtəlif · Sahə çiləyicisi · Çiyələk çiləyicisi · Giləmeyvə çiləyicisi |
| `MachineName` | mətn | ✔ | — | ad |
| `AmountOfRows` | ədəd | ✔ | 1 | **hər keçiddə zolaq sayı** — çiləmə kalibrləməsi |
| `Machinemerk` | mətn | — | — | brend |
| `Vatinhoud` | mətn | ✔ | — | **baraban (dərman çəni) tutumu** |
| `BouwjaarJaar` | mətn | ✔ | — | istehsal ili |
| `laatsteKeuringDate` | tarix | — | — | son texniki yoxlama tarixi |
| `Keurtermijn` | ədəd (il) | — | **3** | yoxlama intervalı |
| `Opmerkingen` | mətn | — | — | 500 simvol |

**Siyahı sütunları:** `Növ · Ad · Tikinti ili · Son Təsdiqləndi · Yoxlama müddəti · Şərhlər · Baraban məzmunu`.

**MÖVCUD OLMAYANLAR (N3/texnika üçün kritik):**
- ❌ motor-saat sayğacı
- ❌ alış tarixi / alış qiyməti / amortizasiya
- ❌ sürücü təhkimatı
- ❌ yanacaq sərfi norması (l/saat və ya l/ha)
- ❌ yanacaq çəni
- ❌ bağ/lokasiya bağlantısı
- ❌ traktor ↔ aqreqat ayrımı

**Oxunuş:** bu, **fleet/texnika reyestri deyil — AB qanunvericiliyinə görə çiləyici avadanlığının məcburi dövri texniki yoxlama qeydidir** (3 illik interval standartdır). Sahələrin hamısı (zolaq sayı, baraban tutumu, yoxlama tarixi) çiləmə kalibrləməsi və uyğunluq üçündür.

> Ekran: `B4-01-machine-create-form.png` · `B4-02-machine-list-columns.png`

## B5 — Baxım/yoxlama xatırlatması → **VAR, amma TARİX-ƏSASLI**

Model: `laatsteKeuringDate` (son yoxlama) + `Keurtermijn` (interval, **il**) → növbəti yoxlama tarixi törəyir.

**Bizim modellə müqayisə:**

| | Agromanager | Bizim (`agri`) |
|---|---|---|
| Baza | **tarix** (son yoxlama + N il) | **motor-saat** (`baseHours` + Σ iş saatı ≥ `nextServiceH`) |
| Məqsəd | qanuni sertifikasiya | texniki baxım (yağ ~250 saat) |
| Siqnal | yoxlama vaxtı çatıb | «BAXIM VAXTIDIR» amber |

İkisi **fərqli ehtiyaclardır və bir-birini əvəz etmir**. Bizim motor-saat modeli daha uyğundur (yağ dəyişimi təqvimlə yox, işləmə saatı ilə gəlir); onların tarix-modeli isə bizdə **yoxdur** və əlavə dəyər verə bilər (məs. texniki müayinə, sığorta bitmə tarixi).

## B6 — Vaxt qeydiyyatında maşın seçimi → **YOXDUR**

`TimeRegistration` modulunun tam naviqasiyası çıxarılıb: İşçilər · Fəaliyyətlər · Vaxt qeydiyyatı (Fərdi/Qrup/Anonim) · Taymer cihazları · becərmə · Məhsul məhsuldarlığı · Konfiqurasiya (Müqavilə növləri · Əmək haqqı komponentləri · Millətlər · Yaşayış yerləri). **Maşın bəndi yoxdur.**

**Fəaliyyət forması (`/TimeRegistration/Activiteit/Create`):** `Fəaliyyətin adı* · Kateqoriya* (Bitkilər / Çeşidləmə Partiyası / Çatdırılma Qeydi / Xeyr) · «Məhsul yığımı fəaliyyəti?» quşu · Şərhlər` + həftə günləri üzrə gözlənilən iş saatları. **Maşın sahəsi yoxdur.**

Vaxt qeydiyyatı ekranlarının (`IndexTimeRegistration`, `IndexGroup`) görünən mətnində «machine/maşın» sözü **ümumiyyətlə keçmir**.

**Nəticə:** vaxt qeydiyyatı sırf **əmək** ölçüsüdür — şəxs × fəaliyyət × (bitki | çeşidləmə lotu | çatdırılma qeydi). Maşın ölçüsü modeldə yoxdur, ona görə **maşın üzrə hesabat kəsimi də mümkün deyil**.

## B7 — Dərmanlama taskında maşın + xərc → **maşın VAR, xərc YOXDUR**

**Müalicə siyahısı sütunları:** `Tarix · Status · **Maşın** · **Su/ha** · Podratçı · Yetişdirici · Bitkilər · Resurslar · Doz/ha · Miqdar`.

**Müalicə detalı (`/Spraybook/Behandeling/DetailsExecuted/1`) — bölmələr:**
- **ÜMUMİ:** Status · Başlayın `14/08/2026 08:00` · Dayan `18:00` · Səth növü · Ümumi su miqdarı · Səbəb · Effektivlik · **EMOD** (ətraf mühitə təsir balı)
- **RESURSLAR:** Resurs · Versiya · Doz/ha · Cəmi · hədəf zərərverici · Yer · Nəzarət
- **İCRA:** «Bu müalicə maşın(lar) olmadan həyata keçirilmişdir»
- **HAVA ŞƏRTLƏRİ (12:00):** Stansiya · Hava növü · Temperatur · Yağıntı · Külək istiqaməti · Küləyin sürəti
- STATUS · KULTİVASİYA · FENOLOGİYA (BBCH mərhələsi)

**Xərc yoxlaması:** səhifə mətnində `€`, `kost`, `qiymət`, `xərc`, `maya`, `price` — **heç biri yoxdur** (proqramla yoxlanıb, nəticə `false`).

**Yəni:** müalicə qeydi **uyğunluq və aqronomiya sənədidir** (nə vurulub, nə qədər, hansı havada, hansı fenoloji mərhələdə, ətraf mühitə təsiri nə qədər) — **pul sənədi deyil**. Başlama/bitmə saatı var, amma tarif yoxdur; maşın seçilir, amma maşının dəyəri yoxdur.

**Maliyyə qatı ayrıca HESABATLARDADIR** (`/Spraybook/Report`): `Spuitschrift: **Financieel overzicht**` · `Spuitschrift: **Financiele voorraad**` · `Spuitschrift: **Verbruik**` (sərfiyyat) · `Planet Proof` · `Teelt: Fiscaal Rapport` · `Perceel: Overzicht`. Bunlar preparat stokunun vahid qiymətindən (`PrijsPerEenheid`) törəyir — **maşın/yanacaq komponenti yoxdur**.

> Ekran: `B7-01-treatment-details-no-cost.png`

## B8 — GPS modulunda yanacaq axını → **YOXDUR**

GPS naviqasiyası: becərmə (Ümumi baxış · Süjetlər · Kart) · Müşahidələr · GPS (Becərmə sıraları · Maneələr · **Ağac məlumatları** · Kart · **Tapşırıq kartı**) · **Maşınlar** · **Yer (GpsMachine)** · Konfiqurasiya.

- `/GPS/GpsMachine` — GPS kontroller cihazları: sütunlar `Status · Nr · Ad`. Yanacaq/axın parametri yoxdur.
- `/GPS/Machine` — Spraybook maşın reyestrinin eynisi (eyni sütunlar: `Type · Naam · Bouwjaar · Laatst Gekeurd · Keurtermijn · Opmerkingen · **Vatinhoud**`).
- `/GPS/Spuittaak` — tapşırıq kartları: `Status · Ad · Tarix · **Modus**`. Dəyişkən doza xəritəsi üçündür.
- `/GPS/Instellingen` — görünən mətndə yeganə «litr» uyğunluğu: **«Həcm göstərilməsi: Liters / Gallons (U.S.)»** — ölçü vahidi seçimi.

**Nəticə:** GPS modulu **məkan və doza** ilə məşğuldur (ağac-səviyyəli məlumat, maneələr, dəyişkən-doza tapşırıq kartı) — **yanacaq telemetriyası yoxdur**.

---

# C. İKİNCİ DƏRƏCƏLİ

## C9 — Maşın üzrə hesabat / «machine utilization» → **YOXDUR**

Bütün modulların hesabat siyahıları yoxlanıb:
- **Spraybook:** Perceel Overzicht · Behandelingen · Financieel overzicht · Financiele voorraad · Planet Proof · Verbruik · Teelt Fiscaal Rapport
- **TimeRegistration:** Personeel Document generator · **Activiteitkosten** · Personeel · **Teeltkosten**
- **ColdStorage / SortingAndGrading / Invoicing:** (14.08 çıxarışında sənədlənib) — Faktura · Çatdırılma · Çeşidləmə · Stok · Tara hesabatları
- **GPS:** `/GPS/Report` → **500 server xətası** (hesabat siyahısı açılmır)

**Maşın istifadəsi / motor-saat / maşın xərci hesabatı heç bir modulda yoxdur.**

## C10 — Texnika-saat ödənişi ayrıca tariflənirmi? → **XEYR, fəaliyyət-əsaslıdır**

**Əmək haqqı komponenti forması (`/TimeRegistration/WageComponent/Upsert`):**

| Sahə | Tip | Dəyərlər |
|---|---|---|
| `Name` | mətn | ad |
| `TypeID` | select | **Qiymət (−) / Bonus (+)** |
| `InpValue` | ədəd | dəyər |
| `UnitID` | select | **Faiz / avro** |
| `ActivityID` | select | **fəaliyyət** (tenant-da: Yığım) |
| `DefaultChecked` | quş | default seçili |

Üstəlik **düstur qurucusu**: dəyişənlər `#GU #GD #VU #VD #WW #VW #WM #VM` + funksiyalar `COUNTIF · SUM · LIMIT · FORMULA`.

**Yəni:** haqq komponenti **fəaliyyətə** bağlanır, maşına yox. Bizim **saatlıq sürücü** modelinin (motor-saat × ₼/saat → ayrıca əmək borcu) qarşılığı yoxdur — onlarda bu, «traktor sürmə» adlı fəaliyyətə bonus/tarif kimi qurulardı, maşının özündən asılı olmadan.

> Ekran: `C10-01-wage-component-form.png`

---

# NƏTİCƏ — N3 üçün nə deməkdir

**1. Fərziyyə təsdiqləndi.** Agromanager-də yanacaq uçotu yoxdur. 25 səhifəlik xam-HTML taraması + 9 modulun naviqasiya ağacı + 4 sifariş növünün xərc siyahısı — **sıfır uyğunluq**.

**2. Rəqibdən götürüləcək dizayn nümunəsi YOXDUR.** N1 (tara) və N8 (lot) işlərində onların modeli bizə istinad verirdi. N3-də vermir — **N3 spec-i tam öz qərarlarımızla qalır** (`hesabat/N3 Yanacaq analiz - 2026-08-18.md` §9 dəyişmir; çıxarış blokedici deyil idi və doğrudan da blok etmədi).

**3. Bu, bizim üçün fərqləndirici xüsusiyyətdir [Ehtimal].** Sahibin №5 ağrısı («bağa gələn yanacaq hara işlənir») Belçika/Niderland kontekstində yoxdur — çünki orada yanacaq mühasib tərəfindən ümumi xərc kimi yazılır, sahədə çən idarəçiliyi problemi deyil. Bizim halda çən sahədədir və nəzarətsizdir.

**4. Onların maşın modeli bizim modeli TƏSDİQLƏMİR, ƏVƏZLƏMİR — TAMAMLAYIR.**
- Bizdə var, onlarda yox: motor-saat sayğacı · alış qiyməti/amortizasiya · sürücü təhkimatı · traktor↔aqreqat cütü · maşına xərc bağlama
- Onlarda var, bizdə yox: **çiləyicinin qanuni yoxlama qeydi** (`laatsteKeuringDate` + `Keurtermijn` illik interval) · **hər keçiddə zolaq sayı** (kalibrləmə) · **baraban tutumu**

**Tövsiyə [Subyektiv]:** «zolaq sayı» və «baraban tutumu» bizim doza modelimizə (R-36, işçi məhlul həcmi) faydalı ola bilər — indi istifadəçi su həcmini əl ilə yazır, halbuki baraban tutumu × çən sayı onu törədə bilər. Bu, **N3-dən ayrı, kiçik bir təkmilləşdirmə namizədidir** — MVP-yə salmağı təklif etmirəm, backlog-a qeyd kifayətdir.

**5. Diqqət çəkən metod fərqi (bizim üçün xəbərdarlıq):** onların preparat stokunda **mənfi qalıq icazəlidir** (canlı sübut: −1.75 kq) və stok **canlı deyil, yenidən hesablanan snapshot-dur**. Bizim N3-də hər ikisinin əksini seçmişik (mənfi BLOK, qalıq canlı törəmə) — bu seçim **düzgündür və saxlanmalıdır**; onların yolu miqyas güzəştidir, dəqiqlik güzəşti deyil.

---

# İCRA QEYDLƏRİ

- **Yeni test qeydi YARADILMADI.** Bu çıxarış yalnız oxu və forma-müayinəsi tələb etdi; «AZ-N3-» prefiksli heç nə yazılmadı. 14.08-dən qalan qeydlər (`SOL/2026/0001`, `INV/2026/0001`, `AZ Quba Soyuducu`, `AZ Alma 1`, giriş/ixrac qəbzləri) toxunulmadı.
- **Metod:** naviqasiya ağacları DOM-dan; sahə siyahıları form-elementlərindən (`name`/`type`/`required`/`default`); açar söz taraması `fetch` + `DOMParser` ilə görünən mətn üzərində (CSS yalançı-müsbətləri təmizlənib).
- **Tərcümə xəbərdarlığı:** AZ interfeysi maşın tərcüməsidir — «Baraban məzmunu» = *Vatinhoud* (çən həcmi), «Resurslar» = *Middelen* (preparatlar), «Yerə enmək» = *Land* (ölkə seçimi), «Səhm» = *Voorraad* (stok), «Müalicə» = *Behandeling* (dərmanlama). Dəqiq semantika üçün URL-dəki holland adlarına söykənilib.
- **Açıq qalan:** `/GPS/Report` 500 xətası verir — GPS hesabat siyahısı görünmədi. Yanacaq baxımından təsiri yoxdur (GPS-in özündə yanacaq sahəsi tapılmadı), amma tam olsun deyə qeyd edilir.

Ekranlar: `agromanager-screens-n3/` (6 fayl)
