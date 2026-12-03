import { Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';
import { useAuditFields, type AuditSort, type AuditSortKey } from '../api/auditApi';
import { changeLine } from '../change';
import { actorLabel, initials, moduleLabel, operationBadge, type OperationTone } from '../labels';
import type { AuditEntry } from '../schemas';

// The journal table (map `wiki/prototype/Audit Logic.md` §5, P:2868-2888, P:10169-10182).

// Head cells: 10.5px / 700, .06em, uppercase, `#94a3b8`, nowrap, 9px 8px (P:2869-2872).
const TH =
  'px-2 py-[9px] text-start text-caption font-bold tracking-[.06em] whitespace-nowrap text-subtle uppercase';

const SORT_HEADS: {
  key: AuditSortKey;
  label: 'who' | 'when' | 'module' | 'operation';
  className?: string;
}[] = [
  { key: 'actorName', label: 'who', className: 'ps-5' },
  { key: 'occurredAt', label: 'when' },
  { key: 'sourceModule', label: 'module' },
  { key: 'operation', label: 'operation', className: 'text-center' },
];

const TONES: Record<OperationTone, string> = {
  red: 'bg-danger-soft text-danger-strong',
  green: 'bg-brand-100 text-brand-700',
  grey: 'bg-divider text-ink-3',
};

type AuditTableProps = {
  rows: AuditEntry[];
  sort: AuditSort | null;
  onSort: (key: AuditSortKey) => void;
  /** `view`: the row's «Bax», where focus returns when the detail closes (LG4-28). */
  onOpen: (row: AuditEntry, view: HTMLElement | null) => void;
};

export function AuditTable({ rows, sort, onSort, onOpen }: AuditTableProps) {
  const { t } = useTranslation();
  const { farms } = useSelectedFarm();
  const fields = useAuditFields().data;
  const ariaSort = (key: AuditSortKey) =>
    sort?.key !== key ? 'none' : sort.dir === 'asc' ? 'ascending' : 'descending';

  return (
    // Box and table both flipped: the horizontal scrollbar sits on top (P:10169-10170).
    <div className="-scale-y-100 overflow-x-auto">
      <table className="w-full min-w-[900px] -scale-y-100 table-fixed border-collapse">
        <colgroup>
          <col className="w-[180px]" />
          <col className="w-[140px]" />
          <col className="w-[120px]" />
          <col className="w-[132px]" />
          <col />
          <col className="w-16" />
        </colgroup>
        <thead>
          <tr className="bg-canvas">
            {SORT_HEADS.map((head) => (
              <th key={head.key} aria-sort={ariaSort(head.key)} className={cn(TH, head.className)}>
                {/* A button, so the sort is reachable from the keyboard (stated deviation LG2-7, as DS1-18). */}
                <button
                  type="button"
                  onClick={() => onSort(head.key)}
                  className="cursor-pointer font-[inherit] tracking-[inherit] uppercase select-none"
                >
                  {t(`audit.heads.${head.label}`)}
                  {sort?.key === head.key && (sort.dir === 'asc' ? ' ↑' : ' ↓')}
                </button>
              </th>
            ))}
            <th className={TH}>{t('audit.heads.change')}</th>
            <th className={cn(TH, 'sticky end-0 bg-canvas pe-4 text-end')}>
              {t('audit.heads.view')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const who = actorLabel(row, t);
            const module = moduleLabel(row.sourceModule, t);
            const badge = operationBadge(row.operation, t);
            const change = changeLine(row, t, farms, fields);
            return (
              <tr
                key={row.id}
                onClick={(event) => onOpen(row, event.currentTarget.querySelector('button'))}
                className="cursor-pointer border-t border-divider hover:bg-canvas"
              >
                <td className="py-[10px] ps-5 pe-2">
                  <div className="flex items-center gap-[9px]">
                    <span
                      aria-hidden
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-divider text-[10px] font-bold text-ink-3"
                    >
                      {row.actorKind === 'USER' && row.actorName === null ? '' : initials(who)}
                    </span>
                    <span title={who} className="truncate text-body font-semibold text-ink">
                      {who}
                    </span>
                  </div>
                </td>
                <td className="px-2 py-[10px] text-label whitespace-nowrap text-muted tnum">
                  {formatDateTime(row.occurredAt)}
                </td>
                <td title={module} className="truncate px-2 py-[10px] text-compact text-ink-3">
                  {module}
                </td>
                <td className="px-2 py-[10px] text-center">
                  <span
                    className={cn(
                      'inline-block rounded-[6px] px-[9px] py-[2px] text-badge font-semibold',
                      TONES[badge.tone],
                    )}
                  >
                    {badge.label}
                  </span>
                </td>
                <td title={change} className="truncate px-2 py-[10px] text-compact text-ink-3 tnum">
                  {change}
                </td>
                <td className="sticky end-0 border-s border-divider bg-surface py-2 ps-2 pe-4 text-end">
                  <button
                    type="button"
                    onClick={(event) => {
                      // The row's own click would open it a second time (P:10180).
                      event.stopPropagation();
                      onOpen(row, event.currentTarget);
                    }}
                    title={t('audit.view')}
                    aria-label={t('audit.view')}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-chip border border-view-border bg-selected text-view"
                  >
                    <Eye aria-hidden className="size-[13px]" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
