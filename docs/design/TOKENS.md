# Design tokens — extracted from the prototype

Source: `C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html` (16 946 lines, 2 412 315 bytes).
All values below were measured from the file with regex counts over every line (template + JS render code);
`Lnnn` = line number in that file. Counts are occurrences, not unique elements (a style string inside a
`sc-for` loop is counted once). "not found" means a search returned nothing.

File structure (for orientation):

- L18-75 `<helmet>`: Google Font link, lucide CDN script, global `<style>` (L23-73) and toast keyframes (L74).
- L77-145 auth screens (login / forgot / sent).
- L147-6863 app template (top bar, sidebar, views, modals, drawer).
- L6865-16944 the JS component (`class Component extends DCLogic`). Layout tokens that depend on viewport
  live in the `R` object, L8404-8458. Final template bindings are returned at L16504+.

Every style in the prototype is an inline string. There are no CSS custom properties and no
token file. The tokens below are inferred from repetition.

---

## 1. Color

### 1.1 Brand green (Tailwind "green" scale values)

| Role                                                         | Hex                  | Count | First refs         | Notes                                                            |
| ------------------------------------------------------------ | -------------------- | ----- | ------------------ | ---------------------------------------------------------------- |
| Primary (buttons, active tab bg, icon accent, links)         | `#16a34a`            | 267   | L11, L112, L114    | green-600                                                        |
| Primary hover / active text / dark accent                    | `#15803d`            | 282   | L31, L33, L176     | green-700; `.agri-btn:hover` (L33), `.agri-nav:hover` text (L31) |
| Gradient start (login brand panel only)                      | `#14532d`            | 1     | L8407              | green-900                                                        |
| Success text inside green callouts                           | `#166534`            | 19    | L565, L1561, L6066 | green-800                                                        |
| Tint background (active nav, selected rows, success callout) | `#f0fdf4`            | 186   | L31, L410, L457    | green-50                                                         |
| Tint 2 (badge bg, light border)                              | `#dcfce7`            | 100   | L87, L133, L565    | green-100                                                        |
| Border on green tint                                         | `#bbf7d0`            | 52    | L14, L499, L552    | green-200                                                        |
| Strong green border                                          | `#86efac`            | 15    | L3393, L4159       | green-300                                                        |
| Hero KPI card border (1.5px)                                 | `#4ade80`            | 3     | L8587, L8608       | green-400                                                        |
| Selected-card ring                                           | `#16a34a22`          | 2     | L10463, L10996     | `box-shadow:0 0 0 3px #16a34a22`                                 |
| Chart series only                                            | `#22c55e`, `#84cc16` | 3 / 3 | L8666              | season-yield bar palette                                         |

Avatar fill: `linear-gradient(135deg,#16a34a,#15803d)` (L215).
Login brand panel: `linear-gradient(135deg,#14532d 0%,#15803d 55%,#16a34a 100%)` (L8407) with a
`repeating-linear-gradient(135deg,#ffffff 0 2px,transparent 2px 26px)` overlay at `opacity:.16` (L80).

### 1.2 Neutrals (Tailwind "slate" scale)

| Role                                                           | Hex                     | Count | First refs      |
| -------------------------------------------------------------- | ----------------------- | ----- | --------------- |
| Surface / card / input bg                                      | `#fff` (+ `#ffffff` 4x) | 1194  | L38, L104       |
| App background, table header bg, row hover                     | `#f8fafc`               | 213   | L25, L30, L383  |
| Subtle divider (row borders inside cards), chip bg             | `#f1f5f9`               | 265   | L32, L175, L381 |
| Default border (cards, inputs, buttons)                        | `#e2e8f0`               | 869   | L96, L104       |
| Disabled button bg, scrollbar thumb, switch off, dashed border | `#cbd5e1`               | 125   | L28, L456       |
| Placeholder-ish / muted text, table header text, icons         | `#94a3b8`               | 577   | L163, L384      |
| Secondary text (subtitles, hints)                              | `#64748b`               | 546   | L101, L249      |
| Tertiary body text, table cells, inactive nav                  | `#475569`               | 196   | L153, L394      |
| Label text, ghost-button text                                  | `#334155`               | 574   | L96, L103       |
| Primary text (body color, L25)                                 | `#0f172a`               | 729   | L25, L170       |

