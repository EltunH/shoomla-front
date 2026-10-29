# Agromanager çıxarış N5 — Tank qarışığı (tankmix) axını, canlı test

Tarix: 2026-08-27
Sistem: Agromanager 8.0, AGRO-1429, tenant `tests (1429)`
Metod: Playwright ilə canlı sessiya, real data yaradılıb və sonda silinib
Ekranlar: `agromanager-screens-n5/`

---

## 0. İcra xülasəsi

N4 çıxarışı tank qeydiyyatları siyahısını **boş** tapmışdı, ona görə sütunlardan
o yana getmək mümkün olmamışdı. N5-də sahib icazəsi ilə `AZ-N5-` prefiksli
müvəqqəti data yaradıldı və bütün axın **uçdan-uca** işlədildi.

Ən vacib nəticə bir cümlə ilə:

> **Agromanager çəndəki preparatı istifadəçidən soruşmur — istifadəçidən
> yalnız «neçə litr su doldurdun» soruşur, preparat miqdarını özü hesablayır:
> `preparat = (doldurulan litr ÷ su_l_per_ha) × doza_per_ha`.**

Bu, `agri`-dəki R-36 modelinin (`solL` + `cfgDozaPct` faizlə) **tərs
istiqamətidir**. Detallar §6-da.

Silinmə statusu: **hamısı silindi**, artıq qalan yoxdur (§8).

---

## 1. Yaradılan test datası (hamısı silinib)

| Obyekt | Ad / kod | ID | Status |
|---|---|---|---|
| Maşın | `AZ-N5-cileyici` (Vatinhoud 2000 l) | 1 | silindi |
| Maşın konfiqurasiyası | `AZ-N5-konfiq` (500 l/ha) | 1 | maşınla birlikdə silindi |
| Podratçı (Uitvoerder) | `AZ-N5-podratci` | 1 | silindi |
| Planlı müalicə | «AZ-N5 test - silinecek» | 2 | icraya keçdi → 3 → silindi |
| İcra edilmiş müalicə | eyni qeyd | 3 | silindi |
| Tank qarışığı | `MIX/2026/0001` | 1 | silindi |

Toxunulmayan pre-existing qeyd: 14/08/2026 tarixli icra edilmiş müalicə
(N4 çıxarışından qalıb, mənim yaratdığım deyil — saxlanıldı).

---

## 2. B6 — Maşın konfiqurasiyası: ha/çən hesablanması

Forma: `/Spraybook/MachineConfiguration/Create?machineID=1`
Ekran: `B6-01-machine-configuration-form.png`, `B6-02-config-hapervat-computed.png`

Sahələr (Holland orijinal adları ilə — tərcümə etibarsızdır):

| Sahə (name) | Etiket | Məcburi | Qeyd |
|---|---|---|---|
| `MachineConfigurationName` | Konfiqurasiya adı | bəli | |
| `DoseringPerHa` | Su/ha (l/ha) | bəli | axının əsas parametri |
| `Behandelingsbreedte` | Müalicə eni (m) | bəli | default 7 |
| `DopTypeID` | Qapaq (nozzle) növü | bəli | kataloq |
| `Spuitdruk` | Təzyiq (bar) | bəli | |
| `DriftReductiePercentage` | DRT % | xeyr | **qapaq növündən avto-dolur** |
| `AantalDoppen` | Qapaqların sayı | bəli | cüt olmalıdır |
| `LiterPerMinuutPerDop` | l/dəq/qapaq | bəli | |
| `Snelheid` | Sürət (km/saat) | bəli | |
| `HaPerVatView` | **ha/çən** | readonly | **hesablanır** |
| `Opmerkingen` | Şərhlər | xeyr | |

**Sübut olunmuş düstur:**

```
HaPerVatView = Vatinhoud ÷ DoseringPerHa
             = 2000 l ÷ 500 l/ha = 4 ha
```

`DriftReductiePercentage` qapaq növü («Agrotop TurboDrop TD-XL 110-05»)
seçiləndə avtomatik **95** yazıldı — istifadəçi əl ilə yazmır.

---

