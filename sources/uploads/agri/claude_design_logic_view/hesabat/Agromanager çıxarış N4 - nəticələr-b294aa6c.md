---
type: hesabat
updated: 2026-08-27
tags: [agromanager, çıxarış, tank, doza, yoxlama]
---
# Agromanager çıxarış №4 — Tank qeydiyyatları + doza-yoxlama · nəticələr · 2026-08-27

> Mənbə: `https://tests.agromanager.eu` · pack **tests (1429)** · v8.0 AGRO-1429.
> Ekranlar: `agromanager-screens-n4/`. №1–№3 təkrarlanmır.
> Metod: form sahələri (`name`/`type`/`default`) + canlı davranış testi (preparat seçimi → avto-doldurma) + xam-HTML sorğuları. **Heç bir qeyd SAXLANMADI** — yalnız formalar oxundu.

---

# YEKUN — üç cümlə

**1. Tank anlayışı VAR və üç yerə dağılıb:** maşında `Vatinhoud` (çən tutumu) · preparat sətrində **`DosagePerTank`** (doza/çən) · İCRA sətrində `WaterPerArea` (su/ha). **Vahid «tank doldurma» sənədi yoxdur** — «Tank qeydiyyatları» ekranı planlı müalicələri qruplaşdırma alətidir.

**2. Doza limiti AVTO-DOLUR — dövlət preparat bazasından.** Affirm seçiləndə `DosagePerArea` **0 → 25** oldu. Bizdə bu dəyər kataloqda **əl ilə** yazılır.

**3. Doza nəzarəti İNLİNE DEYİL — toplu, sonradan, 7 qaydalı validatordur** («Müalicələri yoxlayın»). Saxlama bloklanmır, xəbərdarlıq çıxmır. Azərbaycan üçün qayda bazası olmadığından nəticə **«Yoxlanılmayıb»** qalır.

---

# A. TANK QEYDİYYATLARI

## A1 — «Tank qeydiyyatları» siyahı ekranı → **VAR, amma gözlədiyimiz şey DEYİL**

**URL:** `/Spraybook/Behandeling/IndexTankmix` · **başlıq: «Planlaşdırmanı Seçin»** (*Selecteer Planning*).

**Ekran vəziyyəti:** boş. Mətn: «Hələlik heç bir müalicə üsulu yaradılmayıb. Əvvəlcə bir müalicə yaratmaqla bu ekrandan istifadə edə bilərsiniz» + «Müalicəyə ümumi baxış» düyməsi.

**Kritik oxunuş:** ekran **PLANLI müalicələr** üzərində işləyir. Bizim tenant-da 1 müalicə var, amma o **icra olunmuşdur** (14.08) — ona görə siyahıya düşmür. Yəni tank-miks **planlaşdırma alətidir**: planlı müalicələri seçirsən → onları bir tank doldurmasına qruplaşdırırsan.

**Sütunlar:** siyahı boş olduğu üçün sütun başlıqları render olunmadı — **cədvəl strukturu görünmədi**. (Planlı müalicə yaratmadan bunu açmaq mümkün deyil; qeyd yaratmamaq qərarına sadiq qalındı.)

> Ekran: `A1-01-tankmix-requires-planned.png`

## A2 — Yeni tank qeydi formu → **AYRICA FORM YOXDUR**

Tank doldurma üçün müstəqil «yeni qeyd» forması **tapılmadı**. Nə `IndexTankmix` ekranında, nə naviqasiyada «yeni tank qeydi» düyməsi var — ekran yalnız mövcud planlı müalicələri seçməyə xidmət edir.

**Tank ilə bağlı sahələr müalicə formasının İÇİNDƏDİR:**

**(a) Preparat sətrində** (`Products.SelectedProducts[i]`), cədvəl başlığı: `Ad · Doza /ha · Orta Cəm · **Orta/Damar** · Minmək · Fəaliyyətlər`