Near-duplicate neutrals (one-offs, should collapse into the scale): `#eef2f6` (24, info callout border,
L738, L2642), `#eef2f7` (2, modal sticky divider, L39-40), `#fafbfc` (4), `#fcfcfd` (3), `#fbfcfe` (1),
`#fafafa` (1), `#e5eaf0` (2), `#b6c2d1` (1), `#fafdfb` (2).

### 1.3 Status colors

Three different "families" are used for the same semantic. The table shows what each surface actually uses.

**Success** = brand green (see 1.1). Badge `#dcfce7` / `#15803d` (L8232). Toast accent `#16a34a`, bg
`#f0fdf4`, text `#15803d` (L7457).

**Danger (red)**

| Role                                                         | Hex                                   | Count  | Refs                |
| ------------------------------------------------------------ | ------------------------------------- | ------ | ------------------- |
| Danger button bg, error text, required asterisk, danger icon | `#dc2626`                             | 315    | L501, L682, L6031   |
| Danger text on tint / badge text                             | `#b91c1c`                             | 72     | L680, L4032, L8234  |
| Danger border                                                | `#fecaca`                             | 67     | L501, L1369, L4030  |
| Danger tint bg (callout, delete-icon tile)                   | `#fef2f2`                             | 49     | L1336, L4025, L4030 |
| Badge bg, icon tile bg                                       | `#fee2e2`                             | 17     | L6061, L8234        |
| Invalid-input border                                         | `#fca5a5`                             | 2      | L1740, L13125       |
| Notification dot (bell count)                                | `#ef4444`                             | 4      | L212, L8617         |
| Rare darker                                                  | `#991b1b`                             | 5      | L3672               |
| One-offs                                                     | `#f87171` (L12713), `#fef9f9` (L1731) | 1 each |                     |

**Warning (amber)** — used for callouts, alerts, signal cards, toast "warning"

| Role                               | Hex                                                                                       | Count | Refs               |
| ---------------------------------- | ----------------------------------------------------------------------------------------- | ----- | ------------------ |
| Amber text / icon                  | `#b45309`                                                                                 | 145   | L533, L1173, L2300 |
| Amber text on tint (callout body)  | `#92400e`                                                                                 | 111   | L513, L4044        |
| Amber border                       | `#fde68a`                                                                                 | 111   | L513, L4042        |
| Amber tint bg                      | `#fffbeb`                                                                                 | 120   | L513, L4042        |
| Toast warning accent, warning icon | `#d97706`                                                                                 | 19    | L700, L4043, L7457 |
| Stronger border / inset ring       | `#fcd34d`                                                                                 | 11    | L533, L4217        |
| Badge-ish bg                       | `#fef3c7`                                                                                 | 18    | L538               |
| Rare                               | `#f59e0b` (12), `#78350f` (3), `#fbbf24` (1), `#a16207` (1), `#fefce8` (2), `#fffdf5` (2) |       |                    |

**Warning (orange)** — used by the status badge helper and expense chart

| Role                           | Hex                                            | Count     | Refs         |
| ------------------------------ | ---------------------------------------------- | --------- | ------------ |
| Badge "gözləmə" / "qismən"     | bg `#ffedd5`, text `#c2410c`                   | 5 / 4     | L8235, L8240 |
| Orange accent / icon           | `#ea580c`                                      | 13        | L526, L8713  |
| Orange callout                 | bg `#fff7ed`, border `#fed7aa`, text `#9a3412` | 8 / 7 / 8 | L525, L6850  |
| Expense bar in dashboard chart | `#fb923c`                                      | 2         | L344, L8654  |

**Info (sky)** — notes, links, "Alacaq" values

| Role                   | Hex                                                                                       | Count | Refs               |
| ---------------------- | ----------------------------------------------------------------------------------------- | ----- | ------------------ |
| Info text / link color | `#0369a1`                                                                                 | 86    | L519, L2676, L8614 |
| Info callout bg        | `#f0f9ff`                                                                                 | 21    | L845, L1896        |
| Info callout border    | `#bae6fd`                                                                                 | 18    | L845, L1896        |
| Info accent            | `#0ea5e9`                                                                                 | 24    | L842, L8710        |
| Rare                   | `#075985` (4), `#e0f2fe` (11), `#0284c7` (1), `#38bdf8` (2), `#7dd3fc` (2), `#f8fdff` (3) |       |                    |