## 3. A2 — Planlı müalicə: törəmə dəyərlər zənciri

Forma: `/Spraybook/Behandeling/Create?LandID=16&BehandelingTypeID=1&Planned=True`
Ekran: `A2-01-planned-treatment-derived-values.png`, `A2-02-planned-treatment-saved-details.png`

```
Surface.SurfaceArea     = 1168.26 ha   ← becərmədən gəlir, DISABLED
WaterPerArea            = 500 l/ha     ← konfiqurasiyanın DoseringPerHa-sı, DISABLED
DosagePerArea           = 25           ← preparat kataloqundan avto
Amount                  = 29 206.5     ← = sahə × doza, avto, DISABLED
DosagePerTank           = 0            ← əl ilə (alternativ giriş yolu)
Ümumi su miqdarı        = 584 130 l    ← = 1168.26 × 500
```

Yəni **dörd səviyyəli törəmə zənciri**: sahə → su/ha → doza/ha → ümumi miqdar.
İstifadəçi bunların heç birini yaza bilmir (DosagePerTank istisna) — hamısı
readonly/disabled və mənbədən axır.

Gizli keçidlər tapıldı: `#toggleProductPerTank` («Orta/çən» — preparat/çən
rejiminə keçid) və `#moreMachineSettings`.

### 3.1 Saxlamanın səssiz uğursuzluğu — kök səbəb

N5 gedişində forma `#btnOpslaan`-a basanda **heç bir POST getmirdi, heç bir
validasiya mesajı görünmürdü**. Kök səbəb:

```
Execution.SelectedMachines[0].ExecutorID  →  data-val-required, boş
```

Maşın sətri əlavə olunan kimi **Podratçı sahəsi məcburi olur**, amma tenant-da
heç bir podratçı yox idi və boş `<select>` görünən validasiya xətası vermirdi.
`- Nieuwe uitvoerder -` seçib modal vasitəsilə podratçı yaradandan sonra
saxlama dərhal işlədi.

**`agri` üçün nəticə:** məcburi sahə boş referens siyahısına bağlıdırsa
(«podratçı seçin» amma podratçı yoxdur), istifadəçi kilidlənir. Formada belə
sahələr üçün ya inline «yenisini yarat», ya da aydın blokedici mesaj lazımdır.

---

## 4. A3 — `IndexTankmix` nədir

URL: `/Spraybook/Behandeling/IndexTankmix` → başlıq **«Planlaşdırmanı Seçin»**
Ekran: `A3-01-indextankmix-list.png`

Bu **tank qarışıqlarının siyahısı deyil** — bu, hansı *planlaşdırmaya* tank
qarışığı yazacağını seçdiyin ekrandır. Sütunlar:

| Tarix | Status | Maşın | l/ha | Podratçı | Resurslar | Bitkilər | Fəaliyyətlər |
|---|---|---|---|---|---|---|---|
| 27/08/2026 | Planlaşdırılıb | AZ-N5-cileyici | 500 | AZ-N5-podratci | Affirm | Alma | Açıq |

«Açıq» → `/Spraybook/Tankmix?behandelingID=2`.

**N4 ilə ziddiyyət yoxdur** — N4-də siyahı boş idi, çünki heç bir planlı
müalicə mövcud deyildi. Sütun başlıqları N4-də yazılanla eynidir.

---

## 5. A4 — Tank qeydiyyatları ekranı

URL: `/Spraybook/Tankmix?behandelingID=2` → **«Tank qeydiyyatları»**
Ekran: `A4-01-tankmix-overview-empty.png`

Üç blok:

**ÜMUMİ** — planlaşdırmadan miras qalan, hamısı readonly:
```
Status                  Planlaşdırılıb
Başlayın / Dayan        27/08/2026 08:00 / 18:00
Podratçı                AZ-N5-podratci
Səth növü               Ümumi - Məhsul x Çiləmə əmsalı
Maşın                   AZ-N5-cileyici
Maşın Konfiqurasiyası   AZ-N5-konfiq
Qapaq maşınının sayı    8
Qapaq növü              Agrotop TurboDrop TD-XL 110-05
Miqdar /ha              500 l
```

