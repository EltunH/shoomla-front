import { fromScaled, MILLI } from '@/features/field-work';

/** The prototype writes stock quantities raw, without grouping (`String(m.qty)`, P:11791, P:14659): «1500 ədəd». */
export const rawQuantity = (milli: number, unit: string) => `${fromScaled(milli, MILLI)} ${unit}`;
