import type { IncomePreview } from './types';

export type LotLine = { lotId: string; qty: string };
export type LotState = { isOn: boolean; source: 'OWN' | 'LOT' | null; lines: LotLine[] };
export const NO_LOTS: LotState = { isOn: false, source: null, lines: [] };
export type Lots = NonNullable<IncomePreview['lots']>;

const GRAM_PER_KG = 1000;
/** A kg figure as the field shows it (no grouping, comma-free). */
export const kgText = (gram: number) => String(gram / GRAM_PER_KG);

/**
 * A sort only in purchase lots starts with one line on the first purchase lot, kg = min(the sale, its rest), until the
 * user edits the lines (P:15566-15625, live QA-Aport).
 */
export function lotStateFor(lots: Lots | null | undefined, state: LotState, saleGram: number) {
  const first = lots?.options.find((option) => option.isPurchase);
  // Also after the last line is removed: the prototype puts the first purchase lot back (P:15574, P:15579).
  if (lots?.mode !== 'FORCED' || (state.isOn && state.lines.length > 0) || !first) return state;
  const gram = Math.min(saleGram, first.remainingGram);
  return {
    isOn: true,
    source: null,
    lines: [{ lotId: first.lotId, qty: gram > 0 ? kgText(gram) : '' }],
  };
}

/** R-43 on the form (P:15566-15625): lines, each a lot once with kg > 0; the backend's checks clear; the choice made. */
export function isLotOk(lots: Lots | null, state: LotState, lineGram: (qty: string) => number) {
  if (!lots) return true;
  if (lots.mode === 'CHOICE' && state.source === null) return false;
  if (!state.isOn) return lots.mode !== 'FORCED';
  const ids = state.lines.map((line) => line.lotId);
  return (
    state.lines.length > 0 &&
    ids.every(Boolean) &&
    new Set(ids).size === ids.length &&
    state.lines.every((line) => lineGram(line.qty) > 0) &&
    lots.lines.length === state.lines.length &&
    !lots.lines.some((line) => line.isOver) &&
    !lots.isSumOver &&
    lots.shortGram === 0
  );
}
