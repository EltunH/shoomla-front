---
type: design
updated: 2026-10-28
tags: [design, tokens, tailwind, typography, color]
---
# Design System

The app's visual language is the prototype's, turned into named Tailwind v4 tokens. The prototype
(`C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html`, "P:n" = line n) has **no CSS variables and
no token file**: every style is an inline string, and the tokens below were inferred from repetition and then checked
against the rendered page (see [[Visual Parity]]). Patterns built from these tokens: [[UI Patterns]].

Rules that follow from this page:

- Components use token classes only, **never a raw hex** (comment at the top of `src/app/styles.css`). Odd pixel
  sizes are fine as arbitrary values (`px-[13px]`, `rounded-[13px]`); colours are not.
- A prototype colour with no token gets a new token in `src/app/styles.css` `@theme`, with a comment naming the
  prototype line (existing examples: `--color-selected` "P:16467", `--color-view` "P:1366").
- A new `--text-*` or `--radius-*` token must also be added to `src/shared/lib/cn.ts` (`extendTailwindMerge`),
  otherwise tailwind-merge reads `text-body` as a colour and drops it when `text-ink` follows, or keeps both
  `rounded-input` and `rounded-control`.
- When a value here disagrees with the rendered prototype, the rendered prototype wins: measure it, fix the token
  or the component, and note it in `docs/design/VISUAL_DIFF.md`.

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\styles.css`, `src\shared\lib\cn.ts`,
`docs\design\TOKENS.md` (header).

## Stack

- Tailwind CSS v4 (`tailwindcss ^4.3.3`); tokens live in the `@theme` block of `src/app/styles.css`, so
  `--color-brand-600` becomes `bg-brand-600`, `text-brand-600`, `border-brand-600`, and so on.
- Variants with `class-variance-authority` (`cva`), class joining with `cn()` = `clsx` + extended `tailwind-merge`.
- Primitives: `radix-ui` (Dialog, Switch, Slot), toasts own (`shared/ui/Toaster`), icons `lucide-react ^1.61.0`.
- Mobile-first: un-prefixed classes are the **phone** layout; `md:` (820px) is the prototype's desktop.

Source: `C:\Users\user\Desktop\Shoomla Front\package.json`, `src\app\styles.css` lines 1-15.

## Color

### Brand green (Tailwind green scale)

| Token class | Hex | Prototype role (count in P) |
|---|---|---|
| `brand-50` | `#f0fdf4` | active nav bg, selected rows, success callout bg, green-tint buttons (186) |
| `brand-100` | `#dcfce7` | success badge bg, light green border, sent-screen circle (100) |
| `brand-200` | `#bbf7d0` | border on green tint, green-tint button border (52) |
| `brand-300` | `#86efac` | strong green border (15) |
| `brand-400` | `#4ade80` | hero KPI card border 1.5px (3); app input focus border |
| `brand-600` | `#16a34a` | **primary**: buttons, active segment, icon accent, links (267) |
| `brand-700` | `#15803d` | primary hover, active nav text, success badge text (282) |
| `brand-800` | `#166534` | text inside green callouts (19) |
| `brand-900` | `#14532d` | login gradient start only (1) |

Gradients: avatar `linear-gradient(135deg,#16a34a,#15803d)` = `bg-linear-135 from-brand-600 to-brand-700`
(P:215, `TopBar.tsx`); login panel `135deg,#14532d 0%,#15803d 55%,#16a34a 100%` (P:8407).
Selected-card ring `box-shadow:0 0 0 3px #16a34a22` (P:10463) has no token.
Chart-only greens `#22c55e`, `#84cc16` (P:8666) have no token.

### Neutrals (Tailwind slate scale)

| Token class | Hex | Prototype role (count) |
|---|---|---|
| `surface` | `#ffffff` | cards, inputs, modal and drawer panels (1194) |
| `canvas` | `#f8fafc` | app background (body), table header bg, row hover (213) |
| `divider` | `#f1f5f9` | dividers inside cards, row borders, chip bg, neutral badge bg (265) |
| `border` | `#e2e8f0` | default border of cards, inputs, buttons (869) |
| `disabled` | `#cbd5e1` | disabled button bg, scrollbar thumb, switch off, dashed empty border (125) |
| `subtle` | `#94a3b8` | placeholder, table header text, muted icons, hints (577) |
| `muted` | `#64748b` | secondary text: subtitles, hints, ghost link (546) |
| `ink-3` | `#475569` | table cells, inactive nav, tertiary body (196) |
| `ink-2` | `#334155` | labels, ghost-button text (574) |
| `ink` | `#0f172a` | primary text, body colour (729) |
| `hairline` | `#eef2f7` | modal sticky header / footer divider (P:39-40) |
| `group-line` | `#e5eaf0` | land list group rows (measured) |

