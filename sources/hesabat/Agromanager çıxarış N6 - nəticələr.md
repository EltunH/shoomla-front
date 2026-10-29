---
type: hesabat
updated: 2026-08-27
tags: [agromanager, çıxarış, scouting, becərmə-vərəqi, nəzarət]
---
# Agromanager çıxarış N6 — Müşahidələr · Becərmə vərəqi · Nəzarət qayda-bazası

Tarix: 2026-08-27
Sistem: Agromanager 8.0, AGRO-1429, tenant `tests (1429)`
Metod: Playwright canlı sessiya, `AZ-N6-` prefiksli test datası
Ekranlar: `agromanager-screens-n6/`
Status: **istəyə bağlı çıxarış** — cari dizayn üçün blokedici deyil

---

## 0. Yekun cədvəl

| # | Sual | Cavab |
|---|---|---|
| A1 | Müşahidə nəyə bağlanır? | **GPS nöqtəsi** (xəritədə klik) + becərmə |
| A1 | Foto əlavə olunur? | **VAR** (müşahidə səviyyəsində, nöqtə səviyyəsində yox) |
| A1 | Zərərverici kataloqu? | **YOXDUR** |
| A1 | Şiddət dərəcəsi? | **Sərbəst rəqəm** + 5 rəngli əfsanə |
| A2 | Müşahidə → müalicə keçidi? | **YOXDUR** |
| B3 | Becərmə vərəqi bir səhifədə nə yığır? | müalicə + resurs + **aktiv maddə** + fenologiya |
| B3 | Gübrə / yığım / müşahidə orada? | **YOXDUR** |
| B3 | Çap/PDF çıxışı? | **VAR** — PDF 324 KB, Excel 27 KB (server-side) |
| C4 | Qayda bazası konfiqurasiyası tapıldı? | **TAPILDI** — `/Spraybook/Instellingen` → «2. Sprey jurnalı» |
| C4 | N5-in [Ehtimal]-ı düz idi? | **YOX — səhv idi.** Qaydalar AÇIQ; boş olan **data**dır |
| C4 | «Yoxlayın» nəticə formatı çıxarıldı? | **YOX** — səbəb §5.4 |

Silinmə: **qismən** — UI-da görünmür, amma birbaşa URL ilə hələ açılır (§6).

---

## 1. A1 — Müşahidələr modulu: sahə-sahə

### 1.1 İki səviyyəli quruluş

Agromanager-də «müşahidə» iki obyektdir:

```
Waarneming (Müşahidə)          — adlandırılmış kampaniya/seriya
   └── WaarnemingMelding        — ayrı-ayrı ölçmə nöqtələri
        (bildiriş / hesabat)
```

Siyahı ekranı (`/Spraybook/Waarneming`) sütunları:
`Ad | İl | Ölçmələrin sayı | Fəaliyyətlər`
Ekran: `N6-A1-01-waarneming-list.png`

### 1.2 Yeni müşahidə forması — cəmi 1 sahə

`/Spraybook/Waarneming/Create`
Ekran: `N6-A1-02-waarneming-create-form.png`

| Sahə | Adı | Məcburi |
|---|---|---|
| `WaarnemingNaam` | Ad | bəli |

**Vəssalam.** Nə tarix, nə bitki, nə zərərverici, nə tip. Saxladıqdan sonra
sistem dərhal `WaarnemingMelding/Create?waarnemingID=1`-ə atır.

### 1.3 Ölçmə nöqtəsi forması — XƏRİTƏ ƏSASLIDIR

`/Spraybook/WaarnemingMelding/Create?waarnemingID=1` — «Yeni bildiriş»
Ekran: `N6-A1-03-melding-create-map-geo-prompt.png`, `N6-A1-04-melding-two-points-filled.png`

Bloklar:

```
KART                  Google Maps · «Son nöqtəni silin»
                      + GPS soruşur: «Hazırkı yer? Cari məkandan istifadə...»
ÜMUMİ MƏLUMAT
  aantalMeldingen     Hesabatların sayı — DISABLED, xəritə nöqtələrindən törəyir
  Opmerkingen         Şərhlər — maksimum 500 simvol
HESABATLAR (nöqtə cədvəli)
  Xeyr. | Dəyər | Radius | becərmə
```

Xəritəyə hər klik bir marker yaradır və cədvələ bir sətir əlavə edir:

| td / input | name | Növ | Məcburi |
|---|---|---|---|
| `.markerNummer` | — | avto sıra nömrəsi | — |
| `.waardeInput` | `waarden` | ədəd (`validateDouble`) | **bəli** |
| `.radiusInput` | `radius` | ədəd (`validateDouble`) | **bəli** |
| `.teeltIds` | `teeltIds` | select — becərmə siyahısı | — |

**Cavab: müşahidə GPS-nöqtəyə bağlanır**, becərmə isə nöqtəyə əl ilə
təyin olunur (avtomatik poliqondan çıxarılmır — seçim boş qala bilər).

`Radius` = nöqtənin təsir dairəsi (m) — xəritədə çevrə kimi çəkilir.

### 1.4 Şiddət dərəcəsi = rəqəm + rəngli əfsanə

Müşahidə detal ekranında (`/Spraybook/Waarneming/Details/1`) **Əfsanə** bloku:

| Rəng | Sinif |
|---|---|
| `#2F9395` (yaşıl-mavi) | 3-5 |
| `#F7D969` (sarı) | 5-7 |
| `#F16A43` (narıncı) | 7-9 |
| `#EC1C4B` (qırmızı) | 9-11 |
| `#A6206A` (bənövşəyi) | 11-13 |

Yəni **şiddət ayrıca sahə deyil** — `Dəyər` rəqəmi 5 intervala bölünür və
xəritədə istilik-xəritəsi (heatmap) kimi rənglənir. Testdə Dəyər=12 (bənövşəyi)
və Dəyər=3 (yaşıl-mavi) qoydum.

Ekran: `N6-A1-05-waarneming-details-legend-heatmap.png`

Detal cədvəli: `Xeyr. | Vaxt | Dəyər | becərmə | Şərhlər | Fəaliyyətlər`
Vaxt möhürü avtomatik (27/08/2026 16:16:01).

### 1.5 Foto — VAR

Müşahidə detalında **FOTO / SİYAHI** bloku:
> «Bu canavara hələ heç bir şəkil əlavə edilməyib» *(tərcümə xətası: `waarneming` → «canavar»)*

«əlavə et» → sürüklə-burax dialoqu:
```
accept = "image/jpeg,image/png,image/gif,image/bmp"
```
Ekran: `N6-A1-06-photo-upload-dialog.png`

**Diqqət:** foto **müşahidə (kampaniya) səviyyəsindədir**, ayrı-ayrı nöqtəyə
bağlanmır. Yəni «bu ağacdakı zərəri çək» mümkün deyil — foto bütün seriyaya aiddir.

### 1.6 Zərərverici kataloqu — YOXDUR

Bütün müşahidə səhifələrinin HTML-i açar sözlərlə süpürüldü:

| Açar söz | Tapıldı |
|---|---|
| `plaag` (zərərverici) | 0 |
| `ziekte` (xəstəlik) | 0 |
| `organism` / `pest` / `disease` | 0 |
| `Ernst` / `severity` | 0 |

**Nəticə: zərərverici/xəstəlik kataloqu ümumiyyətlə yoxdur.** Nəyin ölçüldüyü
yalnız müşahidənin **adından** məlum olur (məsələn, adı «Alma qurdu tələsi»
qoyursan və `Dəyər` = tələdəki həşərat sayı olur).

Bu, sistemin qəsdən seçimidir: universal ədədi ölçmə seriyası, semantikası
istifadəçidə.

---

## 2. A2 — Müşahidə → müalicə keçidi: YOXDUR

Ekran: `N6-A1-07-melding-details.png`