**XÜLASƏ** — tank qarışıqlarının siyahısı:
`Status | Kod | doldurdum | Podratçı | Vaxt | Fəaliyyətlər`

**KULTİVASİYA** — icra tərəqqisi:
`Tamamlandı | becərmə | Müxtəliflik | Sahə (ha) | Sprey faktoru | Müalicə eni (m) | Sürət (km/saat) | Qapaqların sayı | Tank qarışıqları`

Diqqətçəkən: heç bir tank qarışığı yaradılmamışdan əvvəl belə becərmə sətri
**«50% Tamamlandı»** göstərirdi. Yəni tərəqqi faizi tank qarışıqlarından
hesablanmır — başqa mənbədən gəlir (ehtimal ki, planlaşdırma statusunun özündən).

---

## 6. A4 (əsas) — Çən doldurma hesablaması — CANLI SÜBUT

Forma: `/Spraybook/Tankmix/CreateV2?behandelingID=2&machineConfigurationID=1&uitvoerderID=1`
Ekran: `A4-02-tankmix-createv2-empty.png`, `A4-03-tankmix-fill-2000-derives-100.png`

Formanın quruluşu — **cəmi bir dənə real giriş sahəsi var**:

```
KULTİVASİYA
  Seriya nömrəsi | becərmə (select TeeltIDs) | Həcm (l) — HESABLANIR | [Sil]
  [əlavə et]                                    (td.literCell, input deyil)

RESURSLAR
  Resurs | Dos /ha | Miqdar  ← MiddelHoeveelheid, HESABLANIR

ÇƏN QARIŞIĞI MƏLUMATLARI
  Doldurulacaq (l)  ← AantalLiterGevuld — YEGANƏ ƏL İLƏ GİRİŞ
```

### Test matrisi (canlı ölçülüb)

`DoseringPerHa = 500 l/ha`, `DosagePerArea = 25` (Affirm):

| Doldurulacaq (l) | → Həcm (l) sətrdə | → Miqdar (Affirm) | Yoxlama |
|---|---|---|---|
| 2000 | 2000 | **100** | 2000÷500=4 ha × 25 = 100 |
| 1500 | 1500 | **75** | 1500÷500=3 ha × 25 = 75 |
| 2500 | 2500 | **125** | 2500÷500=5 ha × 25 = 125 |
| 3000 | 3000 | **150** | 3000÷500=6 ha × 25 = 150 |

**Düstur təsdiqləndi, xəttidir, yuvarlaqlaşdırma yoxdur:**

```
preparat_miqdarı = (doldurulan_litr ÷ su_l_per_ha) × doza_per_ha
```

### Vacib mənfi tapıntı: çən tutumu tətbiq olunmur

`Vatinhoud = 2000 l` olsa da, **3000 l yazmaq qəbul edildi** — nə xəbərdarlıq,
nə validasiya xətası, nə amber. Sistem tutumu yalnız `HaPerVatView`
hesablamasında istifadə edir, giriş həddi kimi yox.

`agri` üçün: R-36-da `solL` çən tutumunu keçəndə xəbərdarlıq vermək
**Agromanager-dən üstünlükdür**, kopyalanacaq davranış deyil.

### Düsturun `agri` R-36 ilə müqayisəsi

| | Agromanager | `agri` R-36 |
|---|---|---|
| İstifadəçi nə yazır | doldurulan litr (`AantalLiterGevuld`) | həll həcmi `solL` + doza faizi `cfgDozaPct` |
| Preparat necə alınır | **hesablanır** (litr ÷ l/ha × doza/ha) | **faizdən hesablanır** (solL × cfgDozaPct) |
| Sahə əlaqəsi | var — litr sahəyə çevrilir | yoxdur |
| Doza mənbəyi | preparat kataloqu (doza/ha) | konfiqurasiya faizi |
| Kənara çıxma | həddi yoxdur, susur | amber + məcburi səbəb |

