import { Repeat2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { ComingSoon } from '@/shared/ui';

/** Terminology switch above the KPI row (prototype L449). Writes need the settings PATCH (L-36), so disabled (Q17). */
export function TermToggle() {
  const { t } = useTranslation();
  const { level2, level3 } = useTerm();
  return (
    <div className="mb-[10px] flex items-center justify-end gap-2">
      <span className="text-caption font-bold tracking-[0.03em] text-subtle uppercase">
        {t('land.terminology')}
      </span>
      {/* Keyed by level: tenants may give both levels the same name. */}
      {[level2, level3].map((term, level) => (
        <ComingSoon key={level}>
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-[5px] rounded-lg border border-border bg-surface px-[10px] py-[5px] text-badge font-bold text-ink-2"
          >
            <Repeat2 aria-hidden className="size-[11px] text-subtle" />
            {term}
          </button>
        </ComingSoon>
      ))}
    </div>
  );
}