Near-duplicate prototype neutrals without a token (collapse into the scale): `#eef2f6` (info / neutral callout
border, 24x), `#fafbfc`, `#fcfcfd`, `#fbfcfe`, `#fafafa`, `#b6c2d1`, `#fafdfb`.

### Status families

The prototype uses several families for one meaning. The token names say which family.

| Family | Token class | Hex | Prototype role |
|---|---|---|---|
| Danger | `danger` | `#dc2626` | danger button, error text, required `*`, trash icon (315) |
| | `danger-strong` | `#b91c1c` | text on red tint, badge text (72) |
| | `danger-border` | `#fecaca` | red border (67) |
| | `danger-tint` | `#fef2f2` | red callout bg, delete icon tile (49) |
| | `danger-soft` | `#fee2e2` | red badge bg, icon tile bg (17) |
| | `danger-input` | `#fca5a5` | invalid input border, outline-danger chip border (2) |
| | `notify` | `#ef4444` | bell count dot (4) |
| Warning (amber) | `warning` | `#b45309` | amber text / icon (145) |
| | `warning-strong` | `#92400e` | amber callout body text (111) |
| | `warning-border` | `#fde68a` | amber border (111) |
| | `warning-tint` | `#fffbeb` | amber callout bg (120) |
| | `warning-accent` | `#d97706` | warning toast accent, warning icon, permission "Baxır" (19) |
| | `warning-soft` | `#fef3c7` | amber badge-ish bg (18) |
| | `warning-ring` | `#fcd34d` | stronger amber border / inset ring (11) |
| Caution (orange box) | `caution-tint` / `caution-border` / `caution-ink` | `#fff7ed` / `#fed7aa` / `#9a3412` | orange callout, archive dialog box (P:13060-13081) |
| | `caution` | `#ea580c` | orange accent / material gate icon (P:4707) |
| Pending (orange badge) | `pending-soft` / `pending` | `#ffedd5` / `#c2410c` | status badge «gözləmə», «qismən» (P:8235) |
| Info (sky) | `info` | `#0369a1` | info text, inline links, «Alacaq» values (86) |
| | `info-tint` / `info-border` | `#f0f9ff` / `#bae6fd` | info callout (21 / 18) |
| | `info-soft` | `#e0f2fe` | info badge bg (11) |
| | `info-accent` | `#0ea5e9` | info accent (24) |
| | `info-wash` | `#f8fdff` | fertigation checkbox bg (P:5247) |
| Progress / view (blue) | `progress-soft` / `progress` | `#dbeafe` / `#1d4ed8` | status badge «davam edir» (P:8236) |
| | `view` / `view-border` / `selected` | `#2563eb` / `#bfdbfe` / `#eff6ff` | eye icon button (P:1368); `selected` = selected list row (P:16467) |
| | `view-ink` | `#1e40af` | observation note (P:5251) |
| Other | `pending-row` | `#fefce8` | pending row bg (P:10903) |
| | `variety` | `#7c3aed` | violet accent, variety / row sub-line (P:1358) |
| | `harvest-ink` | `#4d7c0f` | harvest split note (P:4612) |
| | `worked` / `worked-soft` | `#4338ca` / `#e0e7ff` | staff month calendar "worked without record" (P:14462) |

Success has no own family: it is brand green (`brand-100` / `brand-700` badge, `brand-50` / `brand-100` /
`brand-800` callout, `brand-600` toast accent).

