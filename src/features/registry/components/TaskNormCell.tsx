import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { formatUpTo } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { toast } from '@/shared/ui';
import { useUpdateCatalogRow } from '../api/catalogApi';
import { isNormError, tasksSource } from '../api/tasksApi';
import type { StatusMode, TaskTypeRow } from '../types';

const shown = (value: number) => formatUpTo(value, 2);
/** The input's own text of a stored norm: the number with the decimal comma, no group marks. */
const typedOf = (value: number | null) => (value === null ? '' : String(value).replace('.', ','));

/**
 * «Norma — adambaşı/gün» of a task row (P:9945-9956; live L-4, L-5): an observation task has none; a read role sees this
 * orchard's own value or «—» (never inherited, P:9949); «Bütün bağlar» lists each orchard's value (P:9950); a writer
 * on an orchard edits it in the input.
 */
export function TaskNormCell({ row, mode }: { row: TaskTypeRow; mode: StatusMode }) {
  const { t } = useTranslation();
  const { unit } = row;
  if (unit === null) return t('registry.catalog.tasks.norm.observation');
  if (mode === 'none') {
    return row.norm === null
      ? '—'
      : t('registry.catalog.tasks.norm.value', { value: shown(row.norm), unit });
  }
  if (mode === 'text') {
    return row.normByFarm.length > 0
      ? row.normByFarm
          .map((item) =>
            t('registry.catalog.tasks.norm.byFarm', {
              farm: item.farmName,
              value: shown(item.value),
              unit,
            }),
          )
          .join(' · ')
      : t('registry.catalog.tasks.norm.allFarmsNone');
  }
  return <NormInput key={`${row.id}:${String(row.norm)}`} row={row} unit={unit} />;
}

/**
 * The norm input (P:9952; live L-4: `tnum` text input, 12.5px, border #e2e8f0, radius 8, padding 8px 10px, max 240):
 * the own value, else the placeholder «digər bağdan: …» (the backend's inheritance) or «yoxdur — median işləyir». It
 * saves on leaving the field or on Enter, one request, «Yadda saxlanıldı» (owner Q237 a, planned; the prototype saves
 * every keystroke); the same text again or no typing sends nothing; Escape drops the typing; a refused value is the
 * inline error (Q236 a).
 */
function NormInput({ row, unit }: { row: TaskTypeRow; unit: string }) {
  const { t } = useTranslation();
  const errorId = useId();
  const update = useUpdateCatalogRow(tasksSource);
  const inFlight = useInFlight();
  const [saved, setSaved] = useState(typedOf(row.norm));
  const [text, setText] = useState(saved);
  const [error, setError] = useState<string>();
  // The text the backend just refused: leaving the field again does not ask twice.
  const [refused, setRefused] = useState<string | null>(null);

  const save = () => {
    const typed = text.trim();
    if (typed === saved || typed === refused) return;
    inFlight.run(() =>
      update.mutateAsync(
        { id: row.id, body: { norm: typed || null, updatedAt: row.updatedAt } },
        {
          onSuccess: (next) => {
            const nextText = typedOf(next.norm);
            setSaved(nextText);
            setText(nextText);
            toast.success(t('registry.catalog.saved'));
          },
          onError: (failure) => {
            if (!isNormError(failure)) {
              toast.error(t(errorMessageKey(failure)));
              return;
            }
            setRefused(typed);
            setError(t('registry.catalog.tasks.norm.invalid'));
          },
        },
      ),
    );
  };

  return (
    <div>
      <input
        type="text"
        aria-label={t('registry.catalog.tasks.norm.label', { name: row.name })}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError(undefined);
          setRefused(null);
        }}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') save();
          if (event.key === 'Escape') {
            setText(saved);
            setError(undefined);
          }
        }}
        readOnly={inFlight.pending}
        aria-busy={inFlight.pending || undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        placeholder={
          row.inheritedNorm
            ? t('registry.catalog.tasks.norm.inherited', {
                value: shown(row.inheritedNorm.value),
                unit,
              })
            : t('registry.catalog.tasks.norm.none')
        }
        className="tnum w-full max-w-[240px] rounded-[8px] border border-border bg-surface px-[10px] py-2 text-compact text-ink outline-none placeholder:text-subtle focus-visible:border-brand-400 aria-invalid:border-danger-input aria-invalid:bg-danger-tint read-only:cursor-wait"
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-[11.5px] leading-snug text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
