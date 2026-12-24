import { Archive, Plus, ShoppingBag, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatKgExact } from '@/shared/lib/format';
import { Switch } from '@/shared/ui';
import { SEG, SEG_OFF, SEG_ON } from '../formInput';
import { kgText, type Lots, type LotLine, type LotState } from '../lotTake';

// The lot line controls as the prototype draws them (P:5811-5828).
const LINE_CONTROL =
  'rounded-[9px] border border-border bg-surface px-2.5 py-2 text-[12.5px] text-ink outline-none focus-visible:border-brand-400';
const NOTE = 'mt-[7px] text-[11px] leading-[1.5] font-semibold';

/**
 * The sale lot block «Lotdan götür» (R-43, map Finance Income Drawer Logic §3, P:5790-5838, P:15566-15625): the hint,
 * the PHI box the drawer passes in (it sits between them, P:5793), the own-or-lot choice, the switch, one line per lot
 * and the backend's checks of the lines (AN-111).
 */
export function IncomeLotBlock({
  lots,
  varietyName,
  saleGram,
  lineGram,
  state,
  onChange,
  children,
}: {
  lots: Lots;
  varietyName: string;
  /** The sale quantity in grams (0 = none yet). */
  saleGram: number;
  /** A line's kg as grams, 0 when unreadable. */
  lineGram: (qty: string) => number;
  state: LotState;
  onChange: (next: LotState) => void;
  /** The PHI box, between the hint and the choice / lot box (P:5793-5798). */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const purchase = lots.options.filter((option) => option.isPurchase);
  const optionOf = (lotId: string) => lots.options.find((option) => option.lotId === lotId);
  // A prefilled kq: min(what the sale still needs, the lot's rest); empty when nothing is left (P:15589-15597).
  const prefill = (lotId: string, rest: number) => {
    const gram = Math.min(rest, optionOf(lotId)?.remainingGram ?? 0);
    return gram > 0 ? kgText(gram) : '';
  };
  const restOfSale = (skip: number) =>
    saleGram -
    state.lines.reduce((sum, line, index) => (index === skip ? sum : sum + lineGram(line.qty)), 0);
  const firstLine = (lotId: string | undefined): LotLine[] =>
    lotId ? [{ lotId, qty: prefill(lotId, saleGram) }] : [];
  const setLine = (index: number, patch: Partial<LotLine>) =>
    onChange({
      ...state,
      lines: state.lines.map((line, at) => (at === index ? { ...line, ...patch } : line)),
    });
  // The backend answers the sent lines (those with a lot) in order.
  const sentIndex = (index: number) =>
    state.lines.slice(0, index + 1).filter((line) => line.lotId).length - 1;

  return (
    <>
      {lots.mode === 'OPTIONAL' && !state.isOn && (
        <div className="flex items-start gap-[9px] rounded-[10px] border border-warning-border bg-warning-tint px-[13px] py-[11px]">
          <Archive aria-hidden className="mt-px size-[15px] flex-none text-warning-accent" />
          <p className="text-label leading-[1.5] text-warning-strong">
            {t('finance.incomeForm.lots.hint', {
              count: lots.options.length,
              ids: lots.options.map((option) => option.docNo).join(', '),
            })}
          </p>
        </div>
      )}
      {children}
      {lots.mode === 'CHOICE' && (
        <div className="flex flex-col gap-2.5 rounded-[10px] border border-warning-border bg-warning-tint px-[14px] py-3">
          <p className="text-label leading-[1.5] text-warning-strong">
            {t('finance.incomeForm.lots.choice', {
              ids: purchase.map((option) => option.docNo).join(', '),
            })}
          </p>
          <div className="flex gap-2">
            {(['OWN', 'LOT'] as const).map((source) => (
              <button
                key={source}
                type="button"
                aria-pressed={state.source === source}
                onClick={() =>
                  onChange(
                    source === 'OWN'
                      ? { isOn: false, source, lines: [] }
                      : { isOn: true, source, lines: firstLine(purchase[0]?.lotId) },
                  )
                }
                className={cn(SEG, 'min-h-11', state.source === source ? SEG_ON : SEG_OFF)}
              >
                {t(
                  source === 'OWN'
                    ? 'finance.incomeForm.lots.sourceOwn'
                    : 'finance.incomeForm.lots.sourceLot',
                )}
              </button>
            ))}
          </div>
        </div>
      )}
      {(lots.mode !== 'CHOICE' || state.isOn) && (
        <div className="rounded-[10px] border border-border bg-[#fafbfc] px-[14px] py-3">
          {lots.mode === 'OPTIONAL' && (
            <label className="flex cursor-pointer items-start gap-2.5">
              <Switch
                size="sm"
                checked={state.isOn}
                label={t('finance.incomeForm.lots.switch')}
                // On: the kept lines, else one on the first lot; off keeps the lines (P:15589-15590).
                onCheckedChange={(isOn) =>
                  onChange({
                    ...state,
                    isOn,
                    lines:
                      isOn && state.lines.length === 0
                        ? firstLine(lots.options[0]?.lotId)
                        : state.lines,
                  })
                }
              />
              <span aria-hidden className="text-[12.5px] leading-[1.45] font-semibold text-ink-2">
                {t('finance.incomeForm.lots.switch')}
              </span>
            </label>
          )}
          {lots.mode === 'FORCED' && (
            <div className="flex items-start gap-2">
              <ShoppingBag aria-hidden className="mt-px size-[15px] flex-none text-variety" />
              <p className="text-[12.5px] leading-[1.5] font-semibold text-ink-2">
                {t('finance.incomeForm.lots.forced', { variety: varietyName })}
              </p>
            </div>
          )}
          {state.isOn &&
            state.lines.map((line, index) => {
              const n = index + 1;
              const option = optionOf(line.lotId);
              // A line without a lot that already has kq is over too (P:15599: no rest to take from).
              const isOver = line.lotId
                ? lots.lines[sentIndex(index)]?.isOver
                : lineGram(line.qty) > 0;
              return (
                <div key={index}>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <select
                      aria-label={t('finance.incomeForm.lots.lineLot', { n })}
                      value={line.lotId}
                      onChange={(event) => {
                        const lotId = event.target.value;
                        setLine(index, {
                          lotId,
                          qty:
                            lineGram(line.qty) > 0
                              ? line.qty
                              : lotId
                                ? prefill(lotId, restOfSale(index))
                                : line.qty,
                        });
                      }}
                      className={cn(LINE_CONTROL, 'min-w-0 flex-[1_1_200px]')}
                    >
                      <option value="">{t('finance.incomeForm.lots.pick')}</option>
                      {lots.options.map((item) => (
                        <option key={item.lotId} value={item.lotId}>
                          {t('finance.incomeForm.lots.option', {
                            docNo: item.docNo,
                            date: formatDate(item.businessDate),
                            place: item.place
                              ? t(
                                  item.place.kind === 'OWN'
                                    ? 'finance.incomeForm.lots.placeOwn'
                                    : 'finance.incomeForm.lots.placeExternal',
                                  { name: item.place.name },
                                )
                              : '—',
                            variety: varietyName,
                            left: formatKgExact(item.remainingGram),
                          })}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={t('finance.incomeForm.lots.lineQty', { n })}
                      placeholder={t('finance.incomeForm.lots.qtyPlaceholder')}
                      value={line.qty}
                      onChange={(event) => setLine(index, { qty: event.target.value })}
                      className={cn(LINE_CONTROL, 'w-[88px] flex-none tnum')}
                    />
                    <span className="w-[104px] flex-none text-badge font-bold text-ink-2 tnum">
                      {option
                        ? t('finance.incomeForm.lots.left', {
                            left: formatKgExact(option.remainingGram),
                          })
                        : ''}
                    </span>
                    <button
                      type="button"
                      aria-label={t('finance.incomeForm.lots.remove', { n })}
                      title={t('finance.incomeForm.lots.removeTitle')}
                      onClick={() =>
                        onChange({ ...state, lines: state.lines.filter((_, at) => at !== index) })
                      }
                      className="inline-flex flex-none rounded-lg border border-border bg-surface px-2 py-1.5 text-muted hover:bg-canvas"
                    >
                      <X aria-hidden className="size-3" />
                    </button>
                  </div>
                  {isOver && (
                    <p className="mt-1 text-[11px] font-semibold text-danger">
                      {t('finance.incomeForm.lots.lineOver')}
                    </p>
                  )}
                </div>
              );
            })}
          {state.isOn && (
            <>
              {lots.optionsMore && (
                <p className={cn(NOTE, 'text-warning')}>
                  {t('finance.incomeForm.lots.more', { count: lots.options.length })}
                </p>
              )}
              <button
                type="button"
                onClick={() =>
                  onChange({ ...state, lines: [...state.lines, { lotId: '', qty: '' }] })
                }
                className="mt-2.5 inline-flex items-center gap-[5px] rounded-lg border border-border bg-surface px-[11px] py-1.5 text-badge font-semibold text-ink-2 hover:bg-canvas"
              >
                <Plus aria-hidden className="size-3" />
                {t('finance.incomeForm.lots.add')}
              </button>
              {lots.isSumOver && (
                <p className={cn(NOTE, 'text-danger')}>
                  {t('finance.incomeForm.lots.sumOver', {
                    sum: formatKgExact(lots.sumGram),
                    qty: formatKgExact(saleGram),
                  })}
                </p>
              )}
              {lots.shortGram > 0 && (
                <p className={cn(NOTE, 'text-danger')}>
                  {t('finance.incomeForm.lots.short', {
                    sum: formatKgExact(lots.sumGram),
                    qty: formatKgExact(saleGram),
                  })}
                </p>
              )}
              {lots.restGram > 0 && lots.mode !== 'FORCED' && (
                <p className={cn(NOTE, 'text-info')}>
                  {t('finance.incomeForm.lots.split', {
                    sum: formatKgExact(lots.sumGram),
                    rest: formatKgExact(lots.restGram),
                  })}
                </p>
              )}
              <p className="mt-[7px] text-[10.5px] leading-[1.5] text-subtle">
                {t('finance.incomeForm.lots.help')}
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
}