Prototype colours **without a token yet** (add one when a screen needs them): violet set `#6d28d9`, `#f5f3ff`,
`#ddd6fe`, `#ede9fe`, `#5b21b6`, `#a855f7`, `#f3e8ff`, `#6b21a8` (export channel badge, second farm dot);
expense bar `#fb923c`; sky extras `#075985`, `#0284c7`, `#38bdf8`, `#7dd3fc`; red extras `#991b1b`, `#f87171`,
`#fef9f9`; amber extras `#f59e0b`, `#78350f`, `#fbbf24`, `#a16207`, `#fffdf5`; one-offs `#e11d48`, `#4f46e5`,
`#0891b2`, `#6366f1`, `#0f766e` / `#ccfbf1`. User-picked sort palette (P:9434): `#16a34a #65a30d #0d9488 #0ea5e9
#2563eb #7c3aed #c026d3 #db2777 #ef4444 #f97316 #f59e0b #475569` (data, not UI tokens).

### Overlays (scrims)

| Token class | Value | Prototype |
|---|---|---|
| `bg-overlay` | `rgb(15 23 42 / 0.45)` | stands for `.42` (mobile nav, most modals, 34x), `.44` (confirm, 29x), `.45` (3x), `.38` (drawer) |
| `bg-overlay-modal` | `rgb(15 23 42 / 0.5)` | `.5` (audit detail, registry delete, 13x); the app's `Modal` uses it for every modal |

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\styles.css` lines 16-89; `docs\design\TOKENS.md` section 1.

## Typography

- Family: **Inter, self-hosted** via `@fontsource-variable/inter` (imported in `src/main.tsx`);
  `--font-sans: 'Inter Variable', 'Inter', system-ui, sans-serif`. The prototype loads Google Fonts Inter
  400/500/600/700 (P:21) with `body{font-family:'Inter',system-ui,sans-serif}` (P:25).
- **Line height `normal`**: `html { line-height: normal }` in `@layer base`. The prototype never sets a global line
  height; Tailwind preflight would give 1.5. This mismatch (plus Inter never loading) shifted every measurement
  until commit 419fd19 (see [[Visual Parity]]).
- The `--text-*` tokens define only a font size (no `--text-*--line-height` companion), so a `text-body` class
  keeps the inherited `normal` line height. Set a line height explicitly only where the prototype does:
  `leading-[1.55]` for 1.55, `leading-normal` for **1.5** (Tailwind's `leading-normal` is 1.5, not CSS `normal`).
- `body`: `bg-canvas font-sans text-ink antialiased`.
- Numbers, dates, money: utility `tnum` (`font-variant-numeric: tabular-nums`), same as prototype `.tnum` (P:26).
- Touch devices: `@media (pointer: coarse) { input, select, textarea { font-size: 16px } }` (prototype P:67,
  prevents iOS zoom).

### Size tokens

| Class | px | Prototype role (refs) |
|---|---|---|
| `text-caption` | 10.5 | dense table header, sub-line in cells (P:1494, P:1500) |
| `text-badge` | 11.5 | status badge, card sub-text, standard table header (P:8230) |
| `text-label` | 12 | field label (compact forms), helper text, chips, small buttons (P:4916) |
| `text-compact` | 12.5 | compact inputs, callouts, drawer subtitle, modal labels (P:1477, P:4896) |
| `text-body` | 13 | table cells, toast text, toolbar / page-header buttons (P:392, P:256) |
| `text-control` | 13.5 | nav items, default inputs, page subtitle, confirm body (P:8484, P:249) |
| `text-input` | 14 | auth / large inputs, modal and drawer footer buttons (P:104, P:6049) |
| `text-card-title` | 15 | card titles, auth primary button, empty-state title (P:341, P:114) |
| `text-modal-title` | 16 | modal and confirm titles (P:411, P:4026) |
| `text-drawer-title` | 17 | drawer title; also form-modal title in the app (P:4895) |
| `text-page-title` | 22 | page title (P:248) |
| `text-auth-title` | 24 | login / forgot titles (P:100) |
| `text-headline` | 34 | login headline (P:86) |

Sizes without a token, written as arbitrary values in code: `text-[10px]` (sidebar group head, bell count),
`text-[11px]` (section caps, hints, modal description, field hint), `text-[20px]` (small KPI value), 18px (word
logo, income summary), 19px (shipment stat), 26px / 30px (hero KPI value phone / desktop). Prototype one-offs
outside any scale: 9.5, 14.5, 15.5, 21px.

### Weights, tracking

| Class | Weight | Prototype use |
|---|---|---|
| (default) | 400 | body; never set explicitly |
| `font-medium` | 500 | inactive nav, secondary cell text, grey label suffix (137x) |
| `font-semibold` | 600 | labels, buttons, table headers, badges - the default for UI text (1108x) |
| `font-bold` | 700 | titles, values, active chips, section caps (767x) |

Weight 800 appears 34 times in the prototype but is **not loaded** (P:21 loads 400-700), so the browser renders the
700 face. The app's variable Inter does render a real 800, and five places use `font-extrabold`
(`ParcelPlantingPanel.tsx:217`, `ParcelPlantingList.tsx:104`, `EntryDetailDialog.tsx:201`, `ParcelCardList.tsx:74`,
`ParcelTable.tsx:89`). Computed styles report the requested weight (800) on both sides, so only a screenshot can
show the difference. Not verified whether these five were compared visually; `font-bold` is the safe match.

Letter spacing: titles `tracking-[-0.02em]` (P:248); hero numbers `-0.6px` (P:8609); uppercase caps labels
`.03em`, `.04em` (table header), `.05em`, `.06em` (dense header, sidebar group head), `.08em` (section caps,
P:303).

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\styles.css` lines 9-10, 99-111, 154-162, 198-210;
`src\main.tsx`; `docs\design\TOKENS.md` section 2; `docs\design\VISUAL_DIFF.md` «Typography and second pass».

