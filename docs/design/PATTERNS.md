# UI patterns — extracted from the prototype

Source: `C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html`. `Lnnn` = line in that file.
Token names/values are in `TOKENS.md`. `M` = mobile flag, `s.vw < 820` (L8397).
Prototype-only tooling (device preview toggle L205-208 / L8451-8455, demo data, localStorage persistence,
QA timing hooks) is ignored here.

Global behaviour that applies to every pattern:

- **Hover** is defined only through 5 CSS classes (L30-34): `.agri-row:hover{background:#f8fafc}`,
  `.agri-nav:hover{background:#f0fdf4;color:#15803d}`, `.agri-btn:hover{background:#15803d}`,
  `.agri-ghost:hover{filter:brightness(0.955)}`, `.agri-tree:hover{background:#f1f5f9}` (`.agri-tree` is
  never used). Elements without one of these classes have no hover state.
- **Focus**: not found. `outline:none` appears 435 times and there is no `:focus` / `:focus-visible` rule
  (only `[data-selbox]:focus-within{z-index:70}`, L44). Keyboard focus is invisible everywhere.
- **Disabled**: never the `disabled` attribute or opacity; the button is restyled to
  `background:#cbd5e1;color:#fff;cursor:not-allowed` (e.g. L16454, L16899, L16916) and the click handler
  returns early.
- **Touch** (`pointer:coarse`, L65-72): all buttons min-height 44px, `.agri-icbtn` 44x44, inputs/selects
  min-height 44px, form font-size 16px. Desktop density is unchanged.
- **Read-only role banner** (L270): `display:flex;gap:8px;margin:-6px 0 14px;padding:9px 12px;border:1px
solid #e2e8f0;background:#f8fafc;border-radius:10px;font-size:12.5px;color:#475569`, lucide `eye` 15px
  `#64748b`; text "Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa
  Sahibə müraciət edin." Shown when the role has permission 1 ("baxır") on the current module.

---

## 1. Buttons

There are 587 `<button>` elements with 380 distinct style strings. The variants below cover the
repeated ones; everything else is a near-duplicate with a different padding or font size.

### 1.1 Primary (class `agri-btn`, hover `#15803d`)

| Size                          | Style                                                                                                                                                                                                                              | Where                                                | Refs                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------- |
| Large (auth, full width)      | `width:100%;background:#16a34a;color:#fff;border:none;border-radius:9px;padding:12px;font-size:15px;font-weight:600`                                                                                                               | login, forgot, sent                                  | L114, L127, L136    |
| Default (modal/drawer footer) | `background:#16a34a;color:#fff;border:none;border-radius:9px;padding:10px 18px;font-size:14px;font-weight:600`                                                                                                                     | drawer save (L16454), modal confirms                 | L3522, L4549, L6372 |
| Page header                   | `display:flex;align-items:center;justify-content:center;gap:7px;background:#16a34a;color:#fff;border:none;border-radius:9px;padding:8px 14px;font-size:13px;font-weight:600;white-space:nowrap`; mobile `padding:10px 14px;flex:2` | top-right of every page, plus-icon (inline SVG 15px) | L8457, L262-265     |
| Touch-sized                   | `border:none;background:#16a34a;color:#fff;border-radius:9px;padding:0 16px;min-height:44px;font-size:13px;font-weight:600`                                                                                                        | Irrigation                                           | L2328-2330          |
| Small (row action)            | `background:#16a34a;color:#fff;border:none;border-radius:7px;padding:6px 11px;font-size:12px;font-weight:600` + check icon 13px                                                                                                    | "Tamamla" in field-work rows                         | L1367               |
| Empty-state CTA               | `border-radius:10px;padding:11px 20px;font-size:13.5px;font-weight:700` + plus 15px                                                                                                                                                | "İlk kvartalı yarat"                                 | L460                |

Note: of 40 buttons with an inline `background:#16a34a` in the template, 6 carry `agri-btn` (hover to
`#15803d`), 6 carry `agri-ghost` (hover = brightness filter) and 28 have no class and therefore **no hover
state** (e.g. L2328, L5196). Buttons whose style comes from a JS variable (`R.pagePrimaryBtn`,
`drawerSaveStyle`) are not in that count.

Disabled primary: `background:#cbd5e1;color:#fff;cursor:not-allowed` (L16454, L16916).

### 1.2 Secondary / ghost (class `agri-ghost`, hover `filter:brightness(0.955)`)

| Size                                     | Style                                                                                                                                                                                        | Refs                |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Default (Cancel in footers) — 49x        | `border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:10px 18px;font-size:14px;font-weight:600;color:#334155`                                                                  | L3263, L6049, L6855 |
| Toolbar (Import / Export in page header) | `display:inline-flex;align-items:center;gap:7px;border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:8px 14px;font-size:13px;font-weight:600;color:#334155` + 15px icon        | L256, L259          |
| Page header secondary (R.pageActionBtn)  | as toolbar, `padding:8px 13px`; mobile `padding:10px 13px;flex:1`; active-filter state adds `border-color:#16a34a;color:#15803d;background:#f0fdf4`                                          | L8456, L16764       |
| Small ("Təmizlə" etc.)                   | `border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:7px 12px;font-size:12px;font-weight:600;color:#475569`                                                                   | L1486, L2790        |
| Touch                                    | `min-height:44px;border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:0 18px;font-size:14px;font-weight:600;color:#334155`                                                     | L3549, L6603        |
| Green-tint action                        | `border:1px solid #bbf7d0;background:#f0fdf4;border-radius:8px;padding:6px 11px;font-size:12px;font-weight:600;color:#15803d`                                                                | L2049, L2064        |
| Text link button                         | `border:none;background:transparent;padding:0;font-size:13px;font-weight:600;color:#64748b` (back link) or `color:#0369a1;text-decoration:underline;text-underline-offset:3px` (inline link) | L120, L2676         |
| Dashed "more"                            | finance-tab style + `border-style:dashed`                                                                                                                                                    | L16747              |

### 1.3 Danger

| Size                     | Style                                                                                                                                          | Refs                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Default (confirm delete) | `background:#dc2626;color:#fff;border:none;border-radius:9px;padding:10px 18px;font-size:14px;font-weight:600` (+ `min-height:44px` in L13395) | L3832, L6384, L16899 |
| Small                    | `background:#dc2626;color:#fff;border:none;border-radius:8px;padding:7px 12px;font-size:12px;font-weight:600`                                  | L4088                |
| Outline-danger chip      | `border:1px dashed #fca5a5;background:#fff;border-radius:9px;padding:6px 14px;font-size:12px;font-weight:700;color:#b91c1c`                    | L1740                |

Danger buttons have no class, so **no hover state**. Disabled (blocked delete): `background:#cbd5e1`.

