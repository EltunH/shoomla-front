---
type: hesabat
updated: 2026-08-27
tags: [agromanager, çıxarış, fertiqasiya, suvarma, dərmanlama]
---
# Agromanager çıxarış №3 — Suvarma + Fertiqasiya · nəticələr · 2026-08-27

> Mənbə: `https://tests.agromanager.eu` · pack **tests (1429)** · v8.0 AGRO-1429 · sessiya canlı idi.
> Ekranlar: `agromanager-screens-fert/`. №1 (lot/ixrac) və №2 (yanacaq) təkrarlanmır.
> Metod: naviqasiya ağacları + form sahələri (name/type/default) + xam-HTML açar söz taraması (fetch + DOMParser; CSS yalançı-müsbətləri təmizlənib).

---

# YEKUN — üç cümlə

**1. Fertiqasiya onlarda VAR — və məhz bizim seçdiyimiz kimi, AYRICA NÖV kimi.** `Fertigatie` dərmanlama tipidir (`BehandelingTypeID=5`), altı tipdən biri. Bu, 27.08 tur-6 qərarımızın **birbaşa sənaye təsdiqidir**.

**2. Su norması VAR — amma gözlədiyimiz yerdə deyil.** `WaterPerArea` («Su /ha») sahəsi **maşın sətrinə** bağlıdır, tətbiqin özünə yox. «Maşınsız müalicə» quşu **default işarəlidir** — yəni default halda su ümumiyyətlə yazılmır.

**3. Suvarma HADİSƏ kimi YOXDUR.** Nə iş növü, nə qeyd, nə su həcmi, nə sayğac. Suvarma yalnız becərmənin **statik Bəli/Xeyr atributudur**. Su uçotu → **fərqləndirici siyahımıza girir** (yanacaq kimi).

---

# A. SUVARMA

## A1 — Suvarma iş növü varmı? → **HADİSƏ KİMİ YOXDUR** (yalnız atribut)

Taranan açar sözlər: `beregening · irrigatie · bevloeiing · fertigatie · fertigation · irrigation · watergift · druppel · waterbron · waterput · watermeter · vergunning · suvarma · damcı`.

| Yer | Nəticə |
|---|---|
| `/TimeRegistration/Activiteit` (əmək fəaliyyət kataloqu) | **uyğunluq yoxdur** |
| `/Spraybook/TeeltGroepering` (müalicə vahidləri) | uyğunluq yoxdur |
| `/Spraybook/Locatie` (məkanlar) | uyğunluq yoxdur |
| `/Spraybook/Instellingen` · `/Harvest/Instellingen` · `/MyCompany/Instellingen` | uyğunluq yoxdur |
| `/Spraybook/Behandeling/Executed` · `/Planned` | **`Fertigatie` TAPILDI** (tip siyahısında) |

**Suvarmanın mövcud olduğu YEGANƏ iki yer — hər ikisi ATRİBUTdur, hadisə deyil:**

**(a) Becərmə (Teelt) qeydində — statik Bəli/Xeyr:**
- `Irrigatie aanwezig?` — irriqasiya mövcuddurmu (damcı)
- `Beregening aanwezig?` — yağış-suvarma mövcuddurmu (spring)
- `Waterweg aanwezig?` — su yolu var (çiləmə drift bufer zonası üçün)
- yanında: `Windscherm aanwezig?` · `Hagelnetten aanwezig?` · `Type waterweg`

> Diqqət: AZ tərcüməsi ilk ikisini **eyni cümləyə** çevirir — «Suvarma mümkündürmü? *» iki dəfə görünür. Holland mənbədə fərqlidir (damcı vs yağış).

**(b) Süjet (Perceel) qeydində — `HasWaterExtractionArea`** (Waterwinningsgebied — su-mühafizə zonası). Bu, **qanunvericilik bayrağıdır** (belə zonada dərman məhdudiyyəti var), su uçotu deyil.

**Nəticə:** iş növü kataloqunda «Suvarma» YOXDUR. İstifadəçi TimeRegistration-da «Suvarma» adlı **fəaliyyət** yarada bilər (ad + kateqoriya sərbəstdir) — amma o, **yalnız saat yazır**: su həcmi, zona, müddət, sayğac sahəsi yoxdur.

> Ekran: `A1-01-teelt-irrigation-yesno-attributes.png` · `A1-02-treatment-types-with-fertigatie.png`

## A2 — Suvarma qeydi yaratmaq → **MÜMKÜN DEYİL**

