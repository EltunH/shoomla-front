import type { TFunction } from 'i18next';
import { fromScaled, headsOf, MILLI } from '@/features/field-work';

// Display only: every count and sum arrives from the backend (thousandths of an hour, K-04).

/** A fact's hours as the prototype prints them: no rounding, a comma (P:10384 `String(h).replace('.', ',')`). */
export const hoursText = (hoursMilli: number) => fromScaled(hoursMilli, MILLI);

/** A sum's hours: one decimal, a comma, no grouping (P:10438 `String(Math.round(h*10)/10).replace('.', ',')`). */
export const sumHoursText = (hoursMilli: number) =>
  String(Math.round(hoursMilli / 100) / 10).replace('.', ',');

/** A schedule's rule «hər gün» / «{N} gündən bir» · «{h} saat» (P:10336 `_irRule`). */
export const planRuleText = (
  t: TFunction,
  { everyDays, hoursMilli }: { everyDays: number; hoursMilli: number },
) =>
  t('irrigation.plans.rule', {
    every:
      everyDays === 1
        ? t('irrigation.plans.everyDay')
        : t('irrigation.plans.everyDays', { days: everyDays }),
    hours: hoursText(hoursMilli),
  });

/**
 * The typed hours to thousandths, read as the prototype reads them (`_pnum`, P:10394: «2,5», «2.5», «3 saat» → 3); null
 * when nothing above zero is left at the backend's scale.
 */
export function hoursMilliOf(value: string): number | null {
  const milli = Math.round(headsOf(value) * MILLI);
  return milli > 0 ? milli : null;
}