## Radius

| Class | px | Prototype role (count) |
|---|---|---|
| `rounded-chip` | 7 | 32px row icon buttons, compact inputs, count pill (121) |
| `rounded-lg` (Tailwind default) | 8 | small buttons, dropdown rows, 34px icon buttons, language toggle (265) |
| `rounded-control` | 9 | **default**: buttons, nav items, drawer / login inputs, scrollbar thumb (726) |
| `rounded-input` | 10 | modal inputs (measured), confirm icon tile |
| `rounded-callout` | 10 | callouts, dropdown panels, icon tiles, toasts (224) |
| `rounded-card-sm` | 12 | mobile cards, signal cards, search results, empty-state icon tile (35) |
| `rounded-[13px]` | 13 | selectable cards (P:10463); land KPI cards (measured) |
| `rounded-card` | 14 | cards, panels, table containers (88) |
| `rounded-modal` | 16 | modal card (73) |
| `rounded-full` | 999px | pills: status badge, filter chips, bell count; also 50% avatars / dots (38) |
| `rounded-md` (Tailwind default) | 6 | progress bars, channel badge, category tag (69) |

Also: `rounded-[11px]` farm menu / 40x22 switch track; `rounded-t-[5px]` chart bars.

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\styles.css` lines 90-97; `docs\design\TOKENS.md` section 4.

## Shadow

Cards have **no shadow** (border only). Tokens:

| Class | Value | Prototype use |
|---|---|---|
| `shadow-dropdown` | `0 10px 24px -12px rgb(15 23 42 / 0.25)` | searchable-select list (59x, P:4917) |
| `shadow-menu` | `0 12px 28px rgb(15 23 42 / 0.12)` | orchard switcher menu (P:166) |
| `shadow-modal` | `0 24px 70px rgb(15 23 42 / 0.28)` | modal card (34x) |
| `shadow-toast` | `0 10px 28px rgb(15 23 42 / 0.18)` | toast (P:7458) |
| `shadow-drawer` | `-12px 0 40px rgb(15 23 42 / 0.18)` | right drawer (P:8450) |
| `shadow-nav` | `10px 0 34px rgb(15 23 42 / 0.2)` | mobile nav panel (P:8422) |
| `shadow-knob` | `0 1px 2px rgb(15 23 42 / 0.25)` | switch knob (P:11627) |

Prototype shadows without a token: search results `0 14px 40px rgba(15,23,42,.14)` (P:193); sticky tab bar
`0 8px 8px -8px rgba(15,23,42,.08)` (P:1392); segmented pill `0 1px 2px rgba(15,23,42,.12)` (P:10267); selected
card ring `0 0 0 3px #16a34a22`; colour swatch `0 0 0 2px #fff,0 0 0 4px <hex>` (P:9882); inset accents such as
`inset 3px 0 0 #16a34a` (P:9431), `inset 0 0 0 1.5px #16a34a` (P:10502).

