import { Info } from 'lucide-react';
import { Popover } from 'radix-ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

/**
 * Click «i» toggletip for a caption that used to sit under a value (owner 2026-12-20, LT2). Opens on click / Enter /
 * Space, closes on Escape or an outside click (Radix Popover). The panel reuses the FarmSwitcher menu style; the icon
 * is the Lucide `Info` the app already uses. `relative z-10` keeps it above a card's stretched link.
 */
export function InfoTip({ children, className }: { children: ReactNode; className?: string }) {
  const { t } = useTranslation();
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={t('common.explain')}
        className={cn(
          'relative z-10 inline-flex size-[18px] shrink-0 items-center justify-center rounded-full text-subtle hover:text-ink-3 data-[state=open]:text-ink-3',
          className,
        )}
      >
        <Info aria-hidden className="size-[14px]" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          // Keep 8 px from the screen edge on a phone (LT: the panel touched the 390 edge).
          collisionPadding={8}
          // Above the Modal (z-60) and the Drawer (z-50): the «i» inside a dialog opened behind it (LT5).
          className="z-70 max-w-[260px] animate-fade rounded-[11px] border border-border bg-surface px-3 py-2.5 text-compact font-medium text-ink-3 shadow-menu"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