Suvarma üçün sənəd tipi olmadığından `AZ-FERT-1` qeydi yaradıla bilmədi. Yaxın iki yol və niyə əvəz etmir:

| Yol | Nə yazır | Nə yazmır |
|---|---|---|
| TimeRegistration → «Suvarma» fəaliyyəti | işçi · saat · bitki/lot | **su həcmi · zona · müddət · sayğac** |
| Spraybook → `Fertigatie` müalicəsi | preparat · doza/ha · sahə · (maşın varsa) Su/ha | **təmiz suvarma** (preparatsız qeyd məntiqsiz olur) |

**Təmiz suvarma günü (dərmansız) heç bir yerdə qeyd oluna bilmir.** Bizdə bu, adi «Suvarma» iş növüdür.

## A3 — Su mənbəyi / sayğac / su-icazəsi → **YOXDUR**

`MyCompany` naviqasiyası: İstifadəçilər · Proqramlar (skanerlər) · Şirkətlər · Əlaqələr · Sənədlər · Paylaşmaq · Konfiqurasiya. **Su ilə bağlı bənd yoxdur.**

Taranan `waterbron · waterput · watermeter · vergunning` → **9 tənzimləmə səhifəsində sıfır uyğunluq**.

**Mövcud yeganə su-obyekti:** `HasWaterExtractionArea` (süjet atributu, Bəli/Xeyr).

**Bizimlə müqayisə:** bizdə **Göllər reyestri** var (`userGoller`: ad · mənbə · suvardığı kvartallar · status · qeyd) və kvartalın `waterSrc` sahəsi ona istinad edir. **Onlarda qarşılığı yoxdur.**

---

# B. DƏRMANLAMA (Spraybook) — su tərəfi

## B4 — Su norması sahəsi → **VAR: `WaterPerArea` («Su /ha»)**

**Yeri:** müalicə formasının **İCRA (Uitvoering)** bloku, **hər maşın sətrində**.

| Sahə (name) | Tip | Default | Etiket |
|---|---|---|---|
| `Execution.SelectedMachines[i].MachineID` | select | boş | Maşın (çiləyici reyestrindən) |
| `Execution.SelectedMachines[i].MachineConfigurationID` | select | boş | Konfiqurasiya |
| `Execution.SelectedMachines[i].ExecutorID` | select | boş | Podratçı (+ «Yeni podratçı») |
| **`Execution.SelectedMachines[i].WaterPerArea`** | **number** | **0** | **Su /ha** |
| `BehandelingZonderMachine` | checkbox | **işarəli** | «Müalicə maşın(lar) olmadan aparılır» |

**Kritik davranış:** `section-execution` bloku default `display:none`, `BehandelingZonderMachine` default **checked**. Yəni **standart halda maşın da, su da yazılmır** — istifadəçi quşu açıb maşın sətri əlavə etməlidir.

**Vahid:** etiket «Su /ha», vahid yazılmır (kontekstdən L/ha). Siyahı sütunu da «Su /ha». **Cəmi litr sahəsi yoxdur** (sahə ha × L/ha ilə törəyir).

> Ekran: `B4-01-fertigatie-form-water-per-ha.png`

### Bizim `solL` ilə tutuşdurma (R-36 doza bloku)

| | Agromanager | Bizim (agri) |
|---|---|---|
| Sahə | `WaterPerArea` — **L/ha** | `solL` — **cəmi işçi məhlul (L)** |
| Bağlıdır | maşın sətrinə | iş qeydinə |
| Məqsəd | çiləyici kalibrləməsi | **/100L doza çevrilməsi** |
| Məcburi | xeyr (default 0, blok yox) | xeyr — yazılmasa /100L yoxlaması aparılmır |
| Cəmi litr | yoxdur (törəmə) | var (birbaşa) |

**Qiymətləndirmə [Subyektiv]:** onların **L/ha** forması kalibrləmə üçün təbiidir (çiləyici tənzimləməsi ha-başına verilir); bizim **cəmi L** forması doza-yoxlaması üçün daha düzgündür (qatılıq = sərf ÷ su × 100 birbaşa çıxır). **Ad dəyişikliyi tövsiyə etmirəm.** Amma **«L/ha» ikinci göstərici kimi** (törəmə: `solL ÷ sahə`) doza blokunda göstərilə bilər — aqronom dilində daha tanışdır. Kiçik namizəd, MVP-dənkənar.

