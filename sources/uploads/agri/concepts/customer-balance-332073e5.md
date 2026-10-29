---
title: "Müştəri balansı (customer balance, konsiqnasiya daxil)"
type: concept
status: stale
created: 2026-05-20
updated: 2026-09-23
sources:
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [finance, customer, balance, receivable, consignment, mvp]
---

# Müştəri balansı

> ⚠ **LINT 2026-09-23:** spec-pack-in konsiqnasiya / saxlama-haqqı / qəbul-edilmiş-məhsul balans sətirləri MVP-də YOXDUR (soyuducu/intake çıxarılıb). Cari model: balanslar **saxlanmır, derived** (`financial_events`-dən, [[texniki-hesabat/_konvensiya]] §2); **(party, bağ)-scoped**, nisyə **FIFO** (köhnədən yeniyə, hədəfli «Ödə» istisna), bağlararası cüt-cüt netting — R-03 / R-24 / R-35, ⚡SRS-v2 #12/#14 → [[texniki-hesabat/03-modullar/3.09-accounts]]; kontragentlər də **bağ-bağ** ayrıdır (owner 2026-09-23 B5, [[code-sessions/OWNER-QERARLAR]]; prototip log 23.09·8).

> Müştərinin biznes qarşısındakı borc/alacaq vəziyyəti — çox mənbəli sətirlərdən ibarət ([[sources/2026-05-20-product-spec-pack]] §02). ~~MVP modulu: Payments & Balances.~~ (spec-pack modulu; kanonda → `accounts`, «Kassa & Balanslar».)

## Balans sətir növləri
Müştəri balansına daxil ola bilər:
- müştəridən **qəbul edilmiş məhsul** (storage/trading)
- **saxlama/icarə xidmət haqları** ([[concepts/asset-rental]])
- alınmış **ödənişlər**
- **satış gəliri — biznes müştəri adından satırsa** (konsiqnasiya / sale on behalf)
- **deductions** (tutulmalar)
- yekun **borc və ya alacaq** (debt/credit) balansı

> Hər balans sətri öz **mənbə sənədinə** istinad etməlidir (`sourceModule`/`sourceEntityId` — [[concepts/financial-record-model]]).

## Konsiqnasiya modeli (vacib)
Spec açıq deyir: biznes bəzən **müştəri adından satır** ("sells on behalf of customer"). Yəni:
- Müştəri məhsulu gətirir (intake) → biznes saxlayır/satır → satış gəlirinin bir hissəsi müştəriyə aiddir, xidmət haqqı bizə.
- Bu, sadə "alıcı borcu"ndan fərqli **iki-tərəfli** balansdır.

## agri implikasiya / Q3 əlaqəsi
- Bu, açıq sual **Q3** (müştəri/təchizatçı borc-alacaq detalı) üçün konkret cavabdır → balans **sətir-əsaslıdır**, hər sətir mənbəyə bağlı; sadəcə `payment_status` enum-u kifayət etmir. Bax: [[syntheses/open-questions]] Q3. → **LINT 2026-09-23:** Q3 kanonda həll olunub — ödəniş həyat dövrü R-24 (⚡SRS-v2 #12), (party, bağ) balansları R-35 (⚡#14); ümumi (kontragent səviyyəli) ödəniş keçmiş tarixlə yazıla bilər (= avans), borca bağlananda `allocation_date = max(payment_date, debt_date)` (owner 2026-09-23 B10).
- Ödəniş lifecycle referansı: [[concepts/odoo-accounting-workflow]] §6.
- Təchizatçı tərəfi (supplier balance / payables) simmetrikdir.

## Bağlantılar
- [[sources/2026-05-20-product-spec-pack]]
- [[concepts/financial-record-model]] — sətir → mənbə sənəd prinsipi
- [[concepts/asset-rental]] — xidmət haqqı sətirləri
- [[concepts/stock-and-intake]] — qəbul edilmiş məhsul
- [[syntheses/open-questions]] — Q3
