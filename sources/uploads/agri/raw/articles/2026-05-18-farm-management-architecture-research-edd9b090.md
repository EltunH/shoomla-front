---
source_type: chat-research
provided_by: user
captured: 2026-05-18
status: prototype-draft
note: "İstifadəçi tərəfindən söhbətdə paylaşılan araşdırma çıxarışı. Prototip xarakterlidir, səhvlər ola bilər. Final documentation yazılarkən referans mənbələrindən biri kimi istifadə olunacaq."
---
yay
# Farm Management System — arxitektura araşdırması (prototip)

> İstifadəçi tərəfindən paylaşılan ilkin araşdırma. Verbatim qorunur. Final qərar deyil.

Düzdür, bunu yalnız soyuducu-anbar kimi qursanız, məhsul dar qalacaq. İndi baxıram: farm-management sistemlərində torpaq/əkin strukturunu adətən hansı vahidlərə bölürlər və bunu modulyar proqram arxitekturasına necə çevirmək olar.

İlk tapıntı: burada vahid universal terminologiya yoxdur. USDA modeli "farm → tract → field/subfield" deyir; JD Edwards/Oracle grower modeli "farm → block → harvest" deyir; LPIS isə geospatial "agricultural parcel/reference parcel" üzərindən gedir. Ona görə sistemdə terminləri sərt yox, konfiqurasiya edilən hierarchy kimi qurmaq daha düzgün görünür.

Thought for 1m 13s

Düzdür. Sistemi "soyuducu anbar proqramı" kimi yox, "farm operations platform" kimi düşünmək lazımdır. Soyuducu/anbar isə bunun içində Facility / Storage / Rental / Inventory modulu ola bilər. Belə qursan, sabah həm kənd təsərrüfatında qalır, həm də bəzi modulları başqa bizneslərə çıxarmaq olur.

## 1. Fakt: farm-management sistemində tək model yoxdur

Araşdırmada gördüyüm əsas fakt budur: kənd təsərrüfatı sistemlərində vahid universal terminologiya yoxdur.

Məsələn, USDA acreage reporting modelində struktur Farm → Tract → Field → Subfield kimi gedir; USDA data standard-da farm daxilində tract, field və subfield-lərin crop acreage məlumatı saxlanıldığı göstərilir.

Oracle JD Edwards Grower Management isə başqa model istifadə edir: Farm → Block → Harvest. Orada farm bir və ya bir neçə block-dan ibarət ola bilər, block farm içində torpaq sahəsi kimi izah olunur, harvest isə həmin block-un müəyyən growing cycle/season üzrə istifadəsidir.

LPIS — Land Parcel Identification System — isə əsasən geospatial parcel bazasıdır: kənd təsərrüfatı parcel-lərini xəritədə qeyd etmək, uyğun sahəni locate etmək və maximum eligible area hesablamaq üçün istifadə olunur.

Nəticə: sənin sistemində "parsel, kvartal, sahə, cərgə, sıra, ağac" kimi terminləri sərt kodlamaq səhv olar. Ən düzgün yanaşma: konfiqurasiya edilə bilən land hierarchy.

## 2. AgriERP-dən çıxan faktiki modul siqnalı

AgriERP public product səhifəsində agriculture ERP üçün əsas modullar belə göstərilir: Financial Management, Inventory Management, Operations Management, Crop Management, Shipping & Packing Management, Sales & Contracting, Livestock Management. Operations hissəsində Farm Dashboard/map, Plantation Management, Land Parcel Management, Soil Sampling, Soil Preparation/Soil Bed, Planning Activities, Harvest Activities, Scouting Activities, Work Orders var.

Crop Management hissəsində isə crop/season planning, crop/season management, crop protection, fertilizer application, pesticide application, fieldwork execution, offline capability göstərilir.

AgriERP crop səhifəsində crop growth/health monitoring, irrigation/fertilization/pest control scheduling, crop rotation, planting/harvesting schedule, yield forecasting qeyd olunur.

Bu faktiki olaraq sənin ideyanı təsdiqləyir: əsas nüvə torpaq + crop season + əməliyyat + input + harvest + inventory + finance olmalıdır.

## 3. Sənin sistem üçün düzgün ümumi model

Mən bunu belə qurardım:

```
Organization / Tenant
  ↓
Farm / Business Unit
  ↓
Site / Location
  ↓
Land Parcel / Facility / Structure
  ↓
Block / Kvartal / Field
  ↓
Sub-block / Plot / Section
  ↓
Row / Bed / Tree / Plant
  ↓
Crop Season / Harvest Cycle
  ↓
Tasks / Inputs / Observations / Harvest / Inventory / Finance
```