Nöqtə detalı (`/Spraybook/WaarnemingMelding/Details/1`) tam məzmunu:
```
ÜMUMİ
  becərmə        AZ Alma 1
  Zaman möhürü   27/08/2026 16:16
  Dəyər          12
  Şərhlər
KART (nöqtə xəritədə)
Düymələr: [Silmək üçün]   ← yeganə fəaliyyət
```

Həm nöqtə, həm kampaniya səviyyəsində müalicəyə keçid düyməsi yoxdur.
HTML-də `Behandeling` sözünün bütün hitləri **yan menyu linkləridir** —
dörd fərqli müşahidə səhifəsində eyni 6 link (Executed / Planned /
IndexTankmix / IndexTijdlijn / Teelt.IndexBehandeling / NaOogst), yəni
kontekstual keçid deyil.

**`agri` üçün:** müşahidə → müalicə körpüsü Agromanager-də yoxdur; əgər bizdə
olsa, bu **üstünlük** olacaq, kopyalanacaq boşluq deyil.

---

## 3. B3 — Becərmə vərəqi (Teeltfiche)

Giriş: `/Spraybook/Teelt/IndexBehandeling` → «Bitki seçin»
Ekran: `N6-B3-01-teeltblad-index.png`

Seçim siyahısı sütunları:
`Status | Yetişdirici | Sahə № | Bağlama Adı | Bitki № | Becərmə adı | Müxtəliflik | Sahə (Hektar) | Tozlandırıcı | Fəaliyyətlər`

Vərəqin özü: `/Spraybook/Behandeling/IndexTeelt?teeltID=2` — başlıq `Teeltfiche AZ Alma 1`
Ekran: `N6-B3-02-teeltblad-detail.png`

### 3.1 Bloklar

**1) KART** — becərmənin poliqonu xəritədə.

**2) KULTİVASİYA MƏLUMATLARI**
```
becərmə                  1.01 - AZ Alma 1
Müxtəliflik              Elstar
Növ                      Əsas məhsul
Süjet adı                AZ-Test Bag
Əkin Sahəsi (Ümumi)      1,168.26 ha
Bitki tarixi             01/01/2020
Bitkisiz zona            0 m          ← teeltvrije zone (drift üçün)
Sprey faktoru            100 %
Suvarma mövcuddur        Xeyr
Dolu torları mövcuddur   Xeyr         ← hagelnetten
Ön şüşə mövcuddur        Xeyr
Su yolu varmı?           Xeyr         ← waterloop (drift məhdudiyyəti üçün kritik)
Diqqət! Ən erkən məhsul tarixi məlum deyil.
```
Son dörd sətir **drift/ətraf mühit atributlarıdır** — Nəzarətin «Drift qaydaları»
maddəsi məhz bunlardan qidalanır.

**3) MÜALİCƏLƏR**
`Tarix | Növ | Status | Maşın | Podratçı | Qapaq növü | miqdar /ha`

**4) RESURSLAR**
`Tarix | Növ | Resurs | Giriş nömrəsi | Dos /ha | Sahə (ha) | Miqdar | Minmək | EPPO kodları`
→ **EPPO kodları** = beynəlxalq zərərverici/xəstəlik kodu (müalicə səbəbi üçün).
Yəni EPPO **müalicə** tərəfində var, **müşahidə** tərəfində yoxdur.

**5) AKTİV MADDƏLƏR**
`Tarix | Növ | Resurs | Giriş nömrəsi | Dos /ha | Aktiv tərkib hissəsi | Məzmun | kq /ha | Cəmi (kq)`
+ altda `Cəmi:` sətri.

Bu blok **`agri`-də tam yoxdur** və ən dəyərli hissədir: mövsüm ərzində
hektara neçə kq aktiv maddə düşdüyünü yığır — qalıq/MRL və sertifikat auditinin
əsas rəqəmi.

**6) FENOLOGİYA**
`Tarix | Səhnə | Müxtəliflik` → `27/08/2026 | 9 - Yaşıl yarpaq ucları... | Elstar`

