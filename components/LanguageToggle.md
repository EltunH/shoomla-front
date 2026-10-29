---
type: component
updated: 2026-10-28
tags: [component, i18n, shell]
---
# LanguageToggle

`src/shared/ui/LanguageToggle.tsx`. One button showing the **other** language (`shell.otherLanguage`: «EN» while
Azerbaijani is active) and switching to it (prototype L209). `aria-label` `shell.switchLanguage`. Catalog:
[[Shared UI Catalog]]. Back to [[index]].

## Props
`{ className?: string }`. Base: `rounded-lg border border-border bg-surface px-[11px] py-1.5 text-compact font-bold
text-ink-2 hover:bg-canvas pointer-coarse:min-h-11`.

## Behaviour
Reads and writes `useLanguageStore` (`@/shared/i18n`): `setLanguage(language === 'az' ? 'en' : 'az')`. The store is
Zustand + `persist` (key `shoomla.language`, version 1) and calls `changeLanguage`, which also sets `<html lang>`.
Number and date formatting stays az-AZ in both languages ([[Format Helpers]]).

## Where used
[[Auth and Shell]]: `TopBar` (`<LanguageToggle />`) and `AuthLayout` (`className="px-3 text-body font-semibold"`).

Source: `src/shared/ui/LanguageToggle.tsx`, `src/shared/i18n/useLanguageStore.ts`, `src/shared/i18n/i18n.ts`.