Borders: default `border border-border` (816x); inner dividers `border-divider` (178x); table row lines in dense
tables `#f8fafc` = `border-canvas`; dashed empty state `border-dashed border-disabled`; hero card `1.5px solid
#4ade80`; toast left accent 4px.

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\styles.css` lines 113-119; `docs\design\TOKENS.md` sections
5-6.

## Spacing habits

There is no spacing scale in the prototype; Tailwind's 4px scale is used for multiples of 4 (`p-5` = 20px,
`gap-3` = 12px, `size-9` = 36px, `min-h-11` = 44px) and arbitrary values for the rest (`py-[10px]`, `px-[13px]`,
`gap-[7px]`). Both spellings of 10px (`gap-2.5`, `gap-[10px]`) exist; match the file you are in.

Most frequent prototype values: gap 8 / 10 / 12 / 6 / 7 / 9px; padding `10px 12px` (inputs, nav, table header),
`10px 18px` (footer buttons), `20px` (cards), `0 12px` + min-height 44 (touch controls), `8px 10px` (compact
filter inputs), `9px 11px` (drawer inputs), `9px 12px` (callouts), `22px` / `22px 24px` (modal body), `16px 18px`
(KPI cards).

| Area | Phone (< 820) | Desktop | App classes |
|---|---|---|---|
| `main` padding | `16px 14px 88px` | `26px 30px 60px` | `px-[14px] pt-4 pb-[88px] md:px-[30px] md:pt-[26px] md:pb-[60px]` |
| top bar | height 60, `0 12px`, gap 6 | height 60, `0 30px`, gap 16 | `h-[60px] gap-1.5 px-3 md:gap-4 md:px-[30px]` |
| page header bottom margin | 18px, stacked gap 13 | 22px | `mb-[18px] gap-[13px] md:mb-[22px]` |
| drawer head / body / footer | `20px 24px` / `22px 24px` / `18px 24px` | from 960px: side padding 48px, body `30px 48px`, content max 1060px | `px-6 py-5 lg:px-12` etc. |
| modal card | border 16px top/bottom, side 24px | from 960px: `0 34px`, borders 26px | `px-6 py-4 lg:px-[34px] lg:py-[26px]` |
| KPI grid gap | 12px | 14-16px | per feature |

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\layout\AppLayout.tsx`, `TopBar.tsx`,
`src\shared\ui\PageHeader.tsx`, `Drawer.tsx`, `Modal.tsx`; `docs\design\TOKENS.md` section 3.

## Breakpoints and touch

| Breakpoint | Token | Prototype mechanism | Effect |
|---|---|---|---|
| **820px** | `--breakpoint-md` (`md:`) | JS `M = s.vw < 820` (P:8397) | the mobile switch: off-canvas nav, stacked page header, 1-column grids, full-width drawer, card lists, tables scroll sideways (P:63) |
| 960px | `--breakpoint-lg` (`lg:`) | CSS `@media (min-width:960px)` (P:50-60) | drawer gutters 48px, `.agri-2col` 2-column forms (`gap:16px 20px`), modal padding 34px, content-rich modals widen to `min(880px,92vw)` |
| 1200px | `--breakpoint-xl` (`xl:`) | JS `innerWidth < 1200` (P:8419) | user name / role next to the avatar shown only from 1200px |

ADR 0006 (see [[ADR Index]]): Tailwind `md` is redefined to 820px and layout switches **only with CSS**, never JS
media queries, to avoid layout flashes and keep components free of viewport state. There is no phone-specific
breakpoint (no 480px); everything under 820px is "mobile". Use `max-md:` for a phone-only override on top of a
desktop default.

`pointer: coarse` (Tailwind variant `pointer-coarse:`) mirrors prototype P:65-72; desktop density is unchanged:

