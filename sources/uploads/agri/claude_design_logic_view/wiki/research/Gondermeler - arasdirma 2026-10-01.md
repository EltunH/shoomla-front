---
type: research
updated: 2026-10-01
tags: [research, maliyye, gonderme, task27]
---
# Göndərmələr — ayrıca «göndərmə lotları»? (sahib sualı 01.10)

**Sual:** saxlama lotları kimi göndərmə lotları edək, ayıraq; yeni gəlir olanda avtomatik yeni göndərmə yaransın?

## Faktlar (indiki kod)
- Göndərmə AYRICA obyekt deyil: hər satış qeydi = bir göndərmə (`_shipSales` → `shipRows`). Yəni «gəlir olanda avtomatik göndərmə» ARTIQ belədir.
- Status: `userShipClosed{saleId: snapshot}` (Task 27). Siyahı Maliyyə → Gəlir içində, filtr/səhifələmə yoxdur.

## Bazar praktikası
- ERP-lərdə xərc «shipment» obyektinə yığılır, faktura gec gəlir → təxmin + sonradan uzlaşdırma (Bluelink, NetSuite inbound shipment). Nəticə: avto-bağlama riskli, gec gələn nəqliyyat xərci itər.
- Data cədvəli: defolt filtr ən çox işlənən sorğu + səhifələmə (Pencil&Paper, mannhowie).

## Tövsiyə (v1)
1. Yeni obyekt YOX — 1 satış = 1 göndərmə qalır (ikiqat qeyd, sinxron xətası riski yox).
2. Göndərmələr Gəlir-dən çıxır → Maliyyə-də öz alt-tabı (Saxlama lotları ilə yan-yana).
3. Üstdə «Açıq · Sonlandırılmış · Hamısı» (defolt Açıq) + axtarış (alıcı/sənəd) + 20 sətir/səhifə.
4. Avto-bağlama yox; əvəzinə amber nişan «N gündən çox açıq» (defolt 30 gün) — sahib özü sonlandırır.
5. Cəm sətri seçilmiş filtrə görə.

## QA ssenariləri
- Yeni satış → Açıq tabında görünür · sonlandır → Açıq-dan çıxır, Sonlandırılmış-a keçir · yenidən aç → geri.
- 100+ satış: səhifədə ≤20 sətir, DOM ≤ ~1 500.
- Bağlı göndərmə xərc formasında seçilmir (Task 27 qaydası).
- Mobil ≤480px: kart görünüşü, düymələr ≥44px.
- Bağ filtri (f1/f2/all) + status filtri birgə.

## Status
☑ Sahib təsdiqi (01.10) — icra olundu. 30 gün: hər gəlirdə ayrıca yazılır (defolt 30), kartda dəyişir.
