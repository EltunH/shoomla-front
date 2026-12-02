import type { TFunction } from 'i18next';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { kassaSummary, type KassaFarm } from './kassaText';
import type { StaffRow } from './types';

// The «İşçilər» cell texts (P:9776, P:10048): formatting of the backend's fields only, the app money format (owner
// Q308 a). The search, the sort and the phone card read the same texts.

/**
 * «Vəzifə»: «Sürücü» for a driver, else the position or «—»; the gender; the orchard («Fəhlə · Kişi · Quba Bağı»), its
 * name joined from the session farms (the row carries `farmId` only, BW8c3).
 */
export const staffPositionText = (row: StaffRow, t: TFunction, farmName: string) =>
  [
    row.isDriver ? t('registry.catalog.staff.driver') : row.position || '—',
    t(`registry.catalog.staff.gender.${row.gender}`),
    farmName,
  ].join(' · ');

/** «Ödəniş»: «8 ₼/motor-saat», «40 ₼/gün», «800 ₼/ay»; «—» when not set or hidden from the role. */
export function staffPayText(row: StaffRow, t: TFunction) {
  const amount =
    row.payMode === 'HOURLY' ? row.hourRate : row.payMode === 'DAILY' ? row.dayRate : row.salary;
  return amount
    ? t(`registry.catalog.staff.pay.${row.payMode}`, { amount: formatMoney(amount) })
    : '—';
}

/**
 * «Balans» of a person or a day-labour category: the backend's sign, positive = the orchard owes (openapi:42908, BR-78;
 * FF-b-5), printed as the prototype prints the ledger, «−800 ₼ — veriləcək» (P:9862); an advance as a plus.
 */
export const balanceText = (balance: number, t: TFunction) =>
  balance > 0
    ? t('registry.catalog.staff.detail.balanceOwed', { amount: formatMoney(-balance) })
    : formatMoney(0 - balance);

/** «Ödəniş qrafiki»: hourly / daily from the work entry, else the pay days or «—». */
export const staffScheduleText = (row: StaffRow, t: TFunction) =>
  row.payMode === 'MONTHLY'
    ? row.payday || '—'
    : t(`registry.catalog.staff.schedule.${row.payMode}`);

/** «İşdən çıxıb · 17.10.2026»: a switched-off person carries the leave day (3.10-registry.md:158, owner Q306 b). */
export const staffLeftText = (row: StaffRow, t: TFunction) =>
  !row.active && row.leftOn
    ? t('registry.catalog.staff.left', { date: formatDate(row.leftOn) })
    : null;

/** A staff person's one orchard kassa (P:9595: «staff → their farm»), the flags of AN-91 / AN-116. */
export const staffKassaFarms = (row: StaffRow, farmName: string): KassaFarm[] => [
  {
    farmId: row.farmId,
    farmName,
    canPayOut: row.canPayOut,
    canReceive: row.canReceive,
  },
];

/**
 * «Kassa icazəsi» summary (P:9596-9602): who may pay out of / take money into the orchard kassa (AN-91, AN-116); one
 * orchard, so the summary names none.
 */
export const staffKassaText = (row: StaffRow, t: TFunction) =>
  kassaSummary({ farms: staffKassaFarms(row, '') }, t);
