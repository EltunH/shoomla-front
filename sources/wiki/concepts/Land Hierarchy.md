---
type: concept
updated: 2026-07-05
tags: [concept, structure]
---
# Land Hierarchy

The land tree, deep enough to model a real orchard layout:

```
Bağ (orchard / enterprise — a physical location)
  └─ Meyvə     (fruit group: Alma / Üzüm / Şaftalı — naming + per-fruit quarter numbering)
       └─ Kvartal   (main division; numbered WITHIN each fruit; configurable name — see [[Terminology Config]])
            └─ Seksiya   (lengthwise band of the quarter; optional — owner-defined)
                 └─ Cərgə (row; runs the FULL quarter length, crosses every seksiya)
                      └─ Ağac / Tənək (tree / vine; lowest unit — carries its product + sort)
```

> **Seksiya and Cərgə are perpendicular axes, not a strict parent→child nesting.** One
> physical **row** runs the whole length of the quarter and passes *through* every
> **seksiya**; a seksiya is a cross-band shared by all rows. The atomic unit is the
> segment **(Cərgə N · Seksiya M)**.

## Fruit grouping (meyvə)
One physical **bağ** can grow several fruits (alma, üzüm, şaftalı, armud, nar…) or just one — the
owner's choice. When it holds several, quarters are **grouped and numbered per fruit**, not
continuously across the bağ: three apple quarters plus one peach quarter read *"Alma bağı · 3-cü
kvartal"* and *"Şaftalı bağı · 1-ci kvartal"* — the peach block is **not** "4-cü kvartal". Everything
sits in the same place; only the naming/numbering splits by fruit. The dynamic kvartal re-index (+1
shift when inserting) therefore runs **within a fruit group**.

- **Default:** a kvartal is single-fruit — only its **sorts** vary inside (Golden, Rozblov…).
- **Allowed:** an owner may plant **two fruits in one kvartal** — rare, but the model must not forbid
  it. So **product (meyvə)**, exactly like **sort**, is resolved at the **(cərgə × seksiya) segment**
  and chosen freely at planting; the fruit group is a *derived* naming view, not a rigid level.

## Kvartal
Recorded with **row groups** (rows of different lengths in one quarter: 15×150 m + 5×180 m),
**row spacing (m)** and **tree spacing (m)** at creation via the [[Orchards and Land]] wizard.
Parameters are **editable afterwards** — every change is stamped (who/when/what) into the kvartal's
history and [[Audit Log]]. A quarter can hold **several fruits and several sorts** → [[Decisions]].

## Seksiya — the correct model
**Seksiya = a lengthwise split of the quarter so machinery can turn around.** When rows get
long, a **5–9 m gap** is left across all rows; each gap defines a seksiya boundary.

- **Fully owner-defined and optional.** The owner cuts wherever they like — every 90 m,
  100 m, 120 m… or **not at all**. A 300 m quarter with **no** seksiya is valid (one long
  row span; machinery exit is then hard — the discovery doc's own example).
- **Cuts are quarter-wide and clip per row.** The cut pattern is ONE set of distances for the whole
  quarter (a machinery corridor crosses every row); with row groups, a shorter row simply **doesn't
  reach** the later seksiyalar — its own length is clipped against the pattern (200 m against
  100+100+100 → 2 segments; 300 m → 3). Not an error — the normal shape of a non-rectangular field.
- **The turning gap is recorded (`seksGap`, m) and is land, not planting.** Planted lengths are the
  seksiya lengths only (100+100 = 200 m — tree math uses these); **area** adds the gaps a row actually
  crosses (200 m + 8 m = 208 m of land — `landLenOf`): quarter ha, wizard rollup and whole-row planting
  areas all include it. Demo quarters keep gap = 0 so demo figures stay stable. (Owner's friend case,
  2026-07-02)
- **NOT a per-100 m rule, NOT row-range groups, and rows do NOT restart numbering.** Row 1
  stays row 1 across the whole quarter; it just has a segment in each seksiya
  ("Cərgə 1 · 1-ci seksiya", "Cərgə 1 · 2-ci seksiya").
- A row's **length = sum of its seksiya lengths**; **trees-per-row = Σ round(seksiya len ÷
  tree spacing)**. Each tree belongs to whichever seksiya it physically sits in, so the row
  detail shows the **per-seksiya tree split** (e.g. 70 trees → 35 + 35).

