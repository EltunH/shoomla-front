---
type: concept
updated: 2026-10-11
tags: [concept, sales]
---
# Sales Channels

> **⚠ KÖHNƏLİB (06.10, [[Decisions]] 12.A):** «Kanal» anlayışı çıxıb — Sezon / Sezon sonu / İxrac satış yolu deyil, dövr və bazar idi. Əvəzi: satış formasında **Satış növü: Yerli / İxrac** (`isExport`); İxracda Təyinat məcburidir (R-44). Köhnə qeydlərdə `channel` qalır. Aşağıdakı mətn tarixi arayışdır.

Orchard income is **event-based** (per sale), not monthly. Harvest is annual, so income clusters and is
either sold at harvest or spread out. Three channels (demo prices):
- **Azərbaycan (sezon)** — ~0.80 ₼/kg, direct, high volume (~55%).
- **Sezon sonu (anbarda)** — ~1.55 ₼/kg, stored & sold later for higher price (~30%).
- **İxrac (Dubai)** — ~3.00 ₼/kg, highest price, logistics cost rises (~15%).

Each sale in [[Income]] records: product/lot, quantity, **channel**, price/kg, customer, payment
(incl. *nisyə*). The system aggregates to monthly/seasonal views; "monthly" is a report dimension, not
the entry model. See also: [[Cost Price]], [[Cash Position]].
