---
type: concept
updated: 2026-06-29
tags: [concept, finance]
---
# Cash Position

> **2026-07-04:** 8 rəqəm canlı törəmədir (finLedger): kassa qalıqları qeydlərdən, alacaq/verəcək
> balans cədvəlindən (İşçi borcları daxil), nisyə FIFO qalıqlarından. Ləğv edilən qeydin təsiri
> avtomatik geri qayıdır.

Answers the owner's question: *"the system says I profited, but where is the money?"*
Profit on paper ≠ cash in hand. The [[Dashboard]] shows **8 figures** (2×4 grid):

| Figure | Meaning | Demo value |
|---|---|---|
| Ümumi gəlir | confirmed sales income | 204 300 ₼ |
| Ümumi xərc | confirmed expenses | 54 600 ₼ |
| Mənfəət | gəlir − xərc (on paper) | 149 700 ₼ |
| Alacaq | receivable: debitor + inter-orchard | 60 650 ₼ |
| Verəcək | payable: supplier + inter-orchard | 54 400 ₼ |
| Nisyə | goods delivered, payment pending | 67 000 ₼ |
| **Əldə olan pul** | **real cash now (kassa)** | 90 900 ₼ |
| **Olacaq pul** | kassa + alacaq + nisyə − verəcək | 164 150 ₼ |

- **Nisyə** = credit sale: stock left the warehouse, cash not yet received (distinct from alacaq).
- **Alacaq/Verəcək** include inter-orchard transfers (bağlar-arası borc) — see [[Cash and Balances]].
- Detail, aging buckets and owner-withdrawal (dividend) live in [[Cash and Balances]].

See also: [[Finance Model]], [[Income]].
