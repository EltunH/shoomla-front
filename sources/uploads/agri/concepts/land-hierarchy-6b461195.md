---
title: "Land hierarchy (konfiqurasiya edilə bilən torpaq sxemi)"
type: concept
status: stale
created: 2026-05-19
updated: 2026-09-23
sources:
  - "[[sources/2026-05-18-fm-architecture-research]]"
  - "[[sources/2026-05-18-fms-prd-techspec]]"
tags: [domain-model, land-hierarchy, schema]
---

# Land hierarchy

> ⚠ **LINT 2026-09-23:** aşağıdakı `Organization → Farm → Site → Parcel → Block → …` ağacı erkən (May 2026) modeldir. Kanon: **Org → Bağ → Meyvə (törəmə ad qatı) → Kvartal → Seksiya → Cərgə → Ağac** — [[texniki-hesabat/_konvensiya]] §2, [[texniki-hesabat/03-modullar/3.03-land]], prototip [[claude_design_logic_view/wiki/concepts/Land Hierarchy]]. «Parsel» ayrıca səviyyə deyil (Parsel≡Kvartal, Blok≡Seksiya — yalnız ad seçimi, [[claude_design_logic_view/wiki/Decisions]]); Site / Bed / Field səviyyələri yoxdur. SoftFarm dəlilləri referans kimi qalır.