## B5 — Tətbiq üsulu seçimi → **VAR, amma AYRI SAHƏ KİMİ YOX — TİP KİMİ**

Müalicə tipləri (`data-behandelingtypeid`, **sabit 6 ədəd**):

| ID | Holland | AZ tərcümə | Mənası |
|---|---|---|---|
| 1 | Gewas | Bitki | bitki mühafizəsi |
| 9 | Natuurlijke Bestrijders | Təbii Yırtıcılar | bio-mübarizə |
| 2 | Onkruid | alaq otları | herbisid |
| 3 | Bemesting | Gübrələmə | gübrələmə |
| **5** | **Fertigatie** | **Gübrələmə** (!) | **fertiqasiya** |
| 4 | Divers | Müxtəlif | digər |

> Diqqət: AZ tərcüməsi `Bemesting` və `Fertigatie`-ni eyni sözə çevirir — ekranda iki eyni «Gübrələmə» tabı görünür. Ayırd etmək üçün `data-testid` lazımdır.

**Forma tipə görə DƏYİŞMİR.** Altı tipin hamısının create səhifəsi çəkilib müqayisə edilib — sahə dəsti **birəbir eynidir**:
`StartDate · StartTime · StopDate · StopTime · Surface.SelectedTreatmentSurfaceDisplay · Surface.SelectedTreatmentSurfaceType · Surface.SurfaceArea · productDosageSelection · BehandelingZonderMachine · Details.PhenologyID · Details.Remarks · Details.SelectedInterventions · Details.SelectedEfficiency · UitvoerderName`

Yəni **tip yalnız təsnifat və hesabat kəsimidir**, forma davranışını dəyişmir.

**Tip kataloqu istifadəçiyə AÇIQ DEYİL.** Spraybook konfiqurasiyasında (Müalicə vahidləri · Bitkilər · Torpaq növləri · qurumlar · Məkanlar · Resurslar · Podratçılar · Çeşidlər) **müalicə tipi kataloqu yoxdur** — altı tip kodda sabitdir.

## B6 — Dərmanlama ↔ suvarma bağlantısı → **YOXDUR (bağlanacaq obyekt yoxdur)**

Suvarma sənədi mövcud olmadığından bağlantı sualı düşmür. `Fertigatie` tipi **elə bu boşluğu bağlayan həllidir**: su ilə gedən gübrə/preparat bir müalicə qeydində yazılır, su miqdarı isə (maşın sətri açılıbsa) `WaterPerArea`-da.

Müalicə qeydinin bölmələri (fertiqasiya daxil): ÜMUMİ (başlama/bitmə tarix+saat) · SƏTH (bitki/süjet/çeşid + **səth növü** 8 variant + müalicə səthi ha) · RESURSLAR (ad · doza/ha · orta · cəm · hədəf) · İCRA (maşın · konfiqurasiya · podratçı · **Su/ha**) · TƏFƏRRÜATLAR (fenoloji mərhələ* · hava · şərh · səbəb · effektivlik).

**Xatırlatma (№2 çıxarışından):** müalicə qeydində **xərc/pul YOXDUR** — maliyyə qatı ayrıca hesabatlardadır.

---

# C. NƏTİCƏ MÜQAYİSƏSİ — bizim dizayn üçün

## C1. Fertiqasiya qərarımız TƏSDİQLƏNDİ

Bizim 27.08 tur-6 qərarı: **«Fertiqasiya (suvarma+dərman)» ayrıca iş növü** (bir qeyd, iki fakt); «tətbiq üsulu» sahəsi ideyası rədd edildi.

Agromanager **eyni memarlığı** seçib: fertiqasiya ayrıca **tip**dir (ID 5), forma isə dəyişmir. Yəni «üsul = növ» yanaşması sənaye praktikasıdır.