**Tənqidi qeyd:** Agromanager modeli aqronomik olaraq daha doğrudur — dozanı
sahəyə bağlayır, ona görə «neçə ha örtdüm» sualına cavab verə bilir.
`agri`-nin faiz modeli isə əməliyyatçı üçün sadədir, amma sahə örtüyünü heç
vaxt hesablaya bilmir. Əgər `agri`-də «bu çənlə neçə ha çilədim» sualı gündəmə
gəlsə, R-36-nı bu düstura keçirmək lazım gələcək. İndiyə kimi wiki-də belə
tələb yoxdur — ona görə **dəyişiklik təklif etmirəm, yalnız fərqi qeyd edirəm.**

---

## 7. A5 — Axının nəticəsi: tank qarışığı sənəddir

Ekran: `A5-01-tankmix-saved-MIX-2026-0001.png`, `A5-02-tankmix-details-mixing-sheet.png`

Saxladıqdan sonra **öz nömrəsi olan ayrıca sənəd** yaranır:

```
Prefiks                        MIX/2026/0001
Doldurulmuş litrlərin sayı     2000
Tankmix Status Adı             Məşğul
```

XÜLASƏ sətri: `Məşğul | MIX/2026/0001 | 2000 | AZ-N5-podratci | 27/08/2026 15:44:36 | Təfərrüatlar`

KULTİVASİYA sətrinin «Tank qarışıqları» sütunu `MIX/2026/0001` ilə doldu —
yəni **becərmə ↔ tank qarışığı əlaqəsi ikitərəflidir**.

### Tank qarışığının detal ekranı = qarışdırma vərəqi

`/Spraybook/Tankmix/Details/1`:

**RESURSLAR bloku:**

| Sifarişi doldurun | Ad | Giriş nömrəsi | Formul | Miqdar |
|---|---|---|---|---|
| (boş) | Affirm | **Naməlum** | (boş) | 100 |

- **«Sifarişi doldurun»** (Vulvolgorde) — preparatların çənə tökülmə **sırası**.
  Bu real aqronomik tələbdir (toz → maye → yağ), `agri`-də yoxdur.
- **«Giriş nömrəsi»** — preparatın **partiya/lot nömrəsi** (izlənilmə üçün).
  Bizim testdə «Naməlum», çünki anbar girişi yoxdur. Bu, `agri`-nin N8 lot
  modelinin preparat tərəfdəki qarşılığıdır.
- **«Formul»** — preparatın formulasiyası.

**KULTİVASİYA bloku:**
`Seriya nömrəsi | l | becərmə | Müxtəliflik | Sprey faktoru | Sürət (km/saat) | Qapaqların sayı | Qeydlər`
→ `1 | 2000 | 1.01 - AZ Alma 1 | Elstar | 100% | 6 | 8 | [Qeyd]`

Yəni bir çən bir neçə becərməyə bölünə bilər (`əlavə et` ilə sətir artırılır),
hər sətir öz litrini alır.

### Tank qarışığının status maşını

```
Məşğul  ──[Tamamlayın]──────────────────►  Tamamlandı
   └────[Qalıq mayeni qeyd edin + Saxla]──►  Tamamlandı
```

**«Qalıq mayeni qeyd edin»** (`RestvloeistofHoeveelheid`, litr) — çəndə qalan
mayeni qeyd edir. Ekran: `A5-03-residual-liquid-modal.png`.
50 l yazıb saxladıqdan sonra status **avtomatik «Tamamlandı»-ya keçdi**
(`A5-04-tankmix-completed-after-residual.png`), «Tamamlayın» düyməsi itdi.

Diqqət: qalıq maye **«Doldurulmuş litrlərin sayı»ndan çıxılmır** (2000 olaraq
qaldı) və preparat miqdarını (100) dəyişmədi. Yəni qalıq ayrıca uçot yazısıdır,
düzəliş deyil.

**`agri` üçün:** çəndə qalan maye anlayışı bizdə ümumiyyətlə yoxdur.
Real bağda bu var (yuyulma suyu, artıq qarışıq) və sertifikatlaşdırma bunu
soruşur. R-36-ya əlavə olaraq nəzərə alınmalı — amma bu ayrı qərar mövzusudur.

---

## 8. B7 — Planlıdan icraya keçid

