---
type: design
updated: 2026-12-07
tags: [design, patterns, components, prototype]
---
# UI Patterns

Every repeated UI pattern of the prototype `agri FMS.dc.html` (P:n = line), with its values and the app component
that implements it. Token names and their hex / px are in [[Design System]]; how values were measured is in
[[Visual Parity]].

Two kinds of values appear below:

- **Prototype (markup)**: read from the inline style strings by `docs/design/PATTERNS.md`. Good for orientation.
- **App (measured)**: what the shared component implements after measuring the rendered prototype. Where the two
  differ, the measured value wins, because the prototype's global `!important` CSS (P:23-73) overrides inline
  styles and different screens use different inline variants. Before building a new screen, measure that screen.

Prototype-only tooling (desktop / phone preview toggle, demo data, localStorage, QA hooks) is never copied.

Source: `C:\Users\user\Desktop\Shoomla Front\docs\design\PATTERNS.md` (header), `docs\design\VISUAL_DIFF.md`.

## Global behaviour

- **Hover**: in the prototype only five classes have hover (row `#f8fafc`, nav `#f0fdf4` / `#15803d`, primary
  `#15803d`, ghost `brightness(0.955)`, tree). The app gives every button variant a hover.
- **Focus**: prototype none; app `:focus-visible` 2px `brand-600` outline, offset 2px (accessibility).
- **Disabled**: prototype restyles to `background:#cbd5e1;color:#fff;cursor:not-allowed` and ignores the click;
  the app uses the real `disabled` attribute, styled the same (`disabled:bg-disabled`), cursor `not-allowed`
  globally.
- **Touch** (`pointer: coarse`): buttons and controls min 44px, icon buttons 44x44, form font 16px.
- **Cursor**: pointer on every clickable control, selects and checkboxes included (owner 2026-10-28).
- **Read-only role banner** (prototype P:270): `display:flex;gap:8px;margin:-6px 0 14px;padding:9px 12px;
  border:1px solid #e2e8f0;background:#f8fafc;border-radius:10px;font-size:12.5px;color:#475569`, lucide `eye`
  15px `#64748b`; text «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa
  Sahibə müraciət edin.» Shown when the role has permission 1 (view) on the module. App: neutral `Callout` with
  `className="mb-[14px]"` and `t('common.readOnlyRole')` (registry, land, plantings, field work). The neutral
  Callout uses border `#f1f5f9`, text `#64748b`, padding `10px 13px`, icon 14px - not identical to P:270
  (`#e2e8f0`, `#475569`, `9px 12px`, 15px); not verified by measurement.

Source: `docs\design\PATTERNS.md` «Global behaviour»; `src\app\styles.css`; `src\shared\ui\Callout.tsx`;
`src\features\*\components\*View.tsx`.

## App shell

**Top bar** (`src/app/layout/TopBar.tsx`, prototype `R.header` P:8411): sticky, `z-30`, height 60px, white,
bottom border `#e2e8f0`; desktop `gap 16px, padding 0 30px`, phone `gap 6px, padding 0 12px`. Left to right:

1. Desktop: fixed 212px block = `panel-left` icon button (34px, icon 19px, collapses the sidebar to an icon rail)
   + Shoomla logo `h-7`. Phone: `panel-left` opens the off-canvas nav, then the logo mark `size-8`.
2. Orchard switcher (`features/farm-scope`): prototype button `border #e2e8f0;radius 9px;padding 7px 13px`
   (phone `7px 9px`, min-height 40), `warehouse` 16px green, label 14px/600 truncated (max 140px / 84px phone),
   `chevron-down` 15px; menu 248px wide, radius 11px, `shadow-menu`, rows `9px 11px` with a 7px colour dot. App
   measured: 32px tall on desktop.
3. Global search (desktop only, max-width 340px, `bg-canvas`, search icon 16px, 13.5px input, placeholder
   «Axtarış: müştəri, kvartal, sənəd №…»): built 2026-12-02 (AU5, `GET /v1/search`, AN-25; was disabled in [[ComingSoon]]).
4. Spacer, then language toggle: `rounded-lg border px-[11px] py-1.5 text-compact font-bold text-ink-2`; label is
   the **other** language ("EN" while AZ).
5. Bell: 36px bordered square, `bell` 18px; count badge `-top-[3px] -right-[3px] h-4 min-w-4 rounded-full
   border-2 border-surface text-[10px] font-bold`, prototype red `#ef4444`, app grey `bg-disabled` with «–» until
   AN-6. Hidden for Operator and Aqronom.
6. Profile: 36px avatar circle, gradient `brand-600 -> brand-700`, initials 13px/700 white; name 13px/600 +
   role 11.5px/600 `brand-600` only from 1200px (`xl:`). The avatar is not clickable; logout is the last
   sidebar item.

**Sidebar** (`src/app/layout/SidebarNav.tsx`, prototype `R.aside` P:8420-8424): desktop sticky under the header,
`w-[236px]` (collapsed `w-16` = 64px), `px-3 py-[14px]`, white, right border. Item `flex items-center gap-3
rounded-control px-3 py-[10px] text-control mb-0.5`, icon 19px; inactive `font-medium text-ink-3`, hover and
active `bg-brand-50 text-brand-700` (active `font-semibold`). Flat list, no section headings, order dashboard,
orchards, plantings, field work, materials, finance, agronomy, irrigation, machinery, registry, alerts, audit.
Registry sub-menu: 24px caret chip `rounded-chip bg-divider text-muted` (rotates 180deg); panel `ml-[22px]
border-l border-border pl-[10px]`; group head 10px/700 uppercase `tracking-[0.06em] text-subtle`; sub-item
`rounded-lg px-[10px] py-[7px] text-compact` (phone `py-[11px]`), active `bg-brand-50 font-bold text-brand-700`.
Divider `mx-2 h-px bg-divider` with 14px gaps, then «Çıxış» `LogOut` `text-muted font-medium`.