| Sahə (name) | Tip | Default | Mənası |
|---|---|---|---|
| `ProductID` | select | boş | preparat (tənzimlənən kataloqdan) |
| `DosagePerArea` | text | 0 | **doza/ha** — preparat seçiləndə AVTO-DOLUR |
| `Amount` | text | 0 | cəm miqdar |
| **`DosagePerTank`** | **number** | **0** | **doza/ÇƏN** — əl ilə yazılır, avto-dolmur |
| `ReasonID` | select | — | hədəf zərərverici (preparata görə süzülür) |

> Tərcümə tələsi: **«Orta/Damar»** = holland `Middel/Vat` → **«preparat/çən»**. AZ tərcüməsi tamamilə yanıldıcıdır.

**(b) İCRA sətrində** (`Execution.SelectedMachines[i]`) — `WaterPerArea` («Su /ha»), №3 çıxarışında sənədləşib.

**(c) Maşın qeydində** — `Vatinhoud` («Baraban tutumu»), №2 çıxarışında sənədləşib.

**Nəticə:** üç komponent var (çən tutumu · su/ha · doza/çən), amma **onları birləşdirən «doldurma sənədi» yoxdur**. Hesablama istifadəçinin öhdəsindədir və ya arxa planda törəyir.

## A3 — Tank qeydi ↔ müalicə əlaqəsi → **müalicədən TÖRƏYİR**

Tank-miks ayrıca yazılmır: **planlı müalicələr seçilir → tank doldurması qruplaşdırılır**. Yəni istiqamət `müalicə → tank`, əksi deyil.

**«Cəm su = tank × doldurma» hesabı GÖRÜNMƏDİ** — planlı müalicə olmadığı üçün hesablama ekranı açılmadı. Struktur olaraq mümkündür (`Vatinhoud` + `WaterPerArea` + `SurfaceArea` var), amma **canlı sübut alınmadı**.

## A4 — Maşın konfiqurasiyasında çən tutumu → **ÇƏN TUTUMU MAŞINDA, AYRICA KONFİQ EKRANI YOXDUR**

- **Çən tutumu:** `Vatinhoud` sahəsi **maşın qeydinin özündədir** (məcburi sahə). Ayrıca konfiqurasiya obyektində deyil.
- **Maşın konfiqurasiyası:** müalicə formasında `Execution.SelectedMachines[i].MachineConfigurationID` seçicisi **var**, amma müstəqil idarəetmə ekranı **tapılmadı**:

| Yoxlanan URL | Nəticə |
|---|---|
| `/Spraybook/MachineConfiguratie` | **404** |
| `/Spraybook/MachineConfiguration` | **404** |
| `/Spraybook/Machine/Configuratie` | **404** |
| Spraybook → Konfiqurasiya menyusu | maşın konfiqurasiyası bəndi **yoxdur** |

Konfiqurasiya yəqin maşın detal səhifəsinin alt-obyektidir — tenant-da maşın olmadığından (siyahı boş) təsdiqlənə bilmədi. **Açıq qalır.**

---

# B. «MÜALİCƏLƏRİ YOXLAYIN» — doza-nəzarət analoqu

## B5 — Nəyi yoxlayır? → **7 QAYDA, TOPLU, İL ÜZRƏ**

**Düymə:** `#triggerRefresh` («Müalicələri yoxlayın») — həm Planlaşdırma, həm Müalicələr ekranında.

**Modal:** «Bütün müalicələr bu qaydalara uyğun olaraq yoxlanılır» + **`SelectedYear`** (Böyümə ili, default **2026**) + 7 quş:

| # | Holland (`CheckItems[i].Name`) | AZ tərcümə | Default |
|---|---|---|---|
| 1 | `Middel toelating` | Orta qəbul → **preparat icazəsi** | ✔ seçili |
| 2 | `Driftregels` | **Drift qaydaları** (külək sürüşməsi) | ✔ |
| 3 | **`Dosering`** | **Doza** | ✔ |
| 4 | `Aantal toepassingen` | «Ərizələrin sayı» → **tətbiq sayı** | ✔ |
| 5 | `Interval` | **Interval** (tətbiqlər arası gün) | ✔ |
| 6 | `Certificering` | **Sertifikatlaşdırma** | ✔ |
| 8 | **`Veiligheidstermijn`** | **Təhlükəsizlik müddəti (PHI)** | ✗ **seçili DEYİL** |

