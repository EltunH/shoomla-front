import { Archive, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatMoney, formatWeight } from '@/shared/lib/format';
import type { TermVars } from '@/features/farm-scope';
import { Select } from '@/shared/ui';
import { lotLocationText, percentText } from '../records';
import type { ExpensePreview, StorageLotRow } from '../types';

type Share = ExpensePreview['lots'][number];

/**
 * «Lota bağlı xərc — lot mayasına düşür (satışsız)» (P:5905-5920, logic P:15641-15657): the linked lots as chips, more
 * open lots of the farm to add, and the weight split the backend answers in the preview (AN-111).
 */
export function LotLinks({
  ids,
  terms,
  open,
  openAnswered,
  shares,
  isBad,
  error,
  onChange,
}: {
  ids: string[];
  /** The form orchard's term variables (owner Q128): the lot hint names its split. */
  terms: TermVars;
  /** The farm's open lots, the ones a cost may still go on. */
  open: StorageLotRow[] | undefined;
  /** The open-lot read answered for this farm (an error counts): a lot in neither read is gone. */
  openAnswered: boolean;
  /** The last preview's split, by lot; undefined until one answered. */
  shares: Share[] | undefined;
  /** A linked lot is closed, gone or another farm's, from the fresh preview the save waits for. */
  isBad: boolean;
  error?: string | undefined;
  onChange: (ids: string[]) => void;
}) {
  const { t } = useTranslation();
  const rows = open ?? [];
  const label = (
    lot: Pick<Share, 'docNo' | 'businessDate' | 'product'> & { quantityGram: number | null },
  ) =>
    // `qtyKgStr` (P:15828): tons from 1 000 kq (owner OQ-15); a purchase lot of several sorts sends no total («—»).
    [
      lot.docNo,
      formatDate(lot.businessDate),
      lot.product,
      lot.quantityGram === null ? '—' : formatWeight(lot.quantityGram, { exactKg: true }),
    ].join(' · ');
  const freshLotOf = (id: string) =>
    shares?.find((item) => item.id === id) ?? rows.find((item) => item.id === id);
  // A chip keeps the lot it showed once: after a farm change the old farm's lot is in neither read, and the prototype
  // keeps its label (P:15800).
  const [known, setKnown] = useState<Record<string, Share | StorageLotRow>>({});
  const unseen = ids.flatMap((id) => {
    const lot = known[id] ? undefined : freshLotOf(id);
    return lot ? [[id, lot] as const] : [];
  });
  if (unseen.length > 0) setKnown({ ...known, ...Object.fromEntries(unseen) });
  const lotOf = (id: string) => freshLotOf(id) ?? known[id];
  const chipText = (id: string) => {
    const share = shares?.find((item) => item.id === id);
    const lot = lotOf(id);
    // «Gone» only once both reads answered without it; before that the chip waits.
    if (!lot) return shares && openAnswered ? t('finance.expenseForm.lotGone') : '…';
    return share?.isClosed
      ? `${label(lot)} · ${t('finance.expenseForm.lotClosedTag')}`
      : label(lot);
  };
  const isSplit = ids.length > 1 && shares?.length === ids.length;

  return (
    <div className="rounded-[11px] border border-info-border bg-info-tint px-[13px] py-3">
      <div className="mb-2 flex items-center gap-[7px]">
        <Archive aria-hidden className="size-[14px] text-info" />
        <span className="text-label font-bold text-info-strong">
          {t('finance.expenseForm.lotTitle')}
        </span>
      </div>
      <ul className="flex flex-col gap-1.5">
        {ids.map((id) => (
          <li
            key={id}
            className="flex items-center gap-2 rounded-[8px] border border-info-border bg-surface px-[10px] py-[7px]"
          >
            <span className="min-w-0 flex-1 text-label font-semibold text-info-strong tnum">
              {chipText(id)}
            </span>
            <button
              type="button"
              onClick={() => onChange(ids.filter((item) => item !== id))}
              title={t('finance.expenseForm.shipRemove')}
              aria-label={t('finance.expenseForm.shipRemoveOf', { docNo: lotOf(id)?.docNo ?? id })}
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
        aria-label={t('finance.expenseForm.lotAdd')}
        className="mt-2 min-h-0 rounded-control border-dashed border-info-edge px-[10px] py-[9px] text-compact font-semibold text-info"
      >
        <option value="">{t('finance.expenseForm.lotAdd')}</option>
        <LotOptions rows={rows} ids={ids} />
      </Select>
      {(isBad || error) && (
        <p role="alert" className="mt-[7px] text-[11px] font-semibold text-danger">
          {error ?? t('finance.expenseForm.lotClosed')}
        </p>
      )}
      <p className="mt-[7px] text-caption leading-normal text-info-strong">
        {isBad
          ? t('finance.expenseForm.lotBadHint')
          : isSplit
            ? t('finance.expenseForm.lotSplit', {
                split: shares
                  .map((share) =>
                    [
                      `${share.docNo} — ${share.sharePercent === null ? '—' : `${percentText(share.sharePercent)}%`}`,
                      share.amount ? ` (${formatMoney(share.amount)})` : '',
                    ].join(''),
                  )
                  .join(' · '),
              })
            : t('finance.expenseForm.lotHint', terms)}
      </p>
    </div>
  );
}

/** The prototype offers 40 open lots to add (P:15648). */
const ADD_LIMIT = 40;

/** Open lots not linked yet, «LT-n · tarix · məhsul · yer» (P:15648); the drawer's «Lota bağla» entry uses them too. */
export function LotOptions({ rows, ids }: { rows: StorageLotRow[]; ids: string[] }) {
  const { t } = useTranslation();
  return rows
    .filter((row) => !ids.includes(row.id))
    .slice(0, ADD_LIMIT)
    .map((row) => (
      <option key={row.id} value={row.id}>
        {[
          row.docNo,
          formatDate(row.businessDate),
          row.product,
          lotLocationText(t, row.location),
        ].join(' · ')}
      </option>
    ));
}