**Mobile nav** (< 820px, `AppLayout.tsx` `MobileNav`, prototype P:8422, P:224-226): Radix Dialog; overlay
`fixed inset-x-0 top-[60px] bottom-0 z-45 bg-overlay animate-fade` (click closes); panel `fixed top-[60px] left-0
bottom-0 w-[264px] z-46 px-3 py-[14px] border-r shadow-nav animate-slide-in`. Choosing an item closes it. No
bottom tab bar (the 88px bottom padding of `main` is kept).

**Main**: `px-[14px] pt-4 pb-[88px] md:px-[30px] md:pt-[26px] md:pb-[60px]`, background `canvas`.

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\layout\TopBar.tsx`, `SidebarNav.tsx`, `AppLayout.tsx`;
`docs\design\PATTERNS.md` «App shell»; `docs\design\VISUAL_DIFF.md` «Typography and second pass» (Shell row).

## Page header

`shared/ui/PageHeader.tsx` (prototype `R.pageHead` P:8426-8428):

- Phone: column, `gap-[13px]`, `mb-[18px]`; desktop (`md:`): row, `items-end justify-between`, `mb-[22px]`.
- Title `h1` 22px/700 `tracking-[-0.02em] text-ink`; subtitle `mt-1` 13.5px `text-muted`.
- Actions `flex flex-wrap gap-[10px]`. On phones they share the width: every action `grow basis-7`, the last
  (primary) `grow-2`. The 28px basis reproduces the prototype's `flex:1` / `flex:2` buttons, whose padding and
  border sit outside the 0% flex basis. Desktop: `flex-none`.
- Action order: filter toggle, İmport, İxrac, then the primary (create). Buttons use `size="page"`
  (`px-[14px] py-2 text-body`, phone `py-[10px]`) with a 15px icon: `FileInput`, `FileOutput`, `Plus`.
- Create is hidden for view-only roles; İmport / İxrac without a backend are wrapped in [[ComingSoon]] with
  `className="*:flex-1"`.

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\PageHeader.tsx`,
`src\features\field-work\components\FieldWorkView.tsx` lines 177-203; `docs\design\PATTERNS.md` section 9.

## Buttons

`shared/ui/Button.tsx` (cva). Base: `inline-flex items-center justify-center gap-[7px] rounded-control
font-semibold whitespace-nowrap`, touch `min-h-11`. `asChild` renders a router `Link` with button styles.

| Variant | App classes | Prototype |
|---|---|---|
| `primary` | `bg-brand-600 text-white hover:bg-brand-700`, disabled `bg-disabled` | `#16a34a`, hover `#15803d` (`.agri-btn`) |
| `secondary` | `border border-border bg-surface text-ink-2 hover:brightness-[0.955]`, disabled `text-subtle` | ghost `#fff` / `#e2e8f0` / `#334155` (`.agri-ghost`) |
| `danger` | `bg-danger text-white hover:bg-danger-strong`, disabled `bg-disabled` | `#dc2626`, no hover in P |
| `dangerOutline` | `border-danger-border bg-surface text-danger-strong hover:bg-danger-tint` | outline danger (P:1740 is dashed `#fca5a5`) |
| `link` | `p-0 text-muted hover:text-ink-2` | back link 13px/600 `#64748b` (P:120) |

| Size | App | Prototype use |
|---|---|---|
| `sm` | `px-3 py-[7px] text-label` (12px) | «Təmizlə», small row actions (`7px 12px`, 12px) |
| `md` (default) | `px-[14px] py-2 text-body` (13px) | toolbar buttons (`8px 14px`, 13px) |
| `page` | `md` + phone `py-[10px]` | page-header actions |
| `lg` | `px-[18px] py-[10px] text-input` (14px) | modal / drawer footer (`10px 18px`, 14px) |
| `block` | `w-full p-3 text-card-title` (15px) | auth primary, full width |

