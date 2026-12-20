import { useQuery } from '@tanstack/react-query';
import { Receipt, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { useCurrentUser } from '@/features/auth';
import { partyNamesQuery } from '@/features/registry';
import { ALL_FARMS_ID, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatDateTime, formatMoney } from '@/shared/lib/format';
import { Button, ErrorState, InfoTip, ListSkeleton, Modal } from '@/shared/ui';
import {
  countedOf,
  JOURNAL_KINDS,
  JOURNAL_PAGE,
  journalKindOf,
  useTaraMovesQuery,
  useTaraMovesTotalQuery,
  useTaraReceiptQuery,
  useTaraTypesQuery,
  type JournalKind,
  type TaraMoveRow,
} from '../api/taraApi';
import { taraQty, taraRaw } from '../format';
import { useStockViewStore } from '../store/useStockViewStore';

/** Kind chip colours (`_tkCol`, P:11485); the opening stock is a count. */
const KIND_TONE: Record<JournalKind, string> = {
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

/** The texts of a row the backend names by id: its type and unit, «Haradan» and «Hara». */
type RowText = { typeName: string; unit: string; from: string; to: string };

/**
 * The joins of the journal (H5-15): the type by id (a transfer into the farm by its receiving type), farms from the
 * session, a party by the BR-55 name, else from the farm's parties (switched-off ones too; read only when a row lacks
 * the name), else «—». The places by kind as the prototype writes them (P:11587).
 */
function useRowTexts(farmId: string | null, rows: TaraMoveRow[]) {
  const own = useTaraTypesQuery(farmId);
  // A row of another farm's type (a party's receipt shown in every farm, P:11578-11579): the user's other farms name it.
  const isForeign = (row: TaraMoveRow) =>
    !!own.data && !own.data.some((type) => type.id === row.typeId || type.id === row.toTypeId);
  const others = useTaraTypesQuery(null, farmId !== null && rows.some(isForeign));
  const { farms } = useCurrentUser();
  const parties = useQuery({
    ...partyNamesQuery(farmId ?? ALL_FARMS_ID),
    enabled: rows.some((row) => row.partyId !== null && row.partyName === undefined),
  });
  const farm = (id: string | null) => farms.find((item) => item.id === id)?.name ?? '—';
  const party = (row: TaraMoveRow) =>
    row.partyName ?? parties.data?.find((item) => item.id === row.partyId)?.name ?? '—';
  const settled = (query: typeof own) => query.data !== undefined || query.isError;
  return {
    isReady: settled(own) && (farmId === null || !rows.some(isForeign) || settled(others)),
    of: (row: TaraMoveRow): RowText => {
      const type =
        own.data?.find((item) => item.id === row.typeId) ??
        own.data?.find((item) => item.id === row.toTypeId) ??
        others.data?.find((item) => item.id === row.typeId);
      const place = row.partyId === null ? farm(row.farmId) : party(row);
      const [from, to] =
        row.kind === 'PURCHASE'
          ? [row.partyId === null ? '—' : party(row), farm(row.farmId)]
          : row.kind === 'SHIP' || row.kind === 'SALE'
            ? [farm(row.farmId), party(row)]
            : row.kind === 'RETURN'
              ? [party(row), farm(row.toFarmId ?? row.farmId)]
              : row.kind === 'TRANSFER'
                ? [farm(row.farmId), farm(row.toFarmId)]
                : row.kind === 'LEFT'
                  ? [party(row), '—']
                  : // OPENING, LOSS, COUNT: the place it happened.
                    [place, '—'];
      return { typeName: type?.name ?? '—', unit: type?.unit ?? '', from, to };
    },
  };
}

/** «{total} ({+delta / delta})» for a count, else «{qty} {unit}» (P:11587). */
const qtyText = (row: TaraMoveRow, unit: string) => {
  const counted = countedOf(row);
  return journalKindOf(row) === 'sayim'
    ? // No counted figure reads «—» (P:11587, gate B11c G-13).
      `${counted === null ? '—' : taraRaw(counted)} (${signedRaw(row.quantityMilli)})`
    : taraQty(row.quantityMilli, unit);
};

/**
 * «Tara qəbzi — {docNo}» (P:6427-6447, Modals map §3): the pending detail by the move id (BR-55); its 404 shows the row
 * itself with «—» for the writer and the value (H5-14).
 */
function ReceiptDialog({
  row,
  textOf,
  onClose,
}: {
  row: TaraMoveRow;
  textOf: (row: TaraMoveRow) => RowText;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const receipt = useTaraReceiptQuery(row.id);
  const missing = isApiError(receipt.error) && receipt.error.status === 404;
  const data =
    receipt.data ?? (missing ? { ...row, value: null, moneyRecord: null, who: null } : undefined);
  const signed = (milli: number, unit: string) => `${signedRaw(milli)} ${unit}`;
  const text = data ? textOf(data) : null;
  const rows: [string, string][] =
    data && text
      ? [
          [t('materials.tara.receipt.doc'), data.docNo],
          [t('materials.tara.receipt.date'), formatDate(data.businessDate)],
          [
            t('materials.tara.receipt.kind'),
            data.ret
              ? t('materials.tara.receipt.return')
              : t(`materials.tara.kinds.${journalKindOf(data)}`),
          ],
          [t('materials.tara.receipt.type'), `${text.typeName} (${text.unit})`],
          ...(journalKindOf(data) === 'sayim'
            ? ([
                [
                  t('materials.tara.receipt.counted'),
                  countedOf(data) === null
                    ? `— ${text.unit}`
                    : taraQty(countedOf(data) ?? 0, text.unit),
                ],
                [t('materials.tara.receipt.difference'), signed(data.quantityMilli, text.unit)],
              ] as [string, string][])
            : ([[t('materials.tara.receipt.qty'), taraQty(data.quantityMilli, text.unit)]] as [
                string,
                string,
              ][])),
          [t('materials.tara.receipt.from'), text.from],
          [t('materials.tara.receipt.to'), text.to],
          ...(data.deposit
            ? ([[t('materials.tara.receipt.deposit'), formatMoney(data.deposit)]] as [
                string,
                string,
              ][])
            : []),
          ...(missing
            ? ([[t('materials.tara.receipt.value'), '—']] as [string, string][])
            : data.value
              ? ([[t('materials.tara.receipt.value'), formatMoney(data.value)]] as [
                  string,
                  string,
                ][])
              : []),
          ...(data.moneyRecord
            ? ([
                [
                  t('materials.tara.receipt.money'),
                  data.moneyRecord.docNo
                    ? t('materials.tara.receipt.moneyIncome', { docNo: data.moneyRecord.docNo })
                    : t('materials.tara.receipt.moneyNoneLeft'),
                ],
              ] as [string, string][])
            : []),
          ...(data.reason?.trim()
            ? ([[t('materials.tara.receipt.note'), data.reason]] as [string, string][])
            : []),
          [t('materials.tara.receipt.who'), data.who ?? '—'],
          [t('materials.tara.receipt.when'), formatDateTime(data.createdAt)],
        ]
      : [];
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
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
      title={t('materials.tara.receipt.title', { id: row.docNo })}
      footer={
        <Button variant="secondary" size="lg" onClick={onClose}>
          {t('materials.tara.close')}
        </Button>
      }
    >
      {receipt.isError && !missing ? (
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

/**
 * «Qəbz jurnalı» (P:3103-3158, map Tara §10): `GET /v1/tara-moves` in pages of 30, filters kept for the session, the
 * counter «{shown} / {every receipt}», the receipt detail. The search is sent as `q` (owner Q546 b, BR-55); a backend
 * that refuses it by name says so in place of the rows.
 */
export function TaraJournal({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const titleId = useId();
  const { filters, set } = useStockViewStore(
    useShallow((state) => ({ filters: state.journal, set: state.set })),
  );
  const setFilters = (patch: Partial<typeof filters>) =>
    // A filter change keeps the page size; «Filtri təmizlə» resets it (P:11758-11765, gate B11c G-4).
    set({ journal: { ...filters, ...patch } });
  const pages = useTaraMovesQuery(farmId, filters);
  const total = useTaraMovesTotalQuery();
  const types = useTaraTypesQuery(farmId);
  // The pages in order up to the first one still loading.
  const loaded: TaraMoveRow[] = [];
  for (const page of pages) {
    if (!page.data) break;
    loaded.push(...page.data.items);
  }
  const failed = pages.find((page) => page.isError);
  const refusedSearch =
    isApiError(failed?.error) && failed.error.code === 'VALIDATION' && failed.error.field === 'q';
  const texts = useRowTexts(farmId, loaded);
  const [opened, setOpened] = useState<TaraMoveRow | null>(null);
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
  const matched = pages[0]?.data?.meta.total;
  const data =
    matched !== undefined && texts.isReady
      ? { rows: loaded, matched, total: total.data }
      : undefined;
  // No receipt at all (P:11756): the total's zero, else (no total) an unfiltered empty page.
  const noneAtAll = data?.total === undefined ? !isFiltered : data.total === 0;

  return (
    <section
      aria-labelledby={titleId}
      className="mb-4 overflow-hidden rounded-card border border-border bg-surface"
    >
      <div className="flex flex-wrap items-center gap-[10px] border-b border-divider px-[18px] py-[13px]">
        <Receipt aria-hidden className="size-4 flex-none text-brand-600" />
        <div className="flex min-w-[190px] flex-[1_1_190px] items-center gap-1.5">
          <h2 id={titleId} className="text-input font-bold text-ink">
            {t('materials.tara.blocks.journal.title')}
          </h2>
          {/* LT (owner 2026-12-20): the journal rule and the tara intro (was above the blocks) sit in the «i». */}
          <InfoTip>
            {t('materials.tara.blocks.journal.subtitle')} {t('materials.tara.intro')}
          </InfoTip>
        </div>
        {data && (
          <span className="text-[11px] font-bold text-subtle tnum">
            {t('materials.tara.journal.counter', {
              shown: data.rows.length,
              total: data.total ?? '—',
            })}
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
          {JOURNAL_KINDS.map((kind) => (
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
            onClick={() =>
              setFilters({ q: '', kind: '', typeId: '', from: '', to: '', limit: JOURNAL_PAGE })
            }
            className="inline-flex items-center gap-[5px] rounded-lg border border-warning-border bg-warning-tint px-[11px] py-[7px] text-badge font-bold text-warning hover:brightness-[0.955]"
          >
            <X aria-hidden className="size-3" />
            {t('materials.tara.journal.clear')}
          </button>
        )}
      </div>
      {refusedSearch ? (
        // A backend without the text search (BR-55) refuses `q` by name: say so; the other filters still work.
        <p className="p-5 text-center text-compact text-warning">
          {t('materials.tara.journal.searchRefused')}
        </p>
      ) : failed ? (
        <div className="p-4">
          <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
        </div>
      ) : !data ? (
        <div className="p-4">
          <ListSkeleton rows={4} />
        </div>
      ) : (
        <>
          {data.rows.length === 0 && (
            <p className="p-5 text-center text-compact text-muted">
              {t(noneAtAll ? 'materials.tara.journal.none' : 'materials.tara.journal.noMatch')}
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
                {data.rows.map((row) => {
                  const text = texts.of(row);
                  const kind = journalKindOf(row);
                  return (
                    <tr
                      key={row.id}
                      title={t('materials.tara.balance.rowTitle')}
                      tabIndex={0}
                      onClick={(event) => {
                        opener.current = event.currentTarget;
                        setOpened(row);
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== 'Enter' && event.key !== ' ') return;
                        event.preventDefault();
                        opener.current = event.currentTarget;
                        setOpened(row);
                      }}
                      className="cursor-pointer border-t border-canvas hover:bg-canvas focus-visible:-outline-offset-2"
                    >
                      <td className="px-2 py-[10px] ps-[18px] text-badge font-bold whitespace-nowrap text-muted tnum">
                        {row.docNo}
                      </td>
                      <td className="px-2 py-[10px] text-badge text-subtle tnum">
                        {formatDate(row.businessDate)}
                      </td>
                      <td className="px-2 py-[10px]">
                        <span
                          className={cn(
                            // Inline on the baseline like the prototype's span (P:3143, gate B11c G-18).
                            'rounded-full border border-border bg-canvas px-[10px] py-[3px] text-caption leading-[normal] font-bold',
                            KIND_TONE[kind],
                          )}
                        >
                          {row.ret
                            ? t('materials.tara.journal.return')
                            : t(`materials.tara.kinds.${kind}`)}
                        </span>
                      </td>
                      <td className="truncate px-2 py-[10px] text-compact font-semibold text-ink">
                        {text.typeName}
                      </td>
                      <td className="px-2 py-[10px] text-end text-compact font-bold whitespace-nowrap text-ink tnum">
                        {qtyText(row, text.unit)}
                      </td>
                      <td className="truncate px-2 py-[10px] text-badge text-muted">
                        {`${text.from} → ${text.to}`}
                      </td>
                      <td className="px-2 py-[10px] text-end text-badge font-bold text-machinery tnum">
                        {row.deposit ? formatMoney(row.deposit) : '—'}
                      </td>
                      <td
                        className="truncate px-2 py-[10px] pe-[18px] text-[11px] text-subtle"
                        title={row.reason ?? ''}
                      >
                        {row.reason ?? ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {data.matched > data.rows.length && (
            <div className="border-t border-divider p-3 text-center">
              <Button
                variant="secondary"
                loading={pages.some((page) => page.isFetching)}
                onClick={() => setFilters({ limit: filters.limit + JOURNAL_PAGE })}
                // P:3155: 9px 18px, 12.5px / 700 (gate B11c G-7).
                className="px-[18px] py-[9px] text-compact font-bold text-brand-700"
              >
                {t('materials.tara.journal.more', { count: data.matched - data.rows.length })}
              </Button>
            </div>
          )}
        </>
      )}
      {opened && <ReceiptDialog row={opened} textOf={texts.of} onClose={() => setOpened(null)} />}
    </section>
  );
}