URL: `/Spraybook/Behandeling/VoltooiGepland/2`
Ekran: `B7-01-voltooi-gepland-form.png`

Forma çox sadədir:

```
MÜALİCƏLƏR
  Müalicələrin sayı  = 1  (AantalBehandelingen, DISABLED)
  Tarix | Resurslar | Nəzarət
  27/08/2026 | Affirm | Hələ yoxlanılmayıb

SƏMƏRƏLİLİK
  Effektivlik *  (DoeltreffendHeid) — MƏCBURİ: Yaxşı / Orta / Pis

[Tamamlayın] [Ləğv et]
```

«Yaxşı» seçib Tamamlayın:

- Planlaşdırma siyahısı (`/Behandeling/Planned`) **boşaldı**
- İcra siyahısında (`/Behandeling/Executed`) **YENİ ID ilə** qeyd yarandı:
  planlı ID 2 → icra edilmiş **ID 3**. Yəni köçürmə deyil, yeni sənəd.
- Status: `Planlaşdırılıb` → **`İcra edildi`**

### İcra edilmiş müalicədə yeni görünən bloklar

Ekran: `B7-02-executed-treatment-details.png`

```
Effektivlik            Yaxşı              ← yeni
HAVA ŞƏRTLƏRİ (12:00)                     ← yeni, avtomatik
  Stansiya | Hava növü | Temperatur (°C) | Yağıntı (mm) |
  Külək istiqaməti | Küləyin sürəti (m/s)
  Tests (1429) | (boş — meteo stansiya konfiqurasiya olunmayıb)
```

Hava şəraiti müalicə anına görə avtomatik yazılır (12:00 kəsimi). Bu,
sertifikatlaşdırma tələbidir (külək sürəti drift üçün kritikdir).

### «Nəzarət» nə oldu — cavab: DƏYİŞMƏDİ

| Mərhələ | Nəzarət dəyəri |
|---|---|
| Planlaşdırılıb | «Hələ yoxlanılmayıb» |
| İcra edildi (dərhal sonra) | «Yoxlanılmayıb» |
| «Yoxlayın» icra edildikdən sonra | **«Yoxlanılmayıb» — dəyişmədi** |

Yəni **icraya keçid Nəzarəti avtomatik təsdiqləmir**. Nəzarət ayrıca,
əl ilə işə salınan uyğunluq yoxlamasıdır.

### «Müalicələri yoxlayın» = 7 qaydalı uyğunluq motoru

Ekran: `B7-03-controle-screen.png`

Modal: «Bütün müalicələr bu qaydalara uyğun olaraq yoxlanılır. Böyümə ili: 2026»

| # | Qayda (AZ) | Holland qarşılığı | Nə yoxlayır |
|---|---|---|---|
| 1 | Orta qəbul | Middel toelating | preparatın bu bitkidə icazəsi var? |
| 2 | Drift qaydaları | Driftregels | DRT % kifayətdir? |
| 3 | Doza | Dosering | doza icazəli həddi keçir? |
| 4 | Ərizələrin sayı | Aantal toepassingen | mövsümdə maksimum tətbiq sayı |
| 5 | Interval | Interval | iki tətbiq arası minimum gün |
| 6 | Sertifikatlaşdırma | Certificering | GlobalGAP və s. tələbləri |
| 7 | Təhlükəsizlik müddəti | Veiligheidstermijn | yığıma qədər gözləmə (PHI) |

Yoxlama icra edildi (`B7-04-controle-result.png`), amma Nəzarət statusu
dəyişmədi. **[Ehtimal]** Səbəb: tenant-da qayda bazası (icazə kataloqu,
sertifikat profili) konfiqurasiya olunmayıb, ona görə motorun yoxlayacaq
qaydası yoxdur. Bunu təsdiqləmək üçün tenant konfiqurasiyasına çıxış lazımdır —
bu çıxarışın hüdudundan kənardadır.

### Tank qarışığı ilə icra arasında əlaqə itir

İcra edilmiş müalicənin detal ekranında **tank qarışığına heç bir istinad
yoxdur**. `MIX/2026/0001` planlaşdırma kontekstində qaldı. Yəni:

