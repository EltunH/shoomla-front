import { Truck, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { formatDate, formatMoney, formatWeight } from '@/shared/lib/format';
import { Select } from '@/shared/ui';
import { useShipmentsQuery } from '../api/useFinanceQueries';
import { percentText } from '../records';
import type { ExpensePreview } from '../types';

/** The prototype offers 40 open loads to add (P:15634). */
const ADD_LIMIT = 40;
const OPEN_LOADS = { status: 'OPEN', season: '', q: '' } as const;

type Share = ExpensePreview['shipments'][number];

/**
 * «Göndərməyə bağlı xərc — partiya mayasına düşür» (P:5890-5903, logic P:15626-15640): the linked loads as chips, more
 * open loads of the farm to add, and the weight split the backend answers in the preview (AN-112).
 */
export function ShipmentLinks({
  farmId,
  ids,
  shares,
  isClosed,
  error,
  onChange,
}: {
  farmId: string;
  ids: string[];
  /** The last preview's split, by load; undefined until one answered. */
  shares: Share[] | undefined;
  /** A linked load is closed, from the fresh preview the save waits for. */
  isClosed: boolean;
  error?: string | undefined;
  onChange: (ids: string[]) => void;
}) {
  const { t } = useTranslation();
  // The form orchard's term (owner Q128).
  const terms = termVars(useTerm(farmId));
  const open = useShipmentsQuery(farmId, OPEN_LOADS, ADD_LIMIT);
  const rows = open.data?.rows ?? [];
  const label = (load: {
    docNo: string;
    businessDate: string;
    partyName: string | null;
    quantityGram: number;
  }) =>
    [
      load.docNo,
      formatDate(load.businessDate),
      load.partyName ?? '—',
      // `qtyKgStr` (P:15814, P:15816): tons from 1 000 kq (owner OQ-15).
      formatWeight(load.quantityGram, { exactKg: true }),
    ].join(' · ');
  const freshLoadOf = (id: string) =>
    shares?.find((item) => item.id === id) ?? rows.find((item) => item.id === id);
  // A chip keeps the load it showed once: after a farm change the old farm's load is in neither read (P:15800).
  const [known, setKnown] = useState<Record<string, Share | (typeof rows)[number]>>({});
  const unseen = ids.flatMap((id) => {
    const load = known[id] ? undefined : freshLoadOf(id);
    return load ? [[id, load] as const] : [];
  });
  if (unseen.length > 0) setKnown({ ...known, ...Object.fromEntries(unseen) });
  const loadOf = (id: string) => freshLoadOf(id) ?? known[id];
  const chipText = (id: string) => {
    const share = shares?.find((item) => item.id === id);
    const load = loadOf(id);
    // «Gone» only once both reads answered without it; before that the chip waits.
    if (!load) return shares && !open.isPending ? t('finance.expenseForm.shipGone') : '…';
    return share?.isClosed
      ? `${label(load)} · ${t('finance.expenseForm.shipClosedTag')}`
      : label(load);
  };
  const isSplit = ids.length > 1 && shares?.length === ids.length;

  return (
    <div className="rounded-[11px] border border-brand-100 bg-brand-50 px-[13px] py-3">
      <div className="mb-2 flex items-center gap-[7px]">
        <Truck aria-hidden className="size-[14px] text-brand-700" />
        <span className="text-label font-bold text-brand-800">
          {t('finance.expenseForm.shipTitle')}
        </span>
      </div>
      <ul className="flex flex-col gap-1.5">
        {ids.map((id) => (
          <li
            key={id}
            className="flex items-center gap-2 rounded-[8px] border border-brand-100 bg-surface px-[10px] py-[7px]"
          >
            <span className="min-w-0 flex-1 text-label font-semibold text-brand-800 tnum">
              {chipText(id)}
            </span>
            <button
              type="button"
              onClick={() => onChange(ids.filter((item) => item !== id))}
              title={t('finance.expenseForm.shipRemove')}
              aria-label={t('finance.expenseForm.shipRemoveOf', { docNo: loadOf(id)?.docNo ?? id })}
              className="flex size-6 flex-none items-center justify-center rounded-[7px] border border-danger-border bg-surface text-danger hover:bg-danger-tint pointer-coarse:size-11"
            >
              <X aria-hidden className="size-3" />
            </button>
          </li>
        ))}
      </ul>
      <Select
        value=""
        onChange={(event) => {
          if (event.target.value) onChange([...ids, event.target.value]);
        }}
        aria-label={t('finance.expenseForm.shipAdd')}
        className="mt-2 min-h-0 rounded-control border-dashed border-brand-300 px-[10px] py-[9px] text-compact font-semibold text-brand-700"
      >
        <option value="">{t('finance.expenseForm.shipAdd')}</option>
        {rows
          .filter((row) => !ids.includes(row.id))
          .map((row) => (
            <option key={row.id} value={row.id}>
              {label(row)}
            </option>
          ))}
      </Select>
      {(isClosed || error) && (
        <p role="alert" className="mt-[7px] text-[11px] font-semibold text-danger">
          {error ?? t('finance.expenseForm.shipClosed')}
        </p>
      )}
      <p className="mt-[7px] text-caption leading-normal text-brand-800">
        {isSplit
          ? t('finance.expenseForm.shipSplit', {
              split: shares
                .map((share) =>
                  [
                    `${share.docNo} — ${percentText(share.sharePercent)}%`,
                    share.amount > 0 ? ` (${formatMoney(share.amount)})` : '',
                  ].join(''),
                )
                .join(' · '),
            })
          : t('finance.expenseForm.shipHint', terms)}
      </p>
    </div>
  );
}