### 1.4 Icon buttons

| Variant                                                  | Style                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Refs        |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Header icon (sidebar toggle, drawer close)               | `width:34px;height:34px;border:none;background:transparent;border-radius:8px`; icon 19px `#475569`/`#64748b`                                                                                                                                                                                                                                                                                                                                                         | L153, L4898 |
| Bell                                                     | `width:36px;height:36px;border:1px solid #e2e8f0;background:#fff;border-radius:9px`; icon 18px `#475569`                                                                                                                                                                                                                                                                                                                                                             | L210        |
| Row action `.agri-icbtn` (32x32, 44x44 on touch, L64-65) | `display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:7px` + 13px icon. Variants: edit `border:1px solid #e2e8f0;background:#fff`, icon `pencil #475569` (L2676); view `border:1px solid #bfdbfe;background:#eff6ff`, icon `eye #2563eb` (L1368); delete/cancel `border:1px solid #fecaca;background:#fff`, icon `trash-2`/`x #dc2626` (L1369, L2795); bare `border:none;background:transparent;color:#94a3b8` (L2582) |             |
| Inline confirm                                           | `width:30px;height:30px;border:none;background:#16a34a;border-radius:8px`, `check` 15px white                                                                                                                                                                                                                                                                                                                                                                        | L2795       |
| Modal close                                              | `border:none;background:none;padding:4px`, `x` 18px `#94a3b8`                                                                                                                                                                                                                                                                                                                                                                                                        | L412        |

---

## 2. Form controls

### 2.1 Label, required asterisk, hint, error

- Label (274 of 322 labels): `display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:6px`
  (L4916, L6031). Auth screens: `13px`, `margin-bottom:7px` (L103).
- Required: `<span style="color:#dc2626">*</span>` after the label text, 132 occurrences (L6034, L6068).
- Secondary label text: `<span style="color:#94a3b8;font-weight:500">— ...</span>` (L4935, L6031, L6040).
- Optional marker: the word "ixtiyari" appears once; optional is normally just "no asterisk".
- Hint below field: `font-size:11px;color:#94a3b8;margin-top:5px;line-height:1.5` (L4923).
- Field error text: `font-size:11px|11.5px;color:#dc2626;font-weight:600;margin-top:4px|5px` (14
  occurrences, e.g. L6031); icon variant with `alert-circle` 12px `#dc2626` + 11px text (L4951).
- Invalid input: border `#fca5a5`, background `#fef2f2` (L13125). Used only on the planting range input.
- Validation is live (button disabled until valid) plus a toast when the user clicks a disabled save
  (L13985, L15045). No submit-time summary.

### 2.2 Text input

| Variant               | Style                                                                                                                                                                    | Count | Refs             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | ---------------- |
| Default               | `border:1px solid #e2e8f0;border-radius:9px;padding:10px 12px;font-size:13.5px;font-family:inherit;outline:none;background:#fff;color:#0f172a`                           | 77    | L3247, L6031     |
| Drawer (planting)     | same, `padding:9px 11px`                                                                                                                                                 | 18    | L4917            |
| Large                 | same, `font-size:14px`                                                                                                                                                   | 17    | L6095            |
| Touch-first           | `min-height:44px;padding:0 12px`                                                                                                                                         | 19    | L3533            |
| Compact (filter bars) | `padding:8px 10px;font-size:12.5px;color:#334155`                                                                                                                        | 11    | L1477            |
| Auth                  | `width:100%;border:1px solid #e2e8f0;border-radius:9px;padding:11px 13px;font-size:14px`                                                                                 | 3     | L104, L108, L125 |
| With clear button     | `padding:10px 34px 10px 12px` + absolute `×` button `right:8px;width:22px;height:22px;border-radius:7px;background:#f1f5f9;color:#64748b;font-size:13px;font-weight:700` | 25    | L6034            |
| Date                  | `<input class="agri-dinp" type="date">` same border/radius, 49 date inputs                                                                                               |       | L1481, L4960     |

Global top-bar search (desktop only): container `flex:1;max-width:340px;display:flex;gap:9px;border:1px
solid #e2e8f0;background:#f8fafc;border-radius:9px;padding:8px 12px`, icon `search` 16px `#94a3b8`,
borderless input 13.5px, placeholder "Axtarış: müştəri, kvartal, sənəd №…" (L189-191, L8417). Results
panel: `top:calc(100% + 6px);border-radius:12px;box-shadow:0 14px 40px rgba(15,23,42,.14);z-index:60;
max-height:340px`, row `padding:10px 13px`, icon 14px green, label 12.5px/600, sub 11px `#94a3b8`; empty
"Nəticə tapılmadı" (L193-200). Hidden on mobile (`display:none`, L8417).

### 2.3 Select

Native `<select>` with the same box as inputs: default `padding:10px 12px;font-size:13.5px` (17x, L3248),
`9px 11px` (13x, L4916), `10px 11px` (10x), compact `8px 10px;font-size:12.5px` (L1478). No custom arrow.

**Searchable select ("selbox")** — the main picker for parties, sorts, workers, kvartals (`mkSel`, L7658):
wrapper `data-selbox="1" style="position:relative"` (z-index 70 only while focused, L43-44); text input
(placeholder "... axtar…"); dropdown `position:absolute;left:0;right:0;top:calc(100% + 4px|6px);
border:1px solid #e2e8f0;border-radius:10px;max-height:200px;overflow-y:auto;background:#fff;
box-shadow:0 10px 24px -12px rgba(15,23,42,.25)` (L4917); option `padding:9px 12px;font-size:13px;
border-top:1px solid #f8fafc`, selected `background:#f0fdf4;color:#15803d;font-weight:700` (L7664);
empty "Tapılmadı." 12px `#64748b`; optional sticky "add new" footer `padding:10px 12px;font-size:12.5px;
font-weight:700;color:#15803d;background:#f0fdf4;border-top:1px solid #dcfce7` (L6034). Search ignores
i/ı/İ/I and ə/e differences (L7660). Max 50 results (L7662).

### 2.4 Textarea

`border:1px solid #e2e8f0;border-radius:9px;padding:10px 12px;font-size:13px|14px;resize:vertical`
(L3916, L4367); import textarea `border-radius:10px;font-size:12.5px;min-height:90px` (L4564); amber
variant `border:1px solid #fde68a|#fcd34d;background:#fffbeb` (L1000, L4217).

### 2.5 Checkbox

Native checkbox with `accent-color`: `#16a34a` (6x), `#0369a1` (2x), `#ea580c` (1x); size 16px or 18px
(L3978, L4152, L4698, L4708). 9 checkboxes/radios total. No custom checkbox component.

