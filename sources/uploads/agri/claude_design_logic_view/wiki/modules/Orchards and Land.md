---
type: module
updated: 2026-07-22
tags: [module, land]
---
# Orchards & Land (Bağlar & Torpaq)

Drill-down of the land tree → node detail. Implements [[Land Hierarchy]]. Since 2026-07-02 this module
is no longer view-only: it owns the first **owner data-entry flow** (kvartal CRUD).

> **2026-07-21/22 — S4 Aqro (D-01/D-11/D-14/D-21, v2–v8 sahib rəyləri ilə):**
> - **İntensivlik (D-14):** kvartal detalında yeni sətir — ağac/ha = 10000 ÷ (cərgə arası × ağac arası),
>   təsnif hədləri [[Registry]] → Tənzimləmələrdən (`cfgIntens1/2`, default 400/1500); əl override
>   kvartal qeydində («— əl seçimi» möhürü). Wizard addım 1-də canlı çip + «Avto (sıxlıqdan)» seçicisi.
> - **Cərgə siyahısı/detalı CANLI say (D-11 v3–v8):** meta «× N ağac · −N itki» cərgə-hədəfli itkiləri çıxır;
>   tam çıxarılmış cərgə «boş · əvvəl Fuji» (>2 sortda «…Fuji, Qala +3») — tarix qalır, «cari sort» yox
>   (replant-tarixçəsi praktikası); sort/seksiya çipləri yalnız canlı saylarla (×0 çiplər heç yerdə görünmür),
>   tam boşalan seksiya «boş — əkmə qeyd et» rejiminə düşür; əl-saylı tək-əkmə cərgələrdə detal sayı tprMap-dən (×75).
> - **İTKİ TARİXÇƏSİ bloku:** cərgə detalında həmin cərgəyə düşən hər itki qeydi — «−280 Fuji — cərgə 60–64
>   üzrə (başdan bölünüb) · Quruma · 22 İyul 2026 · kim»; cərgəyə birbaşa yazılan qeyd sadə formada.
> - **Wizard addım 4 (D-21):** «Materialsız keç — hamısını söndür» ↔ «Normaları geri qaytar» + «sistem təklif
>   edir, məcbur etmir» izahı (tam redaktə — toggle/miqdar/interval/sərbəst sətir — 07-07-dən vardı).

> **2026-07-14 — Başlanğıc nöqtəsi (start point):** every kvartal now carries a mandatory free-text
> **startPoint** («kənd tərəfi», «yol tərəfi»…) — where row-1 counting starts, so the crew counts rows
> from the right end. Wizard step 1 asks it (prefilled from [[Registry]] → Tənzimləmələr default; empty
> blocks the step and save); edits land in kvartal history + [[Audit Log]] («başlanğıc nöqtəsi «X» → «Y»»).
> Shown in the kvartal detail card, in the Cərgələr card header («Cərgə 1 · başlanğıc: …») and as a hint
> under each kvartal line in the [[Field Work]] drawer. Legacy/base kvartals read as **«Kənd tərəfi»**
> (owner: rows were counted from the village side in the visited orchard); changing the config default
> later does NOT rewrite existing kvartals (`kvStartOf` fallback).

## Tree
`Bağ → Meyvə → Kvartal → Seksiya → Cərgə`, expandable. A **terminology toggle** (Level 2 Kvartal/Parsel,
Level 3 Seksiya/Blok) relabels the tree live → [[Terminology Config]].

## Detail panel
- **Full nodes** (org/bağ/kvartal): area map placeholder, attributes (sahə, məhsul, sort, əkim ili,
  ağac sayı, suvarma, **yaradan**), lease card (icarə müqaviləsi), **plan vs actual** P&L + productivity
  strip, and **per-sort maya dəyəri** → [[Cost Price]].
- Kvartal detail also shows **row-group chips** ("15 cərgə × 150 m · 2 seksiya"), a **collapsed
  Tarixçə (N) toggle** (who created / who changed what, mirrored to [[Audit Log]]) and **Redaktə / Sil**
  buttons; the Seksiya attribute appends the turning gap ("… · ara boşluq 8 m").
- **Leaf nodes** (cərgə): row attributes (sort, tree count, its own length via row groups, spacing, ages)
  + per-seksiya split + full **material list** → [[Materials and Stock]].
- When a quarter still has **sortless rows**, the row list shows a slim amber count + **"Əkmə qeyd et"**
  button that opens the [[Plantings and Seasons]] drawer prefilled with this quarter (retro mode);
  unassigned rows read as muted **"sortsuz"** (no dash columns).
- **Counts show what the owner recorded:** row list and row detail prefer recorded tree counts
  (per-interval ağac/cərgə, per-seksiya splits) over geometric estimates — only estimates carry "≈";
  seksiya boxes show recorded sums in their headers. Every row keeps its "len · × N ağac" meta
  (owner explicitly wants it always visible). Quarter/bağ rollups are still geometric → [[Backlog]] P7.

## Kvartal əlavə et — 4-step wizard (drawer)
The green header button in this view opens the create/edit wizard:
1. **Yer** — bağ + meyvə (number auto-assigned **within the fruit group**: "4-cü kvartal"; append-only,
   insert-between deferred), cərgə arası / ağac arası (defaults now truly fed from [[Registry]] →
   Tənzimləmələr, editable), **başlanğıc nöqtəsi*** (mandatory — see the 2026-07-14 callout), suvarma,
   mülkiyyət, torpaq sahibi, and a **locked profile stamp** (creator; on edit: creator + editor) — not user-editable.
2. **Cərgələr** — **row groups**: "count × length" lines (15×150 m + 5×180 m…); trees-per-row auto =
   len ÷ treeGap with per-group manual override; live rollup (cərgə / sahə ha / ağac).
3. **Seksiya** — optional toggle; cut lengths editable; **"Avtomatik böl"** at ~105 m (Registry standard);
   validation: Σ cuts = longest row. Cuts are **quarter-wide**; a per-group clip preview shows how many
   seksiya each row length actually reaches (300 m → 3, 200 m → 2 — no negative warning; that's normal).
4. **Material** (create only) — trellis needs auto-computed **per group** from the discovery-doc norms
   (10 m → 1 parsinka (AKEA), 2 anker, 2 gripler, məftil = rows(2→7) × len, tros, şlanq = len); each line
   toggleable + qty editable; totals enter [[Materials and Stock]] as **sahədə işlək** located at this
   kvartal ("ready-orchard integration": material already in the field must still show in stock). On
   **edit** this step is a summary instead — materials are managed in the warehouse module.

Saving: creates/updates the kvartal (`rowGroups`, `seksiyalar`, meta), appends to the kvartal **history**,
writes an [[Audit Log]] row (yaradıldı / düzəliş with a field-level diff / silindi), and selects the new
node in the tree. **Delete** asks for confirmation and warns how many əkmə + sahə işi records reference
the kvartal.

## Persistence
User-created/edited/deleted kvartals live in `localStorage` (`agriUserData.v1`) and merge over the demo
data at load (user wins; demo quarters deletable via tombstones). User plantings (`userEkmeler`) ride the
same store; deleting a kvartal also purges its user plantings. Follow-up phase: bağ create + empty-state
onboarding (cərgə/sort fill-in shipped 2026-07-02 → [[Plantings and Seasons]]).

## Göllər & Suvarma
Reservoir + irrigation-type cards → [[Water Management]].