Other prototype button shapes, built inline when needed: green-tint action `border #bbf7d0;bg #f0fdf4;radius
8px;padding 6px 11px;12px/600;#15803d` (P:2049); small row primary «Tamamla» `radius 7px;padding 6px 11px;12px`
+ check 13px (P:1367); empty-state CTA `radius 10px;padding 11px 20px;13.5px/700` + plus 15px (P:460); «load
more» ghost `min-height 44px;padding 9px 18px;13px/600` centred (P:1882); inline link `#0369a1` underlined, offset
3px (P:2676).

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\Button.tsx`; `docs\design\PATTERNS.md` section 1.

## Icon buttons

`shared/ui/IconButton.tsx`: `label` is required (sets `aria-label` and `title`), touch `size-11`.

| Variant / size | App | Prototype |
|---|---|---|
| `ghost` `md` (default) | 34px, `rounded-lg`, transparent, `text-ink-3`, hover `bg-divider` | sidebar toggle, drawer close: 34px, radius 8, icon 19px (P:153, P:4898) |
| `outline` `lg` | 36px, `rounded-control`, bordered | bell 36px radius 9 (P:210) |
| `row` `sm` | 32px, `rounded-chip`, bordered | `.agri-icbtn` 32px radius 7 + 13px icon (P:64) |

Prototype row-action colours: edit `#fff` / `#e2e8f0` + `pencil #475569`; view `#eff6ff` / `#bfdbfe` + `eye
#2563eb` (tokens `selected` / `view-border` / `view`); delete `#fff` / `#fecaca` + `trash-2` / `x #dc2626`;
bare `transparent #94a3b8`. Icon buttons sit in fixed 26px slots so columns line up (P:1367-1369). Inline confirm
30px `#16a34a` radius 8 + check 15px white (P:2795). Modal close: `x` 18px `#94a3b8`, padding 4px (P:412).

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\IconButton.tsx`; `docs\design\PATTERNS.md` 1.4.

## Cards and panels

- `shared/ui/Card.tsx`: `<section>` `overflow-hidden rounded-card border border-border bg-surface` (14px, 1px
  `#e2e8f0`, **no shadow**). Prototype card padding 20px (`p-5`); card title `padding:16px 20px;15px/600;
  border-bottom:1px solid #f1f5f9` (P:381).
- Filter card: `radius 14px;padding 12px 16px;margin-bottom 14px` (P:1475).
- Selectable option cards: border `#16a34a` + ring `0 0 0 3px #16a34a22`, radius 13px (P:10463).
- Section caps label: `11px/700 uppercase tracking .08em #94a3b8 margin-bottom 10px` (P:303).
- Inline stat tile: `bg #f8fafc;border #f1f5f9;radius 11px;padding 10px 13px`, label 11.5px/600 `#64748b`, value
  19px/700, grid `repeat(auto-fit,minmax(150px,1fr))` (P:1842-1848).

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\Card.tsx`; `docs\design\PATTERNS.md` sections 3, 5, 8.

## KPI cards

- App `shared/ui/KpiCard.tsx` (measured on the land KPI row P:719-734): frame `kpiCardClasses` = `rounded-[13px]
  border border-border bg-surface px-[15px] py-[13px]`; row of 28px icon tile `rounded-lg bg-brand-50
  text-brand-700` + label 11.5px/500 `text-muted` (hint in `title`); value `mt-2 text-[20px] leading-6 font-bold
  text-ink tnum`. Land KPI gap 12px, icons 15px. A placeholder KPI reuses `kpiCardClasses` inside [[ComingSoon]].
  Details: [[KpiCard]].
- Prototype dashboard (not built yet): hero row 3 cards, grid `repeat(3,1fr)` gap 14 (phone 1 column, gap 12);
  card `radius 14px;padding 16px 18px` (phone `14px 16px`); positive cash cards `bg #f0fdf4;border 1.5px solid
  #4ade80`; label 12px/600 `#64748b`; value `tnum` 30px (phone 26px)/700 `letter-spacing:-0.6px;margin-top:6px`,
  `#15803d` or `#dc2626` if negative; sub 11.5px `#94a3b8` (P:277-284, P:8603-8609). Small KPI `fnC` `radius 14;
  padding 16px 18px`, value 20-21px/700 (P:8587).
- Signal cards: active `flex:1;min-width:200px;radius 12px;padding 13px 16px;border #fde68a;bg #fffbeb`, icon 17px
  `#b45309`, label 11px `#94a3b8`, value 13.5px/700 `#92400e`; inactive collapse into grey pills `bg #f8fafc;
  radius 999px;padding 8px 13px;12px/600 #64748b` (P:286-299).
- Chart: CSS bars 16px wide, `radius 5px 5px 0 0`, income `#16a34a`, expense `#fb923c`, height 210px, no chart
  library (P:347, P:8653).
- Every figure comes from the backend; the card only formats.

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\KpiCard.tsx`; `docs\design\PATTERNS.md` section 8;
`docs\design\VISUAL_DIFF.md` (Land list rows).

## Forms

### Field (label, hint, error)

`shared/ui/Field.tsx` wraps one control and wires `id`, `aria-invalid`, `aria-describedby`, `aria-required`.
Details: [[Field]].

| Field `size` | Label | Control (`controlSize`) | Where |
|---|---|---|---|
| `default` | `mb-1.5 text-compact` (12.5px)/600 `text-ink-2` | min-h 44px, `rounded-input` (10px), `px-[13px] py-[11px]`, 13.5px | modals (measured) |
| `large` | `mb-[7px] text-body` (13px)/600 | 14px text, `rounded-control` (9px), no desktop min-height (about 40px) | login, land wizard (P:106, P:5287) |
| `compact` | `mb-1.5 text-label` (12px)/600 | `rounded-control`, `px-[11px] py-[9px]`, about 36px | planting drawer (P:4916) |

All three keep the 44px floor on touch screens. Label extras: required ` *` in `text-danger`; grey suffix
`labelHint` «— …» `font-medium text-subtle`; optional marker `(istəyə bağlı)` only with `showOptional`. Hint
`mt-[5px] text-[11px] leading-normal text-subtle`. Error `mt-1.5 text-label text-danger-strong`, `role="alert"`.
Invalid control: `aria-invalid` -> border `danger-input` (`#fca5a5`), bg `danger-tint`. Focus: border
`brand-400`.

Prototype label (274 of 322): `display:block;12px/600;#334155;margin-bottom:6px`; auth 13px, margin 7px.
Prototype validation is live (save disabled until valid + toast on click); the repo validates on submit
(VISUAL_DIFF field-work drawer row), except where a screen was measured otherwise (registry save disabled until a
name is typed).