### 2.6 Switch (toggle)

| Size                                                          | Track                                                                                                                                    | Knob                                 | Refs                                                                                               |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 40x22 (tables: registry status, user active, cash permission) | `<button>` `position:relative;width:40px;height:22px;border-radius:11px;border:none;padding:0;background:#16a34a` (on) / `#cbd5e1` (off) | `position:absolute;top:2px;left:20px | 2px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25)` | L9451-9452, L9466, L9928          |
| 36x20 (forms, import header row)                              | `width:36px;height:20px;border-radius:10px;transition:background .15s`                                                                   | `16px`, `left:18px                   | 2px`, `transition:left .15s`, shadow `0 1px 2px rgba(15,23,42,.25)`                                | L11626-11627, L16552-16553, L4567 |

Label sits to the right, 12px/600 `#334155` (L4567). No `role="switch"` / `aria-checked`.

### 2.7 Segmented control

| Variant                                                 | Style                                                                                                                                                                                                                                                         | Refs                       |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Green active (Materials "Anbar / Tara", Machinery tabs) | container `display:inline-flex;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff`; segment `border:none;padding:8px 16px;font-size:12.5px;font-weight:700`, on `background:#16a34a;color:#fff`, off `background:#fff;color:#64748b` | L2857-2859, L11288, L11115 |
| Dark active                                             | `flex:1;min-height:40px;border:none;font-size:13px;font-weight:700`, on `background:#0f172a;color:#fff`                                                                                                                                                       | L13454                     |
| Pill on grey track                                      | `border:none;border-radius:7px;min-height:36px;padding:0 12px;font-size:12.5px;font-weight:600`, on `background:#fff;color:#0f172a;box-shadow:0 1px 2px rgba(15,23,42,.12)`, off transparent `#64748b`                                                        | L10267                     |
| Permission 3-state (Görmür / Baxır / Tam)               | `padding:7px 12px;font-size:11.5px;font-weight:700`, on 0 `#64748b`, on 1 `#d97706`, on 2 `#16a34a` (white text)                                                                                                                                              | L9958                      |

### 2.8 Form layout

- Drawer forms: `display:flex;flex-direction:column;gap:14px` (L4902); pairs in
  `display:grid;grid-template-columns:1fr 1fr;gap:12px` (L4915, L6033). Note: this inline 2-col grid is
  **not** responsive (stays 2 columns on mobile); only `.agri-2col` collapses (L49, L56: 1 col below 960px,
  `1fr 1fr; gap:16px 20px` above).
- Selectable option cards (mode pickers): border `#16a34a` + ring `0 0 0 3px #16a34a22` when selected
  (L10463, L4905-4912).

---

## 3. Data table

Where: Dashboard "Son əməliyyatlar" (L380-399), Field work (L1344), Income (L1491), Maya (L1617),
Expense (L1797), Shipments (L1856), Lots (L1904), Cash (L2179), Users (L2674), Registry (L2793),
Audit (L2827), Materials (L3086), Capex (L3158).

- Container card: `background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden` (L380);
  optional card title `padding:16px 20px;font-size:15px;font-weight:600;border-bottom:1px solid #f1f5f9`
  (L381).
- `<table style="width:100%;border-collapse:collapse">`, wide tables `table-layout:fixed;min-width:900-1200px`
  inside `overflow-x:auto` (L1344, L1491).
- **Top scrollbar trick**: wrapper and table both get `transform:scaleY(-1)` so the horizontal scrollbar
  renders above the table (L1344, L1491, L1797, L2827, L3158).
- Header row `background:#f8fafc`. Two header styles coexist:
  - Standard: `text-align:left;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:#94a3b8;
font-weight:600;padding:10px 12px` (first/last column `padding:10px 20px`) (L384-387, L2794).
  - Dense: `padding:9px 8px;font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;
color:#94a3b8;white-space:nowrap` (L1494, L8935).
- Sortable header: `cursor:pointer;user-select:none`, arrow appended as text ` ↑` / ` ↓` (L8893, L8938).
- Body row: `<tr class="agri-row" style="border-top:1px solid #f1f5f9">` (hover `#f8fafc`); dense tables use
  `border-top:1px solid #f8fafc` (L1868). Clickable rows add `cursor:pointer`.
- Cells: `padding:11px 12px;font-size:13px;color:#475569` (first col `11px 20px`, L392-395); registry
  `padding:13px 20px` (L2794); dense `padding:9px 8px|10px 8px;font-size:12.5px` (L1869-1875).
  Primary cell text `#0f172a` 600, secondary sub-line `display:block;font-size:10.5px;color:#94a3b8` (L1500).
- Numeric cells: `class="tnum"`, `text-align:right;white-space:nowrap` (L1872-1875, 144 right-aligned cells).
  Exception: Income table centres "Ödəniş" and "Məbləğ" (L8936, L1507-1508).
- Cancelled row: `opacity:.55;text-decoration:line-through` (L8929). Deactivated: `opacity:.6` (L9912).
- Sticky action column: `position:sticky;right:0;background:#fff;border-left:1px solid #f1f5f9;
padding:8px 16px 8px 8px`, header `width:96px` (L1494, L1509). Icon buttons in fixed 26px slots so columns
  line up (L1367-1369).
- Mobile: CSS `@media (max-width:820px){ main table{display:block;overflow-x:auto;white-space:nowrap} }` (L63).
  Only the Registry replaces the table with cards (next section).
- Money format: thousands separator non-breaking space, decimal comma, `₼` suffix, minus sign `−` (L8225-8227).

## 4. Mobile card list (table replacement)

Only in Registry, when `M` and tab is not tasks/config/users (L9911). Template L2792:
list `display:flex;flex-direction:column;gap:8px;padding:10px`; card `background:#fff;border:1px solid
#e2e8f0;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;cursor:pointer`
(deactivated `opacity:.6`) (L9912); row 1: name 14px/700 `#0f172a` + sub-line 12px `#64748b` (joined text
cells with " · ") and balance right `14px/700`, red `#dc2626` when negative; row 2: status pill
`font-size:11.5px;font-weight:700;border-radius:999px;padding:3px 10px` Aktiv `#f0fdf4/#15803d`, Deaktiv
`#f1f5f9/#94a3b8`, then "Redaktə" button `min-height:44px;border:1px solid #e2e8f0;border-radius:9px;
padding:0 14px;font-size:13px;font-weight:600`. All other screens keep the scrolling table on mobile.

## 5. Filter bar / search

