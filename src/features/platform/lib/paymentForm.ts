// The record payment form's input helpers (LIC2a A-14 .. A-16). Copies of finance `isMoney`, field-work `toScaled` and
// plantings `todayIso`: a feature does not import another feature (lint boundaries); second copy, not yet extracted.

/** A typed manat amount: digits with up to two decimals, comma or point. */
const MONEY = /^\d+([.,]\d{1,2})?$/;

export const isMoney = (value: string) => MONEY.test(value.trim());

/** «250,5» -> 25050 qəpik (BR-170 `amount` is an integer of qəpik). */
export const toQepik = (value: string) => Math.round(Number(value.trim().replace(',', '.')) * 100);

/** Today as the local calendar day, YYYY-MM-DD. */
export function todayIso(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** The same day next month, clamped to that month's last day (31.01 -> 28.02 / 29.02); A-16 default. */
export function addMonthIso(iso: string): string {
  const [year = 0, month = 1, date = 1] = iso.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date, lastDay))).toISOString().slice(0, 10);
}