**Info (blue)** — "view/eye" icon buttons and badge "davam edir"

| Role                   | Hex                          | Count   | Refs  |
| ---------------------- | ---------------------------- | ------- | ----- |
| Eye icon color         | `#2563eb`                    | 18      | L1368 |
| Eye button bg / border | `#eff6ff` / `#bfdbfe`        | 17 / 13 | L1368 |
| Badge "davam edir"     | bg `#dbeafe`, text `#1d4ed8` | 1 / 5   | L8236 |

**Accent violet** (second farm dot, export channel badge): `#7c3aed` (25, L6897), `#6d28d9` (8, L8928),
`#f5f3ff` (4), `#ddd6fe` (4), `#ede9fe` (2), `#5b21b6` (2), `#a855f7` (2), `#f3e8ff` (6), `#6b21a8` (2).

**Data-viz / user-picked sort palette** (L9434, registry "Sortlar" colour picker): `#16a34a #65a30d #0d9488
#0ea5e9 #2563eb #7c3aed #c026d3 #db2777 #ef4444 #f97316 #f59e0b #475569`. Season-yield bars (L8666):
`#16a34a #22c55e #84cc16 #7c3aed #a855f7 #0ea5e9 #f59e0b`. Farm dots (L6896-6897, L8529): `#16a34a`,
`#7c3aed`, "Bütün bağlar" `#64748b`.

Other one-offs: `#e11d48`, `#4f46e5`, `#0891b2` (L7841-7843), `#6366f1` (L1305), `#4338ca`/`#e0e7ff`
(L14463), `#0f766e`/`#ccfbf1` (L13548), `#4d7c0f` (2).
False positives of the hex regex (not colors): `#144` (L7335), `#192` (L10558), `#187` (L16229).

### 1.4 Overlays (scrims)

| Value                | Count | Used by                                     |
| -------------------- | ----- | ------------------------------------------- |
| `rgba(15,23,42,.42)` | 34    | mobile nav backdrop (L225), most modals     |
| `rgba(15,23,42,.44)` | 29    | confirm / delete modals (L6058, L6842)      |
| `rgba(15,23,42,.5)`  | 13    | audit detail, registry delete (L407, L4022) |
| `rgba(15,23,42,.45)` | 3     | L967, L988, L1012                           |
| `rgba(15,23,42,.38)` | 1     | right drawer (L4891)                        |

Five alpha values for one concept; candidate token: a single `overlay = rgba(15,23,42,.45)`.

### 1.5 Brand logo colors (from `brend\shoomla\svg`, not the prototype)

`#15803d` (mark squares), `#65a30d` (mark leaf), `#0f172a` (wordmark), `#bef264` (leaf on dark/white
variants), `#ffffff`. The prototype itself never uses `#bef264`, and uses `#65a30d` only twice (sort
palette). See "Brand assets" at the end.

---

## 2. Typography

### 2.1 Family

- `body{font-family:'Inter',system-ui,sans-serif}` (L25). Loaded weights: `Inter:wght@400;500;600;700` (L21).
- Every control sets `font-family:inherit` (about 950 occurrences).
- `.tnum{font-variant-numeric:tabular-nums}` (L26) is applied to every number / date / money cell.
- Body text color `#0f172a`, background `#f8fafc`, `-webkit-font-smoothing:antialiased` (L25).
- Touch devices: `@media(pointer:coarse){input,select,textarea{font-size:16px !important}}` (L67) (prevents iOS zoom).

### 2.2 Sizes (22 distinct)

