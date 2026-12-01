import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { hoursText } from '../format';
import { useFarmLookups } from '../hooks/useFarmLookups';
import type { JournalRow as Row } from '../schemas';

type JournalRowProps = {
  row: Row;
  /** «Ləğv» on a live module log (P:2467 `canCx`): a writer on one farm. */
  canCancel: boolean;
  onCancel: (row: Row, parcelName: string) => void;
};

/**
 * One journal line (P:2464-2468, P:10384-10387): a module log («Suvarma», its note, struck through when cancelled) or a
 * field-work water fact (its Sİ number and task type). Names joined by id from the row's own farm.
 */
export function JournalRow({ row, canCancel, onCancel }: JournalRowProps) {
  const { t } = useTranslation();
  const lookups = useFarmLookups(row.farmId);
  const isLog = row.source === 'LOG';
  const isCancelled = row.cancelledAt !== null;
  const parcelName = lookups.parcelName(row.parcelId, row.parcelNo);
  // «{date} · {docNo} · {type} · məsul: {resp}» (P:2465); a log: «Suvarma» and its note, or «LƏĞV — {reason}».
  // The «({who})» of a cancel waits for `cancelledById` on the row (AN-319).
  const parts = isLog
    ? [
        t('irrigation.journal.log'),
        isCancelled
          ? t('irrigation.journal.cancelled', { reason: row.cancelReason ?? '' })
          : row.note || t('irrigation.journal.noNote'),
      ]
    : [row.docNo ?? '—', lookups.taskName(row.taskTypeId, row.taskTypeName)];
  const sub = [
    formatDate(row.day),
    ...parts,
    t('irrigation.journal.responsible', {
      name: lookups.personName(
        row.responsibleUserId,
        row.responsibleEmployeeId,
        row.responsibleName,
      ),
    }),
  ].join(' · ');

  return (
    <li className="flex min-h-11 flex-wrap items-center gap-3 border-t border-divider px-4 py-[10px] first:border-t-0">
      <div className="min-w-0 flex-[1_1_200px]">
        <div className="text-body font-semibold text-ink">{parcelName}</div>
        <div className="text-badge text-muted tabular-nums">{sub}</div>
      </div>
      <span className="text-label text-ink-3">
        {row.lakeId === null ? t('irrigation.journal.noLake') : lookups.lakeName(row.lakeId)}
      </span>
      <span
        className={cn(
          'text-end text-body font-bold tabular-nums',
          isCancelled ? 'text-subtle line-through' : 'text-ink',
        )}
      >
        {t('irrigation.hours', { hours: hoursText(row.hoursMilli) })}
      </span>
      {isLog && !isCancelled && canCancel && (
        <button
          type="button"
          title={t('irrigation.journal.cancelTitle')}
          onClick={() => onCancel(row, parcelName)}
          className="min-h-10 cursor-pointer rounded-[8px] border border-danger-border bg-surface px-3 text-label font-semibold text-danger-strong hover:bg-danger-tint"
        >
          {t('irrigation.journal.cancel')}
        </button>
      )}
    </li>
  );
}