> ~~agri sistemində torpaq strukturu **konfiqurasiya edilə bilən** çoxsəviyyəli sxemdir. Müştəri öz iyerarxiyasını seçir; adlandırma da dəyişə bilər.~~ → **LINT 2026-09-23:** səviyyələr sabitdir (yuxarıdakı kanon); yalnız səviyyə **adları** sərbəst mətn/konfiqdir (⚡SRS-v2 #47, 07-14).

## Tam ağac

```
Organization
  └── Farm                    (Quba, Şamaxı, ...)
       └── Site               (bağ sahəsi, soyuducu obyekt, sex)
            └── Parcel        (xəritədə polygon + area)
                 └── Block / Kvartal       (əsas crop management unit)
                      └── Sub-block / Section   (optional)
                           └── Row / Cərgə      (optional)
                                └── Bed         (optional, tərəvəz/istixana)
                                     └── Tree / Plant  (optional, advanced)
```

## Səviyyə-səviyyə izah

### Organization
- ~~Tək sətir indi. Multi-tenant gələcək.~~ → **LINT 2026-09-23:** agri başqa bağlara **satılan məhsuldur** (owner 2026-08-11) — shared-schema `org_id` + **RLS Faz 0-dan** ([[decisions/0012-rls-faz0]]); org-lar superadmin CLI ilə yaradılır ([[decisions/0016-platform-admin]], 2026-09-22).
- Bax: [[decisions/0006-multi-farm-single-tenant]] (köhnə).

### Farm
- Biznes/əməliyyat vahidi.
- "Farm həmişə torpaq demək deyil. Bəzən biznes vahididir." (FM araşdırması)
- Misal: Quba Alma Bağı, Şamaxı Üzüm Bağı, Quba Soyuducu Kompleksi.
- 🆕 **SoftFarm dəlili (2026-06-17)**: rəqibin **Branch (відділення)** = biznesin yuxarı-səviyyə bölməsi (name=kənd/lokasiya + description=sahə), References → Branches-də idarə olunur ([[sources/2026-06-17-softfarm-initial-settings-branches]]). agri **Farm** səviyyəsinə uyğun gəlir; SoftFarm effektiv ierarxiyası Branch → Field → Land Plot.

### Site
- Fiziki lokasiya. farmOS terminologiyasına yaxın.
- Misal: bağ sahəsi, soyuducu obyekti, çeşidləmə sexi, qurutma sexi.

### Parcel
- Xəritədə **sərhədi olan** torpaq.
- Data: name/code, area, GPS polygon, ownership/lease, soil type, irrigation availability, region/village, status.
- Bir parsel bir crop demək deyil — içində bir neçə block ola bilər.
- 🆕 **Torpaq icarəsi/tenure (2026-06-17, SoftFarm Cadastre)**: rəqib tam **icarə idarəetmə** alt-sistemi göstərir — orendодавci/contraqent (fiz/hüquqi şəxs) → icarə müqaviləsi (başlama/bitmə + sənədlər/skan) → kadastr nömrəsi → parcel polygon; xəritə icarə müddətinə görə rənglənir; Excel-dən kadastr nömrələrinin toplu importu; "müqaviləsiz", "icarə bitir", "icarəyə götürülmüş/verilmiş" hesabatları ([[sources/2026-06-17-softfarm-cadastre-land-accounting]]). agri-də yalnız tək "ownership/lease" sahəsi var → namizəd entity-lər: `landlords/counterparties`, `lease_contracts`, parcel `cadastral_number`. AZ üçün vacib ola bilər (Q20, Q10).
- 🆕 **SoftFarm dəlili (2026-06-17)**: rəqib GIS xəritədə polygon çəkməyi / GPS track import + **polygon-dan avtomatik sahə hesablama** + **field↔ferma məsafəsi** dəstəkləyir ([[sources/2026-06-17-softfarm-field-map]]). agri-də bu GIS UI **yoxdur** — namizəd, MVP scope açıq (Q14).
- 🆕 **Sahə dəqiqliyi (2026-06-17)**: SoftFarm mobil GPS ölçmə (perimetr boyu gəzmə → area+perimeter → KML) təklif edir, çünki **kadastr sahəsi ≠ faktiki sahə** və input xərcləri sahəyə görə hesablandığından bu artıq-ödənişə səbəb olur ([[sources/2026-06-17-softfarm-mobile-field-measurement]]). → Namizəd Parcel sahələri: `documented_area` vs `measured_area`, `perimeter`, polygon mənbəyi (manual/GPS/KML).
- 🆕 **Web field map detalı (2026-06-17)**: KML import və ya manual polygon (auto area); tarla atributları **field number, branch, natural zone (təbii zona), soil type**; **exclusion zone (окілок/island)** = sahə daxilində boşluq (yol/gölməçə) → net area ondan çıxılır → polygon modeli **multipolygon/holes** dəstəkləməlidir; References → Пункт поля ilə redaktə ([[sources/2026-06-17-softfarm-field-map-web-detailed]]).
- 🆕 **Kontur versiyalama (2026-06-17)**: sahə sərhədi zamanla dəyişir (заболочування, яр, лісосмуга) → SoftFarm köhnə konturu **arxivləşdirir**, yenisi ilə əvəz edir, köhnəsi detal səhifədə qalır və istənilən vaxt istifadə oluna bilər ([[sources/2026-06-17-softfarm-field-map-area-overview]]). → agri Parcel geometriyası **tək dəyişkən polygon deyil, versiyalı** olmalıdır (`parcel_contours` effective dates / archived) — mübahisə/tarix üçün. Display: legend `land_use_type` + crop.

### Block / Kvartal
- **Bağçılıqda ən vacib idarəetmə vahidi**.
- Data: crop, variety, planting year, area, tree count, row count, spacing, irrigation type, rootstock, status, expected yield.
- Misal:
  ```
  Quba Farm → Parsel A
    → Kvartal A1: Golden alma, 2018 əkim, damcı suvarma
    → Kvartal A2: Fuji alma, 2020 əkim
    → Kvartal A3: Gala alma, 2021 əkim
  ```
- Əsas əməliyyatlar (dərmanlama, gübrələmə, budama, suvarma, scouting, harvest, xərc) **kvartal səviyyəsində** gedir.

### Field / Sahə
- Taxıl, tərəvəz, açıq sahə əkinləri üçün.
- USDA acreage reporting modelinə yaxın.
- Sistemə **ayrı yox** — `block` ilə eyni səviyyədə **Land Unit Type** kimi:
  ```
  type ∈ { FIELD, BLOCK, PARCEL, GREENHOUSE_ZONE, ORCHARD_SECTION, VINEYARD_BLOCK }
  ```

### Sub-block / Section (optional)
- Böyük sahənin alt hissəsi.
- Real ehtiyac:
  - Kvartal A1-in yarısı xəstəlik gördü.
  - Sahənin 3 ha-ı başqa sortdur.
  - Eksperimental hissə.
  - Suvarma problemi olan hissə.

### Row / Cərgə (optional)
- Bağ və üzümçülükdə.
- Lazımlıq: dərmanlama hansı cərgələrdə getdi, məhsul hansı cərgədən yığıldı, xəstəlik hansı cərgədə.
- **MVP**: əvvəl `row_count` + `row_spacing` + `plant_spacing` cədvəldə saxla; sonra ehtiyac olsa individual `rows` cədvəli aç.

### Bed (optional)
- Tərəvəzçilik, istixana, nursery, yüksək sıxlıqlı əkin.
- Misal:
  ```
  Istixana 1 → Zone A → Bed 1, Bed 2, Bed 3
  ```

### Tree / Plant (optional, advanced)
- Ən xırda səviyyə. **MVP-də məcburi DEYİL** (50-100 ha bağda minlərlə ağac → data entry ağırlaşar).
- Lazım olduqda: ağac xəstədir, ağac quruyub, ağac üzrə məhsuldarlıq izlənir.
- Data model **dəstəkləyir**, amma UI/forms məcbur etmir.

## "Cız" termini

FM araşdırması: *"Cız" sözünü kənd təsərrüfatı data-model terminologiyasında dəqiq təsdiqləyə bilmədim. Yerli dildə "çizgi/xətt/şırım/sıra" mənasında işlənirsə, onu ayrıca əsas entity etməzdim."*

→ **Real fermer/agronom ilə dəqiqləşdirilməli.** Hələlik `Row` və ya `Furrow/Şırım` alias kimi saxlanılır.

## Torpaq atributları — namizəd sahələr (SoftFarm-dan müşahidə)

Rəqib **SoftFarm Online Service** plot səviyyəsində bu agronomik atributları toplayır ([[sources/2026-06-17-softfarm-add-field]]):

| Atribut | Tərif | agri-də mövcud? |
|---|---|---|
| Soil type | dropdown (məs. "Typical chernozem") | qismən (Parcel-də "soil type" qeyd olunub) |
| Area (ha) | sahə | bəli |
| **Stoniness (%)** | üst 30 sm qatda daş faizi | ❌ yox — namizəd |
| **Land slope (%)** | meyl | ❌ yox — namizəd |
| **Water condition** | dropdown (məs. "periodic leaching") | ❌ yox — namizəd |
| Note | sərbəst mətn | ümumi pattern |

> Bunlar **qərar deyil**, potensial əlavə sahələrdir. Real fermer/agronom təsdiqi ilə MVP-yə daxil ediləcəyi sonra qərarlaşacaq.

> 🆕 Rəqib SoftFarm bu statik atributlardan əlavə **spatial torpaq xəritələri (kartoqramlar)** qurur — georeferans nöqtə nümunələrindən kriging interpolyasiya ilə (məs. torpaq sıxlığı) ([[sources/2026-06-17-softfarm-cartograms]]). Bu, precision-ag (post-MVP); point soil probe ([[sources/2026-06-17-softfarm-soil-probe]]) ilə tamamlanır.

> ⚠ Struktur fərqi: SoftFarm cəmi **iki səviyyə** (`Field → Land Plot`) istifadə edir, agri isə konfiqurasiyalı **çox-səviyyəli** model seçib. Bu, agri-nin daha mürəkkəb olduğunu göstərir — MVP-də neçə səviyyənin defolt aktiv olacağı [[syntheses/open-questions]] Q-larına bağlıdır. → **LINT 2026-09-23:** həll — sabit kanon iyerarxiya, Seksiya optional (yuxarıdakı qeyd).

## Referans modellər (təsdiq tələb edən)

| Model | Strukturu |
|---|---|
| USDA acreage reporting | `Farm → Tract → Field → Subfield` |
| Oracle JD Edwards Grower | `Farm → Block → Harvest` |
| LPIS (EU) | geospatial parcel reference DB |
| farmOS | Asset (Land, Plant, Animal, Equipment, ...) + Log |
| AgriERP | Operations (Land Parcel, Soil Sampling, Soil Bed, ...) + Crop Management |

Mənbələrin rəsmi linkləri yoxlanmalı — bax: [[sources/2026-05-18-fm-architecture-research]] qeyd-şərtlər.

## Bağlantılar

- [[decisions/0003-domain-model]]
- [[concepts/crop-season]]
- [[concepts/farm-management-reference-models]]
