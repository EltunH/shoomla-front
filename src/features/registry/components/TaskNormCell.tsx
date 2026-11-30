import type { TFunction } from 'i18next';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { formatUpTo } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { toast } from '@/shared/ui';
import { normFailure, useSetTaskNorm } from '../api/tasksApi';
import { taskTypeName } from '../systemLabels';
import { normMilliOf, normTextOf, taskUnitText } from '../taskText';
import type { StatusMode, TaskTypeRow } from '../types';

/** The stored norm as read text («400 metr»), «—» without one. */
const normShown = (row: TaskTypeRow, t: TFunction) =>
  row.normMilli == null
    ? '—'
    : t('registry.catalog.tasks.norm.value', {
        value: formatUpTo(row.normMilli / 1000, 2),
        unit: taskUnitText(row, t),
      });

/**
 * «Norma — adambaşı/gün» of a task row (P:9945-9956; live L-4, L-5): an observation task has none; a writer on one
 * orchard edits this orchard's hand norm in the input (owner Q494 re-decided, BR-29); a reader and «Bütün bağlar» (the
 * merged row has no single orchard's norm, Q238 a) read it as text, «—» without one.
 */
export function TaskNormCell({ row, mode }: { row: TaskTypeRow; mode: StatusMode }) {
  const { t } = useTranslation();
  if (row.unitId === null) return t('registry.catalog.tasks.norm.observation');
  if (mode !== 'switch') return normShown(row, t);
  return <NormInput key={`${row.id}:${String(row.normMilli)}`} row={row} />;
}

/**
 * The norm input (P:9952; live L-4: `tnum` text input, 12.5px, border #e2e8f0, radius 8, padding 8px 10px, max 240):
 * the own value, else the placeholder «yoxdur — median işləyir». It saves on leaving the field or on Enter, one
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
    inFlight.run(() =>
      setNorm.mutateAsync(
        { id: row.id, farmId: row.farmId, normMilli },
        {
          onSuccess: () => toast.success(t('registry.catalog.saved')),
          onError: (failure) => {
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
        placeholder={t('registry.catalog.tasks.norm.none')}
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
