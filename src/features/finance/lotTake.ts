import type { IncomePreview, PurchaseLot } from './types';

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

/**
 * The lot block from `GET /v1/finance/lots?farmId&varietyId&on` while the sale preview is down (J6-17, BG6 G-34): the
 * open purchase lots with the sort's rest as the backend sends it; a lot-only sort is FORCED, a grown one CHOICE
 * (P:15566-15575). No check of the lines: the backend's on save (D-j1).
 */
export function saleLotsOf(
  lots: PurchaseLot[] | undefined,
  varietyId: string | null,
  isLotOnly: boolean,
): Lots | null {
  if (!varietyId) return null;
  const options = (lots ?? [])
    .filter((lot) => lot.status !== 'CLOSED')
    .flatMap((lot) => {
      const line = lot.lines.find((item) => item.varietyId === varietyId);
      return line && line.remainingGram > 0
        ? [
            {
              lotId: lot.id,
              docNo: lot.docNo,
              businessDate: lot.businessDate,
              place: lot.location ?? null,
              isPurchase: true,
              remainingGram: line.remainingGram,
            },
          ]
        : [];
    });
  if (options.length === 0) return null;
  return {
    mode: isLotOnly ? 'FORCED' : 'CHOICE',
    options,
    lines: [],
    sumGram: 0,
    isSumOver: false,
    restGram: 0,
    shortGram: 0,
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
