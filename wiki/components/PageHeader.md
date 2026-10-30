---
type: component
updated: 2026-10-30
tags: [component, layout]
---
# PageHeader

`src/shared/ui/PageHeader.tsx`. Page title row (PATTERNS.md section 9): stacked on phones, title left / actions
right (bottom-aligned) from `md`. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## Props
`{ title: string; subtitle?: string; actions?: ReactNode }`. Title `h1`, 22px bold (`text-page-title`), tracking
-0.02em; subtitle 13.5px muted. Margin below 18px, from `md` 22px.

## Actions layout
Actions wrap with 10px gaps. On phones only the **last** action (the primary, `flex:2` in the prototype's
`R.pagePrimaryBtn`, P:8457) grows (`max-md:*:last:grow-2 max-md:*:last:basis-7`); the others keep their own width,
like the prototype's İmport / İxrac. An action that grows in the prototype opts in itself (land «Filtr»:
`max-md:grow max-md:basis-7`). From `md` all keep their natural width. The 28px basis reproduces the prototype's
content-box buttons. So: put the primary [[Button]] last with `size="page"` (10px vertical padding on phones); give
İmport / İxrac the default size (36px on every width); wrap disabled prototype actions as
`<ComingSoon className="*:flex-1">`. Corrected 2026-10-30 after measuring five pages at 390 (every action used to
grow and exports were 38px).

## Usage

```tsx
<PageHeader
  title={t(`registry.tabs.${type}`)}
  {...(total === undefined ? {} : { subtitle: t('registry.subtitle', { count: total }) })}
  actions={<>
    <ComingSoon className="*:flex-1"><Button variant="secondary" disabled>...{t('registry.export')}</Button></ComingSoon>
    {canWrite && <Button size="page" onClick={dialogs.openCreate}><Plus aria-hidden className="size-[15px]" />{...}</Button>}
  </>}
/>
```

## Where used
[[Registry]] (`PartiesView`), [[Orchards and Land]] (`LandHeader`, shared by list and detail),
[[Plantings and Seasons]] (`PlantingsView`), [[Field Work]] (`FieldWorkView`), `pages/ModulePlaceholderPage.tsx`.

Source: `src/shared/ui/PageHeader.tsx`, `src/features/registry/components/PartiesView.tsx`,
`src/features/land/components/LandHeader.tsx`.
