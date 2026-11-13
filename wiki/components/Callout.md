---
type: component
updated: 2026-10-28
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
| `neutral` (default) | `border-divider bg-canvas text-muted` | `Eye` | read-only role notice (`common.readOnlyRole`) |
| `info` | `border-info-border bg-info-tint text-info` | `Info` | «all orchards» notices (`registry.allFarmsNotice`, `land.allFarmsViewOnly`, `land.allFarmsDetailNotice`, ...) |
| `success` | `border-brand-100 bg-brand-50 text-brand-800` | `CircleAlert` | - (not used yet) |
| `warning` | `border-warning-border bg-warning-tint text-warning-strong` | `TriangleAlert` | edit caveats (`registry.form.editNote`) |
| `danger` | `border-danger-border bg-danger-tint text-danger-strong` | `OctagonAlert` | blocked actions (`registry.delete.blocked`), form-level server errors (`PlanDrawer`: `{formError && <Callout tone="danger">{formError}</Callout>}`) |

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