### 3.2 Vərəqdə OLMAYANLAR

| Gözlənilən | Var? |
|---|---|
| Gübrələmə / fertiqasiya tarixçəsi | **YOX** (ayrıca `Bemestingplan` hesabatı var) |
| Məhsul yığımı | **YOX** |
| Müşahidələr | **YOX** |
| Suvarma qeydləri | **YOX** (yalnız «Suvarma mövcuddur: Xeyr» atributu) |
| Xərc / maliyyə | **YOX** (ayrıca `Financieel overzicht` hesabatı) |

Yəni Teeltfiche **hər şeyi bir səhifəyə yığmır** — o, *çiləmə jurnalının*
becərmə kəsimidir. `agri`-nin «kvartal-pasport» ideyası bundan **daha genişdir**.

### 3.3 Çap / PDF — VAR, canlı yoxlanıldı

«Çap et» = dropdown (`data-toggle=dropdown`), iki seçim:

```
PDF (v2)  → /Spraybook/Report/TeeltficheReport?teeltID=2&from=01/01/2026&to=31/12/2026&exportType=PDF
Excel     → eyni URL, exportType=Excel
```
Ekran: `N6-B3-03-teeltblad-print-menu.png`

Endpoint-lər birbaşa çağırıldı (brauzer print dialoqunu açmadan):

| Format | Status | Content-Type | Ölçü | Yoxlama |
|---|---|---|---|---|
| PDF | 200 | `application/octet-stream` | **323 931 bayt** | magic = `%PDF-` |
| Excel | 200 | `application/octet-stream` | **26 917 bayt** | — |

Server tərəfdə generasiya olunur, tarix aralığı URL parametridir
(defolt: cari il 01/01 – 31/12).

---

## 4. C4 — Nəzarət qayda-bazası: TAPILDI

### 4.1 Konfiqurasiya yeri

`/Spraybook/Instellingen` → **«2. Sprey jurnalı»** bölməsi.
Ekran: `N6-C4-01-instellingen-controle-rules.png`

Ayarlar səhifəsinin bölmələri: 1. Ümumi · **2. Sprey jurnalı** · 3. Məhsul ·
4. Soyutma · 5. Çeşidləmə · 6. Çatdırılma · 7. Fakturalaşdırma · 8. Vaxt qeydi ·
11. Sertifikatlaşdırma · 11. Taymer Tətbiqi · 14. Keyfiyyət

### 4.2 «Müalicələr: Aşağıdakıları yoxlayın» — canlı vəziyyət

Yeddi checkbox, `name=type1Values`, ID-lər 51-57:

| ID | Qayda (AZ) | Holland | Vəziyyət |
|---|---|---|---|
| 51 | Orta qəbul | Middel toelating | **AÇIQ** |
| 52 | Drift qaydaları | Driftregels | **AÇIQ** |
| 53 | Doza | Dosering | **AÇIQ** |
| 54 | Ərizələrin sayı | Aantal toepassingen | **AÇIQ** |
| 55 | Interval | Interval | **AÇIQ** |
| 56 | Sertifikatlaşdırma | Certificering | **AÇIQ** |
| 57 | Təhlükəsizlik müddəti | Veiligheidstermijn | **BAĞLI** |

Əlaqəli ayarlar:

| Ayar | Dəyər | Mənası |
|---|---|---|
| «Müalicə: dərhal müayinə olunun» (`direct controleren`) | **Xeyr** | müalicə saxlananda avto-yoxlama işləmir |
| «Planlaşdırma: Yoxlayın» | **Xeyr** | planlı müalicələr yoxlanmır |
| «Nəzarət Agentləri V2» | **Bəli** | yeni motor aktivdir |
| «Sertifikatlaşdırma modulu versiyası» | V2 | |

### 4.3 N5-in [Ehtimal]-ı SƏHV İDİ — düzəliş

N5 hesabatında yazmışdım: *«Səbəb: tenant-da qayda bazası konfiqurasiya
olunmayıb, ona görə motorun yoxlayacaq qaydası yoxdur»*.

