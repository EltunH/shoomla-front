import type { PlantingFormValues } from './types';

/** A new range line: no rows, no own sort / date / age (P:13314). */
export const EMPTY_RANGE: PlantingFormValues['ranges'][number] = {
  fromRow: '',
  toRow: '',
  treesPerRow: '',
  diff: false,
  varietyId: '',
  customVarietyName: '',
  plantDate: '',
  treeAge: '',
};

export const isWholeText = (value: string) => /^\d+$/.test(value.trim());
/** A typed row field that is not a whole number (owner OQ-33 b: refused at once, «1.5» is never read as 1). */
export const isBadWhole = (value: string) => value.trim() !== '' && !isWholeText(value);
/** A typed whole number past the backend's limit, said while typing. */
export const isOver = (value: string, max: number) => isWholeText(value) && Number(value) > max;
