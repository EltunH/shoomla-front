---
type: component
updated: 2026-10-28
tags: [component, layout]
---
# PageHeader

`src/shared/ui/PageHeader.tsx`. Page title row (PATTERNS.md section 9): stacked on phones, title left / actions
right (bottom-aligned) from `md`. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## Props
`{ title: string; subtitle?: string; actions?: ReactNode }`. Title `h1`, 22px bold (`text-page-title`), tracking
-0.02em; subtitle 13.5px muted. Margin below 18px, from `md` 22px.

## Actions layout
Actions wrap with 10px gaps. On phones every action grows (`*:grow *:basis-7`) and the **last** one (the primary
action) takes a double share (`max-md:*:last:grow-2`); from `md` they keep their natural width. The 28px basis
reproduces the prototype's content-box buttons. So: put the primary [[Button]] last, give action buttons
`size="page"`, and wrap disabled prototype actions as `<ComingSoon className="*:flex-1">`.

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
