import { Archive, ShoppingBag, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatKg, formatKgExact } from '@/shared/lib/format';
import { Switch } from '@/shared/ui';
import { FORM_INPUT, SEG, SEG_OFF, SEG_ON } from '../formInput';
import { kgText, type Lots, type LotLine, type LotState, NO_LOTS } from '../lotTake';

/**
 * The sale lot block «Lotdan götür» (R-43, map Finance Income Drawer Logic §3, P:5790-5838, P:15566-15625): the hint, the
 * own-or-lot choice, the switch, one line per lot and the backend's checks of the lines (AN-111).
 */
export function IncomeLotBlock({
  lots,
  varietyName,
  saleGram,
  lineGram,
  state,
  onChange,
}: {
  lots: Lots;
  varietyName: string;
  /** The sale quantity in grams (0 = none yet). */
  saleGram: number;
  /** A line's kg as grams, 0 when unreadable. */
  lineGram: (qty: string) => number;
  state: LotState;
  onChange: (next: LotState) => void;
}) {
  const { t } = useTranslation();
  const purchase = lots.options.filter((option) => option.isPurchase);
  const optionOf = (lotId: string) => lots.options.find((option) => option.lotId === lotId);
  // A prefilled line: min(the sale, the lot's rest), empty without a sale quantity (P:15566-15625).
  const prefill = (lotId: string, rest: number) => {
    const rem = optionOf(lotId)?.remainingGram ?? 0;
    const gram = Math.min(rest, rem);
    return gram > 0 ? kgText(gram) : '';
  };
  const restOfSale = (skip: number) =>
    saleGram -
    state.lines.reduce((sum, line, index) => (index === skip ? sum : sum + lineGram(line.qty)), 0);
  const setLine = (index: number, patch: Partial<LotLine>) =>
    onChange({
      ...state,
      lines: state.lines.map((line, at) => (at === index ? { ...line, ...patch } : line)),
    });
  // The backend answers the sent lines (those with a lot) in order.
  const sentIndex = (index: number) =>
    state.lines.slice(0, index + 1).filter((line) => line.lotId).length - 1;

  return (
    <div className="flex flex-col gap-2.5">
      {lots.mode === 'FORCED' && (
        <div className="flex items-start gap-2 text-input font-semibold text-variety">
          <ShoppingBag aria-hidden className="mt-px size-4 flex-none" />
          <p>{t('finance.incomeForm.lots.forced', { variety: varietyName })}</p>
        </div>
      )}
      {lots.mode === 'CHOICE' && (
        <div className="flex flex-col gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-[13px] py-[11px]">
          <p className="text-label leading-[1.5] text-warning-strong">
            {t('finance.incomeForm.lots.choice', {
              ids: purchase.map((option) => option.docNo).join(', '),
            })}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {(['OWN', 'LOT'] as const).map((source) => (
              <button
                key={source}
                type="button"
                aria-pressed={state.source === source}
                onClick={() =>
                  onChange(
                    source === 'OWN'
                      ? { isOn: false, source, lines: [] }
                      : {
                          isOn: true,
                          source,
                          lines: [
                            {
                              lotId: purchase[0]?.lotId ?? '',
                              qty: purchase[0] ? prefill(purchase[0].lotId, saleGram) : '',
                            },
                          ],
                        },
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
      {lots.mode === 'OPTIONAL' && !state.isOn && (
        <div className="flex items-start gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-[13px] py-[11px]">
          <Archive aria-hidden className="mt-px size-4 flex-none text-warning-accent" />
          <p className="text-label leading-[1.5] text-warning-strong">
            {t('finance.incomeForm.lots.hint', {
              count: lots.options.length,
              ids: lots.options.map((option) => option.docNo).join(', '),
            })}
          </p>
        </div>
      )}
      {(lots.mode === 'OPTIONAL' || state.isOn) && (
        <div className="flex flex-col gap-2.5 rounded-[10px] border border-border bg-[#fafbfc] px-[14px] py-3">
          {lots.mode === 'OPTIONAL' && (
            <label className="flex items-center gap-2.5 text-label font-semibold text-ink-2">
              <Switch
                size="sm"
                checked={state.isOn}
                label={t('finance.incomeForm.lots.switch')}
                onCheckedChange={(isOn) =>
                  onChange(
                    isOn
                      ? {
                          ...state,
                          isOn,
                          lines: [{ lotId: lots.options[0]?.lotId ?? '', qty: '' }],
                        }
                      : NO_LOTS,
                  )
                }
              />
              <span aria-hidden>{t('finance.incomeForm.lots.switch')}</span>
            </label>
          )}
          {state.isOn &&
            state.lines.map((line, index) => {
              const n = index + 1;
              const option = optionOf(line.lotId);
              const isOver = line.lotId ? lots.lines[sentIndex(index)]?.isOver : false;
              return (
                <div key={index} className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={t('finance.incomeForm.lots.lineLot', { n })}
                      value={line.lotId}
                      onChange={(event) => {
                        const lotId = event.target.value;
                        setLine(index, {
                          lotId,
                          qty: line.qty || (lotId ? prefill(lotId, restOfSale(index)) : ''),
                        });
                      }}
                      className={cn(FORM_INPUT, 'min-w-0 flex-[1_1_220px] text-[12.5px]')}
                    >
                      <option value="">{t('finance.incomeForm.lots.pick')}</option>
                      {lots.options.map((item) => (
                        <option key={item.lotId} value={item.lotId}>
                          {t('finance.incomeForm.lots.option', {
                            docNo: item.docNo,
                            date: formatDate(item.businessDate),
                            place: t(
                              item.place.kind === 'OWN'
                                ? 'finance.incomeForm.lots.placeOwn'
                                : 'finance.incomeForm.lots.placeExternal',
                              { name: item.place.name },
                            ),
                            variety: varietyName,
                            left: formatKg(item.remainingGram),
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
                      className={cn(FORM_INPUT, 'w-[88px] text-end tnum')}
                    />
                    <span className="w-[104px] text-badge font-bold text-ink-3 tnum">
                      {t('finance.incomeForm.lots.left', {
                        left: option ? formatKg(option.remainingGram) : '—',
                      })}
                    </span>
                    <button
                      type="button"
                      aria-label={t('finance.incomeForm.lots.remove', { n })}
                      title={t('finance.incomeForm.lots.remove', { n })}
                      onClick={() =>
                        onChange({ ...state, lines: state.lines.filter((_, at) => at !== index) })
                      }
                      className="flex size-8 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-danger"
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  </div>
                  {isOver && (
                    <p className="text-[11px] font-semibold text-danger">
                      {t('finance.incomeForm.lots.lineOver')}
                    </p>
                  )}
                </div>
              );
            })}
          {state.isOn && (
            <>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...state, lines: [...state.lines, { lotId: '', qty: '' }] })
                }
                className="self-start rounded-md border border-border bg-surface px-2.5 py-1.5 text-label font-semibold text-ink-2 hover:bg-canvas"
              >
                {t('finance.incomeForm.lots.add')}
              </button>
              {lots.isSumOver && (
                <p className="text-[11px] font-semibold text-danger">
                  {t('finance.incomeForm.lots.sumOver', {
                    sum: formatKgExact(lots.sumGram),
                    qty: formatKgExact(saleGram),
                  })}
                </p>
              )}
              {lots.shortGram > 0 && (
                <p className="text-[11px] font-semibold text-danger">
                  {t('finance.incomeForm.lots.short', {
                    sum: formatKgExact(lots.sumGram),
                    qty: formatKgExact(saleGram),
                  })}
                </p>
              )}
              {lots.restGram > 0 && lots.mode !== 'FORCED' && (
                <p className="text-[11px] font-semibold text-info">
                  {t('finance.incomeForm.lots.split', {
                    sum: formatKgExact(lots.sumGram),
                    rest: formatKgExact(lots.restGram),
                  })}
                </p>
              )}
              <p className="text-[10.5px] leading-[1.5] text-subtle">
                {t('finance.incomeForm.lots.help')}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
