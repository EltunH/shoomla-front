import { Receipt, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatDateTime, formatMoney } from '@/shared/lib/format';
import { Button, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import {
  TARA_KINDS,
  useTaraReceiptQuery,
  useTaraReceiptsQuery,
  useTaraTypesQuery,
  type TaraKind,
  type TaraReceiptRow,
} from '../api/taraApi';
import { taraQty, taraRaw } from '../format';
import { useStockViewStore } from '../store/useStockViewStore';

/** Kind chip colours (`_tkCol`, P:11485). */
const KIND_TONE: Record<TaraKind, string> = {
  alis: 'text-info',
  gonder: 'text-warning',
  qayit: 'text-brand-700',
  satis: 'text-warning',
  qaldi: 'text-machinery',
  itki: 'text-danger',
  kocur: 'text-info',
  sayim: 'text-ink-3',
};
const FIELD = 'rounded-lg border border-border bg-surface text-label text-ink-2';

/** A count difference: raw with a dot (P:11587) and the app's minus sign «−» (inventory I-11, gate B11c G-13). */
const signedRaw = (milli: number) =>
  `${milli > 0 ? '+' : ''}${taraRaw(milli).replace('-', String.fromCharCode(0x2212))}`;

/** «{total} ({+delta / delta})» for a count, else «{qty} {unit}» (P:11587). */
function useQtyText() {
  return (row: TaraReceiptRow) => {
    if (row.kind !== 'sayim') return taraQty(row.qtyMilli, row.unit);
    // No counted figure reads «—» (P:11587, gate B11c G-13).
    const total = row.totalMilli === null ? '—' : taraRaw(row.totalMilli);
    return `${total} (${signedRaw(row.qtyMilli)})`;
  };
}

/** «Tara qəbzi — {id}» (P:6427-6447, Modals map §3). */
function ReceiptDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useTranslation();
  const receipt = useTaraReceiptQuery(id);
  const data = receipt.data;
  const signed = (milli: number, unit: string) => `${signedRaw(milli)} ${unit}`;
  const rows: [string, string][] = data
    ? [
        [t('materials.tara.receipt.doc'), data.id],
        [t('materials.tara.receipt.date'), formatDate(data.date)],
        [
          t('materials.tara.receipt.kind'),
          data.ret ? t('materials.tara.receipt.return') : t(`materials.tara.kinds.${data.kind}`),
        ],
        [t('materials.tara.receipt.type'), `${data.typeName ?? '—'} (${data.unit})`],
        ...(data.kind === 'sayim'
          ? ([
              [
                t('materials.tara.receipt.counted'),
                data.totalMilli === null ? `— ${data.unit}` : taraQty(data.totalMilli, data.unit),
              ],
              [t('materials.tara.receipt.difference'), signed(data.qtyMilli, data.unit)],
            ] as [string, string][])
          : ([[t('materials.tara.receipt.qty'), taraQty(data.qtyMilli, data.unit)]] as [
              string,
              string,
            ][])),
        [t('materials.tara.receipt.from'), data.fromLabel ?? '—'],
        [t('materials.tara.receipt.to'), data.toLabel ?? '—'],
        ...(data.deposit
          ? ([[t('materials.tara.receipt.deposit'), formatMoney(data.deposit)]] as [
              string,
              string,
            ][])
          : []),
        ...(data.value
          ? ([[t('materials.tara.receipt.value'), formatMoney(data.value)]] as [string, string][])
          : []),
        ...(data.moneyRecord
          ? ([
              [
                t('materials.tara.receipt.money'),
                data.moneyRecord.docNo
                  ? t(
                      data.moneyRecord.kind === 'INCOME'
                        ? 'materials.tara.receipt.moneyIncome'
                        : 'materials.tara.receipt.moneyExpense',
                      { docNo: data.moneyRecord.docNo },
                    )
                  : t(
                      data.kind === 'qaldi'
                        ? 'materials.tara.receipt.moneyNoneLeft'
                        : 'materials.tara.receipt.moneyNone',
                    ),
              ],
            ] as [string, string][])
          : []),
        ...(data.note.trim()
          ? ([[t('materials.tara.receipt.note'), data.note]] as [string, string][])
          : []),
        [t('materials.tara.receipt.who'), data.who ?? '—'],
        [t('materials.tara.receipt.when'), data.createdAt ? formatDateTime(data.createdAt) : '—'],
      ]
    : [];
  return (
    <Modal
      open
      // Escape and an outside click keep it (Modals map §0); «Bağla» closes it.
      onOpenChange={() => undefined}
      dismissible={false}
      width="taraReceipt"
      variant="confirm"
      overlay="agri"
      // The sectioned Tara detail card (P:6427-6447, gate B11c G-5).
      sections
      icon={
        <span className="flex size-[38px] flex-none items-center justify-center rounded-control bg-brand-100">
          <Receipt aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      title={t('materials.tara.receipt.title', { id })}
      footer={
        <Button variant="secondary" size="lg" onClick={onClose}>
          {t('materials.tara.close')}
        </Button>
      }
    >
      {receipt.isError ? (
        <ErrorState error={receipt.error} onRetry={() => void receipt.refetch()} />
      ) : !data ? (
        <ListSkeleton rows={4} />
      ) : (
        <ul>
          {rows.map(([key, value]) => (
            <li
              key={key}
              className="flex items-baseline justify-between gap-[14px] border-b border-canvas py-2"
            >
              {/* The key never shrinks (P:6435-6436, gate B11c G-6). */}
              <span className="flex-none text-badge font-bold text-subtle">{key}</span>
              <span className="text-end text-body font-semibold text-ink">{value}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

/** «Qəbz jurnalı» (P:3103-3158, map Tara §10): the backend's page, filters kept for the session, the receipt detail. */
export function TaraJournal({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const titleId = useId();
  const { filters, set } = useStockViewStore(
    useShallow((state) => ({ filters: state.journal, set: state.set })),
  );
  const setFilters = (patch: Partial<typeof filters>) =>
    // A filter change keeps the page size; «Filtri təmizlə» resets it (P:11758-11765, gate B11c G-4).
    set({ journal: { ...filters, ...patch } });
  const receipts = useTaraReceiptsQuery(farmId, filters);
  const types = useTaraTypesQuery(farmId);
  const qtyText = useQtyText();
  const [opened, setOpened] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (opened === null) opener.current?.focus();
  }, [opened]);
  // A search of spaces only is no filter (P:11576, gate B11c G-3).
  const isFiltered = !!(
    filters.q.trim() ||
    filters.kind ||
    filters.typeId ||
    filters.from ||
    filters.to
  );
  const data = receipts.data;

  return (
    <section
      aria-labelledby={titleId}
      className="mb-4 overflow-hidden rounded-card border border-border bg-surface"
    >
      <div className="flex flex-wrap items-center gap-[10px] border-b border-divider px-[18px] py-[13px]">
        <Receipt aria-hidden className="size-4 flex-none text-brand-600" />
        <div className="min-w-[190px] flex-[1_1_190px]">
          <h2 id={titleId} className="text-input font-bold text-ink">
            {t('materials.tara.blocks.journal.title')}
          </h2>
          <p className="text-[11px] text-subtle">{t('materials.tara.blocks.journal.subtitle')}</p>
        </div>
        {data && (
          <span className="text-[11px] font-bold text-subtle tnum">
            {t('materials.tara.journal.counter', { shown: data.rows.length, total: data.total })}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-divider bg-canvas px-[18px] py-[10px]">
        <input
          type="text"
          aria-label={t('materials.tara.journal.search')}
          placeholder={t('materials.tara.journal.search')}
          value={filters.q}
          onChange={(event) => setFilters({ q: event.target.value })}
          className={cn(
            FIELD,
            'max-w-[320px] min-w-[170px] flex-1 px-[11px] py-2 text-compact text-ink',
          )}
        />
        <select
          aria-label={t('materials.tara.journal.allKinds')}
          value={filters.kind}
          onChange={(event) => setFilters({ kind: event.target.value })}
          className={cn(FIELD, 'px-[10px] py-2')}
        >
          <option value="">{t('materials.tara.journal.allKinds')}</option>
          {TARA_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {t(`materials.tara.kinds.${kind}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('materials.tara.journal.allTypes')}
          value={filters.typeId}
          onChange={(event) => setFilters({ typeId: event.target.value })}
          className={cn(FIELD, 'px-[10px] py-2')}
        >
          <option value="">{t('materials.tara.journal.allTypes')}</option>
          {(types.data ?? []).map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          aria-label={t('materials.tara.journal.from')}
          value={filters.from}
          onChange={(event) => setFilters({ from: event.target.value })}
          className={cn(FIELD, 'px-[9px] py-[7px]')}
        />
        <span aria-hidden className="text-[11px] text-subtle">
          —
        </span>
        <input
          type="date"
          aria-label={t('materials.tara.journal.to')}
          value={filters.to}
          onChange={(event) => setFilters({ to: event.target.value })}
          className={cn(FIELD, 'px-[9px] py-[7px]')}
        />
        {isFiltered && (
          <button
            type="button"
            onClick={() => setFilters({ q: '', kind: '', typeId: '', from: '', to: '', limit: 30 })}
            className="inline-flex items-center gap-[5px] rounded-lg border border-warning-border bg-warning-tint px-[11px] py-[7px] text-badge font-bold text-warning hover:brightness-[0.955]"
          >
            <X aria-hidden className="size-3" />
            {t('materials.tara.journal.clear')}
          </button>
        )}
      </div>
      {receipts.isError ? (
        <div className="p-4">
          <ErrorState error={receipts.error} onRetry={() => void receipts.refetch()} />
        </div>
      ) : !data ? (
        <div className="p-4">
          <ListSkeleton rows={4} />
        </div>
      ) : (
        <>
          {data.rows.length === 0 && (
            <p className="p-5 text-center text-compact text-muted">
              {t(
                data.total === 0 ? 'materials.tara.journal.none' : 'materials.tara.journal.noMatch',
              )}
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] table-fixed border-collapse">
              <thead>
                <tr className="bg-canvas text-start text-caption font-bold tracking-[.04em] text-subtle">
                  {(
                    [
                      ['doc', 'w-[76px] ps-[18px]'],
                      ['date', 'w-[88px]'],
                      ['kind', 'w-[118px]'],
                      ['type', 'w-[100px]'],
                      ['qty', 'w-[120px] text-end'],
                      ['route', ''],
                      ['deposit', 'w-[74px] text-end'],
                      ['note', 'w-[150px] pe-[18px]'],
                    ] as const
                  ).map(([key, className]) => (
                    <th key={key} className={cn('px-2 py-[9px] text-start font-bold', className)}>
                      {t(`materials.tara.journal.columns.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr
                    key={row.id}
                    title={t('materials.tara.balance.rowTitle')}
                    tabIndex={0}
                    onClick={(event) => {
                      opener.current = event.currentTarget;
                      setOpened(row.id);
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter' && event.key !== ' ') return;
                      event.preventDefault();
                      opener.current = event.currentTarget;
                      setOpened(row.id);
                    }}
                    className="cursor-pointer border-t border-canvas hover:bg-canvas focus-visible:-outline-offset-2"
                  >
                    <td className="px-2 py-[10px] ps-[18px] text-badge font-bold whitespace-nowrap text-muted tnum">
                      {row.id}
                    </td>
                    <td className="px-2 py-[10px] text-badge text-subtle tnum">
                      {formatDate(row.date)}
                    </td>
                    <td className="px-2 py-[10px]">
                      <span
                        className={cn(
                          // Inline on the baseline like the prototype's span (P:3143, gate B11c G-18).
                          'rounded-full border border-border bg-canvas px-[10px] py-[3px] text-caption leading-[normal] font-bold',
                          KIND_TONE[row.kind],
                        )}
                      >
                        {row.ret
                          ? t('materials.tara.journal.return')
                          : t(`materials.tara.kinds.${row.kind}`)}
                      </span>
                    </td>
                    <td className="truncate px-2 py-[10px] text-compact font-semibold text-ink">
                      {row.typeName ?? '—'}
                    </td>
                    <td className="px-2 py-[10px] text-end text-compact font-bold whitespace-nowrap text-ink tnum">
                      {qtyText(row)}
                    </td>
                    <td className="truncate px-2 py-[10px] text-badge text-muted">
                      {`${row.fromLabel ?? '—'} → ${row.toLabel ?? '—'}`}
                    </td>
                    <td className="px-2 py-[10px] text-end text-badge font-bold text-machinery tnum">
                      {row.deposit ? formatMoney(row.deposit) : '—'}
                    </td>
                    <td
                      className="truncate px-2 py-[10px] pe-[18px] text-[11px] text-subtle"
                      title={row.note}
                    >
                      {row.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.matched > data.rows.length && (
            <div className="border-t border-divider p-3 text-center">
              <Button
                variant="secondary"
                loading={receipts.isFetching}
                onClick={() => setFilters({ limit: filters.limit + 30 })}
                // P:3155: 9px 18px, 12.5px / 700 (gate B11c G-7).
                className="px-[18px] py-[9px] text-compact font-bold text-brand-700"
              >
                {t('materials.tara.journal.more', { count: data.matched - data.rows.length })}
              </Button>
            </div>
          )}
        </>
      )}
      {opened && <ReceiptDialog id={opened} onClose={() => setOpened(null)} />}
    </section>
  );
}
