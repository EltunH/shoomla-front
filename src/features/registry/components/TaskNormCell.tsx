import type { TFunction } from 'i18next';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { formatUpTo } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { useSelectedFarm } from '@/features/farm-scope';
import { toast } from '@/shared/ui';
import { normFailure, useSetTaskNorm } from '../api/tasksApi';
import { taskTypeName } from '../systemLabels';
import { normMilliOf, normTextOf, taskUnitText } from '../taskText';
import type { StatusMode, TaskTypeRow } from '../types';

/** A norm × 1000 in the task's unit («400 metr»). */
const normText = (row: TaskTypeRow, milli: number, t: TFunction) =>
  t('registry.catalog.tasks.norm.value', {
    value: formatUpTo(milli / 1000, 2),
    unit: taskUnitText(row, t),
  });

/**
 * «Norma — adambaşı/gün» of a task row (P:9945-9956; live L-4, L-5): an observation task has none; a writer on one
 * orchard edits this orchard's hand norm in the input (owner Q494 re-decided, BR-29); a writer under «Bütün bağlar» reads
 * every orchard's norm (P:9950, BR-29 `normByFarm`, Q238 a), else «— (bağ seçin — redaktə bağ-bağdır)»; a reader reads
 * the orchard's own as text, «—» without one (P:9949).
 */
export function TaskNormCell({ row, mode }: { row: TaskTypeRow; mode: StatusMode }) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  if (row.unitId === null) return t('registry.catalog.tasks.norm.observation');
  if (mode === 'switch') return <NormInput key={`${row.id}:${String(row.normMilli)}`} row={row} />;
  if (mode === 'text' && farmId === null) {
    const parts = (row.normByFarm ?? []).map((item) =>
      t('registry.catalog.tasks.norm.byFarm', {
        farm: item.farmName,
        norm: normText(row, item.value, t),
      }),
    );
    return parts.length ? parts.join(' · ') : t('registry.catalog.tasks.norm.allFarmsNone');
  }
  return row.normMilli == null ? '—' : normText(row, row.normMilli, t);
}

/**
 * The norm input (P:9952; live L-4: `tnum` text input, 12.5px, border #e2e8f0, radius 8, padding 8px 10px, max 240):
 * the own value, else the placeholder «digər bağdan: {norm}» or «yoxdur — median işləyir». It saves on leaving the field or on Enter, one
 * request (owner Q237 a; the prototype saves every keystroke); the same text or no typing sends nothing; Escape drops
 * the typing; a text Q236 a refuses is the inline error and is not sent; the backend's refusal shows by name (BR-29).
 */
function NormInput({ row }: { row: TaskTypeRow }) {
  const { t } = useTranslation();
  const errorId = useId();
  const setNorm = useSetTaskNorm();
  const inFlight = useInFlight();
  const saved = normTextOf(row.normMilli);
  const [text, setText] = useState(saved);
  const [error, setError] = useState<string>();
  // The text the backend just refused: leaving the field again does not ask twice.
  const [refused, setRefused] = useState<string | null>(null);

  const save = () => {
    const typed = text.trim();
    if (typed === saved || typed === refused) return;
    const normMilli = normMilliOf(typed);
    if (normMilli === undefined) {
      setError(t('registry.catalog.tasks.norm.invalid'));
      return;
    }
    if (normMilli === (row.normMilli ?? null)) return;
    // The answer from the promise: a per-call callback is dropped when the input remounts or unmounts first (group MX,
    // gate LGF + MX G-4).
    inFlight.run(() =>
      setNorm.mutateAsync({ id: row.id, farmId: row.farmId, normMilli }).then(
        () => toast.success(t('registry.catalog.saved')),
        (failure: unknown) => {
          const kind = normFailure(failure);
          if (!kind) {
            toast.error(t(errorMessageKey(failure)));
            return;
          }
          setRefused(typed);
          setError(
            t(
              kind === 'refused'
                ? 'registry.catalog.tasks.norm.refused'
                : 'registry.catalog.tasks.norm.invalid',
            ),
          );
        },
      ),
    );
  };

  return (
    <div>
      <input
        type="text"
        aria-label={t('registry.catalog.tasks.norm.label', { name: taskTypeName(row, t) })}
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
        // Another orchard's norm while this one has none (P:9951-9952, BR-29 `inheritedNorm`).
        placeholder={
          row.inheritedNorm
            ? t('registry.catalog.tasks.norm.inherited', {
                norm: normText(row, row.inheritedNorm.value, t),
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