- Income filter card (L1475-1488): `background:#fff;border:1px solid #e2e8f0;border-radius:14px;
padding:12px 16px;margin-bottom:14px`; inner `display:flex;gap:8px;flex-wrap:wrap;align-items:center`;
  search input `flex:2;min-width:190px` (placeholder "axtar: məhsul, müştəri, partiya, məbləğ…"), selects
  `flex:1;min-width:120px` with an "all" first option ("Status — hamısı"), two date inputs separated by "—".
  When a filter is active: count pill `font-size:11.5px;font-weight:700;color:#15803d;background:#f0fdf4;
border:1px solid #dcfce7;border-radius:7px;padding:6px 10px` ("N / M qeyd", L8934) + "Təmizlə" small ghost
  button.
- Registry list search (L2788-2790): bar inside the table card, `padding:11px 16px;border-bottom:1px solid
#f1f5f9`, input placeholder "bu siyahıda axtar…", "Təmizlə" when non-empty.
- Shipments (L1851-1854): status tabs + select + search, all `min-height:44px`.
- Filter chips (Alerts categories, L14592-14594): `padding:7px 14px;border-radius:999px;font-size:12.5px;
font-weight:600;border:1px solid`, on `#16a34a / bg #f0fdf4 / text #15803d`, off `#e2e8f0 / #fff / #475569`;
  label "Kateqoriya · N"; clicking the active chip clears it.
- Land filter toggle in page header (`sliders-horizontal`, L253, L16764).

## 6. Tabs

| Variant                         | Style                                                                                                                                                                                                                                                                                       | Where                                                                                | Refs                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------- |
| Finance sub-tabs (pill buttons) | `padding:8px 15px;border-radius:9px;font-size:13px;font-weight:600;white-space:nowrap;flex:none;min-height:36px`; on `background:#16a34a;color:#fff`; off `background:#fff;color:#475569;border:1px solid #e2e8f0`; "Daha çox ▾ / Daha az ▴" toggle with dashed border reveals 4 extra tabs | Maliyyə: Gəlir, Məsrəf, Kassa, Maya (+ Sərmayə, Göndərmələr, Saxlama lotları, Ziyan) | L16743-16747          |
| Finance tab bar container       | sticky `top:60px;z-index:25;background:#f8fafc;box-shadow:0 8px 8px -8px rgba(15,23,42,.08)`; row `display:flex;gap:9px;overflow-x:auto;padding:6px 0 8px` (scrolls horizontally, does **not** wrap); period-lock chip pushed right (`margin-left:auto`)                                    |                                                                                      | L1392-1395, L15938    |
| Underline tabs                  | `border:none;background:transparent;min-height:44px;padding:0 14px;font-size:13.5px`; on `font-weight:700;color:#0f172a;border-bottom:2px solid #16a34a`; off `500;#64748b;transparent`                                                                                                     | Irrigation (Suvarma qrafiki / Jurnal / Göllər), machine detail tabs                  | L10261, L11076, L2326 |
| Dark status tabs                | `min-height:44px;padding:8px 14px;border-radius:9px;font-size:13px;font-weight:600`; on `background:#0f172a;color:#fff`; off white + `#e2e8f0` border; label "Açıq · N"                                                                                                                     | Shipments                                                                            | L12359-12360          |
| Segmented                       | see 2.7                                                                                                                                                                                                                                                                                     | Materials, Field work (Jurnal / Davamiyyət tabeli), Machinery                        | L1160-1163, L2857     |

**Registry tab strip**: a flat wrapping strip (`registryTabs`, style `padding:8px 15px;border-radius:9px;
font-size:13px;font-weight:600`, active green, L9427-9429) and a 4-group strip (`regGroups`, active
`#0f172a`, L9426) are still computed and returned (L16889) but **neither is rendered** in the template
(no `{{ registryTabs }}` loop before L6865). Current behaviour: desktop = sub-menu under "Reyestr" in the
sidebar (see App shell); mobile = a native `<select>` labelled "Bölmə" (`min-height:44px;border-radius:10px;
font-size:14px;font-weight:600`, L2639, `regNavSelect:!!M`). A sticky side nav variant exists but is disabled
(`regNavSide:false`, L2638, L16889). "Mobile chips" for the registry: not found.

## 7. Status badges

Helper `statusBadge(s)` (L8229-8247): base `display:inline-block;padding:3px 10px;border-radius:999px;
font-size:11.5px;font-weight:600`.

| Tone                            | bg / text             | Status values                               |
| ------------------------------- | --------------------- | ------------------------------------------- |
| success                         | `#dcfce7` / `#15803d` | təsdiqlənmiş, tamamlandı, ödənilib, aktiv   |
| neutral (also fallback)         | `#f1f5f9` / `#475569` | qaralama, planlaşdırılıb, gözləyir, deaktiv |
| danger                          | `#fee2e2` / `#b91c1c` | ləğv, borc                                  |
| warning (**orange**, not amber) | `#ffedd5` / `#c2410c` | gözləmə, qismən                             |
| info (blue)                     | `#dbeafe` / `#1d4ed8` | davam edir                                  |

Other badge shapes in use: channel badge `padding:2px 9px;border-radius:6px;font-size:11px;font-weight:600`
(İxrac `#f5f3ff/#6d28d9`, Yerli `#f1f5f9/#475569`, L8928); role badge `padding:2px 10px;border-radius:999px;
font-size:11.5px;font-weight:600;background:#f0fdf4;color:#15803d` (L9934); alert category tag
`font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#94a3b8;
background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:3px 8px` (L14600); amber count pill
`font-size:11px;font-weight:700;color:#b45309;background:#fffbeb;border:1px solid #fde68a;border-radius:999px;
padding:4px 10px` (L1173).

## 8. KPI / stat cards (Dashboard)

- Hero money row (3 cards, L277-284, L8603-8609): grid `repeat(3,1fr)` gap 14 (mobile `1fr`, gap 12,
  L8431). Card `cursor:pointer;border-radius:14px;padding:16px 18px` (mobile `14px 16px`); positive cash cards
  `background:#f0fdf4;border:1.5px solid #4ade80`, profit card `background:#fff;border:1px solid #e2e8f0`.
  Label 12px/600 `#64748b`; value `.tnum` 30px (mobile 26px)/700, `letter-spacing:-0.6px;margin-top:6px`,
  `#15803d` or `#dc2626` if negative; sub 11.5px `#94a3b8`. Labels: "Əldə olan pul", "Olacaq pul",
  "Mənfəət — <year>". Click navigates to Finance.
- Small KPI card helper `fnC(hi)` (L8587): `background:#fff;border:1px solid #e2e8f0;border-radius:14px;
padding:16px 18px;cursor:pointer` (hi: `#f0fdf4` + `1.5px solid #4ade80`). Value 20-21px/700 (L308, L331).
- Debt cards (L305-321): value + 6px stacked progress bar `border-radius:4px;background:#f1f5f9` with two
  segments, then legend lines with 8px dots.