**Bu düz deyil.** Qaydaların 7-dən 6-sı AÇIQ vəziyyətdədir. Əsl səbəb data
səviyyəsindədir:

`/Spraybook/Middel` → **Landen** (ölkə üzrə) → `Azerbeidzjan | Open`
→ `/Spraybook/Middel/IndexLand?LandID=16`
Ekran: `N6-C4-02-middel-catalogue-azerbaijan.png`

Azərbaycan kataloqunda **cəmi bir preparat** var:

| Categorie | Naam | **Toelatingsnummer** | **Versienummer** | Actieve stoffen |
|---|---|---|---|---|
| Insecticide | Affirm | **(BOŞ)** | **(BOŞ)** | emamectin benzoaat |

**İcazə nömrəsi boşdur** → «Orta qəbul» qaydası yoxlayacaq referens tapmır.

### 4.4 Qayda bazasının əsl quruluşu (preparat qeydinin özüdür)

Preparat detalı (`spuitschrift.agromanager.eu/Middel/Details?id=10886`):

```
ALGEMEEN
  Naam · Land · Toelatingsnummer · Versienummer · Middel category
  Behandelingstype(s): Gewas, Onkruid, Bemesting, Divers, Fertigatie,
                       Natuurlijke Bestrijders
  Formuleringstype: Onbekend (NIET) · Eenheid: Kilogram
  Standaard behandelingsreden: n/a · Soortelijk Gewicht: 1
  Giftig Voor Bijen: Nee          ← arılar üçün zəhərli
  Gevaarlijk Voor Bijen: Nee      ← arılar üçün təhlükəli
  Toegelaten in GrondWaterBeschermingsGebied?: Ja   ← yeraltı su qoruma zonası
  FruitConsult MiddelNr · Meststofcode Mestbank BE

ACTIEVE STOFFEN
  Stof | Hoeveelheid   →  emamectin benzoaat | 0.95 %

CERTIFICATEN

HƏR BİTKİ ÜÇÜN AYRICA BLOK (APPEL, PEER):
  Veiligheidstermijn          ← PHI, yığıma qədər gün        (BOŞ)
  Re-Entry Interval           ← sahəyə qayıtma müddəti       (BOŞ)
  Maximum # Toepassingen      ← mövsümdə maks tətbiq         (BOŞ)
  Maximale hoeveelheid        ← maks ümumi miqdar            (BOŞ)
  Geldig Van / Geldig T.e.m.  ← icazənin qüvvədə olma dövrü  (BOŞ)
  # toepassingen (aktiv maddə üzrə)
  Doseringen cədvəli:
      Volgnr | Van | T.e.m. | Dosering | # toep. | Interval
  Randvoorwaarden (şərtlər — qlobal kataloqdan seçilir)
```

`Randvoorwaarde` seçim siyahısında real Avropa şərtləri var
(«Beperking dosering & veiligheidsafstand Luxan», «Bescherming zoogdieren»,
«Beperking gesloten & halfopen verharding Maasstroomgebied» və s.) — yəni
**motorun şərt kitabxanası qlobal mövcuddur, Azərbaycan datası yoxdur**.

**Yeddi qaydanın hər birinin data mənbəyi:**

| Qayda | Mənbə sahəsi |
|---|---|
| Orta qəbul | `Toelatingsnummer` + `Geldig Van/T.e.m.` |
| Drift qaydaları | becərmənin `Bitkisiz zona` / `Su yolu` + konfiqurasiyanın `DriftReductiePercentage` |
| Doza | `Doseringen` cədvəli (`Van`–`T.e.m.` aralığı) |
| Ərizələrin sayı | `Maximum # Toepassingen` |
| Interval | `Doseringen.Interval` |
| Sertifikatlaşdırma | `CERTIFICATEN` bloku + `TeeltCertificering` |
| Təhlükəsizlik müddəti | `Veiligheidstermijn` |

