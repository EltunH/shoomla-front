# Inventory: land - kvartal «İcarə şərtləri» contract term and the expiry notice dates

Status: complete
Prototype: P:553-555 (markup), P:10687-10694 (logic), P:565-570, P:10675-10678 (expiry), P:7974 (`dateAz`)
Gate: docs/inventory/gates/land-lease-term.md

Scope (A3-rest slice LND-04, audit LND-04): the «müqavilə: …» part of the «İcarə şərtləri» value and the dates of the
expiry notice on the kvartal detail. Not here: the fee and pay parts (unchanged), the wizard.

Logic source: `wiki/prototype/Land Tenure Archive Logic.md` §2, §2.3 (P:10692 live in the audit: «— → 1 Mart 2031»).

| id  | element                                                                                                                                                                         | prototype       | status | ref                                                  | gap                                                                                                                                                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 | Term «müqavilə: {start} → {end}» always in the lease value; a missing date prints «—» («— → 1 Mart 2031», «— → —»)                                                              | P:10692, P:554  | built  | src/features/land/components/ParcelAttributes.tsx:63 | LND-04: the app printed the term only when both dates exist; live «müqavilə: — → 1 Mart 2031», «— → —» (`scripts/parity/land/lease-term.mjs`, MSW db changed in the page); test LND-04 (3)                                                                                |
| I-2 | Term dates in the long form `dateAz` «1 Mart 2031»                                                                                                                              | P:10692, P:7974 | built  | src/features/land/components/ParcelAttributes.tsx:63 | the app printed «01.03.2031»; `formatDateLong`; test LND-04, «the parcel card shows tenure …»                                                                                                                                                                             |
| I-3 | Expiry notice dates in the long form: «İcarə müqaviləsi {days} günə bitir (15 Noyabr 2026) — …», «… vaxtı keçib (…) — yenilənməlidir.»                                          | P:10675-10678   | built  | src/features/land/components/ParcelAttributes.tsx:76 | the app printed «15.11.2026»; live «İcarə müqaviləsi 7 günə bitir (15 Noyabr 2026) — …»; test «the lease expiry notice …»                                                                                                                                                 |
| I-4 | Pay part of the value: `leasePay` label, «—» when none («— haqq qeyd olunmayıb · — · müqavilə: …»)                                                                              | P:554, P:10693  | built  | src/features/land/components/ParcelAttributes.tsx:60 | gate G-1: the app dropped the part; test LND-04 (no pay)                                                                                                                                                                                                                  |
| I-5 | Expiry notice box: margin-top 12, #fff7ed, border #fed7aa, radius 9, padding 9px 12px, 12px / 600 #9a3412 line 1.5, one `calendar-clock` 14 #ea580c, flex none, at the text top | P:565-570       | built  | src/features/land/components/ParcelAttributes.tsx:81 | gate G-2 (amber Callout with a second icon), G-3 (icon shrank, centred); live `gate-lease/lease.mjs app 390`: 12px / 600 rgb(154,52,18), bg rgb(255,247,237), border rgb(254,215,170), r 9, pad 9px 12px, gap 12, icon 14×14; test «the lease expiry notice …» (one icon) |

## Behaviour table

| row          | input / action                        | prototype result                                                            | P:line  | test                                                |
| ------------ | ------------------------------------- | --------------------------------------------------------------------------- | ------- | --------------------------------------------------- |
| for I-1, I-2 | lease 2021-03-01 → 2031-03-01         | «… · müqavilə: 1 Mart 2021 → 1 Mart 2031»                                   | P:10692 | LND-04: the term …                                  |
| for I-1      | no start, end 2031-03-01              | «müqavilə: — → 1 Mart 2031»                                                 | P:10692 | same                                                |
| for I-1      | no dates                              | «müqavilə: — → —»                                                           | P:10692 | same                                                |
| for I-3      | f1k3 end 2026-11-15 (live 2026-11-08) | «İcarə müqaviləsi 7 günə bitir (15 Noyabr 2026) — yeniləməni planlaşdırın.» | P:10677 | «the lease expiry notice …» (backend days injected) |

Tests: `src/test/land.test.tsx` LND-04 (3) and the expiry test, red before the code 2026-11-08; round 1: LND-04 only start / no pay (G-1 red), the expiry box (G-2, G-3 red), the EXPIRED notice (G-4); «the parcel card shows tenure …» updated to the long date.

Not in this slice: the fee part («illik ≈ 475 ₼ (sistem 3,96 ha)», P:10689) is audit LND-05; this slice also closes the date part of audit LND-30. Prototype live (map §Live checks): Quba «Alma bağı · 2-ci kvartal» «… · müqavilə: — → 1 Mart 2031».
