import { db } from './db';

/**
 * Next number of a finance series, one count per kind like the prototype's `finDocNo` (P:8213, P:15196-15197): the
 * finance records, then the wage and driver docs field work issued, so a manual record never repeats a wage number.
 */
export function nextFinanceDocNo(series: 'MS' | 'SR', alsoTaken: string | null = null) {
  const taken = [
    ...db.financeEvents.map((event) => event.docNo),
    ...(alsoTaken ? [alsoTaken] : []),
    ...db.workEntries.flatMap((entry) => [
      entry.wageDocNo,
      entry.driverPay?.financeDocNo ?? null,
      entry.voidedWage?.docNo ?? null,
    ]),
  ].filter((docNo): docNo is string => docNo?.startsWith(`${series}-`) ?? false);
  const last = Math.max(0, ...taken.map((docNo) => Number(docNo.slice(series.length + 1)) || 0));
  return `${series}-${String(last + 1).padStart(3, '0')}`;
}
