import { useTranslation } from 'react-i18next';
import { useLanguageStore } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';

/** Shows the other language ("EN" while Azerbaijani is active) and switches to it (prototype L209). */
export function LanguageToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);

  return (
    <button
      type="button"
      onClick={() => setLanguage(language === 'az' ? 'en' : 'az')}
      aria-label={t('shell.switchLanguage')}
      className={cn(
        'rounded-lg border border-border bg-surface px-[11px] py-1.5 text-compact font-bold text-ink-2 hover:bg-canvas pointer-coarse:min-h-11',
        className,
      )}
    >
      {t('shell.otherLanguage')}
    </button>
  );
}
