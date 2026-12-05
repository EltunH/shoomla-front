import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageToggle, Logo } from '@/shared/ui';

// Read once at load: a render must not call the clock (react purity rule); the footer year cannot go stale in a session
// that matters.
const YEAR = new Date().getFullYear();

/**
 * Split auth layout (prototype L77-145, backend 3.1.8): green brand panel left on desktop, a slim brand bar on
 * phones; the form column on the right with the language toggle above it.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col bg-canvas md:grid md:grid-cols-[1.1fr_1fr]">
      <aside className="relative flex flex-col justify-between overflow-hidden bg-linear-135 from-brand-900 via-brand-700 to-brand-600 p-[22px] text-white md:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.16] [background:repeating-linear-gradient(135deg,#fff_0_2px,transparent_2px_26px)]"
        />
        {/* The phone bar is 84 px: the prototype's 40 px logo box in 22 px padding (P:90-93, audit AR-22). */}
        <Logo variant="white" className="relative h-10 self-start md:h-9" />
        <div className="relative hidden md:block">
          <p className="max-w-[440px] text-headline leading-[1.18] font-bold tracking-[-0.02em]">
            {t('auth.brandHeadline')}
          </p>
          <p className="mt-[18px] max-w-[430px] text-card-title leading-[1.6] text-brand-100">
            {t('auth.brandText')}
          </p>
        </div>
        <p className="relative hidden gap-7 text-body font-medium text-brand-200 md:flex">
          <span>{t('auth.brandModules')}</span>
          <span aria-hidden>·</span>
          <span>{t('auth.brandLanguages')}</span>
        </p>
      </aside>
      {/* Content height on the phone (no flex:1, P:8532, audit AR-22); the grid cell stretches from 820 px. */}
      <main className="flex flex-col items-center justify-center px-5 pt-[26px] pb-11 md:p-10">
        <div className="w-full max-w-[380px]">
          <div className="mb-7 flex justify-end">
            <LanguageToggle className="px-3 text-body font-semibold" />
          </div>
          {children}
          <p className="mt-[22px] text-center text-label text-muted">
            {t('auth.footer', { year: YEAR })}
          </p>
        </div>
      </main>
    </div>
  );
}