Bu modelin üstünlüyü:
Farm-specific qalır, amma bəzi hissələr generic işləyir.

Məsələn:

| Modul | Agriculture istifadəsi | Başqa biznesə uyğunlaşa bilər? |
|---|---|---|
| Facility | soyuducu, istixana, emal sexi | bəli |
| Storage | məhsul, palet, yeşik, lot | bəli |
| Rental | anbar otağı icarəsi, torpaq icarəsi | bəli |
| Inventory | gübrə, dərman, məhsul, qablaşdırma | bəli |
| Finance | gəlir, xərc, borc, payment | bəli |
| Task/Work Order | dərmanlama, suvarma, budama | qismən |
| Crop Season | alma sezonu, üzüm sezonu | yalnız agriculture |
| Land Parcel/Block/Row | bağ/sahə idarəsi | əsasən agriculture |

Yəni architecture belə olmalıdır:
Core platform generic, amma domain modules agriculture-specific.

## 4. Terminləri düzgün başa düşək

### Farm / Təsərrüfat

Farm ən yuxarı kənd təsərrüfatı əməliyyat vahididir. Oracle JD Edwards-də farm məhsul harvest-i processing/purchasing entity-yə verən entity kimi izah olunur; həm internal farm, həm external supplying farm ola bilər.

Sənin sistemdə farm bu ola bilər:

- Quba Alma Bağı
- Şamaxı Üzüm Bağı
- Quba Soyuducu Kompleksi
- Müştəriyə məxsus xarici təsərrüfat

Burada kritik məsələ: farm həmişə torpaq demək deyil. Bəzən biznes vahididir.

### Site / Location

Bu termini sənin sistemə əlavə etmək vacibdir. Çünki səndə tək torpaq olmayacaq:

- Quba bağ sahəsi
- Şamaxı bağ sahəsi
- Soyuducu obyekt
- Çeşidləmə sexi
- Qurutma sexi
- Dondurma sexi

FarmOS modelində "Assets" kimi Land, Plants, Animals, Equipment, Structures, Water, Material göstərilir; land asset-lər fields, properties, beds, paddocks kimi idarə olunan yerləri təmsil edə bilir.

Bu sənə deyir ki, "torpaq" və "struktur" eyni ümumi konsept altında asset/location kimi modelləşdirilə bilər.

### Parcel / Parsel

Parsel adətən xəritədə sərhədi olan torpaq vahididir. LPIS kontekstində agricultural parcels reference database kimi saxlanılır və eligible agricultural land-i locate etmək üçün istifadə olunur.

Sənin sistemdə parsel belə ola bilər:

- Parsel A — 12.5 ha
- Parsel B — 8.2 ha
- Parsel C — 4.7 ha

Parselin əsas data-ları:

- name/code
- area
- GPS polygon
- ownership / lease status
- soil type
- irrigation availability
- region/village
- active/inactive

Vacib: parsel hər zaman bir crop demək deyil. Bir parsel içində bir neçə block və ya fərqli crop ola bilər.

### Block / Kvartal

Bağçılıqda ən vacib idarəetmə vahidi çox vaxt block/kvartal olur. Oracle sənədində "farm is divided into sections, commonly referred to as blocks" deyilir; block bir farm-a bağlı olur və bir block-un birdən çox harvest record-u ola bilər.

Sənin alma/üzüm bağında kvartal belə ola bilər:

```
Quba Farm
  → Parsel A
    → Kvartal A1: Golden alma, 2018 əkim, damcı suvarma
    → Kvartal A2: Fuji alma, 2020 əkim
    → Kvartal A3: Gala alma, 2021 əkim
```

Kvartalın əsas data-ları:

- crop
- variety
- planting year
- area
- tree count / vine count
- row count
- spacing
- irrigation type
- rootstock
- status
- expected yield

Sənin sistemdə əsas əməliyyatlar kvartal üzərində getməlidir: dərmanlama, gübrələmə, budama, suvarma, scouting, harvest, xərc.

### Field / Sahə

Field daha çox taxıl, tərəvəz, açıq sahə əkinləri üçün uyğun termindir. USDA acreage reporting-də field tract daxilində crop groupings planted ola bilən land kimi verilir.

Məsələn:

- Sahə 01 — buğda
- Sahə 02 — kartof
- Sahə 03 — yonca

Bağ üçün "field" əvəzinə "block/kvartal" daha praktikdir. Amma sistemdə ikisini ayırmaq yox, Land Unit Type kimi saxlamaq daha ağıllıdır:

- FIELD
- BLOCK
- PARCEL
- GREENHOUSE_ZONE
- ORCHARD_SECTION
- VINEYARD_BLOCK

### Subfield / Sub-block / Section

Bu, böyük sahəni daha xırda idarəetmə hissələrinə bölmək üçündür. USDA modelində field/subfield anlayışı var.

Sənin sistemdə bu lazımdır, çünki real həyatda belə hallar olacaq:

- Kvartal A1-in yarısı xəstəlik gördü
- Sahənin 3 hektarı başqa sortdur
- Eyni kvartalda eksperimental hissə var
- Bir hissədə suvarma problemi var

Oracle harvest suffix anlayışı da buna yaxındır: eyni block içində subsection/experimental farming hissəsini fərqləndirmək üçün harvest suffix istifadə oluna bilir.

### Row / Sıra / Cərgə

Sıra/cərgə bağlarda və üzümçülükdə vacibdir. FAO orchard layout bölməsində orchard planlamada row direction, spacing, waterways/drains, wind protection, block access kimi qərarların verilməli olduğu qeyd olunur.

Sənin sistemdə row/cərgə bu deməkdir:

```
Kvartal A1
  → Cərgə 1
  → Cərgə 2
  → Cərgə 3
```

Cərgə səviyyəsi nə vaxt lazımdır?

- dərmanlama hansı cərgələrdə edildi
- budama hansı cərgələrdə bitdi
- məhsul hansı cərgədən yığıldı
- xəstəlik hansı cərgədə görüldü
- işçi hansı cərgədə işlədi

Amma MVP-də bütün cərgələri ayrıca yaratmaq ağır ola bilər. Əvvəl sadə saxla:

- row_count
- row_spacing
- plant_spacing
- optional row records

Yəni əvvəl cərgə sayı və spacing saxla, sonra real ehtiyac çıxsa individual row records əlavə et.

### Bed / Soil Bed / Lək / Yataq

Bed əsasən tərəvəzçilik, istixana, nursery və yüksək sıxlıqlı əkinlər üçün vacibdir. AgriERP Operations Management hissəsində "Soil Preparation / Soil Bed" ayrıca qeyd olunub.

Məsələn:

```
Istixana 1
  → Zone A
    → Bed 1
    → Bed 2
    → Bed 3
```

Meyvə bağında bed hər zaman lazım olmaya bilər. Amma sistemdə "Land Unit Type = BED" kimi dəstək vermək ağıllıdır.

### Tree / Plant / Ağac

Ağac səviyyəsi ən xırda səviyyədir. Bunu əvvəldən məcburi etmək risklidir. Çünki 50-100 hektar bağda minlərlə ağac olacaq və data-entry ağırlaşacaq.

Amma bəzi hallarda lazımdır:

- ağac xəstədir
- ağac quruyub
- ağac dəyişdirilib
- ağacdan nümunə götürülüb
- ağac üzrə məhsuldarlıq izlənir

farmOS Plant asset-ləri həm "field of corn" kimi plant group, həm də nursery kimi individual plant səviyyəsində modelləşdirə bilir.

2024-də published precision orchard research də qeyd edir ki, orchard-lar adətən large block-level idarə olunur, amma individual plants fərqli ehtiyaclara malik ola bilər; tree-level localization precision fertilization kimi qərarlar üçün istifadə oluna bilər.

Mənim qərarım: MVP-də individual tree məcburi olmasın. Amma data model gələcəkdə bunu dəstəkləsin.

### Crop Season / Harvest Cycle / Mövsüm

Bu çox vacib anlayışdır. Torpaq fiziki obyektdir, amma crop season əməliyyat dövrüdür.

Oracle-da harvest "block-un müəyyən growing cycle period üçün istifadəsi" kimi izah olunur. Həmin harvest record üzərində əməliyyatlar, materiallar, expected yield, accumulated costs, quality, deliveries, spray activities və grower payment schedule izlənir.

Sənin sistemdə belə olmalıdır:

- Kvartal A1 — fiziki torpaq/bağ hissəsi
- 2026 Alma Sezonu — crop season
- 2027 Alma Sezonu — ayrı crop season

Niyə ayrı olmalıdır?

Çünki eyni kvartalda hər il fərqli data olacaq:

- 2026 xərc
- 2026 dərmanlama
- 2026 məhsul
- 2026 gəlir
- 2026 zərər
- 2027 xərc
- 2027 məhsul

Əgər bunu ayırmasan, hesabatlar qarışacaq.

## 5. Əsas agriculture software data modeli

Mənim sənə təklif etdiyim faktlara uyğun nüvə budur:

### A. Land & Facility Registry

