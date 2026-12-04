---
type: component
updated: 2026-12-04
tags: [component, status]
---
# Callout

`src/shared/ui/Callout.tsx`. Inline note box with an icon (PATTERNS.md section 14): `flex items-start gap-2
rounded-callout border px-[13px] py-[10px] text-compact leading-normal`, 14px lucide icon (`aria-hidden`). Catalog:
[[Shared UI Catalog]]. Back to [[index]].

## Props
`{ tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; children: ReactNode; className?: string }`.

| tone | Colours | Icon | Used for |
|---|---|---|---|
| `neutral` (default) | `border-divider bg-canvas text-muted` | `Eye` | neutral notes (the read-only role notice moved to `readOnly`, 2026-12-04) |
| `info` | `border-info-border bg-info-tint text-info` | `Info` | «all orchards» notices (`registry.allFarmsNotice`, `land.allFarmsViewOnly`, ...) |
| `success` | `border-brand-100 bg-brand-50 text-brand-800` | `CircleAlert` | - (not used yet) |
| `warning` | `border-warning-border bg-warning-tint text-warning-strong` | `TriangleAlert` | edit caveats (`registry.form.editNote`) |
| `danger` | `border-danger-border bg-danger-tint text-danger-strong` | `OctagonAlert` | blocked actions (`registry.delete.blocked`), form-level server errors (`PlanDrawer`: `{formError && <Callout tone="danger">{formError}</Callout>}`) |
| `readOnly` (2026-12-04) | base + `-mt-1.5 mb-[14px] items-center border-border bg-canvas px-3 py-[9px] leading-[normal] text-ink-3` | `Eye` 15px `text-muted` (others 14px `mt-px`) | the shell's view-only role banner (`common.readOnlyRole`) |

`readOnly` tone (2026-12-04, NT-10 `381c46c7`, gate AG G-6): the P:285-287 banner frame (984×35 / 362×50, pad 9px 12px,
margin -6px 0 14px, border #e2e8f0, bg #f8fafc, radius 10, 12.5px #475569, centred, eye 15px #64748b) on the ten
view-only banners (Bağlar & Torpaq, kvartal detail, Əkmələr, Sahə işləri, Materiallar, Maliyyə, Aqronomluq, Suvarma,
Reyestr Müştərilər / Məhsullar); the Aqronomluq override is gone. NTF `79039938` added Reyestr › Tənzimləmələr
(NT-34, `SettingsView.tsx`) and `/alerts` (NT-35). The two «Bütün bağlar» banners (`CatalogView.tsx`, `PartiesView.tsx`)
keep their own className (P:2683-2686). Source: `src/shared/ui/Callout.tsx:17-20`, `:52`;
`docs/inventory/drafts/nt-gate-nits.md` «NT1 build», «NTF build»; gate `docs/inventory/gates/nt-group.md` «Holds».

## Usage

```tsx
{isViewOnlyRole && <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>}
{farm === null ? <Callout tone="info">{t('registry.allFarmsNotice')}</Callout> : <Card>...</Card>}
```

## Gotchas
- Not `role="alert"`; for a must-announce error use [[Data States]] `ErrorState` or a [[Field]] error.
- The orange caution box of the archive dialog and other prototype-specific notes are hand-made with `caution-*`
  tokens; Callout covers the standard five tones only.

## Where used
[[Auth and Shell]] (login, forgot password), [[Registry]], [[Orchards and Land]], [[Plantings and Seasons]],
[[Field Work]] (`FieldWorkView`, `PlanDrawer`, `EntryDetailDialog`). Tone counts in features: danger 7, info 6,
warning 4, neutral 2 (explicit), plus default-tone calls.

Source: `src/shared/ui/Callout.tsx`, `src/features/registry/components/PartiesView.tsx`, `PartyFormDialog.tsx`,
`DeletePartyDialog.tsx`.
