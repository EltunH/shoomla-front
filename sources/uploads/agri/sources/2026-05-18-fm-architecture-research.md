---
title: "Farm management architecture research (LLM araşdırma çıxışı)"
type: source
status: active
created: 2026-05-19
updated: 2026-05-19
source_date: 2026-05-18
source_kind: llm-research-output
raw: "[[raw/articles/2026-05-18-farm-management-architecture-research]]"
tags: [agriculture, architecture, data-model, research]
---

# Farm management architecture research

> İstifadəçinin başqa bir LLM ilə apardığı araşdırmanın çıxışı. agri layihəsi üçün **referans material**dır — son qərar yox, prototip fikir. İstifadəçinin öz sözü: *"bu prototipdir. burada sehvlikler ola biler"*.

## Mənbə

- Raw: [[raw/articles/2026-05-18-farm-management-architecture-research]]
- Daxil olduğu söhbət: [[sources/2026-05-18-session-prd-review]]

## Əsas tezislər (verbatim deyil, xülasə)

1. **Pozisiya**: "soyuducu/anbar proqramı" deyil, **farm operations platform** olmalıdır. Soyuducu daxili modul olur.
2. **Vahid universal terminologiya yoxdur** — USDA (`farm → tract → field/subfield`), Oracle JD Edwards (`farm → block → harvest`), LPIS (geospatial parcel) modelləri fərqlidir. Sərt kodlama yox, **konfiqurasiya edilə bilən land hierarchy** lazımdır. → [[concepts/land-hierarchy]]
3. **5-li nüvə model** (farmOS-a yaxın): Asset, Location, Crop Season, Operation Log, Lot/Inventory Movement. → [[syntheses/data-model-core]]
4. **Fiziki obyekt ≠ mövsüm dövrü**: kvartal/sahə bir fiziki obyektdir, **Crop Season** ondan ayrı bir entity olmalıdır — hər il fərqli xərc/məhsul/dərmanlama olduğu üçün hesabatlar bu ayrımdan asılıdır. → [[concepts/crop-season]]
5. **Rental modulu generikdir**: `Asset Rental` adlandırılmalı — soyuducu, anbar, torpaq, texnika hamısı eyni primitiv. → [[concepts/asset-rental]]
6. **MVP sıralaması**: Core Registry → Operations → Harvest+Inventory → Finance → Advanced. → [[syntheses/mvp-roadmap]]

## Cədvəl — termin lüğəti

| Termin | Sistemə salınma |
|---|---|
| Farm | əsas parent entity |
| Site | farm altında fiziki lokasiya |
| Parcel | xəritədə sərhədi olan torpaq (polygon + area) |
| Block / Kvartal | əsas crop management unit |
| Field / Sahə | block ilə eyni səviyyədə (Type) |
| Sub-block / Section | optional |
| Row / Cərgə | optional detail |
| Bed | optional (tərəvəz/istixana) |
| Tree / Plant | optional, advanced |
| Crop Season | mütləq lazımdır |
| Harvest | season-a bağlı |
| Lot / Batch | inventory üçün vacib |
| Operation Log | bütün əməliyyatların əsası |

> Tam sitatlar üçün: [[raw/articles/2026-05-18-farm-management-architecture-research]].

## Qeyd-şərtlər (assistant tərəfindən işarələnmiş)

Sənəddəki bəzi iddialar **rəsmi mənbədən təsdiq tələb edir**:

- USDA `farm → tract → field/subfield` — USDA acreage reporting sənədindən yoxlanılmalı.
- Oracle JDE `farm → block → harvest` — docs.oracle.com.
- LPIS — EU DG AGRI / regulation.
- farmOS asset/log modeli — farmOS.org.
- AgriERP modul siyahısı — agrierp.com (marketing material, ehtiyatla).
- "Cız" termini — araşdırma özü qeyri-müəyyən saxlayıb. **Real fermer/agronom ilə dəqiqləşdirilməli.**
- 2024 precision orchard research — müəllifi göstərilməyib, zəif mənbə.

## Niyə vacibdir

Bu sənəd agri layihəsinin **arxitektura skeletinin əsas referansıdır**. Aşağıdakı qərarlar buradan gəlir:

- [[decisions/0003-domain-model]] — land hierarchy konfiqurasiya edilə bilən (→ ADR-0003 Düzəliş 2026-09-23: səviyyələr sabitdir)
- [[decisions/0004-crop-season-first-class]]
- [[decisions/0005-asset-rental-module]]
