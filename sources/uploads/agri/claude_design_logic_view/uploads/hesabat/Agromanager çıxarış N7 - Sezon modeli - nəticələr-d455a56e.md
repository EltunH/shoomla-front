---
type: hesabat
updated: 2026-09-22
tags: [agromanager, çıxarış, sezon, maya, araşdırma, web]
---
# Sezon modeli — araşdırma hesabatı (Agromanager canlı + web) · 2026-09-22

> **Mənbə A — Agromanager:** `https://tests.agromanager.eu`, pack `tests (1429)`, v8.0 AGRO-1429, Playwright ilə canlı sessiya. Ekranlar: `agromanager-screens-n7/` (51 PNG + 2 XLSX + 1 PDF sübut faylı).
> **Özünüyoxlama raundu (22.09, ikinci keçid):** ilk versiyada 5 boşluq tapıldı və bağlandı. `N7-GAP-*` adlı ekranlar həmin raunddandır. **Q10-dakı bir iddia düzəldildi** — bax Sual 10 və sonda «Yoxlama auditi». Web tərəfində ikinci raund aparıldı (FarmERP, Trimble, AgriWebb, Cornell, Penn State, IAS 2, Granular, Agrivi, BC tətbiqləri). Nəticədə Q2, Q3, Q5, Q8 və Q9-a «İkinci raund» bəndləri əlavə olundu, «Fikrimi dəyişdirən tapıntılar»-a №8 və №9 yazıldı.
> **Mənbə B — web:** 2 raund, **106 açılmış URL** (tam siyahı sonda). Açıla bilməyən səhifələr ayrıca qeyd olunub, sübut kimi işlədilməyib.
> **Qaydalar:** hər tapıntıda ekran adı / URL var. «Onlarda belədir, mənbə budur» — «belə olmalıdır» yox. `[Əminəm]` yalnız canlı görülənə və ya mənbədə hərfi yazılana qoyulub.
> **Test datası:** `AZ-N7-` prefiksi. Yaradıldı: 1 keçmiş tarixli müalicə, 1 qaralama faktura, 3 hesabat faylı. Hamısı silindi — soft-delete qalığı §Təmizlik-də.
> **Tərcümə qeydi:** Agromanager UI-si maşın tərcüməsidir və tez-tez səhvdir. Sahə adları HTML `name` atributundan və holland orijinalından verilir.

---

## Əsas nəticə (bir abzasda)

**Agromanager-də sezon anlayışı ümumiyyətlə yoxdur.** Nə təsərrüfat, nə becərmə, nə sort səviyyəsində sezon və ya məhsul ili obyekti var. Onun yerinə üç şey var: (1) hər modulda istifadəçinin seçdiyi **tarix aralığı filtri** (default təqvim ili, cookie-də saxlanır); (2) becərmənin **ömrü** (əkin tarixi → «Bu gün», istəyə görə son tarix); (3) mühasibatın **Exact Online-a ötürülməsi** (baş kitab və dövr kilidi orada). Agromanager kq başına maya hesablamır — onun maliyyə hesabatı yalnız preparat xərcini becərmə və hektar üzrə göstərir. Deməli sezon dizaynı üçün Agromanager nümunə deyil, **əks nümunədir**. Web mənbələri isə aydın istiqamət verir: sezon **məhsula** bağlanır (təsərrüfata yox, sorta yox), kilid və sezon **iki ayrı oxdur**, ortaq xərc **çəki payı ilə bölünmür**.

---

## Sual 1 — Sezon hansı səviyyədə saxlanır?

**Agromanager:** Sezon obyekti **yoxdur** — yoxluq canlı təsdiqləndi.
- Becərmənin (`Teelt`) redaktə formasında tarix sahəsi yalnız `PlantDate` («Əkin Tarixi *»)-dir. Son tarix, il, sezon, kampaniya sahəsi yoxdur. **[Əminəm]**
- Becərmə detal başlığı: «KULTİVASİYA TARİXİ: 01/01/2020 - Bu gün». Bu, bizim modeldəki kimi açıq sonlu ömürdür. **[Əminəm]**
- Tam ayarlar siyahısında (164 sətir, `/MyCompany/Instellingen`) `oogstjaar`, `teeltjaar`, `campagne`, `seizoen`, `boekjaar` yoxdur. **[Əminəm]**
- İl yalnız iki yerdə görünür:
  - **Sənəd nömrəsinin prefiksində** («Levering: jaarnummer (leeg = huidig jaartal)» = boş → `INV/2026/0001`, `MIX/2026/0001`, `SOL/2026/0001`).
  - **Hesabat və siyahıların default dövründə.** Modul səviyyəsində dövr filtri var (`#btnPackPeriodFilter`, cookie `PeriodeFilterPreset_spraybook`). Seçimləri: «2023 · 2024 · 2025 · 2026 · 2027 · Bu gün · Son 30 gün · Bu ay · Bu rübdə» + sərbəst `fromDateFilter` / `toDateFilter`. **[Əminəm]**
- Xərc obyekti **becərmədir** (`Teelt` = parsel × sort). Maliyyə hesabatı hər becərmə üçün ayrıca Excel vərəqi yaradır («BECƏRMƏ - AZ ALMA 1»). **[Əminəm]**
- Bir təsərrüfatda paralel iki məhsul ili ola bilərmi? Mövzusuzdur — il obyekti yoxdur. Alma və şaftalı üçün fərqli pəncərəni istifadəçi yalnız **filtrdə əl ilə** qura bilər; sistem bunu yadda saxlamır.
- **Dövlət tələbi, yoxsa uçot məntiqi?** UI-da subsidiya və deklarasiya təqviminə heç bir bağ tapılmadı. İl anlayışının hüquqi və ya fiskal mənası yalnız iki yerdə var:
  - preparat yoxlama modalındakı `SelectedYear` («Böyümə ili») — «bir ildə maksimum tətbiq sayı» qaydası üçün (№4 çıxarışı);
  - **«Teelt: Fiscaal Rapport»** (`/Spraybook/Report/IndexFiscalCultivationReport`) — sistemdə yeganə hesabat ki, parametri **tarix aralığı deyil, `Year`-dır** (default 2026). Canlı yaradıldı. Məzmunu: «Müqayisə tarixi 31/12/2026», məhsul üzrə becərmə, əkin tarixi, sahə və **«Böyümə ili» = 7** (2020-də əkilmiş bağın yaşı). Xərc yoxdur. Bu, vergi və amortizasiya üçün bağın il sonu yaşını və sahəsini göstərən **fiskal** hesabatdır, xərc sezonu deyil. **[Əminəm]**
  - Nəticə: Agromanager-də «il» ya **fiskal təqvim ilidir** (31/12 kəsimi), ya **hüquqi tətbiq ilidir**. Heç biri məhsul/xərc sezonu deyil.

Ekran: `Spraybook → becərmə → Ümumi baxış` (`/Spraybook/Teelt/IndexV2`) · `Teelt/Details/2` · `Teelt/Edit/2` · üst panel dövr düyməsi
Sahə adları: `PlantDate` → Əkin tarixi · `PeriodeFilterPreset_{pack}` → dövr filtri preseti · `fromDateFilter`/`toDateFilter`
Status: **TAPILDI** (yoxluq təsdiqləndi)
Ekranlar: `N7-Q1-01-teelt-overview.png`, `N7-Q1-02-teelt-details.png`, `N7-Q1-03-teelt-edit-form.png`, `N7-Q7-02-pack-period-filter.png`, `N7-GAP-Q5-fiscal.png`; sübut: `N7-GAP-Q1-fiscal-report-2026.pdf`