- Signal cards (L286-299, L14197-14206): active alarm card `flex:1;min-width:200px;border-radius:12px;
padding:13px 16px;border:1px solid #fde68a;background:#fffbeb`, icon 17px `#b45309`, label 11px `#94a3b8`,
  value 13.5px/700 `#92400e`. Inactive signals collapse into grey chips `border:1px solid #e2e8f0;
background:#f8fafc;border-radius:999px;padding:8px 13px` (text 12px/600 `#64748b`).
- Section caps label: `font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;
color:#94a3b8;margin-bottom:10px` (L303, L326).
- Inline stat tile (Shipments): `background:#f8fafc;border:1px solid #f1f5f9;border-radius:11px;
padding:10px 13px`, label 11.5px/600 `#64748b`, value 19px/700 (L1842-1848), grid
  `repeat(auto-fit,minmax(150px,1fr))`.
- Chart: CSS bar chart, bars 16px wide `border-radius:5px 5px 0 0`, income `#16a34a`, expense `#fb923c`,
  height 210px (L347, L8653-8654). No chart library.
- `kpis` array (5 cards with icon tiles, L8633-8639) and `R.kpiGrid` (L8429) are defined but not rendered.

## 9. Page header

`R.pageHead` (L8426-8427): desktop `display:flex;align-items:flex-end;justify-content:space-between;
margin-bottom:22px`; mobile `flex-direction:column;align-items:stretch;gap:13px;margin-bottom:18px`.
Title 22px/700 `letter-spacing:-.02em` (L248), subtitle `margin-top:4px;font-size:13.5px;color:#64748b`
(L249). Titles/subtitles per view: `titleMap` (L8534-8559). Actions `display:flex;gap:10px` (mobile
`width:100%`, L8428), order: land filter toggle, İmport, İxrac, then primary (export or create). Primary
label from `actionMap` (L8549-8564), e.g. "Kvartal əlavə et", "Yeni əkmə", "Yeni iş qeydi", "Alış",
"Yeni gəlir"; Registry: "Yeni müştəri", "Yeni təchizatçı", ... (L16546). Create button hidden on read-only
and on goller, texnika, aqronom, xeberdarliqlar, maya (L16579). Dashboard and Audit show "İxrac" (L16412).

## 10. Right-side drawer form

Template L4890-6054; panel style `R.drawerPanel` (L8450).

- Overlay `position:fixed;inset:0;background:rgba(15,23,42,.38);z-index:50;display:flex;
justify-content:flex-end` (L4891). Overlay click does **not** close; no Escape handling.
- Panel `height:100%;background:#fff;box-shadow:-12px 0 40px rgba(15,23,42,.18);animation:agriDrawer .24s
cubic-bezier(.4,0,.2,1) both;display:flex;flex-direction:column`. Width desktop `min(80vw, X)` where X by
  form: kvartal 1150px, emeliyyatlar 1150px, ekmeler 950px, gelir/xerc/sermaye/materiallar 840px,
  odenisler 700px, export 560px, default 840px. Mobile `width:100%`.
- Header `.agri-drawer-head` `padding:20px 24px;border-bottom:1px solid #f1f5f9;display:flex;
align-items:center;justify-content:space-between` (>=960px: `20px 48px`); title 17px/700, subtitle 12.5px
  `#64748b` margin-top 3px (L4895-4896, subtitles L16455-16456); close icon button 34px `x` 19px.
- Body `.agri-drawer-body` `flex:1;overflow-y:auto;padding:22px 24px` (>=960px `30px 48px`, children
  centred `max-width:1060px`) (L4900, L51-55).
- Footer (always visible because body scrolls): `padding:18px 24px;border-top:1px solid #f1f5f9;display:flex;
gap:10px;justify-content:flex-end` (L6045): optional "Geri" (arrow-left, `margin-right:auto`, wizard
  step > 1), "Ləğv et" ghost, primary save. Save labels: "Gəliri qeyd et", "Məsrəfi qeyd et", "Sərmayəni qeyd
  et", "Əməliyyatı qeyd et", "İxrac et", wizard "Növbəti" / "Kvartalı yarat", "Əkməni yarat", default
  "Yadda saxla" (L16452-16453). Disabled until valid (L16454).
- Body scroll is locked while open (`document.body.style.overflow='hidden'`, L8370-8371).

## 11. Modal

70 elements use `.agri-modal-card`.

- Overlay `position:fixed;inset:0;background:rgba(15,23,42,.42|.44|.5);z-index:60-90;display:flex;
align-items:center;justify-content:center;padding:20px` (L6058). No backdrop-click close, no Escape.
- Card `background:#fff;border-radius:16px;width:100%;max-width:<w>;padding:22px|22px 24px;
animation:agriFade .18s ease both` (35x) and/or `box-shadow:0 24px 70px rgba(15,23,42,.28)` (34x); tall
  ones `max-height:85vh;overflow-y:auto` (21x; also 82/86/88/90/92vh). Widths in use: 360, 380, 400, 420,
  430 (11), 440 (13), 460, 470, 480, 500, 520, 540, 560, 580, 640, 700, 720, 880.
- Sticky structure (L36-40, applies to all modal cards): `padding-top:0;padding-bottom:0;border-top:16px
solid #fff;border-bottom:16px solid #fff`; first child `position:sticky;top:0;background:#fff;z-index:5;
border-bottom:1px solid #eef2f7;padding-bottom:10px`; last child `position:sticky;bottom:0;background:#fff;
z-index:5;border-top:1px solid #eef2f7;padding-top:10px`. At >=960px: `padding:0 34px`, borders 26px,
  and cards with 5+ direct children widen to `min(880px,92vw)` (L57-59). Consequence: a modal's markup must be
  exactly header / content... / footer as direct children.
- Header: `display:flex;align-items:center;gap:10px|11px;margin-bottom:8-14px`; icon tile 34-38px
  `border-radius:9-10px`, tinted bg (`#f0fdf4` green, `#fee2e2`/`#fef2f2` red), lucide icon 16-18px; title
  16px/700; optional close `x` button right (L409-412, L4558-4561, L6060-6062).
- Footer: `display:flex;gap:10px;justify-content:flex-end;margin-top:18px` with ghost + primary/danger
  (L4597-4600).

## 12. Confirm-delete modal

