import { Receipt } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatMoney, formatNumber, formatQuantity } from '@/shared/lib/format';
import { formatRows } from '../format';
import type { WorkEntry } from '../types';

/** Distinct row numbers of the ranges (P:15286 `rowsN`). */
const rowCount = (rowRanges: WorkEntry['rowRanges']) =>
  new Set(
    (rowRanges ?? []).flatMap((range) =>
      Array.from({ length: range.toRow - range.fromRow + 1 }, (_, i) => range.fromRow + i),
    ),
  ).size;

/** The rate with two decimals and a comma, as the prototype's `r.toFixed(2)` (P:15284). */
const rateText = (qepik: number) => (qepik / 100).toFixed(2).replace('.', ',');

function Cell({ k, v, sub }: { k: string; v: string; sub?: string | undefined }) {
  return (
    // P:4511-4514: k / v / sub 3 apart, the cell may shrink and its text wraps evenly.
    <div className="flex min-w-0 flex-col gap-[3px] bg-surface px-[14px] py-[11px] text-pretty ring-1 ring-divider">
      <p className="text-[11.5px] text-muted">{k}</p>
      <p className="text-[15px] font-bold text-ink tnum">{v}</p>
      {/* Always there, empty when none: its 3px gap stays as in the prototype (P:4514). */}
      <p className="text-[11.5px] text-subtle">{sub}</p>
    </div>
  );
}

/**
 * «İŞƏ GÖRƏ ÖDƏNİŞ» of a piece-pay line (map wiki/prototype/Field Work Detail Logic.md §3.2, P:4506-4540,
 * P:15273-15295; audit FW-04): rate, fact, rows, paid trees or quantity, the per-worker split and the total. Every
 * figure is the backend's (rate, paid quantity, row amounts, `pieceWage`); this only formats.
 */
export function PiecePayBlock({ entry, taskUnit }: { entry: WorkEntry; taskUnit: string | null }) {
  const { t } = useTranslation();
  const isTree = entry.pieceUnit === 'TREE';
  const unit = isTree
    ? t('fieldWork.detail.piece.tree')
    : (taskUnit ?? t('fieldWork.detail.piece.unit'));
  // A partial piece line counts as not done (P:15276 `done = status === 'tamamlandı'`).
  const isDone = entry.status === 'COMPLETED';
  const rate = entry.pieceRate;
  const paidMilli = entry.piece?.payQuantityMilli ?? 0;
  const split = entry.piece?.rows ?? [];
  // The rows typed at completion, else the plan's (P:15278 `pieceTreesRows || rows`).
  const rowRanges = (isDone ? entry.piece?.rowRanges : null) ?? entry.rowRanges;
  const rows = formatRows(rowRanges);
  const rowsN = rowCount(rowRanges);
  const titleId = `piece-${entry.id}`;

  return (
    // 18 under the header (P:4507): the content strip already starts 12 down.
    <section aria-labelledby={titleId} className="mt-[6px]">
      <h3 id={titleId} className="mb-2 text-[11px] font-bold tracking-[0.04em] text-subtle">
        {t('fieldWork.detail.piece.title')}
      </h3>
      <div className="overflow-hidden rounded-xl border border-brand-100">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-px">
          <Cell
            k={
              isTree
                ? t('fieldWork.detail.piece.rateTree')
                : t('fieldWork.detail.piece.rateUnit', { unit })
            }
            v={rate !== null ? `${rateText(rate)} ₼` : '—'}
            sub={t('fieldWork.detail.piece.perUnit', { unit })}
          />
          {isDone && (
            <Cell
              k={t('fieldWork.detail.piece.fact')}
              v={entry.actualMilli !== null ? formatQuantity(entry.actualMilli, taskUnit) : '—'}
              sub={t('fieldWork.detail.piece.factSub')}
            />
          )}
          {rows && (
            <Cell
              k={t(isDone ? 'fieldWork.detail.piece.rowsDone' : 'fieldWork.detail.piece.rowsPlan')}
              v={rowsN ? t('fieldWork.detail.piece.rowsValue', { count: rowsN }) : rows}
              sub={t('fieldWork.detail.piece.rowsSub', { rows })}
            />
          )}
          {isDone && isTree && (
            <Cell
              k={t('fieldWork.detail.piece.paidTrees')}
              v={t('fieldWork.detail.piece.treesValue', {
                qty: formatNumber(Math.round(paidMilli / 1000)),
              })}
            />
          )}
          {isDone && !isTree && paidMilli > 0 && (
            <Cell k={t('fieldWork.detail.piece.paidQty')} v={formatQuantity(paidMilli, unit)} />
          )}
        </div>
        {split.length > 0 && (
          <div className="border-t border-divider px-[14px] pt-[10px] pb-1">
            <p className="mb-[6px] text-[11.5px] font-semibold text-muted">
              {t('fieldWork.detail.piece.split')}
            </p>
            {split.map((row, index) => (
              <div
                // Two workers may share a name: the position keys the row (gate G-9).
                key={index}
                className="flex flex-wrap items-center gap-[10px] border-t border-canvas py-[7px]"
              >
                <span className="min-w-[120px] flex-1 text-[13px] font-semibold">
                  {row.name || '—'}
                </span>
                <span className="text-compact text-muted tnum">
                  {formatNumber(Math.round(row.quantityMilli / 1000))} {unit}
                </span>
                <span className="min-w-[72px] text-end text-[13px] font-bold text-brand-700 tnum">
                  {row.amount !== null ? formatMoney(row.amount) : '—'}
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-[10px] border-t border-brand-100 bg-brand-50 px-[14px] py-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-compact font-semibold text-brand-800">
              {t('fieldWork.detail.piece.total')}
            </p>
            <p className="text-[11.5px] text-brand-700 tnum">
              {/* No formula without the rate (masked for the role, PF F-12). */}
              {rate === null
                ? null
                : !isDone
                  ? t('fieldWork.detail.piece.formulaPending', { rate: rateText(rate), unit })
                  : split.length
                    ? t('fieldWork.detail.piece.formulaSplit', { count: split.length })
                    : t('fieldWork.detail.piece.formula', {
                        qty: formatNumber(Math.round(paidMilli / 1000)),
                        unit,
                        rate: rateText(rate),
                      })}
            </p>
          </div>
          <p className="text-[18px] font-extrabold text-brand-700 tnum">
            {!isDone
              ? t('fieldWork.detail.piece.pending')
              : entry.piece?.amount != null
                ? formatMoney(entry.piece.amount)
                : '—'}
          </p>
        </div>
      </div>
      {isDone && entry.wageDocNo && entry.wageStatus && (
        // P:4538, P:15293-15294: the wage's finance record, green when paid, amber when owed.
        <p
          className={cn(
            'mt-2 flex items-center gap-[7px] text-label',
            entry.wageStatus === 'PAID' ? 'text-brand-700' : 'text-warning-strong',
          )}
        >
          <Receipt aria-hidden className="size-[13px] flex-none" />
          {t(
            entry.wageStatus === 'PAID'
              ? 'fieldWork.detail.piece.finPaid'
              : 'fieldWork.detail.piece.finOwed',
            {
              doc: entry.wageDocNo,
            },
          )}
        </p>
      )}
    </section>
  );
}