### Controls

- `Input`, `Select`, `Textarea` share `controlClasses` (`src/shared/ui/controlClasses.ts`): `min-h-11 w-full
  rounded-input border border-border bg-surface px-[13px] py-[11px] text-control text-ink outline-none
  placeholder:text-subtle focus-visible:border-brand-400 disabled:bg-canvas disabled:text-muted`, touch 16px.
- `Select` is a **native** select without the 44px desktop floor (prototype modal select measured 41px). The
  prototype's searchable "selbox" (`mkSel` P:7658: input + dropdown `radius 10px;max-height 200px;shadow-dropdown`,
  option `9px 12px;13px`, selected `#f0fdf4 / #15803d / 700`, empty «Tapılmadı.», sticky «+ Yeni …» footer) is
  **not built**; native selects of the same height and radius replace it (VISUAL_DIFF).
- `Textarea`: `resize-y leading-normal`, 3 rows by default.
- `SearchInput` (list search): plain field without icon `rounded-control px-[10px] py-2 text-compact text-ink-2`
  + «Təmizlə» `Button secondary sm` once something is typed.
- `Checkbox`: native, `size-4 accent-brand-600`, label `text-body text-ink-2 gap-2`.
- `Switch` (Radix, `role="switch"`): 40x22 track `rounded-[11px]`, off `bg-disabled`, on `bg-brand-600`; 18px
  white knob `shadow-knob`, moves 18px. Prototype also has a 36x20 form switch (16px knob, P:11626) - not built.
- Prototype input variants for reference: default `10px 12px;13.5px;radius 9px`; drawer `9px 11px`; compact
  filter `8px 10px;12.5px;#334155`; auth `11px 13px;14px`; with clear button `padding-right 34px` + 22px `×`
  chip `#f1f5f9`.

### Form layout

Drawer forms: column `gap 14px` (P:4902); pairs `grid-cols-2 gap 12px` (the prototype's inline pair grid stays
two columns on phones); `.agri-2col` = 1 column below 960px, `1fr 1fr; gap 16px 20px` from 960px (P:49, P:56).

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\Field.tsx`, `controlClasses.ts`, `Input.tsx`,
`Select.tsx`, `Textarea.tsx`, `SearchInput.tsx`, `Checkbox.tsx`, `Switch.tsx`; `docs\design\PATTERNS.md` section 2;
`docs\design\VISUAL_DIFF.md` «Aligned» (Form controls).

## Segments and tabs

No shared component; each feature writes the classes (duplicate twice before extracting).

| Pattern | Values | App example |
|---|---|---|
| Green segmented (module tabs) | container `inline-flex overflow-hidden rounded-[10px] border border-border bg-surface`; segment `px-4 py-2 text-compact font-bold`, on `bg-brand-600 text-white`, off `bg-surface text-muted` (P:1160-1163, P:2857) | `FieldWorkView.tsx` «Jurnal / Davamiyyət tabeli» |
| Choice segment (in forms) | `flex-1 rounded-[8px] border px-[10px] py-[9px] text-center text-compact font-semibold`, on `border-brand-600 bg-brand-50 text-brand-700`, off `border-border bg-surface text-muted` | `CompleteDialog.tsx` `wageSegment` |
| Dark segmented | `flex:1;min-height:40px;13px/700`, on `#0f172a` white text (P:13454) | - |
| Pill on grey track | `radius 7px;min-height 36px;padding 0 12px;12.5px/600`, on white `#0f172a` + `0 1px 2px rgba(15,23,42,.12)`, off transparent `#64748b` (P:10267) | - |
| Permission 3-state | `7px 12px;11.5px/700`, on: 0 `#64748b`, 1 `#d97706`, 2 `#16a34a`, white text (P:9958) | - |
| Finance pill tabs | `8px 15px;radius 9px;13px/600;min-height 36px`, on green / off white bordered; bar sticky `top:60px;z-index:25;bg #f8fafc`, scrolls sideways, no wrap (P:16743, P:1392) | - |
| Underline tabs | `min-height 44px;padding 0 14px;13.5px`, on `700 #0f172a` + 2px `#16a34a` bottom border, off `500 #64748b` (P:10261) | - |
| Dark status tabs | `min-height 44px;8px 14px;radius 9px;13px/600`, on `#0f172a`, label «Açıq · N» (P:12359) | - |

Use `aria-pressed` on segment buttons (the repo does). Registry tabs: desktop = sidebar sub-menu, phone = native
`<select>` «Bölmə» (`min-height 44px;radius 10px;14px/600`, P:2639).

Source: `C:\Users\user\Desktop\Shoomla Front\src\features\field-work\components\FieldWorkView.tsx` lines 154-159,
`CompleteDialog.tsx` lines 64-68; `docs\design\PATTERNS.md` sections 2.7, 6.

## Chips and pills

- Filter chip: `padding 7px 14px;radius 999px;12.5px/600;border 1px`, on `#16a34a` border / `#f0fdf4` /
  `#15803d`, off `#e2e8f0` / `#fff` / `#475569`; label «Kateqoriya · N»; clicking the active chip clears it
  (P:14592).
- Filter count pill: `11.5px/700 #15803d;bg #f0fdf4;border #dcfce7;radius 7px;padding 6px 10px` «N / M qeyd»
  (P:8934).
