import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { finCategoryKindSchema } from '../schemas';
import type { FinCategoryRow } from '../types';

type FinCategoryChipsProps = {
  rows: FinCategoryRow[];
  selected: string | null;
  onSelect: (value: string | null) => void;
};

// Chip (P:2735, live): 12px / 700, padding 6px 13px, radius 999; on #f0fdf4 / #15803d / #16a34a, off #fff / #64748b /
// #e2e8f0. Strip gap 6, margin-bottom 12, wraps.
const chipClass = 'rounded-full border px-[13px] py-[6px] text-label font-bold';

/**
 * The tip strip over «Maliyyə kateqoriyaları» (markup P:2733-2737, logic P:9768-9771): «Hamısı · {rows}», then Gəlir,
 * Xərc, Sərmayə with their row counts; a chip narrows the list, the same chip again or «Hamısı» clears. Every role.
 */
export function FinCategoryChips({ rows, selected, onSelect }: FinCategoryChipsProps) {
  const { t } = useTranslation();
  const chips = [
    { value: null, label: t('registry.catalog.categories.chips.all'), n: rows.length },
    ...finCategoryKindSchema.options.map((kind) => ({
      value: kind,
      label: t(`registry.catalog.categories.kind.${kind}`),
      n: rows.filter((row) => row.kind === kind).length,
    })),
  ];
  return (
    <div
      role="group"
      aria-label={t('registry.catalog.categories.columns.kind')}
      className="mb-3 flex flex-wrap items-center gap-[6px]"
    >
      {chips.map((chip) => {
        const isOn = selected === chip.value;
        return (
          <button
            key={chip.value ?? 'all'}
            type="button"
            aria-pressed={isOn}
            onClick={() => onSelect(chip.value === null || isOn ? null : chip.value)}
            className={cn(
              chipClass,
              isOn
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-border bg-surface text-muted',
            )}
          >
            {t('registry.catalog.categories.chips.chip', { name: chip.label, n: chip.n })}
          </button>
        );
      })}
    </div>
  );
}