| Size        | Count | Typical role (refs)                                                             |
| ----------- | ----- | ------------------------------------------------------------------------------- |
| 10px        | 31    | sidebar sub-group header (L235), bell count (L212)                              |
| 10.5px      | 206   | dense table header (L1494), sub-line in cells (L1500), terminology label (L450) |
| 11px        | 273   | section caps label (L303), stat label (L1406), field error (L4951)              |
| 11.5px      | 399   | status badge (L8230), card sub-text (L282), subtitles in cards                  |
| 12px        | 709   | field label (274 labels, L4916), helper / footnote text, chips                  |
| 12.5px      | 459   | compact inputs (filter bar L1477), table cells, drawer subtitle (L4896)         |
| 13px        | 342   | table body cells (L392), toast text (L7460), buttons in toolbars (L256)         |
| 13.5px      | 282   | nav items (L8484), default input (L4916), page subtitle (L249)                  |
| 14px        | 273   | auth inputs (L104), modal/drawer footer buttons (L6049)                         |
| 15px        | 40    | card titles (L341), auth primary button (L114)                                  |
| 16px        | 87    | modal titles (L411, L4026); also the coarse-pointer input rule                  |
| 17px        | 7     | drawer title (L4895)                                                            |
| 18px        | 12    | top-bar word-logo (L8412), income summary numbers (L1406)                       |
| 19px        | 3     | shipment stat value (L1846)                                                     |
| 20px        | 9     | KPI value (L331)                                                                |
| 21px        | 1     | debt card value (L308)                                                          |
| 22px        | 9     | page title (L248), sent-screen title (L134), login logo text (L83)              |
| 24px        | 2     | auth form titles (L100, L121)                                                   |
| 26px / 30px | JS    | hero KPI value, mobile / desktop (L8609)                                        |
| 34px        | 1     | login headline (L86)                                                            |

One-offs outside any sensible scale: `9.5px` (2, L11348), `14.5px` (2, L2581), `15.5px` (2, L3274),
`19px` (3), `21px` (1), `34px` (1).

Suggested system: 10.5 / 11.5 / 12 / 12.5 / 13 / 13.5 / 15 / 16 / 22 (plus 24 auth, 30 hero).

### 2.3 Weights

| Weight | Count | Role                                                                    |
| ------ | ----- | ----------------------------------------------------------------------- |
| 500    | 137   | inactive nav, secondary cell text                                       |
| 600    | 1108  | default for labels, buttons, table headers, badges                      |
| 700    | 767   | titles, values, active chips, section caps                              |
| 800    | 34    | toast icon glyph (L7459), green section names in Land view (L744, L782) |

`400` is never set explicitly (body default). `800` is used 34 times but is **not loaded** (L21 loads
400-700 only), so the browser fakes or falls back to 700.

### 2.4 Line height and letter spacing

- line-height: `1.5` (177), `1.55` (52), `1` (41, icon buttons / badges), `1.45` (34), `1.6` (14), `1.4` (13);
  one-offs 1.18 (L86), 1.2, 1.25, 1.3, 1.35, 1.15, 1.7.
- letter-spacing: `-.02em` on titles (L83, L86, L100, L248); `-0.6px` hero numbers (L8609);
  uppercase caps labels `.03em` (48), `0.06em` (37), `.04em` (25), `.05em` (16), `.06em` (7), `0.08em` (2, L303).

---

## 3. Spacing

No spacing scale exists; these are the most common values.

**gap** (32 distinct): `8px` 240, `10px` 216, `12px` 119, `6px` 114, `7px` 100, `9px` 89, `5px` 47,
`14px` 40, `11px` 31, `4px` 18, `3px` 12, `18px` 7, `2px` 9, `16px` 4, `22px` 3.

**padding** (224 distinct). Most frequent:

| Value                | Count   | Role                                                |
| -------------------- | ------- | --------------------------------------------------- |
| `10px 12px`          | 267     | default input, nav item (L8484), table header cells |
| `10px 18px`          | 117     | modal / drawer footer buttons (L6049)               |
| `20px`               | 87      | cards (L339), modal overlay padding (L407)          |
| `0 12px`             | 73      | min-height:44px inputs / buttons                    |
| `8px 10px`           | 72      | compact filter inputs (L1477)                       |
| `9px 11px`           | 70      | dropdown rows (L168), drawer inputs (L4916)         |
| `11px 13px`          | 59      | auth inputs (L104)                                  |
| `9px 12px`           | 59      | callouts (L270)                                     |
| `22px` / `22px 24px` | 34 / 31 | modal card body (L6059, L4557)                      |
| `16px 18px`          | 20      | KPI cards (L8587)                                   |

**Layout paddings** (R object):

| Area                        | Desktop                                                                       | Mobile (<820)    | Ref                 |
| --------------------------- | ----------------------------------------------------------------------------- | ---------------- | ------------------- |
| main                        | `26px 30px 60px`                                                              | `16px 14px 88px` | L8425               |
| header                      | `0 30px`, gap 16                                                              | `0 12px`, gap 6  | L8411               |
| page header margin-bottom   | 22px                                                                          | 18px (gap 13)    | L8426-8427          |
| drawer head / body / footer | `20px 24px` / `22px 24px` / `18px 24px`                                       | same             | L4893, L4900, L6045 |
| drawer at >=960px           | head `20px 48px`, body `30px 48px`, footer side 48px, body content max 1060px | n/a              | L51-55              |
| modal card at >=960px       | `padding:0 34px`, border-top/bottom 26px white                                | n/a              | L57                 |
| KPI grids gap               | 14-16px                                                                       | 12px             | L8429-8435          |