| Element | Touch rule | App |
|---|---|---|
| all buttons | min-height 44px (P:72) | `Button` base `pointer-coarse:min-h-11` |
| icon buttons `.agri-icbtn` | 44x44 instead of 32x32 (P:64-65) | `IconButton` `pointer-coarse:size-11` |
| inputs (not checkbox / radio), selects | min-height 44px (P:70) | `controlClasses` `min-h-11`; large / compact sizes `min-h-0 ... pointer-coarse:min-h-11` |
| input, select, textarea | font-size 16px (P:67) | `styles.css` base rule + `pointer-coarse:text-[16px]` |

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\styles.css` lines 12-14, 198-205;
`docs\adr\0006-breakpoint-820.md`; `docs\design\TOKENS.md` section 8; `src\shared\ui\Button.tsx`,
`IconButton.tsx`, `controlClasses.ts`.

## Motion, z-index, global base rules

| Token | Value | Prototype |
|---|---|---|
| `--ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | the only easing curve (P:8422, P:8450) |
| `animate-fade` | `fade 0.18s ease both`: opacity 0 -> 1, translateY 6px -> 0 | `agriFade .18s` on modal cards, nav backdrop |
| `animate-drawer` | `drawer-in 0.24s ease-standard both`: translateX 100% -> 0 | `agriDrawer .24s` (P:8450) |
| `animate-slide-in` | `slide-in 0.22s ease-standard both`: translateX -100% -> 0 | `agriSlideIn .22s` animates `margin-left:-280px; opacity .3` -> 0 / 1 (P:61); app uses a transform |

Toast: `agriToastIn .28s ease-out`, progress bar `agriToastBar` over 4000 ms (error 6000 ms); the app uses
`sonner` instead (see [[UI Patterns]] Toast).

z-index in the app: top bar 30, mobile nav overlay 45 / panel 46, drawer 50, modal 60. Prototype: modals use eleven
values between 60 and 90, toast stack 130.

Global base rules (`@layer base`):

- Pointer cursor on `button`, `[role='button']`, `select`, `summary`, checkbox, radio and labels wrapping them;
  `cursor: not-allowed` on `:disabled` and `[aria-disabled='true']` (owner request 2026-10-28; Tailwind v4
  preflight drops the pointer).
- Scrollbars: 9px wide / high, thumb `--color-disabled` (`#cbd5e1`) radius 9px, transparent track (prototype
  P:27-29; also keeps the content width the prototype measures).
- Focus: the prototype has **no focus style** (`outline:none` 435x, no `:focus` rule). The app adds
  `:focus-visible { outline: 2px brand-600, offset 2px }` because accessibility requires it. This is a deliberate
  difference.
