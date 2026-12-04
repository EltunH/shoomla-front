---
type: component
updated: 2026-12-04
tags: [component, form, picker]
---
# SearchSelect

Port of the prototype search picker `mkSel` (P:7658-7672, markup e.g. P:5065-5075). Files:
`src/shared/ui/SearchSelect.tsx`, `src/shared/ui/FormSearchSelect.tsx`. Part of [[Shared UI Catalog]]; sits next to
[[Form Controls]] and inside [[Field]].

## Owner rule (2026-10-29)

Wherever the prototype renders `{{ sel*.disp }}` / `{{ x.sel.disp }}`, the app uses this picker - never a native
`<select>` instead ("özbaşına heç nə dəyişmə"). Where the prototype has a native `<select>` (Bağ, Texnika, Aqreqat,
Sürücü, Məsul şəxs, section scope), the app keeps `Select`. See [[Working Rules]] and [[Visual Parity]].

## Behaviour (as the prototype)

- The input shows the chosen label; focus opens the list with an empty query, typing filters.
- Search fold: İ / I / ı and ə / e match each other (P:7660); label or value matches; at most 50 rows.
- «×» clears (22px, `#f1f5f9`, radius 7); empty list text per screen (mostly «Tapılmadı.»).
- Sticky add row at the bottom (`#f0fdf4`, `#15803d`, 12.5px/700): `add.onQuick` turns a typed name of 2+ characters
  into «+ «ad» — yeni … kimi əlavə et»; otherwise the full-form row. An exact match hides the row. A row without a
  handler is disabled with «tezliklə» (Q17) - used for the material, worker, category and task full forms whose
  modules are not built.
- Dropdown: `top: calc(100% + 6px)`, max height 200, radius 10, `shadow-dropdown`, rows 9px 12px 13px, chosen row
  `#f0fdf4` bold `#15803d`. No row is marked until the arrow keys move (the prototype marks none).
- Re-picking the chosen option does nothing (like a native select), so dependent fields are not reset.
- `disabled`: read-only, no list, no «×» (planting Kvartal on edit, PP:47).

## Accessibility

`role="combobox"` input with `aria-expanded`, `aria-controls`, `aria-activedescendant`; options in a `listbox`; the
add row is a button beside the listbox. Arrow keys, Enter, Escape.

## FormSearchSelect

`<FormSearchSelect control={form.control} name="..." onPicked={...} />` binds the picker to react-hook-form through
`useController`: the field holds the value, validates like a registered input (re-validates on change after submit)
and gets the input ref, so a failed submit focuses the picker. `onPicked` runs side effects of a new pick (reset
variety, rows, section). Prefer it over hand-written `setValue` wiring.

## Where used

[[Materials and Stock]] purchase drawer (material, persons, supplier with quick add + registry full form),
[[Plantings and Seasons]] drawer (Kvartal, Məhsul, Sort), [[Orchards and Land]] wizard (Meyvə), [[Field Work]] plan
drawer (category, parcel, task) and complete modal (sort, material, persons).

## Changes 2026-11-05 (A3-PD gate)
- Search matches the visible label only; the app value is a backend id nobody sees (gate G-1). The prototype `mkSel`
  also matched its own values (names for products / sorts, ids for kvartals).
- A click on the closed, focused field opens the list (a pick keeps the focus; prototype opens on every focus click,
  P:7777); every close drops the arrow mark, so a reopened list starts from the first row (gate G-5, G-17).
- `onRepick` (and `FormSearchSelect repick`): a pick of the chosen option runs the pick again (prototype P:7772).
- `compact`: the plain `mkSel` markup (list 4px below, «Tapılmadı.» 9px 11px), used by the planting drawer; other
  pickers keep 6px / 10px 12px (the prototype has 35 pickers at 4px and 21 at 6px, not re-checked one by one).
- Escape in an open list closes only the list inside a [[Drawer]] or [[Modal]] (owner OQ-32 a).

## Changes 2026-12-04 (slice SS1, TX gate G-3)

Source: `docs/inventory/drafts/ss1-searchselect-tab.md`, gate `docs/inventory/gates/ss1-searchselect-tab.md` (+
closeout), fixes `docs/inventory/drafts/ss1f-fixes.md`; commits `4eeb4dab`, `b5ddd875`, `c7822a55`.

- Tab / Shift+Tab with the list open closes the list first (nothing picked) and focus moves to the next / previous
  field; the prototype picker has no keyboard handling and Tab goes to the next field (live, `ss1-proto-*.txt`).
- The add row is `tabIndex={-1}` with an id: ArrowDown after the last option marks it (`aria-activedescendant`), Enter
  runs it; a row without a handler («tezliklə») is skipped. It stays a button beside the listbox (gate G-2 kept: 18+
  button-role queries in tests).
- Blur closes the list through `startTransition` (G-1): a synchronous close removed the list while `activeElement`
  was BODY, and the Radix FocusScope focused the dialog card, so a click on another field was lost. Cost: both lists
  paint for about one frame on a click from one open picker to another (G-5, kept).
- Arrow mark: one inset brand-600 ring (`shadow-[inset_0_0_0_1.5px_var(--color-brand-600)]`, the land row ring) on
  the marked option and the marked add row; the option keeps `bg-canvas` (G-6).
- Seen live in the machine form, fuel and materials purchase, finance expense drawer and payment dialog, field-work
  plan drawer and complete dialog, materials transfer, land wizard; real backend once.

## Busy state
`loading` (2026-11-09): read-only, `aria-busy` and a spinner where the «×» sits while a quick add saves ([[useInFlight]]).