- Farm
- Site
- Land Parcel
- Block / Field / Greenhouse Zone
- Row / Bed / Tree optional
- Facility / Warehouse / Cold Room

Bu həm torpağı, həm də soyuducunu idarə edir.

### B. Crop Planning

- Crop
- Variety
- Season
- Planting
- Expected yield
- Planting date
- Harvest window
- Irrigation plan
- Fertilizer plan
- Pesticide plan

AgriERP crop module-da crop/season planning, crop protection, fertilizer/pesticide application və fieldwork execution göstərilir.

### C. Operations / Work Orders

- Task
- Work order
- Assigned worker
- Equipment
- Input material
- Start/end date
- Status
- Cost
- Evidence/photo

farmOS-da Logs event-ləri təmsil edir; activity, observation, input, harvest, seeding, transplanting, lab test, maintenance kimi log növləri var.

Bu çox düzgün modeldir: hər iş "log/event" olmalıdır.

### D. Inputs / Materials

- Seed
- Fertilizer
- Pesticide
- Fuel
- Water
- Packaging material
- Crate/box/pallet

farmOS Material asset-ləri inventory üçün istifadə edə bilir; input logs isə fertilizer/feed kimi resource-ların asset-ə tətbiqini yazır.

Bu sənə lazımdır, çünki real farm profit hesablamaq üçün tək məhsul yox, input xərcləri də izlənməlidir.

### E. Scouting / Observation

- Disease observation
- Pest observation
- Weather damage
- Soil moisture
- Plant health
- Photo
- GPS point
- Severity
- Recommendation

AgriERP Crop Protection səhifəsində pest/disease tracking və weather monitoring qeyd olunur.

Bu modul MVP-də sadə ola bilər: "problem qeydiyyatı + şəkil + yer + status".

### F. Harvest

- Harvest event
- Crop season
- Block/row
- Gross weight
- Net weight
- Crate count
- Quality grade
- Worker/team
- Destination

farmOS Harvest Logs məhsulun asset-dən götürülməsini qeyd edir; bəzi hallarda bir asset bir neçə harvest verə bilər, məsələn alma yığımı kimi.

Bu sizin biznes üçün vacibdir: alma/üzüm bir dəfə yox, mərhələli yığıla bilər.

### G. Post-harvest / Storage / Processing

- Lot / Batch
- Storage location
- Cold room
- Temperature
- Humidity
- Entry date
- Exit date
- Shrinkage / loss
- Sorting
- Packing
- Processing

AgriERP warehouse səhifəsində lot number-ların origin, quality və expiry date izləmək üçün istifadə olunduğu, batch tracking-in pesticide/fertilizer kimi item-lar üçün də mümkün olduğu yazılıb.

Bu modul səndə həm soyuducu üçün, həm də məhsul izlənməsi üçün lazımdır.

### H. Finance

- Cost allocation
- Income
- Expense
- Rent contract
- Customer debt
- Supplier debt
- Payment
- Profit per season
- Profit per block
- Profit per crop

AgriERP Financial Management bölməsində general ledger, accounts payable/receivable, fixed assets, cash/banks, procurement, budgeting/reporting və grower accounting göstərilir.

Səndə ilk versiyada tam mühasibat yox, operational finance olmalıdır:

- bu kvartala nə qədər xərc getdi?
- bu sezondan nə qədər məhsul çıxdı?
- bu məhsuldan nə qədər gəlir gəldi?
- soyuducu rent gəliri nə qədər oldu?

## 6. Rent modulunu necə düşünmək lazımdır?

Sənin dediyin çox doğrudur: soyuducu/anbar məsələsini rent module kimi düşünmək olar.

Amma bunu belə adlandırma:

`Cold Storage Rent Module`

Belə adlandır:

`Asset Rental / Facility Rental Module`

Çünki sabah bunları da idarə edə bilər:

- soyuducu otağı icarəsi
- anbar sahəsi icarəsi
- torpaq icarəsi
- texnika icarəsi
- istixana sahəsi icarəsi
- emal xətti istifadəsi

Əsas model:

```
Rentable Asset
  - type: cold_room / warehouse_zone / land_parcel / equipment / facility
  - capacity
  - unit: ton / m² / ha / hour / day / month

Rental Contract
  - customer
  - asset
  - start date
  - end date
  - price rule

Price Rule
  - per ton
  - per day
  - per month
  - per m²
  - fixed
  - mixed

Invoice / Billing
  - period
  - calculated amount
  - paid/unpaid
```

Bu agriculture məhsulda qalır, amma horizontal biznesə də çıxarıla bilər.

## 7. Mənim sərt məhsul qərarım