Registry (L4020-4057) and planting (L6840-6860) are the reference:
`max-width:400px|430px;padding:22px|24px`; icon tile 34-38px `#fef2f2`/`#fee2e2` with `trash-2` `#dc2626`;
title "Silinsin?" / "Əkməni sil?" 16px/700; body 13.5px `#334155` line-height 1.55 with the record name in
bold; conditional callouts: blocked (red `#fef2f2` / `#fecaca` / text `#b91c1c`, `octagon-alert`), warning
(amber `#fffbeb` / `#fde68a` / `#92400e`, `triangle-alert` `#d97706`), linked-records (orange `#fff7ed` /
`#fed7aa` / `#9a3412`); footnote 12px `#64748b` "Silinən qeydin surəti Audit jurnalına yazılır…" /
"Silinmə Audit jurnalına yazılır."; buttons "Ləğv et" or "İmtina" (ghost) + "Sil" (danger; `#cbd5e1`
not-allowed when blocked). Cancel-type confirms (field-work plan) add a required reason input
(L6056-6069, `x-circle` icon, "Ləğv səbəbi *").

## 13. Toast

Container (L3928): `position:fixed;top:16px;right:16px;z-index:130;display:flex;flex-direction:column;
gap:10px;width:min(360px,calc(100vw - 32px));pointer-events:none`. Item (L7457-7462):
`background:#fff;border-radius:10px;box-shadow:0 10px 28px rgba(15,23,42,.18);border-left:4px solid <accent>;
padding:12px 34px 14px 12px;display:flex;align-items:flex-start;gap:10px;cursor:pointer;
animation:agriToastIn .28s ease-out`; round icon 22px (accent bg, white glyph "✓" or "!", 13px/800);
message 13px/600 `#0f172a` line-height 1.45; "×" top-right 16px `#94a3b8`; progress bar 3px at bottom,
accent, opacity .7, `agriToastBar` over the toast lifetime. Kinds: success `#16a34a`, error `#dc2626`,
warning `#d97706` (L7457). Duration 4000 ms, error 6000 ms (L7453); max 4 stacked (L7454); identical message
within 1500 ms is dropped (L7453); click closes. Kind is guessed from message text by regex (L7452).
`role="alert"` for errors, `role="status"` otherwise. Default save message "Yadda saxlanıldı" (L7487).

## 14. Callouts (inline notes)

`display:flex;align-items:flex-start;gap:8px;border-radius:10px;padding:10px 13px;margin-bottom:12px`,
icon 14px `flex:none;margin-top:1px`, text 12-12.5px line-height 1.5-1.55.
Neutral `#f8fafc` / `#eef2f6`, icon `info`/`eye` `#94a3b8`, text `#64748b` (L2642-2668); info
`#f0f9ff` / `#bae6fd` / `#0369a1` (L1896); success `#f0fdf4` / `#dcfce7` / `#166534` (L6066); warning
`#fffbeb` / `#fde68a` / `#92400e` (L4042); danger `#fef2f2` / `#fecaca` / `#b91c1c` (L4030).

## 15. Empty state

- Onboarding empty (new orchard, L456-460): `background:#fff;border:1px dashed #cbd5e1;border-radius:14px;
padding:34px 22px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center`; icon
  tile 46px `border-radius:12px;background:#f0fdf4` + `sprout` 22px green; title 15px/700; text 12.5px
  `#64748b` max-width 420px; CTA primary "İlk kvartalı yarat".
- All-clear (Alerts, L2291-2295): green banner `#f0fdf4` / `#bbf7d0`, `shield-check`, 13.5px/600 `#15803d`,
  "Aktiv xəbərdarlıq yoxdur — hər şey qaydasındadır" (L16666).
- In-card text empty: `padding:20px 0;text-align:center;font-size:12.5px;color:#64748b;line-height:1.6`
  (L363) or `font-size:12.5px;color:#64748b;padding:14px 2px` (L1880-1881), e.g. "Bu filtrdə göndərmə yoxdur."
- Dropdown empty: "Tapılmadı." 12px `#64748b`.

## 16. Loading state

Not found. No spinner, skeleton or "Yüklənir" text; all data is synchronous in the prototype.

## 17. Import / export

- Header buttons (L255-260): "İmport" (`file-input`, shown on Sahə işləri and importable Registry tabs,
  L16908) and "İxrac" (`file-output`, Sahə işləri / Materiallar / Maliyyə / Registry, L16910), toolbar ghost
  style. Tooltips: "CSV faylından və ya Excel-dən yapışdırmaqla gətir", "Bu tabın hesabatını CSV kimi çıxar"
  (L16911).
- Import modal (L4554-4603, `max-width:720px;max-height:88vh`): title "İmport — <tab>", "Nümunə şablon (CSV)"
  button, paste textarea, file input `.csv`, switch "İlk sətir başlıqdır"; column-mapping grid
  `repeat(auto-fill,minmax(200px,1fr))` with small selects; preview list `max-height:230px` with per-row
  status pill and error text `#b91c1c`; rule note; footer "Bağla" + save (disabled until rows valid, L16916).
- Export drawer (`drawer:'export'`, width 560px, subtitle "Sistem mövcud datadan hesabatı özü çıxarır",
  save "İxrac et", L16453-16456) on Dashboard / Audit.

## 18. Pagination

Classic pagination: not found. Lists use a centred "load more" ghost button (`min-height:44px;
padding:9px 18px;font-size:13px;font-weight:600`, L1882): Shipments 20 per step, "Daha çox — N qalıb"
(L12356-12357); Audit 50 per step, "Daha 50 göstər (N qalıb)" (L16931); Irrigation journal 30
(L10284); land history 20 (L10385).

---

# App shell

Template L147-245; layout styles L8404-8458; nav data L6900-6913; nav item builder L8480-8494.

## Top bar (`R.header`, L8411)

`position:sticky;top:0;z-index:30;height:60px;background:#fff;border-bottom:1px solid #e2e8f0;display:flex;
align-items:center`, desktop `gap:16px;padding:0 30px`, mobile `gap:6px;padding:0 12px`. Left to right:

1. Logo block `width:212px` (desktop): sidebar toggle (`panel-left`, 34px ghost, L153) + 30px green tile
   (`border-radius:8px;background:#16a34a`, `sprout` 19px white) + word "agri" 18px/700 `#15803d`
   (hidden on mobile, L8412).
2. **Orchard switcher** (L159-187): button `border:1px solid #e2e8f0;background:#fff;border-radius:9px;
padding:7px 13px` (mobile `7px 9px`, min-height 40px), `warehouse` 16px green, label 14px/600 truncated
   (max 140px / 84px mobile), `chevron-down` 15px. Label = active farm or "Bütün bağlar" (L16540).
   Menu: `position:absolute;top:46px;left:0;width:248px;border-radius:11px;box-shadow:0 12px 28px
rgba(15,23,42,.12);padding:6px;z-index:40;animation:agriFade .15s`. Rows `padding:9px 11px;border-radius:8px`
   with 7px colour dot, name 13.5px/500, kind 12px `#64748b`. First row "Bütün bağlar" (dot `#64748b`, kind
   "Org") unless the user is farm-scoped (L8529). Owner extras: "Yeni bağ yarat" (plus, 13px/700 `#15803d`,
   usage "n/limit") and "Lisenziya" (`key-round`). Default selection after start is the first farm (`f1`,
   L6868), not "Bütün bağlar".