> ID 7 siyahıda yoxdur (atlanıb).

**Diqqətəlayiq:** **PHI yoxlaması default SÖNÜLÜDÜR.** Bizdə PHI (R-30) həmişə işləyir və yığım Tamamlasında amber verir.

**Nəticə formatı → GÖRÜNMƏDİ.** «Yoxlayın» basıldı (həm planlı, həm icra olunmuş ekranda) — nəticə çıxmadı:
- Planlı siyahı boş idi
- İcra olunmuş müalicədə (14.08, Affirm) **«Nəzarət» sütunu «Yoxlanılmayıb» olaraq QALDI**, dəyişmədi

**Səbəb [Əminəm]:** yoxlama **ölkə-əsaslı qanunvericilik bazasına** söykənir. Azərbaycan üçün belə baza yoxdur — sübut: preparat stok ekranında `Toelatingsnummer: **Onbekend**` (naməlum). 12.08 rəqib analizindəki «AZ-də qanunvericilik DB-si yoxdur» qeydi **canlı təsdiqləndi**.

> Ekran: `B5-01-check-treatments-rules-modal.png`

## B6 — Doza limitinin mənbəyi → **PREPARAT BAZASINDAN AVTO-DOLUR**

**Canlı test:** yeni müalicə (Gewas) → preparat sətri əlavə → `Affirm` seçildi.

| Sahə | Seçimdən ƏVVƏL | Seçimdən SONRA |
|---|---|---|
| `DosagePerArea` | `0` | **`25`** ← avto-doldu |
| `DosagePerTank` | `0` | `0` (dəyişmədi) |
| `Amount` | `0` | `0` |
| `ReasonID` siyahısı | 8 çiyələk zərərvericisi | **genişləndi** — alma zərərvericiləri, Alternaria, bakterial çürük, saxlama xəstəlikləri, «Gübrələmə» və s. |

**Yəni:** preparat seçimi həm **etiket dozasını**, həm **icazə verilən hədəf zərərverici siyahısını** gətirir. Hər ikisi **dövlət qeydiyyat bazasından** (`Toelatingsnummer` + `Aktiv maddələr`).

**«Stok» düyməsi** — preparatı anbar qalığından seçmək üçün. **«Məhsul tapılmadı?»** — ayrı domendəki müraciət formasına aparır (№2 çıxarışında sənədləşib: `spuitschrift.agromanager.eu/MiddelAanvraag/Create`).

**Bizimlə müqayisə:**

| | Agromanager | Bizim (agri) |
|---|---|---|
| Doza norması mənbəyi | **dövlət preparat bazası** (avto) | Reyestr → Material kataloqu (`doza_norma`, **əl ilə**) |
| Vahid | doza/ha + **doza/çən** | `doza_vahid`: ml/100L · q/100L · l/ha · kq/ha |
| Hədəf zərərverici | bazadan süzülür (icazəli siyahı) | sərbəst mətn (`Səbəb`) |
| Kim yeniləyir | Agromanager (müraciətlə) | sahib özü |

> Ekran: `B6-01-product-row-dose-autofilled.png`

## B7 — Limit aşılanda nə olur? → **NƏ BLOK, NƏ XƏBƏRDARLIQ**

**Canlı test:** `DosagePerArea` = 25 → **9999** yazıldı → Tab.

**Nəticə:** görünən **xəbərdarlıq YOX**, qırmızı mesaj YOX, blok YOX. Sahə dəyəri **`0`-a sıfırlandı** (yəqin sahə/miqdar yenidən hesablaması ilə — səth 0 olduğu üçün). Yəni **inline doza nəzarəti mövcud deyil**.

Doza yoxlaması **yalnız toplu validatorda** (`Dosering` qaydası, B5) baş verir — yəni **sonradan, ayrıca düymə ilə, il üzrə**.

**Bizimlə müqayisə — memarlıq fərqi:**

