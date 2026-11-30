import { Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { LoadingLabel, toast } from '@/shared/ui';
import { useUpdateCatalogRow } from '../api/catalogApi';
import { tasksSource } from '../api/tasksApi';
import type { StatusMode, TaskTypeRow } from '../types';

/**
 * «Material tələbi» of a task row (P:9942-9944; live L-4, L-6): a «Dərman-gübrə» task always needs material (text), so
 * does the base «Fertiqasiya» (owner decision 3a, 2026-11-30, replaces Q493 a: the backend refuses its switch-off, 422
 * 3.10.5-system, BE task-type.service.ts:124-130); a writer on an orchard gets the toggle that writes this orchard's
 * value (owner Q240 a, planned), one request per click with the busy state (owner rule 2026-11-09) and «Yadda
 * saxlanıldı»; else the text.
 */
export function TaskMaterialCell({ row, mode }: { row: TaskTypeRow; mode: StatusMode }) {
  const { t } = useTranslation();
  const update = useUpdateCatalogRow(tasksSource);
  const inFlight = useInFlight();
  if (row.workGroup === 'CHEMICAL') return t('registry.catalog.tasks.material.always');
  if (row.systemKey === 'FERTIGATION')
    return t('registry.catalog.tasks.material.alwaysFertigation');
  const isOn = row.needsMaterial;
  if (mode !== 'switch') {
    return t(isOn ? 'registry.catalog.tasks.material.on' : 'registry.catalog.tasks.material.off');
  }
  const toggle = () =>
    update.mutateAsync(
      { id: row.id, body: { needsMaterial: !isOn, updatedAt: row.updatedAt } },
      {
        onSuccess: () => toast.success(t('registry.catalog.saved')),
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );
  return (
    // 11.5px / 700, radius 8, padding 5px 11px, gap 6; on #16a34a / #f0fdf4 / #15803d, off #e2e8f0 / #fff / #94a3b8.
    <button
      type="button"
      aria-pressed={isOn}
      disabled={inFlight.pending}
      aria-busy={inFlight.pending || undefined}
      onClick={() => inFlight.run(toggle)}
      className={cn(
        'relative inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border px-[11px] py-[5px] text-badge font-bold disabled:cursor-wait',
        isOn
          ? 'border-brand-600 bg-brand-50 text-brand-700'
          : 'border-border bg-surface text-subtle',
      )}
    >
      <LoadingLabel loading={inFlight.pending}>
        <Package aria-hidden className="size-3 shrink-0" />
        {t(
          isOn
            ? 'registry.catalog.tasks.material.toggleOn'
            : 'registry.catalog.tasks.material.toggleOff',
        )}
      </LoadingLabel>
    </button>
  );
}
