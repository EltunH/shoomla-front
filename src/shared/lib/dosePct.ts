import type { TFunction } from 'i18next';

/** The backend's mark of a use beyond the whole solution, not a percent (BE dose.helper.ts:42 `IMPOSSIBLE_PCT`). */
const OVER_SOLUTION_PCT = 9999;

/** A dose's gap from the label: «+25%», or in words when more was used than the whole solution. */
export const dosePctText = (pct: number, t: TFunction) =>
  pct === OVER_SOLUTION_PCT ? t('common.doseOverSolution') : `${pct > 0 ? '+' : ''}${String(pct)}%`;
