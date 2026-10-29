---
type: concept
updated: 2026-07-14
tags: [concept, config]
---
# Terminology Config

Different orchards call the same levels by different names. The app makes level names **configurable**:
- **Level 2:** *Kvartal* / *Parsel* preset chips **or any custom name** (free text — 2026-07-14).
- **Level 3:** *Seksiya* / *Blok* preset chips **or any custom name**.

Config lives in [[Registry]] → **Tənzimləmələr** (chips + free-text input + green ✓ save; typing live-updates
every heading, blur/✓ persists, empty reverts to the base name); the quick segmented toggle in
[[Orchards and Land]] still works. `tt()` replaces the canonical word with the **chosen name itself**
across the UI at render time (az-locale case forms: Kvartal/kvartal/KVARTAL) — historic data never changes.
Note: replacement is word-level, so agglutinative suffixes may occasionally read oddly with custom names
(accepted trade-off).

Other land defaults (quarter start point, row spacing) also live in Tənzimləmələr but are **per-kvartal
values** on each kvartal record → [[Orchards and Land]].

See also: [[Land Hierarchy]].