- Amber count pill: `11px/700 #b45309;bg #fffbeb;border #fde68a;radius 999px;padding 4px 10px` (P:1173); app
  `AttendanceView.tsx`: `rounded-full border border-warning-border bg-warning-tint px-[10px] py-1 text-[11px]
  font-bold text-warning`.
- Channel badge `2px 9px;radius 6px;11px/600` (İxrac `#f5f3ff / #6d28d9`, Yerli `#f1f5f9 / #475569`, P:8928);
  role badge `2px 10px;999px;11.5px/600;#f0fdf4 / #15803d` (P:9934); category tag `10.5px/700 uppercase .04em
  #94a3b8;bg #f8fafc;border #e2e8f0;radius 6px;padding 3px 8px` (P:14600).

Source: `docs\design\PATTERNS.md` sections 5, 7; `src\features\field-work\components\AttendanceView.tsx` line 101.

## Status badges

`shared/ui/Badge.tsx` = prototype `statusBadge(s)` (P:8229-8247): `inline-block rounded-full px-[10px] py-[3px]
text-badge font-semibold whitespace-nowrap` (11.5px/600).

| `tone` | Classes | Hex bg / text | Prototype status values |
|---|---|---|---|
| `success` | `bg-brand-100 text-brand-700` | `#dcfce7` / `#15803d` | təsdiqlənmiş, tamamlandı, ödənilib, aktiv |
| `neutral` (default) | `bg-divider text-ink-3` | `#f1f5f9` / `#475569` | qaralama, planlaşdırılıb, gözləyir, deaktiv |
| `danger` | `bg-danger-soft text-danger-strong` | `#fee2e2` / `#b91c1c` | ləğv, borc |
| `pending` | `bg-pending-soft text-pending` | `#ffedd5` / `#c2410c` | gözləmə, qismən (orange, **not** amber) |
| `progress` | `bg-progress-soft text-progress` | `#dbeafe` / `#1d4ed8` | davam edir |
| `info` | `bg-info-soft text-info` | `#e0f2fe` / `#0369a1` | (app addition) |

Registry phone-card status pill is bolder: `11.5px/700;padding 3px 10px`, Aktiv `#f0fdf4 / #15803d`, Deaktiv
`#f1f5f9 / #94a3b8` (P:9912).

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\Badge.tsx`; `docs\design\PATTERNS.md` sections 4, 7.

## Callouts

`shared/ui/Callout.tsx`: `flex items-start gap-2 rounded-callout border px-[13px] py-[10px] text-compact
leading-normal` (10px radius, 12.5px, line height 1.5), icon 14px `mt-px shrink-0`.

| `tone` | Classes | Icon | Prototype |
|---|---|---|---|
| `neutral` (default) | `border-divider bg-canvas text-muted` | `Eye` | `#f8fafc` / `#eef2f6`, icon `#94a3b8` (P:2642) |
| `info` | `border-info-border bg-info-tint text-info` | `Info` | `#f0f9ff` / `#bae6fd` / `#0369a1` (P:1896) |
| `success` | `border-brand-100 bg-brand-50 text-brand-800` | `CircleAlert` | `#f0fdf4` / `#dcfce7` / `#166534` (P:6066) |
| `warning` | `border-warning-border bg-warning-tint text-warning-strong` | `TriangleAlert` | `#fffbeb` / `#fde68a` / `#92400e` (P:4042) |
| `danger` | `border-danger-border bg-danger-tint text-danger-strong` | `OctagonAlert` | `#fef2f2` / `#fecaca` / `#b91c1c` (P:4030) |

Prototype callout: `gap 8px;radius 10px;padding 10px 13px;margin-bottom 12px`, text 12-12.5px, line height
1.5-1.55. Orange caution box (archive dialog, linked records): tokens `caution-tint` / `caution-border` /
`caution-ink` (`#fff7ed` / `#fed7aa` / `#9a3412`), written inline.

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\Callout.tsx`; `docs\design\PATTERNS.md` section 14.

## Tables

`shared/ui/Table.tsx`: `Table` (wraps in `overflow-x-auto`, `w-full border-collapse`), `TableHead` (`bg-canvas`),
`Th`, `Tr`, `Td`. Container is a `Card`. Details: [[Table and CardList]].

| Part | App (measured on the registry table) | Prototype |
|---|---|---|
| `Th` | `px-5 py-3 text-badge font-semibold tracking-[0.04em] uppercase text-subtle whitespace-nowrap`, `align` left / right | standard `10px 12px` (first / last `10px 20px`), 11.5px/600 uppercase .04em `#94a3b8` (P:384); dense `9px 8px;10.5px/700;.06em` (P:1494) |
| `Tr` | `border-t border-divider hover:bg-canvas`; `isDimmed` -> `opacity-50` | `.agri-row` `border-top #f1f5f9`, hover `#f8fafc`; dense rows `#f8fafc` line; cancelled `opacity .55 + line-through`, deactivated `.6` |
| `Td` | `px-5 py-[13px] text-body text-ink-3`; `isNumeric` -> `text-right whitespace-nowrap tnum` | `11px 12px;13px;#475569` (first col `11px 20px`); registry `13px 20px`; dense `9px 8px;12.5px` |