---

## 4. Border radius (18 distinct)

| Value                 | Count     | Role                                                                       |
| --------------------- | --------- | -------------------------------------------------------------------------- |
| `9px`                 | 726       | default for inputs, buttons, nav items, scrollbar thumb (L28, L104, L8484) |
| `8px`                 | 265       | small buttons, dropdown rows, icon buttons 34px (L96, L153, L168)          |
| `10px`                | 224       | callouts, dropdown panels, icon tiles (L270, L410)                         |
| `7px`                 | 121       | 32px icon buttons, compact inputs (L1368, L4956)                           |
| `14px`                | 88        | cards / panels (L339, L380)                                                |
| `16px`                | 73        | modal card (L408, 70 of 70 modal cards)                                    |
| `6px`                 | 69        | progress bars, channel badge, category tag (L371, L8928)                   |
| `999px`               | 38        | pills: status badge, chips, bell count (L212, L8230)                       |
| `12px`                | 35        | search results, signal cards, mobile cards (L193, L9912)                   |
| `11px`                | 26        | farm dropdown, switch track 40x22 (L166, L9451)                            |
| `50%`                 | 19        | avatar, dots, switch knob (L133, L215)                                     |
| `13px`                | 4         | selectable cards (L10463)                                                  |
| `5px` / `5px 5px 0 0` | 7 / 3     | chart bars (L8653)                                                         |
| `3px` `4px` `2px`     | 8 / 3 / 6 | legend swatches, tiny marks                                                |
| `30px`                | 1         | phone preview frame (prototype tooling, ignore)                            |

Suggested system: 6 / 8 / 9 / 10 / 12 / 14 / 16 / full. `7px` and `11px` are close duplicates.

---

## 5. Shadows (exact strings)

| Name (suggested)       | box-shadow                                                                                                                                                                                                                                    | Count  | Refs                                  |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------- |
| dropdown               | `0 10px 24px -12px rgba(15,23,42,.25)`                                                                                                                                                                                                        | 59     | L1211, L4917 (searchable-select list) |
| modal                  | `0 24px 70px rgba(15,23,42,.28)`                                                                                                                                                                                                              | 34     | L3273, L4557                          |
| toast                  | `0 10px 28px rgba(15,23,42,.18)`                                                                                                                                                                                                              | 1 (JS) | L7458                                 |
| menu (farm switcher)   | `0 12px 28px rgba(15,23,42,.12)`                                                                                                                                                                                                              | 1      | L166                                  |
| search results         | `0 14px 40px rgba(15,23,42,.14)`                                                                                                                                                                                                              | 1      | L193                                  |
| drawer                 | `-12px 0 40px rgba(15,23,42,.18)`                                                                                                                                                                                                             | 1      | L8450                                 |
| mobile nav panel       | `10px 0 34px rgba(15,23,42,.20)`                                                                                                                                                                                                              | 1      | L8422                                 |
| sticky tab bar         | `0 8px 8px -8px rgba(15,23,42,.08)`                                                                                                                                                                                                           | 1      | L1392                                 |
| switch knob            | `0 1px 2px rgba(0,0,0,.25)` / `0 1px 2px rgba(15,23,42,.25)`                                                                                                                                                                                  | 4 / 4  | L9452, L11627                         |
| segmented active pill  | `0 1px 2px rgba(15,23,42,.12)`                                                                                                                                                                                                                | 1      | L10267                                |
| other segmented        | `0 2px 5px rgba(15,23,42,.12)`                                                                                                                                                                                                                | 1      | L12709                                |
| selected card ring     | `0 0 0 3px #16a34a22`                                                                                                                                                                                                                         | 2      | L10463, L10996                        |
| colour swatch selected | `0 0 0 2px #fff,0 0 0 4px <hex>`                                                                                                                                                                                                              | 1      | L9882                                 |
| inset accents          | `inset 0 0 0 1px #fcd34d` (3), `inset 0 0 0 1px #f1f5f9` (3), `inset 3px 0 0 #16a34a` (L9431), `inset 3px 0 0 #0369a1` (L16468), `inset 0 0 0 1.5px #16a34a` (L10502), `inset 0 0 0 1px #cbd5e1` (L10509), `inset 0 0 0 1px #86efac` (L12503) |        |                                       |
| phone preview          | `0 0 0 1px #94a3b8,0 30px 70px rgba(15,23,42,.30)`                                                                                                                                                                                            | 1      | L8453 (tooling, ignore)               |