```
Planlı müalicə ──► tank qarışıqları (görünür)
      │
      └──[icra]──► İcra edilmiş müalicə (tank qarışıqları GÖRÜNMÜR)
```

**Bu, ciddi izlənilmə boşluğudur.** Auditor «bu çiləmədə hansı partiya
preparat işlədilib» soruşsa, icra sənədindən cavab çıxmır.

`agri` üçün: R-42 (bağla/kilidlə) tətbiq olunanda əməliyyatın bütün alt
qeydləri (çən, partiya) **son sənəddə də görünməlidir**, yalnız planda yox.

### Ümumi su balansı yoxlanılmır

Planlaşdırma «Ümumi su miqdarı 584 130 l» deyirdi. Cəmi **bir** tank qarışığı
(2000 l) qeydə alındı — yəni planın 0.34%-i. Buna baxmayaraq:

- «Tamamlayın» heç bir xəbərdarlıq vermədi
- Müalicə problemsiz «İcra edildi» oldu
- Heç bir uyğunsuzluq hesabatı yaranmadı

Yəni **tank qeydiyyatları məlumat xarakterlidir, plana qarşı balanslaşdırılmır**.

---

## 9. C8 — Silinmə statusu: TAM SİLİNDİ

Silinmə ardıcıllığı və müşahidələr:

| Addım | Obyekt | Nəticə | Qeyd |
|---|---|---|---|
| 1 | İcra edilmiş müalicə (ID 3) | silindi | swal2 təsdiqi: «"Müalicə 27/08/2026" silmək istədiyinizə əminsinizmi» |
| 2 | Tank qarışığı `MIX/2026/0001` | silindi | **KASKAD YOXDUR** — müalicə silinəndən sonra da sağ qaldı, ayrıca silmək lazım gəldi |
| 3 | Maşın `AZ-N5-cileyici` | silindi | konfiqurasiya `AZ-N5-konfiq` maşınla birlikdə getdi |
| 4 | Podratçı `AZ-N5-podratci` | silindi | |

**Yekun yoxlama (fetch sweep, 2026-08-27):**

```
/Spraybook/Uitvoerder            → boş
/Spraybook/Machine               → boş
/Spraybook/Behandeling/Planned   → boş
/Spraybook/Behandeling/IndexTankmix → boş
/Spraybook/Behandeling/Executed  → yalnız 14/08/2026 (pre-existing, N4-dən)
```

**Silinməyən heç nə yoxdur.** Tenant N5-dən əvvəlki vəziyyətinə qaytarıldı.

### Kaskad-silmə tapıntısı (ayrıca vacibdir)

Müalicə silinəndə ona bağlı tank qarışığı **orfan qaldı** — `Tankmix/Details/1`
hələ də açılırdı və `MIX/2026/0001` başlığını göstərirdi, halbuki bağlı olduğu
müalicə artıq yox idi.

`agri` üçün: silmə əməliyyatlarında asılı qeydlərin taleyi açıq təyin
olunmalıdır (kaskad, yoxsa blok). Agromanager burda orfan buraxır — bu,
təqlid ediləsi davranış deyil.

---

## 10. N4 ilə ziddiyyət yoxlaması

| N4-də yazılan | N5-də müşahidə | Nəticə |
|---|---|---|
| `IndexTankmix` sütunları: Tarix/Status/Maşın/l-ha/Podratçı/Resurslar/Bitkilər/Fəaliyyətlər | eyni | **təsdiq** |
| Tank qeydiyyatları boş idi | səbəb: planlı müalicə yox idi | **izah olundu, ziddiyyət deyil** |
| `Vatinhoud` maşın səviyyəsində saxlanılır | təsdiq (2000 l) | **təsdiq** |
| `HaPerVatView` konfiqurasiyada hesablanır | təsdiq (2000÷500=4) | **təsdiq** |
| Doza sahəsi planlı müalicədə avto-dolur | təsdiq (25 → 29 206.5) | **təsdiq** |

