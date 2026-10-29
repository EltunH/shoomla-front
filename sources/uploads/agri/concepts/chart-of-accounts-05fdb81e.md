---
title: "Hesablar planı — agri (Chart of Accounts, draft)"
type: concept
status: draft
created: 2026-05-20
updated: 2026-09-23
sources:
  - "[[sources/2026-05-20-chart-of-accounts-agrarian]]"
tags: [finance, accounting, chart-of-accounts, mmus, azerbaijan, draft]
---

# Hesablar planı — agri (draft)

> agri-nin aqrar mühasibatlıq üçün **başlanğıc** hesablar planı. Azərbaycan MMUS məntiqinə yaxın nömrələmə. ([[sources/2026-05-20-chart-of-accounts-agrarian]])

> **Status: DRAFT.** Müştəri ehtiyacına görə dəqiqləşdirilməli; MMUS uyğunluğu rəsmi mənbə ilə təsdiqlənməli ([[syntheses/open-questions]] Q1/Q9). Bu, tam mühasibat scope-unun (Q2) **rəsmi qərarı deyil** — ~~güclü dəlildir, amma ADR yazılmayıb.~~ → **LINT 2026-09-23:** Q2 bağlanıb — [[decisions/0009-finance-cost-model]] (2026-07-03): MVP = operational finance, **double-entry / COA YOX** (təxirə salınıb); bu COA gələcək faza referansıdır, map üçün `finance_category.external_account_code` sütunu nəzərdə tutulub.

## 1 — AKTİVLƏR (Assets)
**Uzunmüddətli:**
| Kod | Hesab |
|---|---|
| 111 | Torpaq, sahələr |
| 112 | Tikili və qurğular |
| 113 | Maşın və avadanlıq (traktor, kombayn) |
| 114 | Bioloji aktivlər (mal-qara, çoxillik əkmələr) |
| 119 | Köhnəlmə (amortizasiya) — **kontr-aktiv** |

**Qısamüddətli:**
| Kod | Hesab |
|---|---|
| 121 | Kassa |
| 122 | Bank hesabı |
| 123 | Debitor borcları (alıcılardan) — **AR** |
| 124 | Material ehtiyatları (toxum, gübrə, yem, yanacaq) |
| 125 | Hazır məhsul ehtiyatı (taxıl, məhsul) |
| 126 | Bitməmiş istehsal (davam edən əkin mövsümü) |

## 2 — ÖHDƏLİKLƏR (Liabilities)
| Kod | Hesab |
|---|---|
| 211 | Bank kreditləri |
| 212 | Kreditor borcları (təchizatçılara) — **AP** |
| 213 | Əmək haqqı üzrə öhdəliklər |
| 214 | Vergi və icbari ödənişlər (DSMF, ƏDV) |

## 3 — KAPİTAL (Equity)
| Kod | Hesab |
|---|---|
| 311 | Nizamnamə kapitalı |
| 312 | Bölüşdürülməmiş mənfəət |

## 4 — GƏLİRLƏR (Revenue)
| Kod | Hesab |
|---|---|
| 411 | Bitkiçilik məhsullarının satışı |
| 412 | Heyvandarlıq məhsullarının satışı |
| 413 | Xidmət gəlirləri (texnika icarəsi) |
| 419 | Subsidiya və dotasiyalar |

## 5 — XƏRCLƏR (Expenses)
| Kod | Hesab |
|---|---|
| 511 | Toxum və əkin materialları |
| 512 | Gübrə və kimyəvi maddələr |
| 513 | Yem |
| 514 | Yanacaq və sürtkü materialları |
| 515 | Əmək haqqı |
| 516 | Baytarlıq (dərman, vaksin) |
| 517 | Texnika təmiri |
| 518 | Amortizasiya xərci |
| 519 | Digər istehsal xərcləri |

## İkili-yazılış nümunələri (qəpik integer)

**Toxum nağd alındı (500 AZN):**
| | Hesab | Qəpik |
|---|---|---|
| Debet | 124 Material ehtiyatları | +50000 |
| Kredit | 121 Kassa | −50000 |

**Taxıl bankla satıldı (2000 AZN):**
| | Hesab | Qəpik |
|---|---|---|
| Debet | 122 Bank | +200000 |
| Kredit | 411 Bitkiçilik satışı | +200000 |

## Hesab → maliyyə əmsalı map ([[concepts/financial-ratios]])
| Əmsal girişi | Hesab(lar) |
|---|---|
| Net sales / Revenue | 411–419 |
| COGS / cost of revenue | 511–519 (birbaşa istehsal) |
| Current assets | 121, 122, 123, 124, 125, 126 |
| Quick assets | 121, 122, 123 (ehtiyatlar çıxılır: 124, 125, 126) |
| Current liabilities | 212, 213, 214 (+ qısamüddətli 211) |
| Total liabilities | 211–214 |
| Equity | 311, 312 |
| Average AR balance (debtor days) | 123 |
| Average AP balance (payable days) | 212 |

> Qeyd: quick ratio ↔ current ratio fərqi burada aydın görünür — 124/125/126 (toxum, hazır məhsul, bitməmiş istehsal) cari aktivdir, amma likvid deyil. Kənd təsərrüfatında bu ehtiyatlar böyükdür.

## agri data model ilə əlaqə
- **Bioloji aktivlər (114)** ↔ operational [[concepts/land-hierarchy]] plants/çoxillik əkmələr (mühasibat dəyəri tərəfi).
- **Bitməmiş istehsal (126)** ↔ aktiv [[concepts/crop-season]] (davam edən mövsümün toplanan xərci).
- **Hazır məhsul (125)** ↔ [[syntheses/data-model-core]] lots / inventory.
- **Xidmət gəliri (413)** ↔ [[concepts/asset-rental]] (texnika/soyuducu icarəsi).
- Tam mühasibat seçilərsə cədvəllər: `accounts` (bu COA) + `journal_entries` + `journal_items` — bax [[concepts/odoo-accounting-model]], [[concepts/odoo-accounting-workflow]].

## Açıq nöqtələr
- MMUS rəsmi nömrələmə ilə dəqiq uyğunluq (Q1/Q9).
- ƏDV (214) ayrıca giriş/çıxış ƏDV hesabları lazımdırmı? (Q1)
- Subsidiya (419) uçotu xüsusi qaydaya tabedirmi?
- ~~Bu COA tam mühasibat qərarını (Q2) təsdiqləyirmi? → istifadəçidən gözlənilir.~~ → **Xeyr** — Q2 ADR-0009 ilə bağlanıb (double-entry YOX, 2026-07-03; LINT 2026-09-23).

## Bağlantılar
- [[sources/2026-05-20-chart-of-accounts-agrarian]] — mənbə artefakt
- [[concepts/accounting-vs-operational-finance]] — scope (Q2)
- [[concepts/financial-ratios]] — hesab → əmsal
- [[concepts/odoo-accounting-model]] / [[concepts/odoo-accounting-workflow]] — COA patterni (referans)
- [[syntheses/data-model-core]] — Finance cədvəlləri
- [[syntheses/open-questions]] — Q1 (ƏDV), Q2 (scope), Q9 (rəsmi mənbə)