Primary cell text `#0f172a` 600, sub-line `block 10.5px #94a3b8` (P:1500). Sticky action column `position:sticky;
right:0;bg #fff;border-left #f1f5f9;padding 8px 16px 8px 8px`, header 96px (P:1494). Wide tables `table-layout:
fixed;min-width 900-1200px`; the prototype flips wrapper and table with `scaleY(-1)` to put the scrollbar on top
(P:1344). Sortable header: `cursor:pointer`, a space plus an up or down arrow character appended to the label text. Money: non-breaking-space
thousands, decimal comma, `₼` suffix, minus `−` (P:8225); the app's shared `formatNumber`
(`src/shared/lib/format.ts`) prints integers without decimals and every other value with two decimals («0,20 ₼»,
«2,50 L» where the prototype shows «0,2 ₼», «2,5 L») - a known difference.

Phones: the prototype keeps tables and scrolls them sideways (`@media (max-width:820px){main table{display:block;
overflow-x:auto;white-space:nowrap}}`, P:63); only the Registry swaps to cards. The repo renders the table in
`hidden md:block` and a feature card list in `md:hidden` where a card list exists.

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\Table.tsx`; `docs\design\PATTERNS.md` section 3;
`docs\design\VISUAL_DIFF.md` (Registry table, Piece pay rows).

## Mobile card list

Prototype Registry only (P:2792, P:9911-9912): list `flex column gap 8px padding 10px`; card `bg #fff;border
#e2e8f0;radius 12px;padding 12px 14px;flex column gap 8px;cursor pointer` (deactivated `opacity .6`); row 1 name
14px/700 `#0f172a` + sub-line 12px `#64748b` (cells joined with « · ») and balance right 14px/700 (red `#dc2626`
when negative); row 2 status pill + «Redaktə» button `min-height 44px;border #e2e8f0;radius 9px;padding 0 14px;
13px/600`. App: feature card lists (registry `PartyList.tsx` renders the table in `hidden md:block` and the cards in
`md:hidden`; land `ParcelList.tsx` / `ParcelCardList.tsx`), measured: inline «Bölmə»
select, plain search, card line «kind · phone», bold «— hərəkət yoxdur».

Source: `docs\design\PATTERNS.md` section 4; `docs\design\VISUAL_DIFF.md` «Aligned» (Registry phone list, Land
phone list).

## Drawer

`shared/ui/Drawer.tsx` (Radix Dialog; prototype P:4890-6054, panel `R.drawerPanel` P:8450). Details: [[Drawer]].

- Overlay `fixed inset-0 z-50 bg-overlay animate-fade` (prototype `.38`). Panel `fixed inset-y-0 right-0 z-50 flex
  flex-col bg-surface shadow-drawer animate-drawer`, `w-full` on phones.
- Widths (`md:` and up): `md` `min(80vw,560px)` (export), `ml` `min(80vw,950px)` (planting), `lg` (default)
  `80vw` (land wizard, measured: "80vw shell, content column 1060px"), `xl` `min(80vw,1150px)` (kvartal, field
  work plan). Prototype per form: kvartal / emeliyyatlar 1150, ekmeler 950, gelir / xerc / sermaye / materiallar
  840, odenisler 700, export 560, default 840.
- Header `flex items-center justify-between gap-3 border-b border-divider px-6 py-5 lg:px-12`; title 17px/700;
  description `mt-[3px] text-compact text-muted`; close = `IconButton` ghost 34px with `X` 19px.
- Body `flex-1 overflow-y-auto px-6 py-[22px] lg:px-12 lg:py-[30px]`, content `mx-auto max-w-[1060px]`.
- Footer `flex justify-end gap-[10px] border-t border-divider px-6 py-[18px] lg:px-12`: optional «Geri» (arrow-left,
  `margin-right:auto`, wizard step > 1), «Ləğv et» (secondary `lg`), save (primary `lg`). Save labels in P: «Yadda
  saxla», «Əməliyyatı qeyd et», «Növbəti» / «Kvartalı yarat», «Əkməni yarat».
- Prototype: overlay click does not close, no Escape; body scroll locked. The app follows the owner's close rule
  (see «Dialog close rule» below, Q717 a).

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\Drawer.tsx`; `docs\design\PATTERNS.md` section 10;
prototype CSS P:44-55.

## Modal

`shared/ui/Modal.tsx` (Radix Dialog; prototype `.agri-modal-card`, P:36-40 and P:57-59). A centred card on every
screen size. Details: [[Modal]].

- Overlay `fixed inset-0 z-60 flex items-center justify-center bg-overlay-modal p-5 animate-fade`.
- Card `flex max-h-[calc(100vh-40px)] w-full flex-col overflow-hidden rounded-modal bg-surface animate-fade`,
  padding `px-6 py-4`, from 960px `lg:px-[34px] lg:py-[26px]` (prototype: borders 16px / 26px white, sides 34px
  from 960px). No shadow token is applied in `Modal.tsx`; prototype cards carry `shadow-modal` in 34 of 70 cases.
- Header strip (sticky): `flex items-center justify-between gap-[10px] border-b border-hairline pb-[10px]`; optional
  icon tile; title; optional description `mt-[3px] text-[11px] font-medium text-muted`.
- Body: `flex-1 overflow-y-auto`; form `pt-4 pb-4`, confirm `pt-3 pb-5` (12px under the header, 20px above the
  buttons, measured).
- Footer strip (sticky): `flex flex-wrap gap-[10px] border-t border-hairline pt-[10px]`, no `items-center` so
  buttons stretch to the tallest one. Form: buttons **left**, primary first, delete far right. Confirm: buttons
  right.

| `width` | App | Use |
|---|---|---|
| `compact` (default) | `max-w-[420px]` | registry form and small modals |
| `narrow` | `max-w-[430px]` | field-work cancel (P:6059), work detail (P:4415) |
| `detail` | `max-w-[460px]` | field-work entry detail |
| `medium` | `max-w-[480px]` | season reopen / close cards (P:1012, P:988) |
| `large` | `max-w-[520px]` | close season |
| `wide` | `max-w-[420px]`, from 960px `w-[min(880px,92vw)]` | content-rich modals: the prototype rule `.agri-modal-card:has(> *:nth-child(5))` widens cards with 5+ direct children; used by [[ConfirmDialog]], archive dialog, loss, complete F2 |

| `variant` | Title | Close button | Buttons |
|---|---|---|---|
| `form` (default) | `text-drawer-title` 17px/700 | yes, 28px `rounded-[7px]`, `X` 17px `text-subtle` | left |
| `confirm` | `text-modal-title` 16px/700 + icon tile | none | right |

Prototype widths in use: 360-720 in many steps, and 880. Prototype modals ignore backdrop click and Escape; the app
follows the owner's close rule below (Q717 a).

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\Modal.tsx`; `docs\design\PATTERNS.md` section 11;
`docs\design\VISUAL_DIFF.md` «Aligned» (Modals) and «Typography and second pass» (Modals, Archive dialog).