**N4 ilə ziddiyyət tapılmadı.** N4-ün «boş siyahı» müşahidəsi səhv deyildi —
sadəcə natamam idi, çünki qabaqcadan planlı müalicə tələb olunurdu.

---

## 11. `agri` üçün konkret nəticələr

Aşağıdakılar **müşahidədir, hazır qərar deyil** — hər biri ayrıca müzakirə
tələb edir.

1. **Çən düsturu fərqi (R-36).** Agromanager litrdən sahəyə, sahədən dozaya
   gedir; `agri` faizdən gedir. `agri` modeli sadədir, amma «neçə ha örtdüm»
   sualına cavab verə bilmir. Wiki-də hələ belə tələb yoxdur.

2. **Çən tutumu həddi.** Agromanager tutumu keçəndə susur. `agri`-nin
   amber + məcburi səbəb yanaşması **daha yaxşıdır** — dəyişməyə ehtiyac yoxdur.

3. **Qalıq maye (`Restvloeistof`).** `agri`-də ümumiyyətlə yoxdur. Real bağda
   mövcud olan hadisədir. Nəzərdən keçirilməli.

4. **Doldurma sırası (`Vulvolgorde`).** Preparatların çənə tökülmə sırası —
   `agri`-də yoxdur. Çoxpreparatlı qarışıqda praktik dəyəri var.

5. **Preparat partiya nömrəsi («Giriş nömrəsi»).** N8 lot modelinin girişlər
   (input) tərəfdəki qarşılığı. Hazırda `agri` yalnız çıxış lotlarını izləyir.

6. **İzlənilmə boşluğu.** Planlıdan icraya keçəndə tank qarışığı əlaqəsi itir.
   `agri`-də R-42 kilidləmə tətbiq olunanda bunun əksini etmək lazımdır.

7. **Boş referens siyahısı kilidi.** Məcburi `select` boş kataloqa bağlı
   olanda forma səssiz kilidlənir (ExecutorID hadisəsi). `agri`-nin K1
   validatoru belə halda aydın mesaj verməlidir.

8. **7 qaydalı uyğunluq motoru.** Agromanager-in Nəzarət sistemi
   (icazə/drift/doza/say/interval/sertifikat/PHI) `agri`-nin R-36 amber
   məntiqindən qat-qat genişdir. Azərbaycan kontekstində 3, 5, 7 nömrəli
   qaydalar (doza, interval, təhlükəsizlik müddəti) real dəyər daşıyır.

---

## 12. Ekran indeksi

| Fayl | Nə göstərir |
|---|---|
| `B6-01-machine-configuration-form.png` | Maşın konfiqurasiyası, bütün sahələr |
| `B6-02-config-hapervat-computed.png` | `HaPerVatView` = 4 hesablanması |
| `A2-01-planned-treatment-derived-values.png` | Törəmə dəyərlər zənciri |
| `A2-02-planned-treatment-saved-details.png` | Saxlanmış planlı müalicə |
| `A3-01-indextankmix-list.png` | «Planlaşdırmanı Seçin» siyahısı |
| `A4-01-tankmix-overview-empty.png` | Tank qeydiyyatları, hələ boş |
| `A4-02-tankmix-createv2-empty.png` | Yeni tank qarışığı forması |
| `A4-03-tankmix-fill-2000-derives-100.png` | **2000 l → 100 preparat sübutu** |
| `A5-01-tankmix-saved-MIX-2026-0001.png` | Saxlanmış tank qarışığı, XÜLASƏ sətri |
| `A5-02-tankmix-details-mixing-sheet.png` | Qarışdırma vərəqi (sıra, partiya, formul) |
| `A5-03-residual-liquid-modal.png` | Qalıq maye dialoqu |
| `A5-04-tankmix-completed-after-residual.png` | Status → Tamamlandı |
| `B7-01-voltooi-gepland-form.png` | Planlıdan icraya keçid forması |
| `B7-02-executed-treatment-details.png` | İcra edilmiş müalicə + hava şəraiti |
| `B7-03-controle-screen.png` | 7 qaydalı Nəzarət modalı |
| `B7-04-controle-result.png` | Yoxlamadan sonrakı vəziyyət |