Cards have **no shadow** (border only, `1px solid #e2e8f0`).

---

## 6. Borders

`1px solid #e2e8f0` 816 (default), `none` 251, `1px solid #f1f5f9` 178 (inner dividers),
`1px solid #fde68a` 104 (amber), `1px solid #fecaca` 65 (red), `1px solid #f8fafc` 61 (table row dividers),
`1px solid #dcfce7` 61, `1px solid #bbf7d0` 47, `1px dashed #cbd5e1` 34 (empty states, "more" chip),
`1px solid #eef2f6` 21, `1px solid #bae6fd` 17, `1px solid #bfdbfe` 13, `1.5px solid #4ade80` 2 (hero card),
`4px solid <accent>` left border on toast (L7458) and a few accent cards (L1709, L2163, L3126, L3132).
Sticky modal header/footer divider `1px solid #eef2f7` (L39-40).

---

## 7. z-index layers

| Layer                                                         | Value                                                                                      | Ref                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------- |
| modal sticky header / footer (inside card)                    | 5                                                                                          | L39-40              |
| sticky Finance tab bar                                        | 25                                                                                         | L1392               |
| top header (sticky)                                           | 30                                                                                         | L8411               |
| farm switcher menu                                            | 40                                                                                         | L166                |
| mobile nav backdrop                                           | 45                                                                                         | L225                |
| mobile nav panel                                              | 46                                                                                         | L8422               |
| right drawer overlay                                          | 50                                                                                         | L4891               |
| global-search results; searchable select (inline, overridden) | 60 / 60-61                                                                                 | L193, L4917         |
| `[data-selbox]` closed / focused                              | auto / 70 (global override)                                                                | L43-44              |
| modals                                                        | 60 (23x), 61 (6), 62, 65 (3), 70 (17), 71 (8), 72 (3), 75, 80 (14), 85 (L4022), 90 (L3957) | overlay lines above |
| toast stack                                                   | 130                                                                                        | L3928               |

Modals use eleven different z-index values; nesting order is managed by hand.

---

## 8. Breakpoints

| Breakpoint       | Mechanism                                                                                      | Effect                                                                                                                                                      | Ref               |
| ---------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| **820px**        | JS: `M = s.vw < 820` (mobile), resize listener                                                 | the main mobile switch: off-canvas nav, stacked page header, 1-col grids, full-width drawer, mobile card lists, registry `<select>`                         | L8397, L8341-8347 |
| 820px            | CSS `@media (max-width:820px){ main table{display:block;overflow-x:auto;white-space:nowrap} }` | horizontal-scroll tables                                                                                                                                    | L63               |
| 960px            | CSS `@media (min-width:960px)`                                                                 | wider drawer padding (48px), 2-column `.agri-2col` form grid, modal padding 34px, content-rich modals (`:has(> *:nth-child(5))`) widen to `min(880px,92vw)` | L50-60            |
| 1200px           | JS `window.innerWidth<1200`                                                                    | hides user name/role next to the avatar                                                                                                                     | L8419             |
| `pointer:coarse` | CSS                                                                                            | icon buttons 44x44 (L65), inputs/selects min-height 44px (L70), all buttons min-height 44px (L72), form font 16px (L67)                                     | L65-72            |

There is no 480px (or any phone-specific) breakpoint. Mobile = everything under 820px.

---

## 9. Motion

Keyframes:

| Name           | Definition                                                                         | Ref |
| -------------- | ---------------------------------------------------------------------------------- | --- |
| `agriFade`     | `from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)}`  | L35 |
| `agriDrawer`   | `from{transform:translateX(100%)} to{transform:translateX(0)}`                     | L45 |
| `agriSlideIn`  | `from{margin-left:-280px;opacity:.3} to{margin-left:0;opacity:1}`                  | L61 |
| `agriToastIn`  | `from{transform:translateX(110%);opacity:0} to{transform:translateX(0);opacity:1}` | L74 |
| `agriToastBar` | `from{transform:scaleX(1)} to{transform:scaleX(0)}`                                | L74 |