## Dialog close rule (owner Q717 a, 2026-12-07)

One rule for every [[Modal]], [[Drawer]], [[ConfirmDialog]], `CatalogFormModal` and [[ImportModal]] (owner Q717 a with
Q720 a / Q721 a / Q722 a, repo `docs/questions/oa.md:46-121`). It is the owner's rule, not a prototype element: the
prototype closes its dialogs only with its own buttons.

- Clean form (nothing changed from the start values): Escape, an outside click, × and the footer «İmtina» / «Ləğv et»
  close at once.
- Dirty form: each of those ways opens a small ask «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?» with «Formaya qayıt»
  (only the ask closes, the input and focus stay) and «Bəli, bağla» (both close). Escape or an outside click on the ask
  = «Formaya qayıt». en: «You have unsaved changes. Close anyway?» / «Back to the form» / «Yes, close». Ask card 400 wide
  (350 at 390 px).
- The footer cancel asks too (Q720 a): wrap it in `<DialogClose asChild>` (`src/shared/ui/DialogClose.ts`), never an own
  `onClick` close.
- Prefilled values count as start values (Q722 a): only a change by the user makes the form dirty; a value changed back
  is clean again.
- A drawer that keeps its draft on close (the create planting drawer, the purchase drawer) passes no `dirty` and closes
  at once (Q721 a); the planting drawer's edit mode keeps nothing, so it asks.
- `busy` (a request runs): nothing closes and no ask opens.
- Read-only dialogs and plain confirms have no `dirty` and close on every way.
- API: props `dirty?` on Modal / Drawer / ConfirmDialog / CatalogFormModal, `busy?` on Modal / Drawer; the guard is
  `useCloseGuard` (`src/shared/ui/useCloseGuard.ts`); a `useState` form computes `dirty` with `useChanged`
  (`src/shared/lib/useChanged.ts`), a react-hook-form one with `formState.isDirty`. The legacy props `dismissible` and
  `closeOnEscape` are gone (`0561214f`).
- Built: shared shells OB3 `2c1e8a7e` (inventory `docs/inventory/drafts/ob3-close-shared.md`); callers OB4 registry
  `be0df259`, OB5 machinery + irrigation `dde03ecf`, OB6 materials + agronomy + farm-scope `e36efaac`, OB7 finance A
  `e0ce4836`, OB8 finance B `30d65f00`, OB9a field work + exports + audit `71360b95`, OB9b plantings + land `eb6a0029`
  (inventories `docs/inventory/drafts/ob4-*.md` .. `ob9b-*.md`). Group gate pending.

## Confirm-delete dialog

`shared/ui/ConfirmDialog.tsx` = `Modal width="wide" variant="confirm"`. Icon tile `size-[34px] rounded-input
bg-danger-tint` with `Trash2` 16px `text-danger`; body `flex flex-col gap-3 text-control leading-[1.55]
text-ink-2` (13.5px, `#334155`, record name in bold); footer «Ləğv et» `secondary lg` + confirm `danger lg`,
disabled while pending or when `isBlocked`. Details: [[ConfirmDialog]].