**Web:**
- SAP Intelligent Agriculture-da «Season» ayrıca master-data obyektidir: Ad, **Crop (istəyə bağlı)**, Start Date, End Date, alt-sezon iyerarxiyası (10 səviyyə). «Crop Zone» = sezon + məhsul + sort + təsərrüfat + sahə. Kokpitdə yalnız «open seasons»-dakı aktiv zonalar görünür. İstifadədə olan sezonun məhsulu dəyişdirilə bilməz. (https://help.sap.com/doc/af8091a86fba483990e77ca3c7472228/SHIP/en-US/dddd8ddce4364f02902f26f17550440b.pdf, §1.1.3, 5.5.1–5.5.2)
- Traction Ag (Conservis və Granular indi ona məxsusdur): «Crop Zones» məhsulu **müəyyən il üçün sahəyə** bağlayır. Xərc bölməzdən əvvəl bu qurulmalıdır. Crop year = sahə × məhsul üzərində il etiketidir, başlanğıc–son tarixi yoxdur. (https://success.tractionag.com/knowledge/how-do-i-set-up-crop-year-zone-management-in-traction)
- Farmbrite: sezon başlanğıcı **hesab səviyyəsində** bir tarixdir, son tarixi yoxdur, «başlanğıcdan sonra 364 gün cari sayılır». Çoxillik bitkilər üçün istisna yazmalı olublar: «tamamlandı işarələnənə qədər cari qalır». (https://help.farmbrite.com/help/season-start)
- Tənzimləyicilər məhsul ilini **məhsul üzrə** təyin edir. ABŞ sığortasında alma sığortası 5 noyabrda bitir (https://www.law.cornell.edu/cfr/text/7/457.158), şaftalı sığortası 30 sentyabrda (https://www.law.cornell.edu/cfr/text/7/457.153).
- UC Davis xərc tədqiqatları ili məhsul üzrə kəsir: şaftalı DEC→NOV (https://coststudyfiles.ucdavis.edu/uploads/cs_public/90/2f/902faeaa-5024-413d-92dd-927002909580/peachesvs09.pdf), alma DEC→OCT (https://coststudyfiles.ucdavis.edu/uploads/pub/2023/11/13/2023organicapplesccfullfinal-nov23.pdf).
- Azərbaycanda subsidiya təqvimi (2019 qaydaları): bəyannamə hər il 1 iyuna qədər, təhvil sənədləri 15 dekabra qədər (https://president.az/az/articles/view/33663). 2026 üçün yoxlanmayıb.

SƏBƏB: Məhsul dövrü maliyyə ilinə sığmır. Traction: «crop year accounting and calendar year bookkeeping are two very different things» (https://tractionag.com/). Tənzimləyiciyə məhsul üzrə dövr sığorta və bazar üçün lazımdır. Xərc sezonu isə idarəetmə uçotu anlayışıdır — heç bir mənbə onu subsidiya təqviminə bağlamır.

**Tövsiyə:** Sezon açarı `(bağ, məhsul)`. Sezon **kvartala** bağlanmır, amma xərc vahidi «sezon × kvartal» kəsişməsidir — bu, SAP-ın Crop Zone-u, Traction-ın field × crop-u və Agromanager-in Teelt-idir. agri-də bu hazırda da belədir (xərc kvartala düşür, sonra sorta bölünür), ona görə ayrıca kvartal-sezon tarixi lazım deyil. Azərbaycanda xarici təqvim məcburiyyəti yoxdur — sezon tamamilə uçot məntiqidir.
**Əminlik:** yüksək

---

## Sual 2 — Sezon SONU necə qoyulur?

**Agromanager:** Sezonu bağlayan düymə, status və ya tarix cütü **yoxdur**.
- Açar söz süpürməsi (`afsluit`, `afgesloten`, `vergrendel`, `heropen`, `archief`, `jaarafsluiting`, `definitief`) 12 əsas səhifədə **sıfır** nəticə verdi. **[Əminəm]**
- Bağlama yalnız iki yerdə var:
  - **Sənəd səviyyəsində:** «Opslaan en voltooien». Swal dialoqu: «Voltooien? Bent u zeker dat u … wilt voltooien?». Çatdırılma qaiməsi, çeşidləmə lotu və müalicədə işləyir. **[Əminəm]**
  - **Becərmənin ömrünün sonunda:** «Silmək üçün» düyməsi açılan menyudur və iki seçim verir (canlı açıldı, **ləğv edildi**, becərmə dəyişmədi):
    - **«Mövcud deyil»** (`#specialDeleteOnbestaand`, NL *Onbestaand* — heç olmamış) → `setEndDate=False` → «De teelt wordt volledig verwijderd» (tam silinir).
    - **«Kökündən qoparılmış»** (`#deleteTeeltGerooid`, NL *Gerooid* — bağ kəsilib) → dialoq açılır: *«Kökündən qoparıldı? … Bu tarixdən sonrakı bütün müalicələr artıq bu məhsulu ehtiva edə bilməz. Bu məhsula əsasən dərhal yeni bir məhsul yaratmaq istərdinizmi?»* Sahələr: `swal2-rooidate` (kəsilmə tarixi, GG/AA/İİİİ) + `swal2-new-teelt-checkbox` (**default işarəli**: «dərhal yeni becərmə yarat»). Düymələr: Ləğv et / Sonrakı. **[Əminəm]**
  - «Sonrakı» → `Teelt/Delete/2?date=…&setEndDate=True` (son tarix qoyulur, tarixçə qalır) və istəyə görə `FollowUpCultivationV2` (həmin sahədə tarixdən başlayan **davamçı becərmə**). Bu hissə JS mənbəyindən oxundu — icra edilmədi, çünki tenant-ın yeganə becərməsini (sahibin əllə çəkdiyi 1168 ha poliqonu) dəyişərdi.
- Deməli Agromanager-də «bağla → sonrakı qeyd bloklanır» mexanizmi yalnız **becərmənin ömrü** üçündür — köhnə bağın kəsilməsi və ya yenidən əkilməsi. İllik sezon üçün belə mexanizm yoxdur.

Ekran: `Teelt/Details/2 → Silmək üçün ▾ → Kökündən qoparılmış` · `Invoicing/Leveringsbon/Details/2` (Voltooien)
Sahə adları: `Gerooid` → kökündən qoparılıb (son tarix) · `Onbestaand` → mövcud deyil (tam sil) · `swal2-rooidate` → kəsilmə tarixi · `FollowUpCultivationV2` → davamçı becərmə · `Voltooien` → tamamla
Status: **TAPILDI** (sezon bağlama yoxdur; becərmənin ömür sonu var)
Ekranlar: `N7-GAP-Q2-teelt-delete-menu.png`, `N7-GAP-Q2-teelt-grubbed-end-date-dialog.png`, `N7-Q10-delivery-note-1.png`

**Web:**
- **Əvvəlcədən tarix cütü:** SAP sezonu «by providing dates» (Start/End) yaradır; tarix sonradan xəbərdarlıqla dəyişdirilə bilir. (SAP PDF)
- **Avtomatik pəncərə + əl ilə tamamlama:** Farmbrite sezonu 364 gündən sonra avtomatik bitirir; tək əkin «Mark Complete» ilə bitir. Yığım anında avtomatik bitmə yoxdur. (https://help.farmbrite.com/help/completing-plantings)
- **Əl ilə bağlama + ilkin şərtlər + yenidən açma** (analoji ERP mexanizmi): Business Central-da inventar dövrü yalnız istifadəçi əməliyyatı ilə bağlanır və yalnız bütün xərclər düzəldilibsə («Adjust Cost»). Yenidən açmaq mümkündür, lakin «reopening a period also reopens all inventory periods with ending dates later». (https://learn.microsoft.com/en-us/dynamics365/business-central/finance-how-to-work-with-inventory-periods)
- **Yığım iqtisadi son deyil:**
  - UC Davis alma tədqiqatı yığımdan sonrakı işləri (yığılmamış meyvənin götürülməsi, qışlayan xəstəliklərə qarşı işlər) **həmin ilin** xərcinə yazır, halbuki bu işlər növbəti sezon üçün görülür. (UC Davis alma URL-i)
  - AccountingTools: «Some costs … are not incurred until after the harvest … These costs should be accrued and allocated to the harvested crop.» (https://www.accountingtools.com/articles/accounting-for-crops)
  - Conservis-ə görə məhsul ili 18 aya qədər — satışa qədər — uzana bilər. Mənbə zəifdir: səhifə yönləndirilir, sitat yalnız axtarış snippet-indəndir.
- **TAPILMADI:** son yığım yazılanda sezonu avtomatik bağlayan heç bir FMS/ERP.

SƏBƏB: Əvvəlcədən qoyulan tarixlər planlaşdırma və filtr üçündür (SAP). İlkin şərtli əl bağlaması qiymətləndirmənin bütövlüyünü qoruyur — əvvəlcə xərclər tam düzəldilməlidir (BC). Avtomatik pəncərə sadədir, amma çoxillik bitkidə sınır (Farmbrite istisnası). Yığım zəif tətikdir, çünki yığımdan sonra da iş, gec faktura və satış davam edir.

**Web — ikinci raund (boşluqlar):**
- **Trimble PTx FarmENGAGE:** «Select Harvest Year, Crop, Activities Start Date and Activities End Date. Select Subcrop if desired». Sezon = yığım ili + məhsul + **əvvəlcədən təyin olunmuş** başlanğıc və son tarix. Bağlama mexanizmi sənədləşməyib. (https://cdn.bfldr.com/7M6SII1K/as/b63wgcnh82qrmh5f5kqb55q/Crops_and_Crop_Seasons)
- **Trimble Farm Works Accounting** (2015 təlimatı): enterprise-lərin «Open or Closed status»-u var, amma avtomatik bağlama təsvir olunmur. **Yığım anında məhsul bazar dəyəri ilə ayrıca «Marketing Enterprise»-ə keçirilir.** Qurutma, saxlama və itki xərcləri ora gedir, istehsal mayasına yox — amma həmin məhsul ili daxilində qalır. (https://www.farmworks.com/files/manuals/FW_Accounting_English.pdf, s. 74–75, 359–361)
- **IAS 2 / IAS 41:** yığım anında yığılan məhsulun «maya»sı = ədalətli dəyər − satış xərci (IAS 2.20, IAS 41.13). **Saxlama xərci adətən dövrün xərcidir** — növbəti istehsal mərhələsi üçün lazım deyilsə (IAS 2.16(b)). Çeşidləmə və qablaşdırma isə ehtiyatın mayasına əlavə olunur (IAS 2.12). (https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2021/issued/part-a/ias-2-inventories.pdf)
- **Təsiri:** «yığımda avtomatik bağlama yoxdur» nəticəsi **təsdiqləndi**. «Yığımdan sonrakı xərc yığılan məhsula aiddir» nəticəsi **dəqiqləşdi**: xərc həmin məhsul ilində qalır, amma iki mərhələyə bölünür — **istehsal** (yığıma qədər) və **yığımdan sonra** (saxlama, qurutma, satış). Heç bir mənbə bu xərcləri **növbəti sezona** keçirmir.

**Tövsiyə:** Planlı tarix cütü (başlanğıc + gözlənilən son) + **əl ilə «Sezonu bağla»** + ilkin şərtlər:
- yığım faktları yazılıb;
- sezon tarixli açıq xərc sənədi qalmayıb;
- sahib təsdiqi.

Yenidən açma yalnız Sahib tərəfindən, səbəb ≥3 hərf ilə, audit-ə yazılaraq (R-42 nümunəsi). Amber siqnal «yığım bitdi — sezonu bağlayaq?» **təklif** kimi qalır, **tətik** kimi yox. Yığım bitəndə sezon **bağlanmamalıdır** — §«Fikrimi dəyişdirən» №2-yə bax.
**Əminlik:** orta-yüksək

---

## Sual 3 — Bağlı sezona sonra gələn xərc nə olur?

**Agromanager:** Sezon olmadığı üçün «bağlı sezon» yoxdur. Dövr kilidi də yoxdur:
- Faktura bölməsinin ayarları (canlı dəyərlər):
  - «Exact Online: Facturen inboeken?» = **Ja**
  - «Exact Online: factuur inboeken als?» = **«Order (Verkoopboeking)»** (seçimlər: Verkoopboeking / Verkoopfactuur)
  - «Exact Online: contact aanmaken indien onbestaand?»
  - Ödəniş müddəti 30 gün, valyuta EUR.
- Yəni **baş kitab, maliyyə ili və dövr kilidi Exact Online-dadır**, Agromanager-də deyil. **[Əminəm]**
- Keçmiş tarixli qeydə heç bir blok və xəbərdarlıq yoxdur (Sual 4-dəki test).

Ekran: `Algemeen → Configuratie` (`/MyCompany/Instellingen`, bölmə «7. Facturatie»)
Sahə adları: `Exact Online: Facturen inboeken?` → fakturanı mühasibata göndər · `Verkoopboeking` → satış yazılışı
Status: **TAPILDI** (kilid xarici sistemdədir)

**Web:**
- **Hipotez TƏSDİQLƏNDİ.** Folio3 (Microsoft partnyoru, rəsmi Microsoft sənədi deyil): «Cost accounting supports its own calendar … a wheat-crop cost report runs October to July regardless of when the fiscal year closes. Financial statements still close on the fiscal calendar.» Məhsul və məhsul ili üçün iki ayrı ölçü tövsiyə olunur. (https://erpsoftwareblog.com/2026/07/dynamics-365-farm-accounting-configuration/)
- BC-də dövr kilidi (Allow Posting From/To) tamamilə tarix əsaslıdır və yalnız baş kitaba yazmanı idarə edir. (https://learn.microsoft.com/en-us/dynamics365/business-central/finance-how-specify-posting-periods)
- **Kritik detal:** BC gec gələn xərcin **yazılış tarixini** növbəti açıq dövrə keçirir, amma xərci **orijinal əməliyyata** yazır. «The batch job assigns the posting date as the first date of the next open period». Cost adjustment «updates the cost of goods sold (COGS) for historic sales entries». 10 fevralda gələn nəqliyyat fakturası 15 yanvardakı satışın maya dəyərini düzəldir. (https://learn.microsoft.com/en-us/dynamics365/business-central/design-details-cost-adjustment)
- Traction və CenterPoint-də məhsul ilini **istifadəçi özü seçir** — o, tarixdən törəmir:
  - Traction: «Select 2021 for the year and make your crop selection» (https://success.tractionag.com/knowledge/how-do-i-allocate-expenses-to-multiple-years-farm-equipment)
  - CenterPoint: «You will be asked for the production year every time» (https://redwingsoftware.com/home/how2/agriculture/content/management-accounting.htm)
- **TAPILMADI:** «sezon bağlıdır» deyə xərci bloklayan heç bir kənd təsərrüfatı FMS-i.
- **İkinci raund — xəbərdarlıq (Trimble Farm Works):** məhsul ili və maliyyə ilinin bağlanması **ayrı**dır (məhsul ilini istifadəçi seçir). Amma iki ox bir yerdə kəsişir: maliyyə ili bağlanandan sonra «Allocate all expenses and revenues to your enterprises. They cannot be allocated once the year is closed» — həmin ilin xərci artıq **heç bir** məhsul obyektinə bölünə bilməz, hətta açıq qalan məhsul ilinə də. İl bağlanması geri qaytarılmır: «once closed, you cannot reopen a year». (Farm Works təlimatı, s. 300–302, 381–383)

SƏBƏB: Baş kitab kilidi hesabatlanmış maliyyə hesabatlarını qoruyur — bağlı aya yeni pul düşmür. Xərc obyekti (sezon, sifariş, satış) iqtisadi aidiyyətdir və gec xərci **almalıdır**, yoxsa vahid maya səhv olar (BC-nin öz sözü: «correct inventory valuation»).

**Tövsiyə:** İki ox ayrı qalsın: R-52 = **pul dövrü** (nə vaxt yazılır), sezon = **maya dövrü** (hansı məhsul dövrünə aiddir). Amma cari tövsiyə — «avto yeni sezona düşür (Business Central prinsipi)» — **səhv istinaddır**. BC gec xərci köhnə obyektə yazır; yeni obyektə yalnız **yazılış tarixini** keçirir. Düzgün model:
- xərc qeydində **sezon seçimi** olsun: default tarixə görə, dəyişdirilə bilən;
- bağlı sezon seçilərsə, xəbərdarlıq çıxsın: «bu sezon bağlıdır — yenidən açın, yoxsa yeni sezona yazın»;
- səssiz avtomatik keçid olmasın.

Həqiqətən yeni işə aid xərc (növbəti sezonun budaması) tarixinə görə yeni sezona düşür — bu düzgündür. Köhnə məhsula aid gec xərc (yığım işçilərinin gecikmiş haqqı) isə köhnə sezonda qalmalıdır.
**Əminlik:** yüksək

---

## Sual 4 — Retro xərc (tarixi bağlı sezona düşən) hansı sezona yazılır?

**Agromanager — canlı test:**
1. `AZ-N7-` müalicəsi keçmiş tarixlə yaradıldı: **01/03/2026**. Bu, mövcud 14/08/2026 müalicəsindən 5,5 ay əvvəldir. Preparat Affirm, 1168.26 ha, doza 25, miqdar 29 206.5.
2. Saxlanma: **heç bir xəbərdarlıq, heç bir blok yoxdur** (`/Spraybook/Behandeling/DetailsExecuted/4`). **[Əminəm]**
3. Maliyyə hesabatı (01/01–31/12/2026) yenidən yaradıldı:
   - Affirm miqdarı **1.75 → 29 208.25** (= 1.75 + 29 206.5);
   - hektara düşən **0.0015 → 25.0**.
   Qeyd tarixinə görə dövrə düşdü. **[Əminəm]**
4. Yəni aidiyyəti **sənədin öz tarixi** müəyyən edir; «aktiv dövr» anlayışı yoxdur.

Ekran: `Spraybook → Müalicələr → Ümumi baxış → Yeni` (`/Spraybook/Behandeling/Create?LandID=16&BehandelingTypeID=1&Planned=False`) · `Hesabatlar → Maliyyə baxışı`
Sahə adları: `StartDate`/`StopDate` → müalicə tarixi
Status: **TAPILDI** (canlı test)
Ekranlar: `N7-Q4-01-backdated-treatment-form.png`, `N7-Q4-02-backdated-treatment-saved.png`; sübut faylları `N7-old-doc4-redownload.xlsx` (1.75) və `N7-new-doc5.xlsx` (29 208.25)

**Web:**
- BC: düzəliş orijinal əməliyyata bağlı qalır. Yalnız o dövr bağlıdırsa yazılış tarixi növbəti açıq dövrə keçir; tarixi COGS dəyişir. (BC cost-adjustment URL)
- Traction/CenterPoint: məhsul ili əməliyyatda **açıq seçimdir**. Traction ehtiyat düzəlişində «the number of Field Records that would be impacted for the selected Crop Year» göstərir. (https://success.tractionag.com/knowledge/how-do-i-enter-initial-or-carryover-product-inventories-into-traction)
- IAS 8: təxmin dəyişikliyi **prospektiv** tanınır; əhəmiyyətli səhv **retrospektiv** düzəldilir. (https://www.ifrs.org/issued-standards/list-of-standards/ias-8-accounting-policies-changes-in-accounting-estimates-and-errors/)
- **TAPILMADI:** «keçmiş tarixli xərc aktiv sezona düşür» kimi qayda yazan kənd təsərrüfatı mənbəyi.

SƏBƏB: Aidiyyət iqtisadi səbəbə tabedir (xərc hansı məhsula aiddir), yazılış tarixi isə kilid qaydalarına. Köhnə vahid mayanın retro dəyişməsi faktiki maya sistemlərində qəbul olunur — şərtlər: dəyişiklik **görünür** olmalıdır (audit, «təsirlənən qeydlər» xəbərdarlığı) və **açıq pul dövründə** yazılmalıdır.

**Tövsiyə:**
- Sezon default olaraq **sənəd tarixindən** törəsin, amma qeyddə göstərilsin və dəyişdirilə bilsin.
- Tarix bağlı sezona düşürsə, amber xəbərdarlıq çıxsın: «bu, bağlı [Alma 2026] sezonunun mayasını dəyişəcək: X ₼/kq → Y ₼/kq» + seçim (yenidən aç / yeni sezona yaz).
- Səssiz retro dəyişiklik də, səssiz avtomatik köçürmə də olmasın.

Agromanager-in «heç nə demədən qəbul et» davranışı nümunə deyil.
**Əminlik:** orta-yüksək

---

## Sual 5 — Paralel sezonlarda ORTAQ xərc necə bölünür?

**Agromanager:**
- **Ümumi təsərrüfat xərci anlayışı yoxdur.** Xərc qeydi (məsrəf jurnalı) modulu yoxdur. Maliyyə hesabatında yalnız preparat xərci var: qrup · preparat · miqdar · qiymət (€) · **miqdar/ha** · **qiymət/ha**. Hər becərmə ayrı vərəqdədir. İcarə, mühafizə və inzibati xərc üçün sahə yoxdur. **[Əminəm]**
- Normallaşdırma açarı **hektardır**. Hektara düşən preparat = miqdar ÷ becərmənin ümumi sahəsi (29 208.25 ÷ 1168.33 = 25.0). **[Əminəm]**
- Əmək saatları (`TimeRegistration`):
  - qrup vaxt qeydində `TeeltIDs` və `PerceelIDs` **çoxlu seçimdir**;
  - kateqoriyada «Geen» (heç bir obyektə bağlanmayan vaxt) seçimi var — yəni ümumi əmək **bölüşdürülməmiş qalır**. **[Əminəm]**
- Saatların seçilmiş sahələrə **sahəyə mütənasib** avtomatik bölünməsi AM8 video transkriptində deyilir (agri wiki `research/Rəqib - Agromanager (BE) 2026-08-12`). **Canlı yoxlanmadı:** tenant-da cəmi bir seçilə bilən becərmə var, səhifə kodunda da bölgü məntiqi görünmür (server tərəfdədir). `GetActivityData` saatı **hektar üzrə** qaytarır (`TotalHoursPerUnit`).
- **Özünüyoxlama raundunda əlavə yoxlananlar** (ümumi xərc başqa yerdə gizlənmirmi?):
  - **Alış sifarişi** (`/Invoicing/FacturatieOrders/Create?type=PurchaseOrder`): satış sifarişi ilə eyni formadır. Xərc növləri yalnız **meyvə, boş tara, nəqliyyat, yığımdan sonrakı müalicə, başlanğıc haqqı**-dır. Bu, kənar meyvə alışıdır, ümumi xərc deyil. **[Əminəm]**
  - **Sifariş sətir tipləri** kataloqu (`/Invoicing/FacturatieOrderLineType`) mövcuddur, amma **boşdur**. İstifadəçi faktura sətri üçün tip yarada bilər, lakin bu tiplərin becərməyə və ya bölgüyə bağlantısı yoxdur. **[Əminəm]**
  - **Maliyyə baxışı → STOK** tabı: yalnız preparat anbarının dəyəri, anbar yeri üzrə. **[Əminəm]**
  - **«Teelt: Werkfiche»** (məhsul + sahə növü) və **«Perceel: Overzicht»** (süjet + PDF/Excel) — xərc bölgüsü parametri yoxdur. **[Əminəm]**
  - **«Teelt: Fiscaal Rapport»** — xərc deyil, bağın yaşı və sahəsi (Sual 1-ə bax).
  - Nəticə dəyişmədi: **ümumi təsərrüfat xərcini qeyd etmək və bölmək üçün heç bir mexanizm yoxdur.** Belə xərclər Exact Online-da yaşayır.

Ekran: `Hesabatlar → Maliyyə baxışı` (`FinancialOverviewSpraybookReport`, «DÖVR» və «STOK» tabları) · `Tijdsregistratie → Registratie → Groep` (`/TimeRegistration/Uurregistratie/Create?Group=True`) · `Facturatie → Orders → Inkoop Order` · `Facturatie → Configuratie → Facturatie order types` · `Spuitschrift → Rapportages`
Sahə adları: `ActiviteitModuleID` (Teelten / Percelen / Sorteerlot / Leveringsbon / **Geen**) · `TeeltIDs` (çoxlu) · `IsGrossArea` (Bruto/Netto) · `LocationID` (anbar yeri)
Status: **QİSMƏN** (ümumi xərcin yoxluğu indi geniş yoxlanıb; saat bölgüsü video mənbəyindən, canlı deyil)
Ekranlar: `N7-Q5-01-financial-overview-period.png`, `N7-Q5-timeCreateGroup.png`, `N7-Q5-activityCreate.png`, `N7-GAP-Q5-purchaseCreate.png`, `N7-GAP-Q5-lineTypes.png`, `N7-GAP-Q5-finStock.png`, `N7-GAP-Q5-worksheet.png`, `N7-GAP-Q5-perceelOverzicht.png`, `N7-GAP-Q5-aankoopBorderel.png`

**Web:**
- **USDA ERS** (rəsmi metodologiya): ümumi xərc, vergi və sığorta «to each commodity based on its relative contribution to total farm operating margin» bölünür; əvvəllər «by relative value of production» bölünürdü. (https://ers.usda.gov/data-products/commodity-costs-and-returns/documentation)
- **FAO Handbook:** ümumi xərc «be allocated based on the relative contributions to the whole farm net margins. If net margins are not available, gross margins or gross commodity receipts can be used». **Miqdar açarı** yalnız gübrə və preparat üçün verilir, şərti də belədir: **«Same application rate/yield across crops»**. «No 'true' or 'false' way» — alqoritm vahid və şəffaf olmalıdır. (https://openknowledge.fao.org/server/api/core/bitstreams/b8bacbd8-83c7-4b4f-adb4-7024d7d6b4f8/content, §5.3, Cədvəl 5.1)
- **UK Farm Business Survey:** ümumi xərc «based upon output levels», icarə «based upon Gross Margins». (https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/423700/fbs-fixedcostmethod-23apr15.pdf)
- **Bağ büdcələrinin hamısı hektarla bölür:**
  - UC Davis: «apportioned based on the number of crops produced per acre per year»;
  - WSU: «allocated on a per-acre basis» (https://wpcdn.web.wsu.edu/cahnrs/uploads/sites/5/TB106E_2024-Honeycrisp-Enterprise-Budget.pdf);
  - Oregon State: «allocated across the 70 acres» (https://appliedecon.oregonstate.edu/sites/agscid7/files/oaeb/pdf/aeb0066.pdf).
- **AAEA / FACEPA:** bölgü «in any case … arbitrary». «When multiple products share common costs, there is a danger of one product subsidising another»; torpaq xərci «on the basis of how much land each enterprise uses» bölünür. (https://rica.crea.gov.it/download.php?id=762)
- **Proqram təminatı:**
  - CenterPoint: Per Acre / Per Head / Formula (redwingsoftware URL);
  - Harvest Profit: Per Acre / Total / Per Unit (https://docs.harvestprofit.com/article/101-add-overhead-expenses);
  - BC: statik baza (sahə) və dinamik baza (gəlir, işçi sayı; tarix filtri ilə) (https://learn.microsoft.com/en-us/dynamics365/business-central/finance-define-and-allocate-costs).
- **TAPILMADI:** çoxməhsullu bağda çəki payının təhrifini **ölçən** tədqiqat; ümumi xərc açarı kimi «gün payı».
- **İkinci raund — hektar əsası daha da möhkəmləndi:**
  - **Trimble Farm Works:** «Overhead costs are allocated by acre by default» (təlimat, s. 361–366).
  - **Cornell** (Lake Ontario Fruit, 2020): nağd əməliyyat xərci **bütün məhsullar üçün eyni**, $7 183 / məhsul verən akr. Səbəb də yazılıb: «Expenses are much more stable on a per acre basis than a per bushel basis. Yields vary block to block, year to year, variety to variety, so cost per bushel varies widely. Use costs per acre to analyze profit block by block.» (https://rvpadmin.cce.cornell.edu/uploads/doc_850.pdf)
  - **Penn State:** bütün bağ büdcələri akr başınadır, sabit xərc və torpaq haqqı akr ilə hesablanır. (https://agsci.psu.edu/research/centers-facilities/extension/frec/resources/tree-fruit-budgets)
- **İkinci raund — IAS 2.13 (normal güc):** «The amount of fixed overhead allocated to each unit of production is not increased as a consequence of low production … Unallocated overheads are recognised as an expense». Yəni pis məhsul ilində sabit xərc kq-a **şişirdilmir** — hesablama **normal (orta) məhsuldarlığa** görə aparılır, artıq hissə dövrün xərcinə gedir. **Caveat:** bu qayda IAS 2-də yığımdan sonrakı emal xərci üçündür; yığımdan əvvəlki bağ xərcinə tətbiqi tələb deyil, **analogiyadır**. (IAS 2 PDF)
- **İkinci raund — IAS 2.14:** birgə məhsullar (məsələn, əla / I sinif / şirə) üçün bölgü **nisbi satış dəyəri** ilə aparıla bilər, çəki ilə yox.

SƏBƏB:
- **Hektar** sadə və sabitdir; torpaqdan asılı xərc (icarə, torpaq vergisi, sahəyə görə mühafizə) üçün doğrudur.
- **Marja və ya dəyər** payında hər sahə ümumi xərci iqtisadi töhfəsinə görə «ödəyir» (ERS, AAEA). Zəif tərəfi: mənfi marja problemi və maya qiymətdən asılı olur.
- **Çəki** yalnız xərc həqiqətən tonnajla artırsa məqbuldur (FAO-nun «eyni məhsuldarlıq» şərti). Alma ilə şaftalı arasında bu şərt pozulur.

**Tövsiyə — cari tövsiyə dəyişməlidir:**

1. **Məhsullar arası** (alma ↔ şaftalı) ortaq bağ xərci **hektar payı** ilə bölünsün, **çəki payı ilə yox**.
   - Çəki payında yüksək tonnajlı alma şaftalının icarəsini, mühafizəsini və inzibati xərcini daşıyır.
   - Nəticədə şaftalının mayası süni ucuz, almanınkı süni baha görünür.
2. **Məhsul daxilində, sortlar arası** (Golden ↔ Fuji) cari R-07 çəki payı qala bilər. Eyni məhsul, oxşar texnologiya — FAO şərtinə daha yaxındır. Bu, orta əminlikli mühakimədir, mənbə yoxdur.
3. **«Yalnız açıq sezonlar arasında bölmək»** ideyası üçün mənbə yoxdur. Mənbələr illik ümumi xərci bağdakı bütün məhsullara bölür (UC Davis «whole farm», ERS illik töhfə). Yalnız açıq sezonlara bölsək, şaftalı bağlı olan aylarda almaya ümumi xərcin 100%-i düşür — bu yeni təhrifdir. Düzgünü belədir:
   - ümumi xərc bağdakı bütün məhsullara hektarla bölünür;
   - hər məhsulun payı xərcin tarixinə görə o məhsulun hansı sezonuna düşürsə, ora yazılır (şaftalı bağlıdırsa — növbəti şaftalı sezonuna).
4. Bölgü qaydası maya izahatında görünsün (R-07 izahat sütunu artıq bunu edir: «ümumi bağ — ha payı 62,4%»).

**Əminlik:** yüksək (çəki payı əleyhinə); orta (məhsul daxilində çəki payının saxlanması)

---

## Sual 6 — Bağlanan sezonun mayası dondurulur, yoxsa canlı qalır?

**Agromanager — canlı test (Sual 4 ilə birlikdə):**
- Hesabat asinxron yaradılır və **sənəd kimi saxlanır**. Siyahı: «Mövcuddur · Müalicələrin maliyyə icmalı · 22/09/2026 09:26 · Yükləyin». **[Əminəm]**
- Keçmiş tarixli qeyd əlavə olunandan sonra:
  - **yeni** hesabat (#5): 29 208.25;
  - **köhnə** hesabat faylı (#4), yenidən endirildi: hələ də **1.75**.
- Yəni rəqəm hər dəfə **canlı yenidən hesablanır**; yaradılmış fayl isə **donmuş snapshot**-dur. Sistem köhnə faylın köhnəldiyini qeyd etmir. **[Əminəm]**
- «Yekun» və ya «dondurulmuş» maya anlayışı yoxdur — maya hesablanmır.

Ekran: `Hesabatlar → Maliyyə baxışı → sənəd siyahısı` · `Algemeen → Documenten`
Status: **TAPILDI** (canlı test)
Ekranlar: `N7-Q6-01-report-documents-list.png`; XLSX sübutları yuxarıda

**Web:**
- BC: faktiki maya **bağlı dövrlər üçün də** yenilənir; gec xərc növbəti açıq dövrə yazılır. Tövsiyə: «as often as possible». (BC cost-adjustment URL)
- BC: inventar dövrü yalnız bütün xərclər düzəldiləndən sonra bağlanır; yenidən açma sonrakı dövrləri də açır. Burada «bağlı» ayrıca saxlanmış kopya demək deyil — «yenidən açılmayınca yekun» deməkdir. (BC inventory-periods URL)
- SAP Material Ledger: dövr ərzində standart qiymət işlənir, dövrün sonunda faktiki «Periodic Unit Price» hesablanır. (https://erpcorp.com/sap-controlling-blog/actual-costing-with-sap-material-ledger)
- Oracle JDE: donmuş maya hər maliyyə ilinin əvvəlində yenilənir. (https://docs.oracle.com/cd/E26228_01/doc.93/e21775/ch_ud_frz_costs.htm)
- Agrivi: «costs accumulate at the block level in real time». (https://www.agrivi.com/blog/digital-agriculture/specialty-crop-farm-management-block-level-data/)
- **TAPILMADI:** bağlananda sezon mayasının donmuş snapshot-ını saxlayan kənd təsərrüfatı FMS-i.

SƏBƏB:
- **Dondurma** (standart maya): qiymət qərarları üçün sabit baza, təmiz audit izi, baş kitabla uyğunluq.
- **Canlı saxlama** (faktiki maya): gec faktura normaldır və düzəldilməmiş maya səhvdir.
- **Orta yol** (SAP, BC): dövr ərzində canlı, bağlananda yekun, yenidən açma nəzarət altında.

**Tövsiyə — cari «dondurulsun» tövsiyəsi dəqiqləşməlidir:**
- Bağlanan sezonun mayası ayrı cədvələ **kopyalanmasın**. Bağlama bir **qapıdır**: bağlandıqdan sonra həmin sezona xərc yalnız **yenidən açma** ilə (Sahib, səbəb, audit) düşür, sonra yenidən bağlanır.
- Rəqəm həmişə canlı qeydlərdən hesablanır, amma bağlı sezonun qeydləri qapı olmadan dəyişmir.
- Ayrıca «bağlanma anındakı rəqəm» lazımdırsa, audit sətrinə **yazı kimi** əlavə olunsun (bağlanma sətri: «Alma 2026 bağlandı · maya 0,4213 ₼/kq · 12 400 kq»). Bu, izi saxlayır, ikinci həqiqət mənbəyi yaratmır.
- Agromanager-in «köhnə faylı səssiz saxla» modeli **mənfi nümunədir**: istifadəçi köhnə faylla yeni rəqəmin fərqini heç vaxt görmür.

**Əminlik:** orta

---

## Sual 7 — Keçmiş sezonlara baxış/arxiv necə təqdim olunur?

**Agromanager:**
- Sezon seçicisi yoxdur. Onun yerinə modul səviyyəsində **dövr filtri** var: «2023 · 2024 · 2025 · 2026 · 2027 · Bu gün · Son 30 gün · Bu ay · Bu rübdə» + sərbəst aralıq. Seçim cookie-də saxlanır. **[Əminəm]**
- Yeganə ildən-ilə görünüş becərmə detal səhifəsindəki qrafiklərdir (GƏLİR / MÜALİCƏLƏR / FƏALİYYƏTLƏR). Data mənbəyi:
  - `/Spraybook/Teelt/GetYieldBarChartData/2` → `yieldsPerYear: [{Year:2022,…},…,{Year:2026, TotalWeight:2400, TotalCrates:8}]`;
  - `GetActivityData` → `Period: "01/01/2026 - 01/01/2027"`.
  Bölmə **təqvim ili** üzrədir. **[Əminəm]**
- Sezon-sezon maya və ya marja müqayisəsi ekranı **yoxdur**. Faktura analizi (`FacturatieOrdersAnalyse`) From/To aralığında «Qiymət/KG» sütunu verir, amma müqayisə etmir.

Ekran: üst panel `#btnPackPeriodFilter` · `Teelt/Details/2` (qrafik blokları) · `Facturatie → Analyse`
Status: **TAPILDI**
Ekranlar: `N7-Q7-02-pack-period-filter.png`, `N7-Q7-01-teelt-yearly-charts.png`, `N7-Q10-analyse.png`

**Web:**
- SAP «Field Planning and History»: «current, previous, and planned seasons in one view». (SAP PDF §1.1.3)
- Farmbrite tamamlanan əkinləri «History» tabına keçirir. (https://help.farmbrite.com/help/completing-plantings)
- İldən-ilə müqayisə:
  - Harvest Profit: «Compare profitability year over year» (https://www.harvestprofit.com/);
  - Agworld müştərisi McNab Orchards: «margins … per variety» (https://www.agworld.com/eu/resources/customers/mcnab-orchards/).
- FAO: müqayisə üçün xərc və gəlir «refer to the same time period»; illər arasında inflyasiya düzəlişi lazımdır. (FAO URL, §5.2)
- **TAPILMADI:** müqayisə hesabatının MVP-yə, yoxsa sonraya aid olduğunu deyən mənbə.

SƏBƏB: Müqayisə sort və blok seçimi, növbəti sezonun planı üçündür. Web mənbələrindən çıxan əsas məqam: müqayisənin **şərti data modelidir** — sezon açarı qeydlərdə ilk gündən olmalıdır. Hesabatın özü sonra da gələ bilər.

**Tövsiyə:**
- **v1:** Maya tabında sezon seçicisi (cari / bağlı sezonlar). Bu olmadan sezonu bağlamaq datanı ekrandan gizlədir — bu gün başlanğıcı irəli çəkəndə baş verən problemin eynisidir.
- **v2:** sezon-sezon müqayisə cədvəli.
- **Şərt:** v1-də hər xərc və yığım qeydi sezon açarı daşımalıdır.

**Əminlik:** orta

---

## Sual 8 — Miqrasiya praktikası

**Agromanager:**
- Keçmişə baxan tarix yalnız becərmədədir: `PlantDate` keçmiş ola bilər (01/01/2020), tarixçə açıq qalır. **[Əminəm]**
- Başlanğıc **meyvə stoku** `Stockcorrectie` ilə girilir (`/Harvest/StockCorrectie/Create`). Sahələr:
  - növ (Ongesorteerd/Gesorteerd), yetişdirici, **sort**, **becərmə**, soyuducu, ölçü, sinif, qablaşdırma;
  - xəbərdarlıq: «Artıq aktiv bir növ üçün stok düzəlişi etmək mümkün deyil». **[Əminəm]**
- Başlanğıc **preparat stoku** (özünüyoxlama raundunda əlavə edildi) — `Spuitschrift → Resurslar Ehtiyatı → Ümumi baxış` (`/Spraybook/Locatie/IndexVoorraad`). Sütunlar:
  - `Kateqoriya · Resurs · Giriş nömrəsi · **Səhm sayım tarixi** · **İnventar sayı** · Giriş · İstehlak · Miqdar`;
  - düymələr: «Yeni qeydiyyat» (`MiddelLocatieLog/Create?…&type=Import`) və «Səhmləri yenidən hesablayın».
  - Yəni açılış = **inventar sayımı + onun tarixi**. Stok həmin tarixdən sonrakı giriş və sərflə hesablanır. **[Əminəm]**
  - Təchizatçı qaiməsinin **avtomatik importu** da var: `MiddelAutomatischeInvoer/LeveringbonImporteren?bonnummer=`. **[Əminəm]** (link mövcuddur; icra edilmədi)
  - Yan tapıntı: Affirm stoku **−1.75 kq**-dır. 14.08 müalicəsi stok olmadan sərf edib, sistem **mənfi stoku səssiz qəbul edir**. **[Əminəm]**
- Becərmə, yığım, kontakt və faktura modullarında toplu **data importu tapılmadı** — HTML-də `Import`/`Importeer`/`Upload` süpürməsi yalnız preparat anbarında nəticə verdi.
- Başlanğıc xərc («indiyə qədər xərclənən») anlayışı yoxdur. Maliyyə açılış qalığı Exact Online-dadır.

Ekran: `Oogst → Voorraad → Stockcorrectie → Yeni` · `Spuitschrift → Resurslar Ehtiyatı → Ümumi baxış / Giriş`
Sahə adları: `StockCorrectieTypeID`, `UnsortedVarieteitID`, `TeeltID`, `FrigoID` · «Stocktellingsdatum» → səhm sayım tarixi · «Inventaristelling» → inventar sayı
Status: **QİSMƏN** (meyvə və preparat stokunun açılışı görüldü; xərc açılışı Agromanager-də yoxdur)
Ekranlar: `N7-Q8-01-stock-correction-form.png`, `N7-GAP-Q8-stockOverview.png`, `N7-GAP-Q8-stockLog.png`

**Web:**
- Traction:
  - başlanğıc ehtiyat «Enter January 1st for the appropriate Crop Year»;
  - ötürmədə «Make any adjustment to the Carry Over Unit Cost»;
  - əvvəlki ilin yığımı başlanğıc tarixli yığım qeydi kimi yazılır.
  (https://success.tractionag.com/knowledge/how-do-i-enter-initial-or-carryover-product-inventories-into-traction; https://success.tractionag.com/knowledge/how-do-you-enter-initial-harvested-crop-inventory-from-the-previous-year)
- Iowa State: «Growing crops generally should be given a value equal to the costs of production already incurred». (https://www.extension.iastate.edu/agdm/wholefarm/html/c3-20.html)
- SOP 85-3 (ASC 905-in əsası): «All direct and indirect costs of growing crops should be accumulated» — yalnız girdilər deyil. (https://www.masa.ag/farm-management-software-blog/bid/108285/accounting-for-agricultural-inventories)
- FADN: yığılmamış bitkilər aktivdir; «Opening valuation … equal to the closing valuation of the previous year». (https://fadn.pl/wp-content/uploads/2016/07/220_2015_EN_implementing-regulation_eur-lex.europa.pdf)
- **TAPILMADI:** yarımçıq sezon üçün «açılış sehrbazı» olan vendor.
- **İkinci raund — Trimble Farm Works bunu əl ilə həll edir:** «You can use the initial setup of field inventories to enter the cost of any fieldwork you completed in the previous year for the crop or a field … since you cannot enter prior year farming actions». Yəni əvvəlki dövrün sahə işi xərcləri məhsul ili və məhsul üzrə **açılış qalığı** kimi yazılır («2010 Corn» seçilir). Yetişən məhsul **xərc əsasında** qiymətləndirilir («Growing Crops … with the commodity and total cost»). (təlimat, s. 146–150) → «açılış xərci» tövsiyəsini birbaşa dəstəkləyir.

SƏBƏB: Artıq çəkilmiş xərc üçün açılış qalığı olmasa, ilk sezonun mayası **aşağı** çıxır.

**Tövsiyə:**
- Mövcud `userSeasonStart{f1:'2026-07-08'}` Quba-dakı **hər məhsul** üçün (alma və şaftalı — datada Fuji, Cresthaven, Elegant Lady var) `2026-07-08` başlanğıclı sezona köçürülsün.
- Köçürmə «köçürülmüş» nişanı daşısın və audit sətri yazılsın. Sonra Sahib hər məhsulun real başlanğıcını düzəldir.
- «Sıfırdan» variantı olmasın — 08.07-dən sonrakı 36 xərc qeydinin sezon aidiyyəti itər.
- Əlavə olaraq, istəyə bağlı **«açılış xərci»** qeydi olsun: sezon, məbləğ, nəyi əhatə etdiyi barədə şərh; maya hövuzuna girir. Bu, 08.07-dən əvvəl çəkilmiş, sistemdə olmayan xərclər üçündür.
- Sahibə açıq deyilməlidir: **açılış qeydi olmadan 2026 mayası aşağıdır.**

**Əminlik:** orta

---

## Sual 9 — Sort (variety) səviyyəli sezon real praktikada VARMI?

**Agromanager:**
- Sort səviyyəsində **xərc sezonu yoxdur**. Sort səviyyəsində **yığım pəncərəsi** isə var — yığım təxmini (`Oogstschatting`):
  - **sort üzrə** yaradılır (`VarieteitID*`) və həmin sortun bütün becərmələrinə tətbiq olunur;
  - `TonPerHa*`;
  - `Pluks[0..2].Percentage` + `Pluks[i].ExpectedDate` — 1-ci / 2-ci / 3-cü yığımın faizi və gözlənilən tarixi.
  Ayar: «Oogstschatting: "Verwachte pluk datum" verplicht» = **Ja**. **[Əminəm]**
- Yığım qeydiyyatında sort **məcburidir** (`VarieteitID*`) və `Pluk` (yığım dövrəsi, default 1) sahəsi var. Ayar «Oogstregistratie: Aantal plukken» = **3**. **[Əminəm]**
- Deməli Agromanager-də sort = **yığım pəncərəsi və yığım dövrəsi** (1-ci/2-ci/3-cü yığım). Xərc dövrü sorta bağlı deyil.

Ekran: `Oogst → Schatting → Nieuw → Ton/Ha` (`/Harvest/Oogstschatting/Create`) və `→ Meyvə sayma` (`/CreateTelling`) · `Oogst → Registratie Ongesorteerd → Nieuw` (`/Harvest/Ongesorteerd/CreateVracht`)
Sahə adları: `Pluk` → yığım dövrəsi (AZ UI-da səhvən «seçin») · `ExpectedDate` → gözlənilən yığım tarixi · `TonPerHa` → t/ha
Status: **TAPILDI**
Ekranlar: `N7-Q9-02-estimate-per-variety-picks.png`, `N7-Q9-01-harvest-registration-form.png`, `N7-Q1-04-estimate-tonha.png`

**Web:**
- SAP-da sezon **Crop** daşıyır, **Variety** daşımır. Sort Crop Zone-un və Perennial-ın atributudur. Yeganə alt-dövr yolu alt-sezon iyerarxiyasıdır. (SAP PDF §5.2.4, 5.5.1–5.5.2)
- Sort **hesabat ölçüsüdür**, dövr deyil:
  - Hectre: «cost per bin by variety and block» (https://hectre.com/crops/apples/);
  - Croptracker: məhsuldarlıq sort üzrə (https://www.croptracker.com/product/farm-management-software/harvest-yield-records.html);
  - Agworld: sort üzrə marja;
  - InnoVint: sort və blok üzrə xərc (https://www.innovint.us/expert-talks/winery-cost-accounting/).
- Sort **aqronomik pəncərədir:**
  - Agrivi: «Each variety has its own spray program, nutrition schedule, and harvest window»;
  - Tend crop library: harvest windows (https://www.tend.com/feature/crop-library).
- ABŞ sığortası tarixi məhsul üzrə qoyur, sort üzrə yox.
- **TAPILMADI:** ~10 məhsulda xərc yığmaq üçün sort üzrə sezon başlanğıcı və sonu.
- **İkinci raund — QİSMƏN ZİDDİYYƏT (Trimble Farm Works):** «if you grow several types of one crop … and you want to compare the two, they must all have separate Enterprises» və «The selected commodity can be used to track varieties». Yəni sənədləşmiş bir sistem **sort × il xərc obyektinə istəyə bağlı (opt-in) icazə verir**. Bu, default deyil — istifadəçinin modelləşdirmə seçimidir. (təlimat, s. 53–55, 359)
- **İkinci raund — Cornell əksini göstərir:** blok və sort üzrə analiz aparır, amma **hər sorta eyni akr xərcini** yazır — sort yalnız gəlir və məhsuldarlıq tərəfində fərqlənir. (Cornell doc_850 URL)
- Trimble FarmENGAGE-də «Subcrop» sahəsi var, amma mənası sənədləşməyib (sort ola bilər, olmaya da bilər).

SƏBƏB (mənbələrdə yazılmayıb, mənim şərhimdir): Bir məhsulun sortları sezonun ümumi xərclərini paylaşır (çiləmə, mühafizə, suvarma) və zamanda üst-üstə düşür. Sort üzrə xərc dövrü ortaq xərcləri **həm açarla, həm tarixlə** bölməyə məcbur edir. Ona görə vendorlar məhsul başına bir sezon saxlayır, sortu isə aidiyyət ölçüsü kimi işlədir.

**Tövsiyə — sahibə açıq deyilməlidir:** Sort səviyyəsində xərc sezonunu **default olaraq** heç kim saxlamır (yoxlanan ~15 məhsul + Agromanager). Yalnız Trimble Farm Works bunu istifadəçinin seçimi kimi (sort × il enterprise) mümkün edir.
- **v1:** sort üzrə yalnız **yığım pəncərəsi** — gözlənilən ilk və son yığım tarixi; istəyə görə Agromanager kimi 1-ci/2-ci/3-cü yığım.
- Sort-sort maya cari R-07 kimi qalır: sezon məhsul səviyyəsindədir, sort payı çəki ilə.
- Sort üzrə xərc sezonu **v2**, və ya heç vaxt. Erkən və gec sortlar arasında real ehtiyac yaranarsa, ən yaxın nümunə SAP-ın məhsul sezonu altındakı **alt-sezondur**.

**Əminlik:** orta-yüksək (bu, ~10 məhsulda sübutun yoxluğudur, yoxluğun sübutu deyil)

---

## Sual 10 — Yığım faktı ↔ satış uyğunsuzluğu

**Agromanager — bağlantı İKİ QATLIDIR: fiziki qaimə SƏRT, faktura SƏRBƏST.**

> **Düzəliş (özünüyoxlama raundu):** ilk versiyada yazmışdım ki, «heç bir qeydiyyatda olmayan məhsulu satmaq mümkün deyil» və «6 220 ↔ 105 kq vəziyyəti struktur olaraq mümkün deyil [Əminəm]». **Bu iddia çox güclü idi** — yalnız çıxış qaiməsi yolu yoxlanmışdı. Faktura yolu yoxlananda iddia **təkzib olundu** (aşağıda). Düzgün ifadə: Agromanager yığım bağını **fiziki və izlənəbilirlik sənədində** (çıxış qaiməsi) tətbiq edir, **pul sənədində** (faktura) isə tətbiq etmir.

**Qat 1 — çıxış qaiməsi (fiziki hərəkət): sərt**
- Çıxış qaiməsinin başlığında yalnız Date, Afzender*, Klant*, Transporteur, Opdrachtgever, Referentie, nömrə nişanları var (`/ColdStorage/Leveringsbon/CreateExport`). **[Əminəm]**
- Yükləmə addımında (`/Invoicing/Leveringsbon/EditUitvoer/2`) üç blok var: Çeşidlənməmiş yükləndi / Çeşidlənmiş yükləndi / Boş tara. Sətirlər **yalnız kodla** əlavə olunur. «əlavə et» düyməsi `/Invoicing/CodeFilter?…AllowCodesFromStock=True`-a aparır: «Selecteer Codes (01/01/2026 - 31/12/2026)». Mənbələr: Yığım qeydiyyatı / Soyuducular / Yığımdan sonrakı müalicə / Çatdırılma qaimələri / Stok / Yetişdirici. Siyahıda mövcud yığım göründü: `INV/2026/0001 · 14/08/2026 · AZ Alma 1 · Elstar · 1-ci yığım · 8 (10)`. **[Əminəm]**
- Sərbəst sətir ayarı var, amma **bağlıdır**: «Levering: Vrije tekstinvoer mogelijk» = **Nee**. **[Əminəm]**
- Kənar meyvə yığımsız **göndərilə** bilər, amma yalnız **giriş qaiməsi** (Invoer, məsələn Tack Fruit-dən) ilə qeydə alınandan sonra — o da kod olur. Qeydiyyatda olmayan məhsul **çıxış qaiməsinə** yüklənə bilməz. **[Əminəm]**
- Satış sifarişi (`/Invoicing/FacturatieOrders/Create?type=SaleOrder`) **qaimə, çeşidləmə lotu və ya icra tarixi** əsasında qurulur (`OrderReferenceTypeId`). Faktura statusu hər qaimə və lot üçün izlənir (`LotStatus`, `LeveringStatus`: «Wachten»). **[Əminəm]**
- Əlavə ayar: «Los ingevoerd zonder leveringsbon meetellen in saldo rapport» = **Ja** — qaiməsiz ayrıca girişlər balans hesabatına daxil edilir.

**Qat 2 — faktura (pul): sərbəst — canlı test**
1. `Facturatie → Facturen → Overzicht → «Yeni faktura»`. Dialoq cəmi iki sahə soruşur: **Müştəri + Faktura nömrəsi**. Qaimə və sifariş tələb olunmur.
2. `AZ-N7-TEST` fakturası yaradıldı (`/Invoicing/Factuur/Edit/1`). Sətir sahələri sərbəstdir:
   - `FactuurLijnViewModels[i].Reference` (İstinad)
   - `.Name` (Təsvir — sərbəst mətn)
   - `.Price` (vahid qiymət €)
   - `.Amount` (miqdar)
   - `.DiscountPercentage`
   - `.BtwID` (ƏDV 0/6/21%)
3. Yazılan sətir: «AZ-N7 test - Alma 6220 kq (yigim kodu yoxdur)» · €1.00 × 6 220 = **€6 220.00**.
4. Saxlanıldı — **heç bir xəbərdarlıq, heç bir yığım yoxlaması olmadı.** Yeganə dialoq «Qiymət siyahısı yeniləməsi» idi (qiyməti müştəri/qlobal siyahıya yazmaq, yoxsa keçmək). **[Əminəm]**
5. Status: **«Konsepsiya»** — «Faktura hələ də dəyişdirilə və silinə bilər. Hələ ki, ödənilə bilməz.» Sonrakı addım «Tamamlayın»dır (basılmadı). Exact Online-a heç nə göndərilmədi («Automatisch inboeken» = off).
6. Faktura silindi — amma **soft-delete**: siyahıdan getdi, `Factuur/Details/1` hələ də açılır (§Təmizlik).

- **Nəticə (düzəldilmiş):** Agromanager-də **6 220 kq-lıq fakturanı 105 kq yığımla yazmaq mümkündür** — faktura sərbəst sətirlə yazılır və yığım ilə uzlaşdırılmır. Qeydiyyatsız meyvə **fiziki çıxış qaiməsinə** yüklənə bilməz. Deməli izlənəbilirlik (GlobalG.A.P. «one step forward») qaimə üzərindən qorunur, pul üzərindən isə yox. Maya problemi baxımından Agromanager-in «strukturla həll edib» dediyim üstünlüyü **qismən doğrudur**: yalnız istifadəçi satışı qaimə → sifariş → faktura yolu ilə yazırsa.

Ekran: `Koeling → Levering → Uitvoer → Nieuw` · `EditUitvoer` · `CodeFilter` · `Facturatie → Orders → Verkoop Order → Nieuw` · `Facturatie → Facturen → Overzicht → Yeni faktura` · `Configuratie → 6. Levering`
Sahə adları: `AllowCodesFromStock` → yalnız stok kodları · `Vrije tekstinvoer mogelijk` → qaimədə sərbəst sətir icazəsi · `OrderReferenceTypeId` → satışın hansı sənəddən qurulduğu · `FactuurLijnViewModels[i].Name/Price/Amount` → fakturanın sərbəst sətri
Status: **TAPILDI** (hər iki qat canlı yoxlandı)
Ekranlar: `N7-Q10-export-loading-step.png`, `N7-Q10-code-selector.png`, `N7-Q10-code-selector-harvest.png`, `N7-Q10-exportForm.png`, `N7-Q10-saleOrderForm.png`, `N7-Q10-lotstatus.png`, `N7-Q10-leverstatus.png`, `N7-GAP-Q10-01-new-invoice.png`, `N7-GAP-Q10-02-invoice-editor.png`, `N7-GAP-Q10-03-invoice-free-line-saved.png`

**Web:**
- **GlobalG.A.P. IFA v6 FV, izlənəbilirlik (FV-Smart 06.01, Major Must):** məhsul fermaya qədər geri və birbaşa alıcıya qədər irəli izlənməlidir («one step forward and one step back»). «Harvest information shall link a batch or lot to the production records». İldə bir dəfə recall testi. (https://documents.globalgap.org/documents/220929_IFA_Smart_PCs_FV_v6_0_Sep22_en.pdf; GFS nəşri: https://documents.globalgap.org/documents/240902_IFA_GFS_PCs_FV_v6_0_Aug24_en.pdf)
- **GlobalG.A.P. mass balance (FV 08.01–08.02, Major Must):**
  - «Sales records are available for all quantities sold»;
  - giriş, çıxış (brak, tullantı daxil) və saxlanan miqdar yazılır və xülasə aparılır;
  - «at least annually for each product» yoxlanır;
  - birbaşa sahədən toplu satışda «N/A» mümkündür (eyni PDF-lər).
  Yəni mass balance hər satış sətrində lot bağı deyil — **illik miqdar uzlaşmasıdır.**
- **FMS-lərdə bağlantı çox vaxt yumşaqdır:**
  - Farmbrite: lot izləmə mal üzrə **istəyə bağlıdır**, «save and pick later» var (https://help.farmbrite.com/help/tracking-inventory-in-lots; https://help.farmbrite.com/help/traceability-from-harvest-to-sale);
  - Traction: yığım yükü satışa bağlanmır (https://success.tractionag.com/knowledge/how-do-i-manage-harvest-loads-and-scale-tickets);
  - Croptracker: recall «pack lot number» üzərindən işləyir (https://www.croptracker.com/blog/the-mock-recall-report-blog.html).
- Bütöv alma, şaftalı və üzüm ABŞ FSMA 204 izlənəbilirlik siyahısında **yoxdur**. (https://www.fda.gov/food/food-safety-modernization-act-fsma/food-traceability-list)

SƏBƏB: GlobalG.A.P. recall imkanı və saxtakarlığa nəzarət tələb edir: sertifikatlı satış istehsal + alış həcmini keçməməlidir. Buna görə izlənəbilirlik + illik mass balance lazımdır. Vendorlar yumşaq qalır, çünki kiçik təsərrüfat çox vaxt lot rəsmiləşməmiş satır; standart özü də sahədən birbaşa toplu satışa N/A verir. Agromanager-in fiziki qatı sərtdir, çünki proses barkod stikerinə söykənir — kodsuz meyvə anbarda yoxdur. Pul qatı isə sərbəst saxlanılıb, çünki faktura xidmət, tara, nəqliyyat və əl ilə düzəliş üçün də işlənir və mühasibata (Exact Online) gedir. **[Ehtimal]** — səbəb mənbədə yazılmayıb, dizayndan çıxarılıb.

**Tövsiyə:**
1. **Kod dəyişmədən, indi:** retro yığım qeydləri yazılsın. Sahibin cari tövsiyəsi ilə eynidir.
2. **Yumşaq bağlantı qalsın**, amma boşluq **maya ekranında** görünsün. İndi yalnız «Məhsul qalığı» kartı göstərir. Maya rəqəminin yanında belə bir xəbərdarlıq lazımdır: «məxrəc şübhəlidir: satış yığımı 59× üstələyir».
3. **Kiçik kod işi (v1 sonu / v2):** sezon üzrə «mass balance» hesabatı: yığılan + alınan + açılış = satılan + ziyan + qalıq. agri-nin «Məhsul qalığı» kartı bunun proto-versiyasıdır; ad və format GlobalG.A.P.-a uyğunlaşdırılsın.
4. **Sərt lot bağı** (Agromanager-in qaimə modeli) məcburi deyil — standart onu tələb etmir. Sertifikat alan müştəri üçün isteğe bağlı rejim ola bilər. Agromanager-in özü də pul qatında bunu tətbiq etmir — yəni tam sərt model sənayedə də nadirdir.

**Əminlik:** yüksək (GlobalG.A.P. mətni); orta (vendorların «yumşaq» ümumiləşdirməsi — 4 vendor)

---

## Yekun cədvəl

| # | Sual | Agromanager | Tövsiyə | Əminlik |
|---|---|---|---|---|
| 1 | Sezon səviyyəsi | **sezon yoxdur**; tarix filtri + becərmə ömrü | `(bağ, məhsul)`; xərc vahidi = sezon × kvartal (artıq var) | yüksək |
| 2 | Sezon sonu | yoxdur; yalnız becərmə son tarixi + sənəd «Voltooien» | planlı tarix + **əl ilə bağla** + ilkin şərtlər + yenidən açma; yığımda avtomatik bağlama **yox** | orta-yüksək |
| 3 | Bağlı sezona xərc | kilid Exact Online-dadır; blok yoxdur | iki ayrı ox **təsdiqləndi**; amma «avto yeni sezona» **düzəlməlidir** → xəbərdarlıq + seçim | yüksək |
| 4 | Retro xərc | sənəd tarixinə düşür, **səssiz** (test) | default tarixə görə + görünən sezon sahəsi + bağlı sezonda xəbərdarlıq (köhnə→yeni ₼/kq) | orta-yüksək |
| 5 | Ortaq xərc | ümumi xərc qeydi və bölgüsü **yoxdur** (alış sifarişi, sətir tipləri, hesabatlar da yoxlandı); yalnız ha normallaşdırması | məhsullar arası **ha payı** (çəki yox); məhsul daxilində çəki payı qala bilər; «yalnız açıq sezonlar» yox | yüksək / orta |
| 6 | Köhnə maya | canlı hesab + donmuş fayllar (test) | snapshot cədvəli **yox**; bağlama = qapı + yenidən açma; bağlanma rəqəmi audit sətrində | orta |
| 7 | Arxiv | təqvim ili filtri + becərmə üzrə illik qrafik | v1: sezon seçici; v2: müqayisə; sezon açarı ilk gündən | orta |
| 8 | Miqrasiya | meyvə: stok düzəlişi; preparat: inventar sayımı + tarix; xərc açılışı yoxdur | f1 başlanğıcı Quba-nın **hər məhsuluna** köçürülsün + audit + istəyə bağlı «açılış xərci» | orta |
| 9 | Sort sezonu | yalnız sort üzrə **yığım pəncərəsi** (1–3 yığım) | sahibə açıq de: default olaraq heç kim etmir (yalnız Trimble Farm Works opt-in) → v1 yığım pəncərəsi, xərc sezonu v2 | orta |
| 10 | Yığım↔satış | **iki qat:** çıxış qaiməsi sərt (yalnız kod); **faktura sərbəst** (6 220 kq-lıq sərbəst sətir testdə qəbul olundu) | retro yığım + maya yanında boşluq xəbərdarlığı + sezon üzrə mass balance hesabatı | yüksək |

---

## Fikrimi dəyişdirən tapıntılar

Nəzakətsiz, əhəmiyyət sırası ilə:

**1. Backlog-dakı «Business Central prinsipi» istinadı səhvdir.**
Sual 3-dəki tövsiyə («bağlı sezona sonrakı xərc avto yeni sezona düşür — Business Central prinsipi») BC-nin etdiyinin **əksidir**. BC gec xərci **köhnə** obyektə (orijinal satışa) yazır, yalnız yazılış tarixini açıq dövrə keçirir. «Avto yeni sezona» modeli köhnə məhsulun gec xərcini yeni məhsulun mayasına atar və hər iki sezonun rəqəmini əyər. Bu tövsiyə yanlış istinad üzərində qurulub — yenidən baxılmalıdır.

**2. Sahibin öz qaydası («tam yığılandan sonra sezon sonlanmalı ki, yeni xərclər yeni sezona yazılsın») praktikaya ziddir.**
Yığımdan sonrakı xərclər **yığılan məhsula** aiddir: yığımdan sonrakı çiləmə və təmizlik, saxlama, satış xərci, gec gələn yığım haqqı. UC Davis bunları həmin ilə yazır, ABŞ uçot təcrübəsi «accrued and allocated to the harvested crop» deyir. Sezon yığım bitən kimi bağlansa, bu xərclər növbəti sezonun mayasına düşər: bu sezonun mayası süni ucuz, növbətininki süni baha olar. Sezon **yığımdan sonrakı işlər və satış bitəndən sonra** bağlanmalıdır, və ya bağlı sezona açıq etiketlə yazmaq mümkün olmalıdır. Bu, sahiblə açıq müzakirə olunmalıdır — sahibin tələbi sözbəsöz icra olunsa, maya sistematik səhv olacaq.

**3. Çəki payı ilə ortaq xərc bölgüsünün heç bir metodoloji dayağı yoxdur.**
ERS marja ilə, FAO marja və ya gəlirlə, UK FBS output və marja ilə, bütün bağ büdcələri (UC Davis, WSU, Oregon State) hektarla bölür. FAO miqdar açarına «eyni məhsuldarlıq» şərti qoyur — alma ↔ şaftalıda bu şərt pozulur. Alma və şaftalı ayrı sezonlara ayrılan kimi cari R-07 çəki qaydası **məhsullar arasında** təhrif yaradacaq. Bu, sezon modelinin **tərkib hissəsidir**, ayrıca iş deyil.

**4. Agromanager sezon dizaynı üçün arqument deyil — o, maya hesablamır.**
Nə sezon, nə dövr bağlama, nə ümumi xərc, nə kq başına maya var. Mühasibat Exact Online-a ötürülür. Onların «ili» sənəd nömrəsinin prefiksi və filtrin default dəyəridir. «Rəqib belə edir» arqumenti bu mövzuda işləmir: bu problem onların məhsulunun xaricindədir. Bu, **fərqləndiricidir**: kq başına maya + sezon modeli olan bağ FMS-i Agromanager-in etmədiyi işi görür.

**5. Maya problemi sezon modeli ilə həll olunmayacaq — və heç Agromanager də bunu tam həll etməyib.**
*(Özünüyoxlama raundunda düzəldildi. İlk versiyada «Agromanager bunu strukturla həll edib, boşluq orada mümkün deyil» yazmışdım — bu, yalnız çıxış qaiməsi üçün doğrudur.)*
Agromanager-də fiziki çıxış qaiməsinin sətri yalnız qeydiyyatdakı yığım və ya stok kodundan seçilir. Amma faktura sərbəst sətirlə yazılır: 6 220 kq-lıq fakturanı yığımsız yazdım və sistem heç nə demədi. Yəni orada da pul tərəfində 59× boşluq **mümkündür**; yalnız malı fiziki göndərmək (qaimə) mümkün deyil. agri-nin yumşaq modeli bu boşluğa icazə verib və maya 27,1 ₼/kq çıxıb. Sezon modeli nə qədər mükəmməl olsa da, məxrəc səhvdirsə, maya səhvdir. Həll **uzlaşma**dır: GlobalG.A.P. bunu **«mass balance»** adlandırır və illik məcburi edir. agri-nin «Məhsul qalığı» kartı artıq bunun proto-versiyasıdır — sadəcə maya rəqəminin yanına gətirilməlidir. Bu düzəliş tövsiyəni gücləndirir: sərt lot bağı rəqibdə də pul tərəfində yoxdur, deməli agri üçün düzgün yol **uzlaşma + xəbərdarlıqdır**, blok deyil.

**6. Cari model Farmbrite modelinin eynisidir — və Farmbrite onu çoxillik bitki üçün yamamalı olub.**
Hesab/bağ səviyyəsində tək başlanğıc tarixi, son tarixi yoxdur. Bu, kiçik-FMS nümunəsidir. Çoxillik bitki üçün sınır və vendor istisna yazmalı olub. Yetkin sistemlərdə sezon ya məhsul + başlanğıc + son olan ayrıca obyektdir (SAP), ya da sahə × məhsul üzərində il etiketidir (Traction). Bu, sahibin tələbini müstəqil təsdiqləyir.

**7. Sort üzrə xərc sezonunu default olaraq heç kim saxlamır.**
~15 məhsulda və Agromanager-də yoxdur; yalnız Trimble Farm Works istifadəçiyə sort × il enterprise yaratmağa icazə verir (ikinci raund). Agromanager-də sort səviyyəsində yalnız **yığım pəncərəsi** var: 1-ci/2-ci/3-cü yığım, faiz, gözlənilən tarix. Sahibin «sortlarını da istəsə ayrıca» istəyinə birbaşa cavab: **xərc sezonu yox, yığım pəncərəsi**. Bu, sahibə açıq deyilməlidir.

**8. (İkinci raund) Məxrəc düzgün olsa belə, pis məhsul ilində maya «şişir» — standartın bunun üçün qaydası var.**
IAS 2.13: sabit xərc məhsul vahidinə **normal güc** (bir neçə sezonun orta məhsuldarlığı) əsasında yüklənir və «is not increased as a consequence of low production»; artıq hissə dövrün xərcidir. Cornell eyni səbəbə görə kq/buşel yerinə **hektar/akr** ilə analizi tövsiyə edir: «cost per bushel varies widely». Bu, 27,1 ₼/kq kimi rəqəmlərin **ikinci səbəbidir**: yığım faktları tam yazılsa belə, dolu və ya şaxta olan ildə sabit xərc (icarə, mühafizə, amortizasiya) az kiloqrama bölünəcək və maya süni yüksək çıxacaq. Tövsiyə: maya panelində sabit xərcin kq-a düşən hissəsi **normal məhsuldarlıqla** (məsələn, son 3 sezonun ortası və ya sahibin gözlənilən t/ha-sı — agri-də bunun üçün D-12 proqnozu artıq var) göstərilsin, faktiki bölgü yanında «pis il təsiri» kimi ayrıca sətir olsun. **Caveat:** IAS 2.13 hüquqi olaraq yığımdan sonrakı emal xərcinə aiddir; yığımdan əvvəlki bağ xərcinə tətbiqi analogiyadır, məcburiyyət deyil.

**9. (İkinci raund) Mayanı iki mərhələyə bölmək — istehsal və yığımdan sonra.**
Trimble Farm Works yığım anında məhsulu bazar dəyəri ilə ayrıca «marketing» obyektinə keçirir. Qurutma, saxlama və itki ora düşür — istehsal mayasına yox, amma **eyni məhsul ilində**. IAS 2 də saxlamanı adətən dövrün xərci sayır. Bu, №2-ni dəqiqləşdirir: sahibin «yığımdan sonra yeni xərclər» dediyi xərclər nə növbəti sezona, nə də istehsal mayasına getməlidir. Onların yeri **həmin sezonun «yığımdan sonra» hissəsidir**. agri-də bu, maya panelində iki sətir deməkdir: «istehsal mayası ₼/kq» + «saxlama/satış xərci ₼/kq». Ayrıca sezon lazım deyil.

**10. «Dondurmaq» ikinci həqiqət mənbəyi yaradır — Agromanager bunun zərərini göstərir.**
Orada köhnə hesabat faylı 1.75, yeni hesablama 29 208.25 deyir, və sistem heç bir yerdə «köhnə fayl köhnəlib» demir. Yetkin ERP-lərdə «bağlı» ayrıca kopya deyil — qapıdır (şərtlə bağla, səbəblə aç). Snapshot cədvəli qurulmasın; bağlanma rəqəmi audit-ə yazı kimi düşsün.

---

## Qərar tetikləyiciləri ilə qarşılaşdırma

Sorğunun sonundakı «hansı tapıntı hansı qərarı dəyişir» cədvəli mənə də gəlib çatıb. Araşdırma ondan asılı olmadan, 10 sual üzrə aparılıb: web agenti cədvəli görməyib, Agromanager ekranları suallara görə seçilib. Nəticə:

| Sual | Tetikləyici | İşə düşdü? |
|---|---|---|
| 1 | ERP-lərin çoxu sezonu parselə bağlayır → kvartal səviyyəsi | **Qismən.** Sezon **məhsula** bağlıdır (SAP), xərc vahidi sahə × məhsuldur (SAP Crop Zone, Traction, Agromanager Teelt). agri-də kvartal artıq xərc vahididir → ayrıca kvartal-sezon tarixi **lazım deyil**. |
| 2 | Avtomatik bağlama sənaye standartıdır | **Xeyr.** Heç bir mənbə tapılmadı. Üstəlik sahibin «yığımdan sonra bağla» qaydası praktikaya ziddir (yuxarıda №2). |
| 3 | Kilid və crop year eyni mexanizmdir | **Xeyr** — ayrı oxlardır, təsdiqləndi. Amma «avto yeni sezona» səhv BC istinadıdır (yuxarıda №1). |
| 5 | Çəki payı sistematik əyilmə verir | **Bəli** (metodoloji; ölçən tədqiqat tapılmadı). Məhsullar arası ha payı. |
| 6 | Dondurma «rəqəm düzəlmir» şikayətinə gətirir | **Qismən.** Birbaşa şikayət tapılmadı, amma BC-nin yenidən açma mexanizmi və Agromanager-in köhnəlmiş fayl problemi eyni istiqaməti göstərir. |
| 9 | Heç kim sort səviyyəsində sezon saxlamır | **Əsasən bəli** — default olaraq heç kim; Trimble Farm Works isə istifadəçi seçimi kimi sort × il enterprise-ə icazə verir. Sahibə açıq deyilsin, v2-yə (opt-in kimi). |
| 10 | Traceability məcburi bağlantı istəyir | **Xeyr** — GlobalG.A.P. illik mass balance + bir addım irəli/geri izlənəbilirlik istəyir, hər satışda lot bağı yox. Agromanager-in özü də faktura qatında bağ tətbiq etmir (canlı test). Retro yığım (kodsuz) qüvvədədir. Kiçik kod işi: mass balance hesabatı. |

---

## Yan tapıntılar (sezon mövzusundan kənar, wiki üçün)

- **Maşınsız müalicədə su sahəsi var:** `ExecutionWithoutMachine.WaterPerHa`, `WaterPerHaProvidedByUser`, `WaterTotal`. №3 çıxarışında yazılmışdı ki, su yalnız maşın sətrindədir — bu, **dəqiqləşdirilir**.
- **«Maşınsız müalicə» quşunun default dəyəri** icra olunmuş müalicə formasında (`Planned=False`) **boşdur**. Nəticədə `MachineID` məcburi olur və saxlama **səssizcə bloklanır** — №5-dəki boş-referens bloku nümunəsinin yeni variantı. Quş iCheck üslubludur: adi `click()` onu dəyişmir.
- `/Spraybook/Behandeling/Create?LandID=16&BehandelingTypeID=1` (`Planned` parametrsiz) **server xətası** verir.
- **Müalicə silinməsi TAM-dır:** `DetailsExecuted/4` silinəndən sonra siyahıya yönləndirir. №6-dakı müşahidə soft-delete-indən fərqlidir.
- **Hesabat ixracları sənəd kimi saxlanır** və silinəndən sonra da `Document/Download/{id}` Azure blob-dan (10 dəqiqəlik SAS link) faylı verir. Sənəd silinməsi də **soft-delete**-dir.
- **№6 təmizliyində buraxılmış qalıq:** `TeeltficheReport` çağırışları 27.08-də 3 «Bitki hesabatı» sənədi yaratmışdı. Bu gün siyahıdan silindi, amma yuxarıdakı səbəbə görə blob-ları ID ilə hələ də endirilə bilər.
- **Faktura silinməsi də soft-delete-dir:** `AZ-N7-TEST` siyahıdan getdi, `Factuur/Details/1` isə hələ də açılır.
- **Mənfi preparat stoku səssiz qəbul olunur:** Affirm −1.75 kq (14.08 müalicəsi stoksuz sərf edib).
- **Faktura yazılanda «Qiymət siyahısı yeniləməsi» dialoqu çıxır:** yazılan qiyməti müştəri və ya qlobal qiymət siyahısına saxlamaq, yoxsa keçmək. Qiymət siyahısı bundan qidalanır.

---

## Təmizlik

| Obyekt | Nəticə |
|---|---|
| `AZ-N7` keçmiş tarixli müalicə (ID 4, 01/03/2026) | **silindi, tam** — birbaşa URL siyahıya yönləndirir |
| Maliyyə hesabatı sənədləri #4, #5 (bu gün) | siyahıdan **silindi**; `Download/4`, `/5` hələ də blob verir (**soft-delete**, UI-dan başqa yol yoxdur) |
| №6-dan qalan 3 «Bitki hesabatı» sənədi (27.08) | siyahıdan **silindi**; blob qalığı ehtimal olunur |
| Çıxış qaiməsi №2 (mövcud, №1-dən) | toxunulmadı — kod seçicisinə baxıldı, **heç nə əlavə edilmədi** («Aantal codes 0») |
| Vaxt qeydi | yaradılmadı |
| `AZ-N7-TEST` faktura (ID 1, «Konsepsiya», €6 220 sərbəst sətir) | siyahıdan **silindi**; `Factuur/Details/1` hələ də açılır (**soft-delete**). «Tamamlayın» və «Göndər» basılmadı → Exact Online-a heç nə getmədi |
| Fiskal hesabat sənədi #6 (2026) | siyahıdan **silindi**; blob qalığı ehtimal olunur |
| Becərmə «Kökündən qoparılmış» dialoqu | açıldı və **ləğv edildi** — becərmə dəyişmədi («01/01/2020 - Bu gün» yerində) |

Qalıq: blob faylları (preparat miqdarları, fiskal hesabat) və bir qaralama faktura qeydi — hamısı yalnız birbaşa ID ilə əlçatandır, UI-da görünmür. Şəxsi data yoxdur. UI-dan tam silmə yolu yoxdur.

---

## Yoxlama auditi (özünüyoxlama)

Sorğunun hər tələbi, onun statusu və sübutu. **Statuslar:** tam — canlı və ya mənbə ilə sübut olunub · qismən — əsas hissə var, bir alt-sual açıq qalıb · yox — edilməyib.

### Format tələbləri
| Tələb | Status | Qeyd |
|---|---|---|
| Kod yazmamaq, agri fayllarına toxunmamaq | tam | agri kodu və agri wiki-sinə toxunulmayıb |
| Hər sual: Agromanager + Web + Tövsiyə + Əminlik | tam | 10/10 blok |
| Ekran və menyu adı, orijinal sahə adı + tərcümə | tam | NL/HTML `name` + AZ |
| Ekran şəkli | tam | 51 PNG + 3 sübut faylı |
| SƏBƏB (niyə belədir) | tam | hər blokda; mənbəsizləri `[Ehtimal]`/şərh kimi işarələnib |
| URL-siz tapıntı olmasın; TAPILMADI qeyd olunsun | tam | 83 + boşluq raundunun URL-ləri; hər blokda TAPILMADI |
| Yekun cədvəl + «Fikrimi dəyişdirən tapıntılar» | tam | |
| Dövlət tələbi ↔ uçot məntiqi ayrımı (Q1, Q3) | tam | Q1-də fiskal hesabat + preparat ili; Q3-də Exact Online |

### Sual-sual
| Sual | Agromanager | Web | Açıq qalan |
|---|---|---|---|
| 1 | tam | tam | — |
| 2 | tam | tam | Son tarix qoyulandan **sonra** sistemin davranışı canlı sınanmadı (yeganə becərməni dəyişərdi); JS mətnindən oxundu |
| 3 | tam | tam | «Bağlı dövr» yoxdur → blok testi mövzusuzdur; Exact Online tərəfinə girişimiz yoxdur |
| 4 | tam (canlı test) | tam | — |
| 5 | qismən | tam | Saatların hektarla bölünməsi canlı sınanmadı (tenant-da ikinci becərmə yoxdur) — video mənbəyindən |
| 6 | tam (canlı test) | tam | — |
| 7 | tam | tam | MVP ↔ v2 barədə mənbə tapılmadı (TAPILMADI kimi yazılıb) |
| 8 | qismən | tam | Xərc açılışı Agromanager-də yoxdur (yoxluq); preparat təchizatçı importu icra edilmədi |
| 9 | tam | tam | — |
| 10 | tam (hər iki qat canlı) | tam | — |

### Web mənbə tipləri (sorğuda adı çəkilənlər)
| Mənbə | Status |
|---|---|
| Business Central | tam (Microsoft docs + partnyor bloqu) |
| Agrivi | qismən — yalnız marketinq mətni; help-center girişlə bağlıdır (Zendesk sign-in) → **TAPILMADI** |
| Conservis / Granular | qismən — Conservis yönləndirilir (snippet); Granular giriş tətbiqinə yönləndirir, help-center girişlə bağlıdır → **TAPILMADI** |
| FarmERP | ikinci raund: **zəif** — yalnız marketinq siyahıları (plot-wise P&L, lot traceability); sezon mexanikası sənədləşməyib |
| Trimble Ag (FarmENGAGE + Farm Works) | ikinci raund: **tam** — Farm Works təlimatı hərfi sitatlarla |
| AgriWebb | ikinci raund: tam — heyvandarlıq yönümlüdür, sezon obyekti yoxdur (maliyyə ili aralığı); bağ üçün aidiyyəti azdır |
| Croptracker | tam |
| IAS 41, ASC 905 | tam |
| IAS 2 | ikinci raund: **tam** — IFRS rəsmi PDF (2.2, 2.3, 2.12–2.16, 2.20) |
| USDA ERS, EU FADN | tam |
| UC Davis | tam |
| Cornell | ikinci raund: **tam** — Lake Ontario Fruit 2020 təqdimatı + Dyson Fruit Farm Business Summary |
| Penn State | ikinci raund: **qismən** — büdcə cədvəlləri oxundu (akr başına); metodologiya səhifələri HTTP 405 |
| Business Central AppSource tətbiqləri | ikinci raund: məhsul ili xərc sezonu olan tətbiq **TAPILMADI**; easy AgroTrade sezonu yalnız etiket kimi işlədir |

**İkinci raundun nəticəsi — əvvəlki 6 nəticəyə təsiri:**
| Nəticə | Təsir |
|---|---|
| (a) sezon məhsula bağlıdır | **təsdiqləndi** (FarmENGAGE, Farm Works, Folio3) |
| (b) yığımda avto-bağlama yoxdur; yığımdan sonrakı xərc yığılan məhsula aiddir | birinci yarısı **təsdiqləndi**; ikinci yarısı **dəqiqləşdi** — həmin ildə qalır, amma istehsal mayasından ayrılır (Farm Works marketing enterprise, IAS 2.16) |
| (c) pul kilidi və maya sezonu ayrı oxlardır | **təsdiqləndi**, xəbərdarlıqla — Farm Works-da maliyyə ili bağlananda o ilin xərci artıq bölünə bilməz |
| (d) ümumi xərc çəki ilə bölünmür | **təsdiqləndi** (Farm Works, Cornell, Penn State); üstəlik IAS 2.13 (normal güc) və 2.14 (nisbi satış dəyəri) |
| (e) sort üzrə xərc sezonu yoxdur | **qismən təkzib** — Trimble Farm Works bunu opt-in kimi icazə verir; default heç yerdə deyil |
| (f) GlobalG.A.P. — mass balance, hər satışda lot bağı yox | yeni mənbələr standart barədə **heç nə demir**; hər iki üslubun (yumşaq / sərt lot) praktikada olduğunu göstərir |
| Praktik məqalələr | tam (AccountingTools, Iowa State, Peoples Company və s.) |

---

## Mənbə siyahısı (web, hamısı açılıb)

**Standartlar, tənzimləmə, rəsmi metodologiya**
1. https://ers.usda.gov/data-products/commodity-costs-and-returns/documentation
2. https://www.ers.usda.gov/data-products/milk-cost-of-production-estimates/documentation
3. https://www.ers.usda.gov/data-products/commodity-costs-and-returns
4. https://www.fao.org/fileadmin/templates/ess/ess_test_folder/Workshops_Events/production_cost/McBride_The_USDA_Commodity_Costs_and_Returns__CAR__Estimation_Project.pdf
5. https://openknowledge.fao.org/server/api/core/bitstreams/b8bacbd8-83c7-4b4f-adb4-7024d7d6b4f8/content
6. https://rica.crea.gov.it/download.php?id=762
7. https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/423700/fbs-fixedcostmethod-23apr15.pdf
8. https://fadn.pl/wp-content/uploads/2016/07/220_2015_EN_implementing-regulation_eur-lex.europa.pdf
9. https://fadn.pl/wp-content/uploads/2025/02/RICC-1750-Standard-Results-v-February-2025.pdf
10. https://agriculture.ec.europa.eu/common-agricultural-policy/financing-cap/assurance-and-audit/managing-payments_en
11. https://www.legislation.gov.uk/eur/2014/640/article/2
12. https://www.lawinsider.com/dictionary/claim-year
13. https://www.ifrs.org/news-and-events/news/2014/06/iasb-issues-amendments-to-ias-16-and-ias-41-for-bearer-plants/
14. https://www.ifrs.org/issued-standards/list-of-standards/ias-41-agriculture/
15. https://www.ifrs.org/issued-standards/list-of-standards/ias-8-accounting-policies-changes-in-accounting-estimates-and-errors/
16. https://www.accaglobal.com/gb/en/student/exam-support-resources/dipifr-study-resources/technical-articles/ias-41.html
17. https://www.standardshub.in/usgaap/asc905/
18. https://egrove.olemiss.edu/aicpa_sop/7/
19. https://www.masa.ag/farm-management-software-blog/bid/108285/accounting-for-agricultural-inventories
20. https://www.accountingtools.com/articles/accounting-for-crops
21. https://www.accountingtools.com/articles/crop-development-costs
22. https://www.law.cornell.edu/cfr/text/7/457.8
23. https://www.law.cornell.edu/cfr/text/7/457.158
24. https://www.law.cornell.edu/cfr/text/7/457.153
25. https://www.law.cornell.edu/cfr/text/7/930.4
26. https://www.irs.gov/publications/p225
27. https://www.fda.gov/food/food-safety-modernization-act-fsma/food-traceability-list
28. https://documents.globalgap.org/documents/220929_IFA_Smart_PCs_FV_v6_0_Sep22_en.pdf
29. https://documents.globalgap.org/documents/240902_IFA_GFS_PCs_FV_v6_0_Aug24_en.pdf
30. https://documents.globalgap.org/documents/220929_GG_GR_Rules_for_IP_v6_0_Sep22_en.pdf
31. https://www.globalgap.org/news-and-press/us-ifa-v6-national-interpretation-guideline-published/
32. https://president.az/az/articles/view/33663
33. https://www.azernews.az/nation/175371.html

**Universitet / xərc tədqiqatları**
34. https://coststudyfiles.ucdavis.edu/uploads/pub/2023/11/13/2023organicapplesccfullfinal-nov23.pdf
35. https://coststudyfiles.ucdavis.edu/uploads/cs_public/90/2f/902faeaa-5024-413d-92dd-927002909580/peachesvs09.pdf
36. https://wpcdn.web.wsu.edu/cahnrs/uploads/sites/5/TB106E_2024-Honeycrisp-Enterprise-Budget.pdf
37. https://appliedecon.oregonstate.edu/sites/agscid7/files/oaeb/pdf/aeb0066.pdf
38. https://www.extension.iastate.edu/agdm/wholefarm/html/c6-34.html
39. https://www.extension.iastate.edu/agdm/wholefarm/html/c3-20.html
40. https://www.extension.iastate.edu/agdm/wholefarm/html/c3-26.html

**ERP / mühasibat sistemləri**
41. https://learn.microsoft.com/en-us/dynamics365/business-central/design-details-cost-adjustment
42. https://learn.microsoft.com/en-us/dynamics365/business-central/finance-how-specify-posting-periods
43. https://learn.microsoft.com/en-us/dynamics365/business-central/finance-how-to-work-with-inventory-periods
44. https://learn.microsoft.com/en-us/dynamics365/business-central/finance-define-and-allocate-costs
45. https://erpsoftwareblog.com/2026/07/dynamics-365-farm-accounting-configuration/ (Microsoft partnyoru; rəsmi sənəd deyil)
46. https://erpsoftwareblog.com/2026/08/dynamics-365-grower-accounting-configuration/
47. https://help.sap.com/doc/af8091a86fba483990e77ca3c7472228/SHIP/en-US/dddd8ddce4364f02902f26f17550440b.pdf
48. https://erpcorp.com/sap-controlling-blog/actual-costing-with-sap-material-ledger
49. https://docs.oracle.com/cd/E26228_01/doc.93/e21775/ch_ud_frz_costs.htm
50. https://redwingsoftware.com/home/how2/agriculture/content/management-accounting.htm

**Ferma idarəetmə proqramları**
51. https://tractionag.com/
52. https://www.tractionag.com/role/advanced-farm-management
53. https://www.tractionag.com/blog/essential-farm-accounting-terms-explained
54. https://success.tractionag.com/knowledge/how-do-i-allocate-expenses-to-multiple-years-farm-equipment
55. https://success.tractionag.com/knowledge/how-do-i-set-up-crop-year-zone-management-in-traction
56. https://success.tractionag.com/knowledge/how-do-i-manage-harvest-loads-and-scale-tickets
57. https://success.tractionag.com/knowledge/how-do-i-enter-initial-or-carryover-product-inventories-into-traction
58. https://success.tractionag.com/knowledge/how-do-you-enter-initial-harvested-crop-inventory-from-the-previous-year
59. https://success.tractionag.com/knowledge/how-do-i-deal-with-transactions-from-2020-posting-in-2021
60. https://conservis.ag/why-a-comprehensive-cost-of-production-is-critical-on-farm/ (301 yönləndirmə; yalnız snippet — zəif sübut)
61. https://help.farmbrite.com/help/season-start
62. https://help.farmbrite.com/help/completing-plantings
63. https://help.farmbrite.com/help/crops-fields
64. https://help.farmbrite.com/help/traceability-from-harvest-to-sale
65. https://help.farmbrite.com/help/tracking-inventory-in-lots
66. https://www.tend.com/feature/crop-library
67. https://www.tend.com/feature/farm-inventory-management
68. https://www.tend.com/feature/produce-traceability-software
69. https://www.croptracker.com/blog/the-mock-recall-report-blog.html
70. https://www.croptracker.com/product/farm-management-software/harvest-yield-records.html
71. https://www.agrivi.com/blog/digital-agriculture/specialty-crop-farm-management-block-level-data/
72. https://www.agrivi.com/blog/cost-per-hectare-calculation-farm-management-fms/
73. https://www.agrivi.com/blog/farm-management-with-understanding-of-growing-period-occurrence/
74. https://docs.harvestprofit.com/article/101-add-overhead-expenses
75. https://docs.harvestprofit.com/article/154-faq
76. https://www.harvestprofit.com/
77. https://www.agworld.com/eu/resources/customers/mcnab-orchards/
78. https://hectre.com/crops/apples/
79. https://www.innovint.us/expert-talks/winery-cost-accounting/
80. https://agtech.folio3.com/crop-management-software/agronomy-management/
81. https://uncommonfarms.com/blog/specialty-crop-accounting/
82. https://peoplescompany.com/blog/farm-overhead-costs-accounting-for-the-full-picture
83. https://www.dummies.com/article/business-careers-money/business/accounting/general-accounting/two-joint-cost-allocation-methods-in-cost-accounting-164988/

**Cəhd edildi, oxunmadı (sübut kimi işlədilməyib):** msdynamicsworld.com (403), academy.granular.ag (DNS), AAEA handbook fəsil 9 (DNS / 403), SFASU SOP 85-3 (403), eGrove SOP 85-3 PDF (403), MSU FFSC (bloklu), extension.psu.edu (405), azertag.az (403), web.archive.org (bloklu).

### İkinci web raundu (boşluqlar) — açılmış mənbələr
Xam nəticə: `xam-menbeler/web-arasdirma-2-bosluqlar.md` (orada tam siyahı var). PDF-lərdən sitatlar hərfidir; HTML səhifələrdən gələnlər xülasə alətindən keçib, yüngül parafraz ola bilər.

**FarmERP**
84. https://www.farmerp.com/farm-management-software
85. https://www.farmerp.com/digital-transformation-in-agriculture/grow-10x/
86. https://www.farmerp.com/blog/farm-accounting-software-reporting-and-financial-management/
87. https://www.farmerp.com/blog/crop-management-system-vs-manual-crop-tracking/
88. https://www.farmerp.com/blog/streamlining-post-production-operations-for-a-profitable-agribusiness/

**Trimble / PTx / Farm Works**
89. https://www.farmworks.com/files/manuals/FW_Accounting_English.pdf (Farm Works Accounting User Guide, 2015)
90. https://www.ptxag.com/us/en/resources/product-resources/FarmENGAGE-Crops-and-Crop-Seasons.html → https://cdn.bfldr.com/7M6SII1K/as/b63wgcnh82qrmh5f5kqb55q/Crops_and_Crop_Seasons
91. https://www.ptxag.com/us/en/resources/product-resources/FarmEngage-Field-Manager.html
92. https://www.ptxag.com/us/en/resources/product-resources/FarmENGAGE-Crop-Zone-Activities.html

**AgriWebb**
93. https://help.agriwebb.com/en/articles/3153281-reporting-guide
94. https://help.agriwebb.com/en/articles/3791657-paddock-cost-of-production-and-gross-margin-report

**Cornell**
95. https://rvpadmin.cce.cornell.edu/uploads/doc_850.pdf
96. https://db.nyfvi.org/documents/2897.pdf
97. https://publications.dyson.cornell.edu/outreach/extensionpdf/2006/Cornell_AEM_eb0611.pdf

**Penn State**
98. https://agsci.psu.edu/research/centers-facilities/extension/frec/resources/tree-fruit-budgets
99. https://agsci.psu.edu/research/centers-facilities/extension/frec/resources/tree-fruit-budgets/fresh-market-apple-production-with-mating-disruption.pdf

**IAS 2 / IAS 41**
100. https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2021/issued/part-a/ias-2-inventories.pdf
101. https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2021/issued/part-a/ias-41-agriculture.pdf
102. https://www.moore-global.com/services/ifrs/ias-2-inventories/

**Agrivi / Granular / Business Central tətbiqləri**
103. http://docs.agrivi.com/brochures/farm_management.pdf
104. https://en.wikipedia.org/wiki/Granular_Inc.
105. https://marketplace.microsoft.com/en-us/product/PUBID.revolutionsoftware%7CAID.rw_easy_agrotrade%7CPAPPID.1b330d18-ab52-41a7-b053-87c7d5f6e383
106. https://marketplace.microsoft.com/en-us/product/PUBID.foodware365%7CAID.grower_return%7CPAPPID.8219f535-1117-473d-bd15-98232deca0b2

**İkinci raundda oxunmayanlar:** Granular (giriş tətbiqinə yönləndirir; help-center Zendesk sign-in), Agrivi help-center (Zendesk sign-in; help/support subdomenləri cavab vermir), extension.psu.edu (405), Trimble How-To Central (301 → ana səhifə), Cornell Dyson brokoli büdcəsi (301), PwC aqrar aktivlər bələdçisi (403).
