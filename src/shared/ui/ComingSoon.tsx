import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

/**
 * A prototype element whose backend is not ready yet (owner answer Q17): shown, but disabled, with a «tezliklə»
 * tooltip and the same hint for screen readers. The wrapped control must be disabled itself.
 */
export function ComingSoon({ children, className }: { children: ReactNode; className?: string }) {
  const { t } = useTranslation();
  const hint = t('common.soon');
  return (
    <span
      title={hint}
      // `relative` keeps the absolute screen-reader hint inside the wrapper: anchored to a farther ancestor it escapes a
      // scrolling strip and widens the phone page (the finance lock chip did, 17h).
      className={cn('relative inline-flex cursor-not-allowed *:pointer-events-none', className)}
    >
      {children}
      <span className="sr-only">{hint}</span>
    </span>
  );
}