Sertifikat tərəfi mövcuddur: `/Spraybook/TeeltCertificering` →
`Algemeen | Global. G.A.P. | 2 becərmə | Details`.

### 4.5 «Yoxlayın» nəticə formatı — ÇIXARILMADI, səbəb

Tapşırıq: *«Tapılsa — bir qaydanı aktivləşdirib «Yoxlayın» nəticəsinin
formatını çıxar»*.

Bu **icra olunmadı**. Səbəb:

1. Qaydalar **artıq aktivdir** (6/7) — aktivləşdiriləsi bir şey yoxdur.
2. Nəticə çıxması üçün lazım olan şey qayda deyil, **data**dır:
   Affirm-in APPEL üçün doza/interval/PHI limitləri.
3. O data `spuitschrift.agromanager.eu` — **paylaşılan qlobal preparat
   reyestrindədir**, tenant-a aid deyil. Ora yazmaq başqa müştərilərin
   kataloquna toxunmaq demək olardı və `AZ-N6-` prefiksi ilə təmizlənə bilməzdi.
   **Bu səbəbdən qəsdən etmədim.**

Nəticə formatını görmək üçün yeganə təhlükəsiz yol: sahibin öz hesabında
Azərbaycan üçün icazə datasını doldurması. Bu, çıxarış işi deyil, konfiqurasiya işidir.

Əlavə: hesabatlar siyahısında (`/Spraybook/Report`) ayrıca «Nəzarət» hesabatı
**yoxdur**. Mövcud hesabatlar: Perceel Overzicht · Spuitschrift Behandelingen ·
Financieel overzicht · Financiele voorraad · **Planet Proof** · Verbruik ·
Teelt Fiscaal Rapport · Teelt Werkfiche · Bemestingplan · EMOD.
Yəni yoxlama nəticəsi yalnız müalicə sətrindəki `Nəzarət` sütununda yaşayır.

---

## 5. Silinmə statusu — QİSMƏN (səbəb yazılıb)

| Obyekt | Ad | Silmə əməliyyatı | Nəticə |
|---|---|---|---|
| Waarneming | `AZ-N6-musahide` | təsdiqləndi | siyahıdan getdi |
| WaarnemingMelding 1 | Dəyər 12 | təsdiqləndi | valideyn cədvəlindən getdi |
| WaarnemingMelding 2 | Dəyər 3 | təsdiqləndi | valideyn cədvəlindən getdi |

**Yekun yoxlama (`cache: no-store`):**

```
/Spraybook/Waarneming                    → BOŞ (UI-da görünmür)
/Spraybook/Waarneming/Details/1          → HƏLƏ AÇILIR: «Naam: AZ-N6-musahide, Jaar: 2026»
                                            (ölçmə sətirləri getdi)
/Spraybook/WaarnemingMelding/Details/1   → HƏLƏ AÇILIR: Teelt/Timestamp/Waarde=12
/Spraybook/WaarnemingMelding/Details/2   → HƏLƏ AÇILIR: Waarde=3
```

### Səbəb: Agromanager **soft-delete** edir

Silmə əməliyyatı qeydi bazadan atmır — yalnız siyahılardan gizlədir.
Detal marşrutu ID ilə birbaşa çağırılanda qeyd hələ də verilir.

UI-dan əlçatan başqa silmə düyməsi qalmadı (siyahı boş olduğu üçün qeydə
naviqasiya yolu yoxdur). Qalıq yalnız URL-i əl ilə yazmaqla görünür.

**Bu, N5-də tapılan kaskad problemi ilə eyni ailədəndir** (N5-də tank qarışığı
orfan qalmışdı, burada valideyn soft-delete olunub). Agromanager silmə
semantikası ardıcıl deyil.

**`agri` üçün:** silmə davranışı açıq təyin olunmalıdır — soft-delete
seçilirsə, silinmiş qeydə birbaşa giriş də bağlanmalıdır, yoxsa «sildim»
deyib silmirsən.

---

## 6. `agri` üçün nəticələr (müşahidə, qərar deyil)