3. Global search (desktop only, see 2.2), then a flex spacer.
4. Language toggle (L209): `border:1px solid #e2e8f0;background:#fff;border-radius:8px;padding:6px 11px;
font-size:12.5px;font-weight:700;color:#334155`; label is the _other_ language ("EN" while AZ, L16530).
5. **Alerts bell** (L210-213): 36px bordered icon button, `bell` 18px; count badge `position:absolute;top:-3px;
right:-3px;min-width:16px;height:16px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;
font-weight:700;border:2px solid #fff`. Count = unseen alerts. Hidden and inert for Operator and Aqronom
   (L16667, L14603). Click opens Xəbərdarlıqlar.
6. **Profile** (L214-220): avatar 36px circle `linear-gradient(135deg,#16a34a,#15803d)`, initials 13px/700
   white, `title="name · role"`; name 13px/600 + role 11.5px/600 `#16a34a`, hidden on mobile and below
   1200px (L8419). **Profile menu: not found** — the avatar is not clickable. **Logout is the last sidebar
   item**, not in the top bar.

## Sidebar (`R.aside`, L8420-8424; items L8484)

- Desktop: `width:236px` (collapsed `64px`, `transition:width .18s ease`), `background:#fff;border-right:1px
solid #e2e8f0;position:sticky;top:60px;height:calc(100vh - 60px);overflow-y:auto;padding:14px 12px`.
  Collapse via the `panel-left` button; when collapsed labels get `width:0;opacity:0` and the item `title`
  acts as tooltip.
- Item: `display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:9px;font-size:13.5px;
margin-bottom:2px`, icon 19px; inactive `color:#475569;font-weight:500`; **active `background:#f0fdf4;
color:#15803d;font-weight:600`**; hover (`.agri-nav`) `#f0fdf4` / `#15803d`. Mobile padding `12px`.
- Divider `margin:14px 8px;height:1px;background:#f1f5f9`, then logout item `padding:10px 12px;color:#64748b;
font-size:13.5px;font-weight:500`, icon `log-out`, label "Çıxış" (L237-241). Logout writes an audit entry
  and returns to the login screen (L16523).
- Registry sub-menu (only when Reyestr is active and sidebar expanded, L8486-8492): caret chip 24px
  `border-radius:7px;background:#f1f5f9;color:#64748b`, rotates 180deg; panel animates `grid-template-rows
0fr->1fr .32s`; wrapper `margin:2px 0 8px 22px;padding-left:10px;border-left:1px solid #e2e8f0`; group
  heads 10px/700 uppercase `.06em #94a3b8`; sub-items `padding:7px 10px` (mobile `11px 10px`),
  `border-radius:8px;font-size:12.5px`, active `#f0fdf4 / #15803d / 700`. Groups and items:
  Tərəflər (Müştərilər, Təchizatçılar, Torpaq sahibləri) · İşçilər (İşçilər, Günəmuzd kateqoriyaları) ·
  Kataloq (Məhsullar, Sortlar, Əməliyyatlar, Materiallar, Vahidlər, İtki səbəbləri, Maliyyə kateqoriyaları) ·
  Sistem (Sistem girişi & Rollar, Tənzimləmələr). Clicking Reyestr again toggles the sub-menu.

### Nav items (order as defined, L6900-6913)

| #   | id             | AZ                  | EN                  | lucide icon        |
| --- | -------------- | ------------------- | ------------------- | ------------------ |
| 1   | dashboard      | İdarə paneli        | Dashboard           | `layout-dashboard` |
| 2   | fermalar       | Bağlar & Torpaq     | Orchards & Land     | `trees`            |
| 3   | ekmeler        | Əkmələr & Mövsümlər | Plantings & Seasons | `sprout`           |
| 4   | emeliyyatlar   | Sahə işləri         | Field work          | `clipboard-list`   |
| 5   | materiallar    | Materiallar & Anbar | Materials & Stock   | `package`          |
| 6   | maliyye        | Maliyyə             | Finance             | `wallet`           |
| 7   | aqronom        | Aqronomluq          | Agronomy            | `leaf`             |
| 8   | goller         | Suvarma & Göllər    | Irrigation & Ponds  | `waves`            |
| 9   | texnika        | Texnika             | Machinery           | `tractor`          |
| 10  | reyestr        | Reyestr             | Registry            | `database`         |
| 11  | xeberdarliqlar | Xəbərdarlıqlar      | Alerts              | `bell-ring`        |
| 12  | audit          | Audit jurnalı       | Audit Log           | `history`          |
| -   | (logout)       | Çıxış               | (no EN)             | `log-out`          |

There are no section headings between items; it is a flat list.

## Mobile off-canvas nav (`M`)

Trigger: the same `panel-left` button in the top bar (`toggleSidebar`, L16531). Panel `position:fixed;
top:60px;left:0;bottom:0;width:264px;z-index:46;background:#fff;border-right:1px solid #e2e8f0;
overflow-y:auto;padding:14px 12px;box-shadow:10px 0 34px rgba(15,23,42,.20);animation:agriSlideIn .22s
cubic-bezier(.4,0,.2,1)` (L8422). Overlay below the header: `position:fixed;inset:60px 0 0 0;
background:rgba(15,23,42,.42);z-index:45;animation:agriFade .18s` — click closes (L224-226). Choosing an item
closes the panel (L8483); resizing to >=820px closes it (L8343). Body scroll locked while open (L8370).
No bottom tab bar (main has `padding-bottom:88px` on mobile, L8425, but nothing is fixed there).

## Role-based visibility

Permission per role and module: 0 = hidden, 1 = view-only ("Baxır"), 2 = full ("Tam") (L7747, L7769).
Defaults `_rolePermDefault` (L7755-7760); the Sahib (owner) can override any cell in Reyestr -> Sistem
girişi & Rollar (`cfgRolePerms`, matrix L9941-9948, edit-modal logic L9950-9958, template L4059). Built-in roles: `Sahib`,
`Operator (briqadir)`, `Aqronom`, `Baxış` (L7749). `Mühasib` is **not built-in**: its defaults apply only if
a custom role with exactly that name is created (L7753, L7758). Unknown/legacy role names get full access
(L8463-8464). A central guard redirects any non-permitted view to the first permitted one with toast
"Bu modul rolunuza açıq deyil." (L8469-8471).

