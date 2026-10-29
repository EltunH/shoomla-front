---
title: "Open questions (May–June 2026 registri — status xəritəsi)"
type: synthesis
status: active
created: 2026-05-19
updated: 2026-09-23
sources:
  - "[[sources/2026-05-18-session-prd-review]]"
  - "[[sources/2026-05-18-fms-prd-techspec]]"
  - "[[sources/2026-05-20-financial-kpi-dashboard]]"
  - "[[sources/2026-05-20-product-spec-pack]]"
  - "[[ACIQ-SUALLAR]]"
  - "[[code-sessions/OWNER-QERARLAR]]"
tags: [open-questions, finance, accounting, registry]
---

# Open questions — May–June 2026 registri (status xəritəsi)

> ⚠ LINT 2026-09-23: **canlı açıq suallar indi [[ACIQ-SUALLAR]] və [[code-sessions/OWNER-QERARLAR]]-dadır.** Bu səhifə 2026-05/06 suallarının (Q1–Q20) nə ilə bağlandığını göstərir; köhnə uzun izahlar (hamısı «AÇIQ» idi) silinib — rəqib dəlilləri mənbə səhifələrində və [[syntheses/softfarm-competitor-analysis]]-dədir. Köhnə mətn: vault backup `.backups/agri-vault-2026-09-23-2011.tar.gz`.

| Q | Mövzu (May–İyun) | Status 2026-09-23 | Harda həll olunub / mənbə |
|---|---|---|---|
| 1 | ƏDV (VAT) statusu | ⏸ **SONRA** (owner 2026-07-04) | [[resume]] «Owner qərarları 2026-07-04»; [[decisions/0009-finance-cost-model]] «Revisit» |
| 2 | Mühasibat səviyyəsi (operational vs double-entry) | ✅ əməliyyat maliyyəsi, double-entry YOX (2026-07-03) | [[decisions/0009-finance-cost-model]]; [[concepts/accounting-vs-operational-finance]] |
| 3 | Müştəri/təchizatçı borc-alacaq detalı | ✅ (tərəf, bağ)-scoped derived balans, nisyə FIFO, hədəfli «Ödə», netting; due-date: satışda məcburi, alışda istəyə bağlı; ödəniş tarixi qaydası yalnız hədəfli «Ödə»-də (owner 2026-09-23 B8/B10) | [[texniki-hesabat/03-modullar/3.09-accounts]]; [[texniki-hesabat/_konvensiya]] ⚡#12–#14 |
| 4 | İşçi avans/cərimə qaydaları | 🟡 **AÇIQ** — tərəf beh/avansı var; işçi deduction sahələri yoxdur (⏳ delta №40) | [[texniki-hesabat/03-modullar/3.10-registry]] |
| 5 | Çox-farm cədvəl strukturu | ✅ `farm_id` bağ-scope + (tərəf, bağ) balanslar; siyahılarda bağ filtri repository qatında (D27, owner 2026-09-23 §6); **reyestrlər bağ-bağ** (B5, 2026-09-23) | [[texniki-hesabat/04-rollar-rbac]] §4.4; [[code-sessions/OWNER-QERARLAR]] |
| 6 | Crop Season / çox-mövsümlü əkin | ✅ sezon açarı `(bağ, məhsul)`, əl ilə bağlanır; sort səviyyəsində yığım pəncərəsi (prototip 2026-09-22/23) | [[texniki-hesabat/_konvensiya]] «⚡SRS-v3»; [[concepts/crop-season]] |
| 6b | Crop rotation | 🟡 formal qərar yoxdur — rəqib analizində «maybe/later»; MVP-1/MVP-2 modul siyahısında yoxdur | [[syntheses/softfarm-competitor-analysis]] |
| 7 | «Cız» termini | 🟡 **AÇIQ** — sabit ad yoxdur; səviyyə adları sərbəst mətn (⚡#47 terminologiya) | [[concepts/land-hierarchy]] |
| 8 | Rolların adı və icazələri | ✅ 6 rol + matris (⚡SRS-v2 #2, ⚡#35); Mühasib Reyestr hüquqları + D26②–⑥ default-lar (owner 2026-09-23) — rolların konfiqurasiyası MVP-1-dən sonra (⚡#35 Dəq 5 = a, 2026-09-24) | [[texniki-hesabat/04-rollar-rbac]]; [[syntheses/lint-2026-09-23-design-view]] §5 |
| 9 | Referans modellərin rəsmi təsdiqi | 🟡 açıq (aşağı prioritet) | [[concepts/farm-management-reference-models]] |
| 10 | AZ spesifikası (torpaq tipləri, ETSN, subsidiya, reyestr API) | 🟡 açıq; AKEA subsidiyası prototipdə heç vaxt edilmədi | [[srs/00-index]] (AKEA formatı Q4) |
| 11 | Hosting yeri | ✅ owner özü həll edir; hüquqi araşdırma 2026-09-23 (hüquqi məsləhət deyil) | [[code-sessions/OWNER-QERARLAR]] §5 |
| 12 | DigitalOcean Spaces miqrasiyası | ⏸ deploy-a qədər (owner) | [[ACIQ-SUALLAR]] A2 |
| 13 | Frontend client state | ⏸ frontend-i sonra owner-in dostu yazır (2026-09-23 A4) | [[code-sessions/OWNER-QERARLAR]] A4 |
| 14 | GIS / xəritə | ✅ PostGIS substruktur indi, xəritə UI sonra | [[decisions/0010-spatial-postgis]] |
| 15 | Torpaq analizi / aqrokimyəvi pasport | 🟡 formal qərar yoxdur — rəqib analizində «maybe/later»; texniki hesabatın heç bir modulunda yoxdur | [[sources/2026-06-17-softfarm-soil-probe]] · [[syntheses/softfarm-competitor-analysis]] |
| 16 | Tech-map + əməliyyat costing | ✅ fərqli həll: iş qeydində əmək bölgüsü + norma-median + yanacaq sərfdə mayaya (R-46, 2026-08-27) | [[texniki-hesabat/03-modullar/3.06-field-work]]; [[texniki-hesabat/03-modullar/3.12-machinery]] |
| 17 | Sahədə scouting (foto/GPS) mobil app-sız | ⏸ Scouting modulu → v2 (prototip 2026-08-29); mobile-first responsive veb, PWA yox | [[texniki-hesabat/03-modullar/3.11-agronomy]] |
| 18 | NDVI / remote sensing | ⛔ post-MVP (ayrıca raster epic) | [[decisions/0010-spatial-postgis]] |
| 19 | GPS/telematika + meteostansiya | ⛔ GPS rədd (owner 2026-08-11, N4 — «texnika saatı onsuz da qeyd olunur»); meteostansiya — qərar yoxdur | [[claude_design_logic_view/wiki/research/Görüş - Səlahəddin bəy 2026-08-11]] |
| 20 | Torpaq icarəsi / tenure | ✅ tenure per-kvartal, 4 tip, torpaq sahibi = party FK (MVP-2 modulu) | [[texniki-hesabat/03-modullar/3.04-tenure]]; [[srs/07-tenure]] |

## Bağlantılar

- [[ACIQ-SUALLAR]] — canlı qərar növbəsi
- [[code-sessions/OWNER-QERARLAR]] — owner cavabları (2026-09-23)
- [[syntheses/prd-vs-research-contradictions]]
- [[syntheses/project-overview]]