Prototype reference (registry P:4020-4057, planting P:6840-6860): `max-width 400-430px;padding 22-24px`; tile
34-38px `#fef2f2` / `#fee2e2`; title «Silinsin?» 16px/700; conditional callouts blocked (red, `octagon-alert`),
warning (amber, `triangle-alert` `#d97706`), linked records (orange caution); footnote 12px `#64748b` «Silinmə
Audit jurnalına yazılır.»; buttons «Ləğv et» / «İmtina» + «Sil» (`#cbd5e1` when blocked). Cancel-type confirms add
a required reason input («Ləğv səbəbi *», `x-circle` icon, P:6056-6069). Archive dialog (measured): 880px, 38px
amber tile, orange caution box, 44px «İmtina» / «Arxivə göndər».

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\ConfirmDialog.tsx`; `docs\design\PATTERNS.md` section
12; `docs\design\VISUAL_DIFF.md` (Archive dialog).

## Toast

App `shared/ui/Toaster.tsx` + `toast.ts`: built to these values, see [[Toast]].

Prototype (P:3928, P:7452-7462): stack `top:16px;right:16px;z-index:130;gap 10px;width:min(360px,calc(100vw -
32px))`; item `radius 10px;border-left 4px;padding 12px 34px 14px 12px;gap 10px`, 22px round icon (accent bg,
white check glyph or «!», 13px/800), message 13px/600 line height 1.45, «×» 16px `#94a3b8`, 3px progress bar at the bottom;
4000 ms, errors 6000 ms; max 4; same message within 1500 ms dropped; click closes; `role="alert"` for errors.
Default save message «Yadda saxlanıldı». The app does not reproduce the icon circle or progress bar (not verified
against the prototype by measurement).

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\Toaster.tsx`; `docs\design\PATTERNS.md` section 13.

## Empty, error and loading states

Details: [[Data States]].

- `EmptyState`: `flex flex-col items-center gap-[10px] rounded-card border border-dashed border-disabled
  bg-surface px-[22px] py-[34px] text-center`; icon tile `size-[46px] rounded-card-sm bg-brand-50
  text-brand-600`; title 15px/700; description `max-w-[420px] text-compact text-muted`; optional action (the
  prototype's CTA «İlk kvartalı yarat» `radius 10px;11px 20px;13.5px/700`). Prototype P:456-460.
- In-card text empty (prototype): `padding 20px 0;text-align center;12.5px #64748b;line-height 1.6` (P:363), e.g.
  «Bu filtrdə göndərmə yoxdur.»; dropdown empty «Tapılmadı.» 12px `#64748b`. All-clear banner: green `#f0fdf4` /
  `#bbf7d0`, `shield-check`, 13.5px/600 `#15803d` (P:2291).
- `ErrorState` (app only, the prototype has no network): `role="alert"`, same layout as EmptyState with
  `border-danger-border bg-danger-tint px-[22px] py-[30px]`, `OctagonAlert` 22px `text-danger`, title 15px/700 and
  message `text-danger-strong`, retry = `Button secondary md`.
- Loading: the prototype has **none** (all data synchronous). App: `Skeleton` (`animate-pulse rounded-control
  bg-divider`) and `ListSkeleton` (5 rows `h-10`, `gap-2 p-4`, `role="status"` with a screen-reader text); also
  the route `Suspense` fallback in `AppLayout`.

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\EmptyState.tsx`, `ErrorState.tsx`, `Skeleton.tsx`;
`docs\design\PATTERNS.md` sections 15-16.

## ComingSoon (shown disabled)

Owner answer Q17 (2026-10-27): a prototype element whose backend is missing is **shown, disabled**, never hidden
and never faked. `shared/ui/ComingSoon.tsx` wraps the control in `<span title={t('common.soon')}
class="inline-flex cursor-not-allowed *:pointer-events-none">` plus an `sr-only` copy of «Tezliklə». The wrapped
control must set `disabled` itself. Pass layout classes through `className` (e.g. `*:flex-1` in the page header,
`hidden max-w-[340px] flex-1 md:flex` for the top-bar search). Current list: [[Visual Parity]] and
[[ComingSoon]].

Source: `C:\Users\user\Desktop\Shoomla Front\src\shared\ui\ComingSoon.tsx`; `docs\design\VISUAL_DIFF.md` «Shown
disabled».

## Import, export, pagination

- Page-header «İmport» (`file-input`) and «İxrac» (`file-output`) toolbar ghosts; tooltips «CSV faylından və ya
  Excel-dən yapışdırmaqla gətir», «Bu tabın hesabatını CSV kimi çıxar» (P:16911). Not built (no backend): shown in
  [[ComingSoon]].
- Prototype import modal 720px / 88vh with template button, paste textarea, `.csv` input, «İlk sətir başlıqdır»
  switch, column-mapping grid `repeat(auto-fill,minmax(200px,1fr))`, preview list (P:4554-4603). Export drawer
  560px, «İxrac et» (P:16453).
- No classic pagination: a centred «load more» ghost (`min-height 44px;9px 18px;13px/600`), e.g. «Daha çox — N
  qalıb» (20 per step), «Daha 50 göstər (N qalıb)» (P:1882, P:12356, P:16931).

Source: `docs\design\PATTERNS.md` sections 17-18.

## Auth screens

Prototype P:77-145, `R.login*` P:8405-8410; app `features/auth`. Desktop grid `1.1fr 1fr` on `canvas`; phone
column. Brand panel gradient `135deg,#14532d 0%,#15803d 55%,#16a34a 100%` + stripe overlay opacity .16, padding
48px (phone 22px); headline 34px/700 line height 1.18 max 440px (desktop only); sub 15px `#dcfce7` line height
1.6; stats row `gap 28px;#bbf7d0;13px/500`. Form column padding 40px (phone `26px 20px 44px`), inner max 380px;
language toggle top-right; title 24px/700, subtitle 14px `#64748b`; auth inputs (`Field size="large"`); «Parolu
unutmusunuz?» 13px/600 `#16a34a`; primary `block`; **no «remember me»**; footer 12px `#64748b`. Sent state: 60px
circle `#dcfce7` + `mail-check` 28px. Measured alignment (login spacing 28 / 16 / 14 / 22, EN 13px/600, forgot
form 18 / 6 / 26 / 22px): [[Auth and Shell]].

Source: `docs\design\PATTERNS.md` «Auth screens»; `docs\design\VISUAL_DIFF.md` (Login rows).

Related: [[Design System]], [[Visual Parity]], [[Code Conventions]]. Back to [[index]].