Sən "ümumi farm manager" qurmaq istəyirsənsə, ilk data model bu 5 anlayış üzərində qurulmalıdır:

1. Asset
2. Location
3. Crop Season
4. Operation Log
5. Lot / Inventory Movement

farmOS-un modeli də buna yaxındır: əsas record keeping data types kimi Assets və Logs, əlavə olaraq Quantities, Terms, Plans, Users göstərilir.

Bu sənə çox yaxşı arxitektura dərsi verir:

Asset nədir?
Torpaq, bağ, ağac, texnika, anbar, soyuducu, heyvan, material.

Log nədir?
Nə baş verdi: dərmanlandı, sulandı, budandı, yığıldı, daşındı, saxlandı, satıldı, təmir edildi.

Bu model farm software üçün çox sağlamdır.

## 8. Sənin MVP üçün modul sıralaması

Soyuducu ilə başlamaq olar, amma sistemi aşağıdakı ardıcıllıqla qur:

### MVP 1 — Core Registry

- Organization
- Farm
- Site
- Land Parcel
- Block/Kvartal
- Crop
- Variety
- Season
- Customer/Supplier
- Worker

Bu olmadan heç nə düzgün oturmayacaq.

### MVP 2 — Operations

- Task / Work order
- Operation log
- Input usage
- Observation/scouting
- Photo/note
- Worker assignment

Bu real farm manager hissəsidir.

### MVP 3 — Harvest + Inventory

- Harvest
- Lot
- Weight
- Quality grade
- Storage movement
- Cold room entry/exit
- Loss/shrinkage

Burada soyuducu-anbar təbii şəkildə sistemə daxil olur.

### MVP 4 — Finance

- Cost per block
- Cost per season
- Rent billing
- Sales
- Expenses
- Customer debt
- Profit dashboard

### MVP 5 — Advanced

- GIS map
- Sensor integration
- Weather
- Disease prediction
- Tree-level tracking
- QR/barcode
- Mobile offline

AgriERP-də offline capability, map dashboard, land parcel management, work order generator, crop forecasting kimi şeylər var, amma bunları birinci gün etməyə çalışmaq məhsulu ağırlaşdırar.

## 9. "Parsel, sıra, cərgə, cız, kvartal" üçün yekun lüğət

| Termin | Mənası | Sistemə necə salınsın |
|---|---|---|
| Farm | təsərrüfat/biznes vahidi | əsas parent entity |
| Site | fiziki lokasiya | farm altında |
| Parcel / Parsel | xəritədə sərhədi olan torpaq | polygon + area |
| Block / Kvartal | idarə olunan bağ/sahə hissəsi | əsas crop management unit |
| Field / Sahə | əkin sahəsi | block ilə eyni səviyyədə type ola bilər |
| Sub-block / Section | böyük sahənin alt hissəsi | optional |
| Row / Sıra / Cərgə | əkin/ağac xətti | optional detail |
| Bed / Yataq / Lək | tərəvəz/istixana yatağı | optional detail |
| Tree / Plant | individual ağac/bitki | optional, advanced |
| Crop Season | həmin sahənin mövsüm üzrə crop dövrü | mütləq lazımdır |
| Harvest | məhsul yığımı hadisəsi | season-a bağlı |
| Lot / Batch | yığılmış/saxlanılan məhsul partiyası | inventory üçün vacib |
| Operation Log | görülən iş qeydi | bütün əməliyyatların əsası |

"Cız" sözünü kənd təsərrüfatı data-model terminologiyasında dəqiq təsdiqləyə bilmədim. Yerli dildə "çizgi/xətt/şırım/sıra" mənasında işlənirsə, onu ayrıca əsas entity etməzdim. Onu ya Row, ya Furrow/Şırım, ya da sadəcə local alias kimi saxlayardım. Bunu real fermer/agronom danışığında dəqiqləşdirmək lazımdır.

## 10. Sənə praktik qərar

Sistemin adı və positioning-i belə olmalıdır:

`Agriculture Operations Management System`

Yox:

`Cold Storage App`

Yox:

`Generic ERP`

Core architecture isə belə olmalıdır:

```
Agriculture Core
  - Farm
  - Land
  - Crop
  - Season
  - Operation
  - Harvest

Shared Business Modules
  - Inventory
  - Facility
  - Rental
  - Finance
  - HR/Workers
  - Audit
  - Reports
```

Bu yanaşma sənin dediyin məqsədə uyğundur: əsas məhsul kənd təsərrüfatı proqramıdır, amma içindəki rent, inventory, facility, finance kimi modullar gələcəkdə başqa bizneslərə də ayrı məhsul kimi verilə bilər.