| Module              | Sahib | Operator (briqadir) | Aqronom | Mühasib (if created) | Baxış |
| ------------------- | ----- | ------------------- | ------- | -------------------- | ----- |
| İdarə paneli        | 2     | 0                   | 0       | 1                    | 1     |
| Bağlar & Torpaq     | 2     | 0                   | 1       | 1                    | 1     |
| Əkmələr & Mövsümlər | 2     | 0                   | 0       | 0                    | 1     |
| Sahə işləri         | 2     | 2                   | 1       | 0                    | 1     |
| Materiallar & Anbar | 2     | 2                   | 0       | 1                    | 1     |
| Maliyyə             | 2     | 0                   | 0       | 2                    | 1     |
| Aqronomluq          | 2     | 0                   | 2       | 0                    | 1     |
| Suvarma & Göllər    | 2     | 2                   | 1       | 0                    | 1     |
| Texnika             | 2     | 0                   | 0       | 1                    | 1     |
| Reyestr             | 2     | 0                   | 0       | 1                    | 1     |
| Xəbərdarlıqlar      | 2     | 0                   | 1       | 1                    | 1     |
| Audit jurnalı       | 2     | 0                   | 0       | 1                    | 1     |

Extra rules: money visibility follows the Maliyyə permission (`canSeeMoney`, L7762); Operator cannot use
"create" on Materiallar (L16579); bell hidden for Operator and Aqronom (L16667); farm-scoped users (scope =
one orchard) lose "Bütün bağlar" and cannot create orchards (L8474-8479, L8519, L8529). In view-only modules
write buttons are hidden and the read-only banner shows (L270, L8465-8466).

Demo accounts accepted at login (L16514): `sahib@agroshefa.az` (Elçin Şəfa, Sahib), `resad@agroshefa.az`
(Rəşad Hüseynov, Operator (briqadir), scope Quba Bağı), `aqronom@agroshefa.az` (Zaur Əliyev, Aqronom), plus
users created in the registry (L6965-6971, L7746).

### Post-login redirect (L16516-16522)

`Sahib` and unknown roles -> `dashboard`. Other known roles -> first module in nav order with permission > 0:

| Role                | Lands on                                                                        |
| ------------------- | ------------------------------------------------------------------------------- |
| Sahib               | İdarə paneli                                                                    |
| Operator (briqadir) | Sahə işləri                                                                     |
| Aqronom             | Bağlar & Torpaq (not Aqronomluq; the 25.10 default change put `fermalar` first) |
| Mühasib             | İdarə paneli                                                                    |
| Baxış               | İdarə paneli                                                                    |

A role with zero permitted modules is refused at login with a toast (L16519).

---

# Auth screens

Template L77-145; layout styles L8405-8410; handlers L16505-16529.

Layout: desktop `min-height:100vh;display:grid;grid-template-columns:1.1fr 1fr;background:#f8fafc`; mobile
`display:flex;flex-direction:column` (L8405-8406).

**Left branding panel** (`R.loginBrand`, L8407): gradient `135deg,#14532d 0%,#15803d 55%,#16a34a 100%`,
diagonal stripe overlay at opacity .16 (L80), `display:flex;flex-direction:column;justify-content:space-between`,
padding 48px (mobile 22px). Content:

- Logo row (L81-84): 40px tile `border-radius:11px;background:rgba(255,255,255,.16)` + `sprout` 24px white,
  "agri" 22px/700 white.
- Headline (desktop only, L85-88): "Bağ və üzümlüyü tək sistemdə idarə edin." 34px/700 line-height 1.18
  max-width 440px; sub "Çox-bağ, tək təşkilat. Torpaq → əkmə → əməliyyat → mənfəət. AgroŞəfa MMC üçün
  operasiya platforması." 15px `#dcfce7` line-height 1.6 max-width 430px.
- Stats row (desktop only, L89-91): `display:flex;gap:28px;color:#bbf7d0;font-size:13px;font-weight:500`:
  "<N> bağ · 12 modul · AZ / EN" (L16810).
  On mobile the panel shrinks to a green bar with only the logo row.

**Right form column** (`R.loginFormCol`, L8410): centred, padding 40px (mobile `26px 20px 44px`), inner
`max-width:380px`. Language toggle top-right (`margin-bottom:28px`, L95-97). Footer "© 2026 AgroŞəfa MMC ·
agri FMS" 12px `#64748b` (L141).

### Login (L98-116)

- Title "Daxil olun" 24px/700; subtitle "Hesabınıza giriş edin" 14px `#64748b`.
- Fields "E-poçt" and "Parol" (password), auth input style; prefilled with demo values
  `sahib@agroshefa.az` / `demo1234` (L6873).
- Row below: empty left slot, right link "Parolu unutmusunuz?" (13px/600 `#16a34a`).
- **Remember me: not found** (the left slot at L111 is an empty `<span>`).
- Button "Daxil ol" (large primary).
- Behaviour: only the e-mail is checked; the password is never validated (L16508-16522). Errors are toasts:
  "Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə saxlayın.", "Bu e-poçtla hesab tapılmadı — Reyestr →
  Sistem girişi bölməsində istifadəçi yaradılmalıdır." (L16511, L16515). No sign-up link.

### Forgot password (L118-129)

- Back link "Girişə qayıt" (`arrow-left` 15px, 13px/600 `#64748b`).
- Title "Parolu bərpa et"; text "E-poçt ünvanınızı daxil edin — bərpa linkini göndərəcəyik."
- Field "E-poçt", placeholder "ad@agroshefa.az", prefilled from the login e-mail (L16527).
- Button "Bərpa linki göndər" -> sent screen (no validation, L16529).

### Sent (L131-139)

- 60px circle `#dcfce7` with `mail-check` 28px `#16a34a`; title "E-poçt göndərildi" 22px/700.
- Text "Bərpa linki <b>{email}</b> ünvanına göndərildi. Gələnlər qutunuzu yoxlayın."
- Button "Girişə qayıt"; line "Link gəlmədi? **Yenidən göndər**" (link back to the forgot form).

### AZ / EN

- English auth texts: **not found**. All auth copy exists only in Azerbaijani.
- Translation dictionary: **not found**. `lang` state (L6868, default `'az'`) affects exactly one thing:
  nav labels via `lang === 'az' ? n.az : n.en` (L8483). The only EN strings in the file are the 12 `en`
  fields of the nav array (L6900-6913). Page titles, buttons, forms, toasts, auth screens stay Azerbaijani
  when the toggle shows EN. Toggle handler L16530.
- A separate, unrelated text substitution `tt()` (L8693-8702) swaps the terms "Kvartal"/"Seksiya" for
  user-chosen words ("Parsel"/"Blok"); it is terminology, not i18n.