| | Agromanager | Bizim (R-36) |
|---|---|---|
| Nə vaxt | **sonradan**, əl ilə başladılan toplu yoxlama | **saxlama anında**, inline |
| Əhatə | bütün il, 7 qayda birdən | həmin qeyd, doza |
| Nəticə | siyahı/status («Nəzarət» sütunu) | **amber sətir + MƏCBURİ SƏBƏB** (≥3 hərf) |
| Saxlama | heç vaxt bloklanmır | səbəbsiz Tamamla **BLOK** |
| Konfiq | qayda-qayda açıla/söndürülə bilər; PHI default sönülü | `cfgDozaPct` (±% həddi), qayda həmişə işlək |

**Qiymətləndirmə [Subyektiv]:** onların modeli **auditor məntiqidir** — «ilin sonunda hər şeyi yoxla, hesabat çıxar». Bizimki **operator məntiqidir** — «səhv anında dayan, səbəbini yaz». Sahibin problemi (briqadir nəzarətsizliyi) üçün **bizimki düzgündür**: toplu yoxlama 3 ay sonra işə yaramır. Amma onların **qayda-qayda açma/söndürmə** fikri faydalıdır — Tənzimləmələrdə hansı yoxlamanın işləyəcəyini seçmək bizdə də ola bilər (namizəd, MVP-dənkənar).

---

# C. XIRDA

## C8 — «Yenidən planlaşdırın» → **İCRA OLUNMUŞ MÜALİCƏNİ TƏKRAR PLANA SALIR**

**URL:** `/Spraybook/Behandeling/BehandelingenOpnieuwInplannen` · başlıq «Müalicələri yenidən planlaşdırın».

**Cədvəl:** `[quş] · Növ · Tarix · Maşınlar · **Su/ha** · Bitkilər · Resurslar` + `Saxla / Ləğv et`. Sətir: `alaq otları · 14/08/2026 · Alma · Affirm`.

**Yəni:** keçmiş müalicəni seçib **yeni planlı müalicə kimi kopyalayır** — təkrarlanan çiləmə proqramları üçün. Sahə adı `checkbox_behandelingID`.

**Bizim analoq:** «Davam et» (R-18) — mənbə qeyddən yeni qeyd prefill edir. Fərq: onlarda **toplu** (çoxlu müalicə birdən), bizdə tək qeyd.

> Ekran: `C8-01-reschedule-treatments.png`

**Əlavə tapıntı — «Tam müalicələr»** (`/Spraybook/Behandeling/VoltooiGepland`): planlı müalicələri **toplu tamamlama** ekranı. Sahələr: `AantalBehandelingen` (müalicə sayı) · `Datum` · `Middelen` · **`Controle`** · `DoeltreffendHeid` (effektivlik: Goed/Middelmatig/Slecht) + Voltooien/Annuleren. Yəni plan → icra keçidi **toplu əməliyyatdır** və effektivlik qiyməti orada verilir.

## C9 — Hazır hesabatlar → **VAR (su üzrə xüsusi hesabat YOX)**

Spraybook hesabat siyahısı (№3 çıxarışında da qeyd olunub):

| Hesabat | Nə verir |
|---|---|
| `Spuitschrift: Behandelingen` | müalicə jurnalı |
| **`Spuitschrift: Verbruik`** | **preparat sərfiyyatı** |
| `Spuitschrift: Financieel overzicht` | maliyyə icmalı |
| `Spuitschrift: Financiele voorraad` | maliyyə stoku |
| `Spuitschrift: Planet Proof` | sertifikat hesabatı |
| `Perceel: Overzicht` · `Teelt: Fiscaal Rapport` | süjet/becərmə |

**Su cəmi üzrə ayrıca hesabat YOXDUR.** Su yalnız müalicə siyahısının `Su/ha` sütununda görünür — cəm hesablanmır. Preparat cəmi `Verbruik`-dədir, ha cəmi `Perceel: Overzicht`-də.

---

# TAPILMAYANLARIN SİYAHISI