Usage:

| Animation                                      | Count | Where                                             |
| ---------------------------------------------- | ----- | ------------------------------------------------- |
| `agriFade .18s ease both`                      | 40    | modal cards (L408, L4023)                         |
| `agriFade .15s ease both`                      | 1     | farm menu (L166)                                  |
| `agriFade .18s ease`                           | 1     | nav backdrop (L225)                               |
| `agriSlideIn .22s cubic-bezier(.4,0,.2,1)`     | 1     | mobile nav panel (L8422)                          |
| `agriDrawer .24s cubic-bezier(.4,0,.2,1) both` | 1     | right drawer (L8450)                              |
| `agriToastIn .28s ease-out`                    | 1     | toast (L7458)                                     |
| `agriToastBar <ms>ms linear forwards`          | 1     | toast progress bar, 4000 / 6000 ms (L7453, L7462) |

Transitions: `width .18s ease` (sidebar collapse, L8424); `grid-template-rows .32s cubic-bezier(.4,0,.2,1),
opacity .25s ease` (Registry sub-menu, L8489); `transform .32s cubic-bezier(.4,0,.2,1), background .2s`
(sub-menu caret, L8490); `background .15s` + `left .15s` (36x20 switch, L11626-11627); `transform .2s`
(5x, chevrons, L573); `transform .15s` (2x). Only easing curve used: `cubic-bezier(.4,0,.2,1)` (4x).

---

## 10. Icons

lucide via `https://unpkg.com/lucide@latest/dist/umd/lucide.min.js` (L22, version **not pinned**),
`<i data-lucide="name">`, re-rendered with `lucide.createIcons()` after each update (L8373-8376).
Sizes in use: 11-19px (14px 89x, 15px 78x, 13px 72x, 18px 61x, 16px 50x); nav icons 19px (L231).
A few icons are inline SVG (plus / download in the page header, L262, L265; caret, L233).

---

## 11. Brand assets (`C:\Users\user\Desktop\Layihə analizi və hesabat\brend\shoomla\`)

SVG (all with C2PA metadata, paths only, no `<text>`):

| File                                     | viewBox     | What it is                                                                                               |
| ---------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| `svg/shoomla-loqo.svg`                   | 0 0 392 100 | **Main horizontal logo**: mark (green `#15803d` squares + `#65a30d` leaf) + "shoomla" wordmark `#0f172a` |
| `svg/shoomla-loqo-ag.svg`                | 0 0 392 100 | horizontal, white ("ağ") version for dark bg (`#fff` + `#bef264` leaf)                                   |
| `svg/shoomla-loqo-qara.svg`              | 0 0 392 100 | horizontal, single-colour black ("qara") `#0f172a`                                                       |
| `svg/shoomla-loqo-saquli.svg`            | 0 0 288 171 | vertical ("şaquli") lockup, colour                                                                       |
| `svg/shoomla-loqo-saquli-ag.svg`         | 0 0 288 171 | vertical, white                                                                                          |
| `svg/shoomla-isare.svg`                  | 0 0 100 100 | **Mark / symbol ("işarə") without background**, colour                                                   |
| `svg/shoomla-isare-ag.svg` / `-qara.svg` | 0 0 100 100 | mark, white / black                                                                                      |
| `svg/shoomla-ikon.svg`                   | 0 0 100 100 | **App icon**: white mark + `#bef264` leaf on `#15803d` rounded square (`rx=23`)                          |
| `svg/shoomla-ikon-kvadrat.svg`           | 0 0 100 100 | same icon, square corners (no `rx`)                                                                      |

PNG: `png/shoomla-loqo-2000.png`, `-ag-2000`, `-qara-2000`; `png/shoomla-isare-1024.png`, `-ag-1024`;
`png/shoomla-ikon-1024/512/192.png`; `png/favicon-16/32/48.png`; `png/apple-touch-icon-180.png`;
`png/play-store-512.png`; `png/sosial-avatar-1080.png`; `png/sosial-ortuk-1500x500.png`.

The prototype does **not** use these assets: it shows a lucide `sprout` icon in a green square plus the
text "agri" (L82-83, L155-156) and the title "agri FMS" (L141).