**Fərq (bizim xeyrimizə):** onların tip siyahısı **sabit 6**, istifadəçi əlavə edə bilmir. Bizdə `Reyestr → Əməliyyatlar` istifadəçiyə açıqdır (T1' mexanizmi) — sahib öz növünü yarada bilir.

## C2. Suvarma → FƏRQLƏNDİRİCİ SİYAHIYA GİRİR

Yanacaq (N3) ilə eyni sinifdə: **rəqibdə hadisə-səviyyəli suvarma uçotu yoxdur.**

| Anlayış | Agromanager | Bizim |
|---|---|---|
| Suvarma hadisəsi (tarix, kvartal, müddət) | **yox** | «Suvarma» iş növü (mövcud) |
| Su həcmi (m³/L) | **yox** | yox (namizəd — aşağıda) |
| Su mənbəyi reyestri | **yox** | **Göllər** (`userGoller`) + kvartal `waterSrc` |
| Suvarma infrastrukturu | Bəli/Xeyr atributu | suvarma növü (damla/çən/kanal) |
| Su sayğacı / icazə | **yox** | yox |

**Səbəb fərqi [Ehtimal]:** Belçika/Niderlandda su bol və ucuzdur, problem **çirklənmə**dir — ona görə onların bütün su-sahələri qanunvericiliyə xidmət edir (mühafizə zonası, su yolu bufer). Bizim sahibdə su **məhdud resursdur** və göl idarəçiliyi real problemdir. Modeli kopyalamaq səhv olardı.

## C3. Konkret namizədlər (MVP-dənkənar, Backlog üçün)

1. **`solL` yanında törəmə «L/ha» göstəricisi** — doza blokunda aqronom dilinə yaxınlaşdırır. Yeni sahə yox, mövcud rəqəmin ikinci formada göstərilməsi.
2. **Fertiqasiya qeydində `solL` = suvarma suyu həcmi** — log 27.08·12-də artıq qeyd olunub; onların modeli bunu təsdiqləyir (su miqdarı tətbiq qeydinin bir hissəsidir, ayrıca sənəd deyil).
3. **Göllər bölməsi genişlənəndə** (Backlog 6b) su-mühafizə zonası bayrağına baxmaq dəyər — onlarda süjet atributudur, bizdə kvartal atributu ola bilər. **Sahib məlumatı gələnə qədər toxunulmur.**

## C4. Kopyalanmamalı

- **Su/ha-nın maşın sətrinə bağlanması** — bizim briqadir maşın seçmədən də dərman vurur; suyu maşına bağlasaq, maşınsız işdə su itir. Bizim `solL`-in iş qeydinə bağlı olması **düzgündür**.
- **«Maşınsız müalicə» default-işarəli** — nəticədə su default olaraq yazılmır. Bizdə doza yoxlaması üçün su lazımdır; default gizlətmək zərərlidir.
- **Sabit tip siyahısı** — istifadəçi genişlənməsini bağlayır.

---

# TAPILMAYANLARIN SİYAHISI (sükut «baxılmadı» sayılmasın)

| Axtarılan | Nəticə |
|---|---|
| Suvarma iş növü / sənəd tipi | **YOXDUR** |
| Su həcmi (m³ və ya cəmi L) sahəsi | **YOXDUR** (yalnız L/ha) |
| Suvarma müddəti (saat/dəq) | **YOXDUR** |
| Suvarma zonası / sektor | **YOXDUR** |
| Su sayğacı göstərişi | **YOXDUR** |
| Su quyusu / mənbə reyestri | **YOXDUR** |
| Su istifadə icazəsi (vergunning) | **YOXDUR** |
| Damcı sistemi konfiqurasiyası | **YOXDUR** (yalnız «var/yox» atributu) |
| Suvarma ↔ dərmanlama bağlantısı | **mövzusuzdur** (suvarma sənədi yoxdur) |
| Müalicə tipi kataloqu (istifadəçi CRUD) | **YOXDUR** (6 tip kodda sabit) |

---

# İCRA QEYDLƏRİ

- **Yeni test qeydi YARADILMADI.** `AZ-FERT-1` yaradıla bilmədi — suvarma sənəd tipi olmadığı üçün (A2). Fertiqasiya müalicəsi forması **açıldı və sahə-sahə oxundu**, amma saxlanmadı (tenant təmiz qalsın). Əvvəlki çıxarışlardan qalan qeydlərə toxunulmadı.
- **Metod qeydi:** İCRA bloku default `display:none` olduğu üçün sahələr JS ilə görünən hala gətirilib oxunub (`section-execution` + `machineContainer` + `BehandelingZonderMachine`). Bu, **oxu əməliyyatıdır** — heç nə yazılmayıb.
- **Tərcümə tələsi (vacib):** AZ interfeysi `Bemesting` və `Fertigatie`-ni eyni sözə («Gübrələmə»), `Irrigatie` və `Beregening`-i eyni cümləyə («Suvarma mümkündürmü?») çevirir. Ayırd etmək üçün `data-testid` və `name` atributlarına söykənilib.

Ekranlar: `agromanager-screens-fert/` (3 fayl)


