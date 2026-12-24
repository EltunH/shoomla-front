import { fromScaled, MILLI } from '@/features/field-work';

/** The prototype writes stock quantities raw, without grouping (`String(m.qty)`, P:11791, P:14659): «1500 ədəd». */
export const rawQuantity = (milli: number, unit: string) => `${fromScaled(milli, MILLI)} ${unit}`;

/** Tara prints its figures raw with a dot (`String(n)`, `x.q + ' ' + unit`, P:11476-11587): «1.5», «1856». */
export const taraRaw = (milli: number) => String(milli / MILLI);
export const taraQty = (milli: number, unit: string) => `${taraRaw(milli)} ${unit}`;

/** A field record's place in the UI language (the backend sends both texts). */
export const placeText = (place: { location: string; locationEn: string }, language: string) =>
  language === 'en' ? place.locationEn : place.location;
