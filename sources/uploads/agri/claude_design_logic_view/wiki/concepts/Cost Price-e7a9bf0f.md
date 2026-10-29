---
type: concept
updated: 2026-08-10
tags: [concept, finance]
---
# Cost Price (Maya dəyəri)

> **2026-07-08 — MALİYYƏ → «MAYA DƏYƏRİ» ALT-TABI (canlı səhifə).** Panel Məsrəfdən bura KÖÇDÜ (Məsrəfdə
keçid kartı qaldı). Əlavələr: (1) **Xərc-izahat — qeyd-qeyd**: kvartal · sort · tip · axtarış filtrləri; hər sətirdə
tarix · sənəd№ · təsvir · tərəf · verən/ödəyən · PAY (₼) · qeydin cəmi · FAİZLİ tip çipi; panel sətrinə klik altı
cədvəli SÜZÜR. (2) **Vahid detal modalı** (izahat sətrinə klik): ümumi məbləğ + BU SORTA düşən pay ₼+% +
bölgü qaydasının izahı + briqada «kimə nə qədər» sətirləri; «Tam qeydə bax» köhnə detala aparır.
(3) **ORTA MAYA yalnız SORT seçiləndə** (0.37 dərsi: ümumi/blend maya YOXDUR); kateqoriya barları KLİKLİDİR
(alt siyahını süzür, MAYA rəqəmini ƏYMİR). (4) Bağ-sort yekununda satış/marja (çəkili orta qiymət − maya).
(5) İxracda «Maya izahatı (qeyd-qeyd)» CSV tipi — sütun spec-i [[Backend Handoff]] §6-da.

> **2026-07-04 — CANLI MODEL İŞLƏYİR** (Məsrəf səhifəsindəki panel): maya = **sezon başlanğıcından**
> (bağ üzrə tarix) yığılan istifadəçi xərcləri ÷ yığım çəkisi. Mənbələr: kvartal-bölgülü məsrəf qeydləri
> (qrup xərcləri üzv kvartallara ÇƏKİ payı ilə), avto əmək haqqı (Tamamla), qiymətli material sərfi
> (işlənən × vahid qiymət; toplu qiymət ekranı retro qiymət verir). Bölgü: sort-hədəfli xərc öz sortuna,
> ortaq xərclər sort ÇƏKİ payı ilə; bağ-level ümumi xərclər kvartallara çəki ilə. İki görünüş:
> kvartal-sort + bağ-sort; dəqiqlik **4 onluq** (0.1524 ₼/kq). Sərmayə (capex) girmir; sortsuz köhnə
> yığım və bölünməmiş bağ xərci xəbərdarlıqla göstərilir. **2026-07-05:** ≈0.37 demo rəqəmi HƏR YERDƏN
> silindi — Gəlir xülasəsi və mövsüm marjaları da canlı mayadan; maya olmayan yerdə dürüst «—».

Per-kg cost of produce, **məsrəf-based**. There is NO static number — maya is always derived live
(R-07); missing data shows an honest «—». (The old ≈0.37 ₼/kg demo figure was removed everywhere on 2026-07-05.)

Used in [[Income]] to show **gross margin** = sales − (qty × maya). Shown per sale.

**Per-sort allocation — two levels (per kvartal, then rolled up per bağ). WEIGHT-BASED (R-07; fixed 2026-08-10 — an older version of this page wrongly said tree-count share).**
1. A cost lands on a **kvartal** (or is split across quarters — e.g. a 600 ₼ spraying → 400 ₼ to
   1-ci kvartal, 200 ₼ to 2-ci kvartal).
2. **Within each quarter** it is divided among that quarter's sorts by **harvest-weight share** —
   R-09 sort splits are the only source (90 t Golden / 10 t Rozblov + 1000 ₼ → 900/100, [[Decisions]]).
   A cost **targeted** at a sort and/or cərgə interval on the record hits only that sort.
3. A sort's **whole-orchard maya** = the **sum of its per-quarter allocations**; bağ-level general
   costs also split among quarters by weight. Capex never enters; 4 decimals.

**Related layers (2026-08-03+):** D-12 forecast maya — manual expected tonnage per kvartal (`userForecast`,
no auto-forecast) → proqnoz maya = accrued season cost ÷ expected t; fact tables untouched. D-23 Ziyan
(damage journal) **never enters the maya pool** and never touches cash — no double counting.

So the system shows both *"Golden's cost in 1-ci kvartal"* and *"Golden's cost across the whole bağ"*.
The UI **shows** the per-sort maya dəyəri (in [[Orchards and Land]] quarter detail); the proportional
split **artıq prototipdə CANLI hesablanır** (2026-07-04-dən; Maya alt-tabı) — backend eyni bölgünü R-07/R-08
qaydaları ilə təkrar icra edir.

See also: [[Operating Cost]], [[Sales Channels]], [[Finance Model]].