| Axtarılan | Nəticə |
|---|---|
| Müstəqil «tank doldurma» sənədi / yeni qeyd formu | **YOXDUR** (müalicədən törəyir) |
| Tank-miks siyahısının sütunları | **görünmədi** (planlı müalicə lazımdır — qeyd yaradılmadı) |
| «Cəm su = tank × doldurma» hesabı | **görünmədi** (eyni səbəb) |
| Maşın konfiqurasiyası idarəetmə ekranı | **YOXDUR** (3 URL 404; menyuda bənd yox) |
| Doza limitinin inline yoxlanması | **YOXDUR** (blok da, xəbərdarlıq da yox) |
| Yoxlama nəticəsinin formatı | **görünmədi** — AZ üçün qayda bazası olmadığından «Yoxlanılmayıb» qalır |
| Su cəmi hesabatı | **YOXDUR** |
| Doza/çən avto-doldurma | **YOXDUR** (`DosagePerTank` əl ilə) |

---

# NƏTİCƏ — bizim R-36 doza modelinə təsir

**1. Çən modelimiz təsdiqlənir, amma onlarınkı daha zəngindir.** Onlarda `DosagePerTank` **ayrıca sahədir** — yəni aqronom «çənə nə qədər tökülməli» rəqəmini birbaşa yazır. Bizdə bu, `solL` + sərf-dən **törəyir**. Onların yolu sahədə işləyən adam üçün daha birbaşadır.

**Namizəd [Subyektiv]:** doza blokunda törəmə göstərici — «bu çənə ~N ml tökülməlidir» (= doza_norma × çən tutumu ÷ 100 və ya sərf ÷ çən sayı). Yeni sahə yox, mövcud rəqəmlərdən hesablanan ipucu. Briqadir üçün faydalıdır. MVP-dənkənar.

**2. Doza limitinin mənbəyi — bizim yolumuz məcburi seçimdir.** Onlarda dövlət bazası var, bizdə yoxdur (AZ-də preparat qeydiyyat DB-si mövcud deyil — canlı sübut: `Toelatingsnummer: Onbekend`). Ona görə **kataloqda əl ilə `doza_norma`** yeganə mümkün yoldur. Bu, zəiflik deyil — **məcburiyyətdir**.

**3. İnline yoxlama bizim üstünlüyümüzdür.** Onların toplu-validator modeli auditor üçündür. Sahibin ağrısı «briqadir səhv edir» — bu, **anında** tutulmalıdır. R-36-nın «amber + məcburi səbəb» yolu saxlanmalıdır.

**4. Götürülə biləcək bir fikir: yoxlamaların qayda-qayda açılıb-söndürülməsi.** Onlarda 7 qaydanın hər biri quşla idarə olunur (PHI default sönülü). Bizdə Tənzimləmələrdə belə bir «hansı yoxlamalar işləsin» bölməsi ola bilər — amma **MVP sadəliyinə zidddir** və hazırda ehtiyac yoxdur. Yalnız qeyd üçün.

---

# İCRA QEYDLƏRİ

- **HEÇ BİR QEYD SAXLANMADI.** `AZ-N4-` prefiksli test datası yaradılmadı — bütün müşahidələr forma oxumaqla və seçim davranışını sınamaqla alındı. Müalicə formasında preparat seçildi və doza dəyişdirildi, amma **«Saxla» basılmadı**.
- **«Müalicələri yoxlayın» İCRA OLUNDU** (2 dəfə — planlı və icra olunmuş ekranda). Bu, yazma əməliyyatı deyil (validator), amma qeyd üçün yazılır. Nəticə: mövcud müalicənin «Nəzarət» sahəsi dəyişmədi.
- **Tərcümə tələləri (vacib):** «Orta/Damar» = *Middel/Vat* → **preparat/çən** · «Orta qəbul» = *Middel toelating* → **preparat icazəsi** · «Ərizələrin sayı» = *Aantal toepassingen* → **tətbiq sayı** · «Planlaşdırmanı Seçin» = *Selecteer Planning* → tank-miks giriş ekranı. Dəqiqlik üçün `name` və holland mənbə adlarına söykənilib.

Ekranlar: `agromanager-screens-n4/` (4 fayl)
