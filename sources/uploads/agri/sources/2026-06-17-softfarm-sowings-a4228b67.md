---
title: "SoftFarm Online Service — sowings (посіви) & crop rotation (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-sowings-croprotation]]"
tags: [competitor, reference-app, softfarm, crop-season, crop-rotation, yield]
---

# SoftFarm — sowings (посіви) & crop rotation

> TL;DR: SoftFarm-ın **"Посіви" (səpin/əkin)** modulu. Cədvəl **il + iqlim sezonu** üzrə qurulub. Hər posів (sowing): səpin tarixi, kultura, yığım tarixi, sahə, əsas məhsul, **planlanan vs faktiki məhsuldarlıq (t/ha)** + avtomatik hesablanan **ümumi yığım (gross harvest)**. Posів iki üsulla yaradılır: (1) **kultura üzrə**, (2) **сівозміна (crop rotation) sxemi üzrə** — sistem ən yaxşı **növbəti kulturanı tövsiyə edir**. Yalnız transkript faktları.

> ⚠ Mənbə: tək təlim videosu (ukraynaca ASR transkripti, rəqəmlər səs-küylü ola bilər). Tam model çıxarılmamalıdır.

## Modul yeri (IA)

- Modul adı: **Посіви** (sowings). Sol "site bar"-da **"Розміщення культур" (kulturaların yerləşdirilməsi)** alt-bölməsində.
- Cədvəl **il (роках)** və **iqlim sezonları (кліматичні сезони)** üzrə strukturlaşıb.
- Səhifəyə girəndə **bir tarla avtomatik cədvələ əlavə olunur**.
- Tarla/sahə əlavə etmə ayrı videoda → bax: [[sources/2026-06-17-softfarm-add-field]].

## Posів (sowing) yaratma — üsul 1: kultura üzrə (за культурами)

Boş cədvəl xanasına klik → forma. Sahələr:

| Sahə | Nümunə | Qeyd |
|---|---|---|
| Səpin tarixi (дата посіву) | 10.04.2016 | |
| Kultura (культура) | Буряк кормовий (yem çuğunduru) | |
| Yığım tarixi (дата збору) | 8 sentyabr | |
| Sahə (площа) | öncədən təyin olunub | tarladan gəlir |
| Əsas məhsul (основна продукція) | yem çuğunduru | kulturadan avtomatik |
| **Planlanan məhsuldarlıq** (заплан. врожайність) | 40.11 t/ha | |
| **Planlanan ümumi yığım** (валовий збір) | — | **avtomatik hesablanır** (yield × area) |
| **Faktiki məhsuldarlıq** (фактична врожайність) | 39.8 t/ha | |
| **Faktiki ümumi yığım** | — | **avtomatik hesablanır** |

Save (зберегти) → yadda saxlanır.

## Posів yaratma — üsul 2: сівозміна (crop rotation) sxemi üzrə

- Boş xanaya klik → formada **"за схемами сівозмін"** seçilir.
- Əlavə məlumat göstərilir: tarla nömrəsi, tarla sahəsi, **сівозміна tipi** (məs. "польова"/sahə tipi), **сівозміна sxemi** (məs. "прифермська"/ferma-yanı).
- Kulturaların **bioloji xüsusiyyətlərini nəzərə alaraq** sistem **ən yaxşı növbəti kulturanı (кращий послідовник) tövsiyə edir**.
  - Nümunə: yem çuğundurundan sonra ən yaxşı növbəti = **озиме жито (payızlıq çovdar)**.
- Səpin tarixi (məs. 3 sentyabr) + kultura seç → Save.
- Nəticə: kulturaların **xronoloji ardıcıllığı** (rotation sequence) izlənir.

## Redaktə / silmə

- Kulturaya klik → məlumatı dəyiş.
- "Видалити" (sil) düyməsi → kultura siyahıdan çıxır.

## agri ilə əlaqə (müqayisə — qərar deyil)

- SoftFarm-ın **"посів"** ≈ agri-nin [[concepts/crop-season]] entity-si (block/tarla + il + kultura + planlanan/faktiki məhsul). **Güclü uyğunluq**: hər ikisi planlanan vs faktiki yield saxlayır.
- **Çox-mövsüm (Q6)**: SoftFarm cədvəli açıq şəkildə **il + iqlim sezonu** üzrə qurulub → bu, agri-nin `season_year` + `season_name` yanaşmasına **dəlildir** (eyni istiqamət). Amma agri-nin terminologiya/adlandırma sualını cavablamır → Q6 açıq qalır. (**LINT 2026-09-24:** cari sezon modeli `(bağ, məhsul)`, qeyd tarixinə görə sezona düşür — [[concepts/crop-season]] banneri.)
- **Yeni anlayış — сівозміна (crop rotation) + successor tövsiyəsi**: agri vault-da hələ yox idi. SoftFarm-da rotation tipi + sxemi + "ən yaxşı növbəti kultura" tövsiyə mühərriki var. agri üçün bu **qərar verilməmiş** funksiyadır — yalnız müşahidə. Bax: [[concepts/crop-season]] §crop-rotation.
- **Avtomatik hesablama**: gross harvest = yield × area UI-da avtomatik. agri data modelində `actual_yield_grams_cache` artıq var (LINT 2026-09-24: köhnə model — məhsul qalığı törəmədir, ⚡#34 [[texniki-hesabat/_konvensiya]]).

## Bağlantılar

- [[entities/orgs/softfarm]]
- [[concepts/crop-season]]
- [[sources/2026-06-17-softfarm-add-field]]
- [[syntheses/open-questions]] (Q6 çox-mövsüm)