- Hover exists in the prototype only through five classes (P:30-34): row `#f8fafc`, nav `#f0fdf4` / `#15803d`,
  primary `#15803d`, ghost `filter: brightness(0.955)`, tree `#f1f5f9`. The app gives every button variant a
  hover.

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\styles.css` lines 121-206; `docs\design\TOKENS.md` sections
7, 9; `docs\design\PATTERNS.md` «Global behaviour».

## Icons and brand

- `lucide-react` named imports (`import { Plus } from 'lucide-react'`), sized with a class and hidden from screen
  readers: `<Plus aria-hidden className="size-[15px]" />`. Icon-only buttons get their name from `IconButton`'s
  `label` (sets `aria-label` and `title`).
- The prototype loads lucide from unpkg `@latest` (P:22, version not pinned) and uses kebab names
  (`data-lucide="trash-2"`); the React name is PascalCase (`Trash2`). A few prototype icons are inline SVG (header
  plus / download, caret).
- Sizes: nav 19px, header icon buttons 19px, bell 18px, page-header button icons 15px, row action icons 13px,
  callout icons 14px, modal close 17-18px, empty-state tile icon 22px. Most common in the prototype: 14px (89x),
  15px (78x), 13px (72x), 18px (61x), 16px (50x).
- Nav icons (`src/app/layout/navItems.ts`): dashboard `LayoutDashboard`, orchards `Trees`, plantings `Sprout`,
  fieldWork `ClipboardList`, materials `Package`, finance `Wallet`, agronomy `Leaf`, irrigation `Waves`, machinery
  `Tractor`, registry `Database`, alerts `BellRing`, audit `History`; logout `LogOut`.
- Brand: the prototype still shows a lucide `sprout` in a 30px green tile plus the word "agri". The app shows the
  Shoomla logo from the export's `brend/shoomla` folder (`shared/ui/Logo.tsx`: `color`, `white`, `mark` variants;
  `h-7` in the desktop top bar, `mark` `size-8` on phones). This is a deliberate difference (the brief).

Source: `C:\Users\user\Desktop\Shoomla Front\src\app\layout\navItems.ts`, `src\shared\ui\Logo.tsx`,
`src\app\layout\TopBar.tsx`; `docs\design\TOKENS.md` sections 10-11.

## Prototype -> token translation table

Use this when reading a prototype inline style (P:n) and writing the class. Values with no row: write an
arbitrary value in px; colours with no token: add a token first.

| Prototype inline style | App class |
|---|---|
| `color:#0f172a` / `#334155` / `#475569` / `#64748b` / `#94a3b8` | `text-ink` / `text-ink-2` / `text-ink-3` / `text-muted` / `text-subtle` |
| `background:#fff` / `#f8fafc` / `#f1f5f9` | `bg-surface` / `bg-canvas` / `bg-divider` |
| `background:#16a34a;color:#fff` | `bg-brand-600 text-white` (or `<Button>`) |
| `background:#f0fdf4;color:#15803d` | `bg-brand-50 text-brand-700` |
| `background:#cbd5e1;color:#fff;cursor:not-allowed` (disabled) | `disabled` attribute; `Button` maps it to `disabled:bg-disabled` |
| `border:1px solid #e2e8f0` | `border border-border` |
| `border-top:1px solid #f1f5f9` | `border-t border-divider` |
| `border-bottom:1px solid #eef2f7` | `border-b border-hairline` |
| `border:1px dashed #cbd5e1` | `border border-dashed border-disabled` |
| `rgba(15,23,42,.38-.45)` scrim | `bg-overlay` (`.5`: `bg-overlay-modal`) |
| `border-radius:7 / 8 / 9 / 10 / 12 / 14 / 16 / 999px` | `rounded-chip` / `rounded-lg` / `rounded-control` / `rounded-callout` or `rounded-input` / `rounded-card-sm` / `rounded-card` / `rounded-modal` / `rounded-full` |
| `font-size:10.5 / 11.5 / 12 / 12.5 / 13 / 13.5 / 14 / 15 / 16 / 17 / 22px` | `text-caption` / `text-badge` / `text-label` / `text-compact` / `text-body` / `text-control` / `text-input` / `text-card-title` / `text-modal-title` / `text-drawer-title` / `text-page-title` |
| `font-weight:500 / 600 / 700` | `font-medium` / `font-semibold` / `font-bold` |
| `font-weight:800` | `font-bold` (800 is not loaded in the prototype, see Typography) |
| `letter-spacing:-.02em` | `tracking-[-0.02em]` |
| `text-transform:uppercase;letter-spacing:.04em` | `uppercase tracking-[0.04em]` |
| `line-height:1.5` / `1.55` / none | `leading-normal` / `leading-[1.55]` / nothing (inherits `normal`) |
| `class="tnum"` | `tnum` |
| `padding:10px 12px` | `px-3 py-[10px]` |
| `padding:20px` / `16px 18px` / `9px 12px` | `p-5` / `px-[18px] py-4` / `px-3 py-[9px]` |
| `width:34px;height:34px` | `size-[34px]` |
| `min-height:44px` | `min-h-11` |
| `box-shadow:0 10px 24px -12px rgba(15,23,42,.25)` | `shadow-dropdown` |
| `box-shadow:0 24px 70px rgba(15,23,42,.28)` | `shadow-modal` |
| `animation:agriFade .18s ease both` | `animate-fade` |
| `opacity:.55;text-decoration:line-through` | `opacity-55 line-through` |
| `M ? a : b` (JS, `vw < 820`) | `a md:b` (phone first) |
| `@media (min-width:960px)` | `lg:` |
| `innerWidth < 1200` | `xl:` (shown from 1200) |
| `@media(pointer:coarse)` | `pointer-coarse:` |
| `.agri-row:hover` | `hover:bg-canvas` |
| `.agri-ghost:hover` | `hover:brightness-[0.955]` |
| `.agri-btn:hover` | `hover:bg-brand-700` |

Watch the global `!important` rules in P:23-73: they override inline styles (modal card padding and sticky
header / footer, drawer padding from 960px, touch sizes). The computed style is the truth, not the inline string.

Source: derived from `C:\Users\user\Desktop\Shoomla Front\src\app\styles.css`, `src\shared\ui\*.tsx`,
`docs\design\TOKENS.md`; prototype global CSS P:23-73.

Related: [[UI Patterns]], [[Visual Parity]], [[Code Conventions]], [[ComingSoon]]. Back to [[index]].
