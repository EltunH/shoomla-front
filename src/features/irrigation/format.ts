import type { TFunction } from 'i18next';
import { fromScaled, headsOf, MILLI } from '@/features/field-work';
import { formatNumber } from '@/shared/lib/format';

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

export const CM_PER_M = 100;
type LakeDimensions = { widthCm: number; lengthCm: number; depthCm: number };

/** A lake's volume in whole m³ with spaces, as the card prints it (P:10319 `thou(vol)`, `thou` rounds, P:8847). */
export const volumeText = (volumeMilli: number) => formatNumber(Math.round(volumeMilli / MILLI));

/** «50 × 80 × 2,5» (metres; the prototype's dot is a defect, map §11.6). */
export const dimensionsText = ({ widthCm, lengthCm, depthCm }: LakeDimensions) =>
  [widthCm, lengthCm, depthCm].map((cm) => fromScaled(cm, CM_PER_M)).join(' × ');

/** Centimetres as the form shows them in metres («2,5»). */
export const metresText = (cm: number) => fromScaled(cm, CM_PER_M);

/**
 * A typed lake number as the prototype reads it (`_pnum`, P:10477): '' → null; text that does not start with a number,
 * or a negative one → 'bad' (the toast); else the value (comma or dot, thousands spaces dropped, 0 allowed).
 */
export function typedNumber(raw: string): number | null | 'bad' {
  const text = raw.trim();
  if (text === '') return null;
  const lead = /^[-+]?[\d.,]*\d/.exec(text.replace(/(\d)[\s  ]+(?=\d{3}(?!\d))/g, '$1'));
  return lead && !lead[0].startsWith('-') ? headsOf(text) : 'bad';
}

/** A typed number in a unit to the backend's integer scale; null when nothing at least 1 is left. */
export function scaledOf(value: number | null | 'bad', scale: number): number | null {
  if (typeof value !== 'number') return null;
  const scaled = Math.round(value * scale);
  return scaled >= 1 ? scaled : null;
}

/**
 * The typed hours to thousandths, read as the prototype reads them (`_pnum`, P:10394: «2,5», «2.5», «3 saat» → 3); null
 * when nothing above zero is left at the backend's scale.
 */
export function hoursMilliOf(value: string): number | null {
  const milli = Math.round(headsOf(value) * MILLI);
  return milli > 0 ? milli : null;
}