1. **Müşahidə modeli sadədir və universaldır:** ad + GPS nöqtələri + rəqəm +
   radius. Zərərverici kataloqu yoxdur. `agri` üçün bu **kifayət qədər sadə
   başlanğıcdır** — kataloq qurmaq lazım deyil.

2. **Heatmap əfsanəsi (5 rəng, 3-13 aralığı) hazır UX nümunəsidir.**
   Sabit kodlanmış görünür — istifadəçi konfiqurasiya etmir.

3. **Foto nöqtə səviyyəsində olmalıdır, kampaniya səviyyəsində yox.**
   Agromanager-in seçimi zəifdir; `agri` bunu düzəldə bilər.

4. **Müşahidə → müalicə körpüsü heç kimdə yoxdur** — bizdə olsa fərqləndirici
   olar.

5. **AKTİV MADDƏLƏR blokunu (kq/ha, cəmi kq) nəzərə almağa dəyər** —
   sertifikatlaşdırma və qalıq nəzarəti üçün əsas rəqəmdir.

6. **Becərmə vərəqinin PDF/Excel eksportu server tərəfdədir və tarix aralığı
   parametrlidir.** `agri`-nin kvartal-pasportu üçün eyni yanaşma uyğundur.

7. **Nəzarət motoru = qayda açarları (ayarlar) + limit datası (preparat
   reyestri).** İkisi ayrıdır. Azərbaycanda ikinci hissə yoxdur — yəni bu
   funksionallıq bizim bazarda Agromanager-də də işləmir. `agri` üçün ən real
   variant: **doza, interval, təhlükəsizlik müddəti** üçün əl ilə doldurulan
   sadə limit cədvəli.

---

## 7. Tapılmayanlar / çıxarılmayanlar

| Nə | Səbəb |
|---|---|
| «Yoxlayın» nəticə formatı | Azərbaycan üçün icazə/limit datası yoxdur; data paylaşılan qlobal reyestrdədir, ora yazmaq təhlükəlidir (§4.5) |
| Zərərverici/EPPO seçimi müşahidədə | modulda belə sahə yoxdur (§1.6) |
| Foto-nöqtə əlaqəsi | Agromanager fotonu yalnız kampaniyaya bağlayır (§1.5) |
| Becərmə vərəqində gübrə/yığım | vərəqdə belə blok yoxdur; ayrıca hesabatlardadır (§3.2) |
| Ayrıca «Nəzarət» hesabatı | hesabatlar siyahısında yoxdur (§4.5) |
| Test qeydlərinin tam silinməsi | sistem soft-delete edir (§5) |

---

## 8. Ekran indeksi

| Fayl | Nə göstərir |
|---|---|
| `N6-A1-01-waarneming-list.png` | Müşahidələr siyahısı, sütunlar |
| `N6-A1-02-waarneming-create-form.png` | Yeni müşahidə — tək sahə |
| `N6-A1-03-melding-create-map-geo-prompt.png` | Xəritə + GPS sorğusu |
| `N6-A1-04-melding-two-points-filled.png` | İki nöqtə, Dəyər/Radius/becərmə |
| `N6-A1-05-waarneming-details-legend-heatmap.png` | 5 rəngli əfsanə + nöqtə cədvəli |
| `N6-A1-06-photo-upload-dialog.png` | Foto yükləmə dialoqu |
| `N6-A1-07-melding-details.png` | Nöqtə detalı — yalnız «Silmək üçün» |
| `N6-B3-01-teeltblad-index.png` | «Bitki seçin» siyahısı |
| `N6-B3-02-teeltblad-detail.png` | Becərmə vərəqi — bütün bloklar |
| `N6-B3-03-teeltblad-print-menu.png` | Çap menyusu: PDF (v2) / Excel |
| `N6-C4-01-instellingen-controle-rules.png` | 7 qayda checkbox-u, canlı vəziyyət |
| `N6-C4-02-middel-catalogue-azerbaijan.png` | Azərbaycan preparat kataloqu — boş icazə nömrəsi |