## Sort distribution (per seksiya)
Sort lives at the **tree** level and is recorded **inside each seksiya** — the owner may plant a
different sort in each seksiya (or split one seksiya across sorts):
- Usually a whole row is one sort (most common); different rows can be different sorts.
- **A single row may hold more than one sort, counted by trees** (e.g. 70-tree row = 46 Golden +
  24 Fuji). When the row is seksiyalı the counts live **per seksiya** (e.g. 1-ci seksiya = 35
  Golden; 2-ci seksiya = 11 Golden + 24 Fuji), so the detail shows *which* seksiya holds each
  sort; the whole-row total is the sum across seksiyalar. Rare, but supported.
- **Seksiyasız** rows record only whole-row counts (e.g. 46 Golden + 24 Fuji) — no location split.
- Each sort's cost is tracked separately → [[Cost Price]].

## Materials
Materials (parsinka, məftil, tros, şlanq, gripler…) are recorded on the **whole row**, plus
**quarter-level** items (e.g. ana xətt turba). Seksiya is **not** a material-tracking level;
trees only *display* their seksiya membership. → [[Materials and Stock]].

## Data model (in `agri FMS.dc.html`)
`kvartals[id]` = `{ rows, rowLen, rowSpace, treeGap, rowGroups?, seksiyalar?, rowSorts?, createdBy?, history? }`:
- `rowGroups: [{count, len, tpr?}]` — groups of rows sharing a length (tpr = manual trees-per-row
  override); `rowLen` = longest group (back-compat). Absent ⇒ all rows equal `rowLen`.
- `seksiyalar: [{label, len}]` — present ⇒ seksiyalı (the quarter-wide cut pattern); absent ⇒ **seksiyasız**.
  Plus `seksGap` (m) — the machinery-turn gap between seksiyalar: excluded from planting math, included
  in area via `landLenOf`.
- `rowSorts: { [rowNo]: [ [{sort,trees}], … ] }` — optional per-row sort override **indexed by
  seksiya** (element *i* = sorts in seksiya *i*; a single element = the whole row when seksiyasız).
  Whole-row sort totals are summed across seksiyalar. Without it, the row's single sort comes from
  [[Plantings and Seasons]] (`ekmeler` row ranges). Since 2026-07-02 seksiya-scoped **user** plantings
  are not stored here — the kvartals getter **derives** the rowSorts overlay from `userEkmeler` at read
  time (sparse per-seksiya arrays; unassigned seksiyalar fall back to the whole-row sort), so deleting
  the əkmə removes the split automatically.
- `createdBy: {who, when}` + `history: [{action, who, when, note}]` — profile trace, mirrored to [[Audit Log]].
- Helpers (single source): `rowLenOf/rowTreesOf/seksiyaBreakdown` (whole-quarter), `rowGroupOf/rowLenOfN/
  rowTreesOfN/seksiyaBreakdownOfRow` (per row N, clip-aware), `clipSegs` (pattern × row length),
  `kvTreesOf/kvAreaOf` (group-aware totals). [[Orchards and Land]] and the [[Field Work]] "bütün kvartal"
  auto-plan read these.
- User-created quarters merge from `localStorage` (`agriUserData.v1`) over the demo set (tombstones hide
  deleted demo quarters).

## Data entry is owner-driven
Demo data ships pre-filled, but a real orchard **starts empty**. **Phase 1 (2026-07-02):** kvartal CRUD
via the 4-step wizard (row groups → seksiya → trellis materials) in [[Orchards and Land]], with profile
trace + audit. **Phase 2 (2026-07-02): cərgə/sort fill-in** — the rebuilt "Yeni əkmə" form in
[[Plantings and Seasons]] records which rows (multi-interval) hold which sort, optionally per seksiya,
with a conflict guard against double-assignment; a kvartal with sortless rows shows an amber
**"Əkmə qeyd et"** shortcut in its row list. **Bağ create** + empty-orchard onboarding shipped 2026-07-03 (farm-switcher «+ Yeni bağ yarat»; boş bağda «İlk kvartalı yarat» onboarding kartı).

## Ağac
Stores two ages: total age and "age in this orchard" (a row can mix planting batches).

See also: [[Terminology Config]], [[Cost Price]], [[Plantings and Seasons]], [[Decisions]].
