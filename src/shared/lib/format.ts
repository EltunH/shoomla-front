// Display formatting only. All values arrive computed from the backend; nothing here does business math.
// Formatting always uses az-AZ conventions (AZN amounts for an Azerbaijani business), whatever the UI language.

const LOCALE = 'az-AZ';
const NBSP = ' ';
const MINUS = '−';
const DECIMAL_COMMA = ',';
const QEPIK_PER_MANAT = 100;

const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

// The prototype groups thousands with a non-breaking space, uses a decimal comma and a true minus sign
// (L8222-8228). Separators are set here, not taken from Intl: browsers without full az-AZ locale data
// (seen in Playwright's Chromium) fall back to "1,234.5".
function toPrototypeStyle(format: Intl.NumberFormat, value: number): string {
  return format
    .formatToParts(value)
    .map((part) => {
      if (part.type === 'group') return NBSP;
      if (part.type === 'decimal') return DECIMAL_COMMA;
      if (part.type === 'minusSign') return MINUS;
      return part.value;
    })
    .join('');
}

export function formatNumber(value: number): string {
  return toPrototypeStyle(Number.isInteger(value) ? integerFormat : decimalFormat, value);
}

/** Formats an integer qepik amount from the API as AZN, e.g. 1240050 -> "12 400,50 ₼". */
/** A quantity in unit × 1000 with its unit, e.g. 5000 + «cərgə» -> «5 cərgə». */
export function formatQuantity(milli: number, unit: string | null): string {
  const value = formatNumber(milli / 1000);
  return unit ? `${value} ${unit}` : value;
}

export function formatMoney(qepik: number): string {
  const hasFraction = qepik % QEPIK_PER_MANAT !== 0;
  const format = hasFraction ? decimalFormat : integerFormat;
  return `${toPrototypeStyle(format, qepik / QEPIK_PER_MANAT)}${NBSP}₼`;
}

const GRAM_PER_KG = 1000;
const RATE_E4 = 10_000;
const fourDecimalFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

/**
 * Integer grams from the API as whole kilograms, e.g. 1499600 -> "1 500 kq" (prototype `Math.round(kg)`); without
 * the unit for «(+120 cavan)».
 */
export function formatKg(gram: number, { unit = true }: { unit?: boolean } = {}): string {
  const kg = toPrototypeStyle(integerFormat, Math.round(gram / GRAM_PER_KG));
  return unit ? `${kg}${NBSP}kq` : kg;
}

const upToThreeDecimalsFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 3 });
/** Grams as kilograms with the typed decimals kept, e.g. 2500 -> «2,5 kq» (the sale lot lines take any kg, R-43). */
export function formatKgExact(gram: number): string {
  return `${toPrototypeStyle(upToThreeDecimalsFormat, gram / GRAM_PER_KG)}${NBSP}kq`;
}

/** Kilograms with up to one decimal, never tons, e.g. 8035000 -> «8 035 kq», 1260 -> «1,3 kq» (`round1`, P:8807). */
export function formatKgOneDecimal(gram: number): string {
  return `${toPrototypeStyle(upToOneDecimalFormat, gram / GRAM_PER_KG)}${NBSP}kq`;
}

/** Integer grams from the API as tons with up to two decimals, e.g. 3500000 -> "3,5 t" (prototype `qty`, P:10040). */
export function formatTons(gram: number): string {
  return `${toPrototypeStyle(upToTwoDecimalsFormat, gram / 1_000_000)}${NBSP}t`;
}

/**
 * Weight as farmers read it (owner OQ-15): tons from 1 000 kq («13,1 t», «1 250 t»), kilograms below. `exactKg` keeps
 * up to two kq decimals below 1 000 kq («2,5 kq»): the lot and load cells, which take any kg (`qtyKgStr`, P:8212).
 */
export function formatWeight(
  gram: number,
  { exactKg = false }: { exactKg?: boolean } = {},
): string {
  if (gram >= 1000 * GRAM_PER_KG) return formatTons(gram);
  return exactKg
    ? `${toPrototypeStyle(upToTwoDecimalsFormat, gram / GRAM_PER_KG)}${NBSP}kq`
    : formatKg(gram);
}

/** A value × 10 from the API with one decimal, e.g. 81 -> «8,1» (t/ha). */
export function formatOneDecimal(valueE1: number): string {
  return toPrototypeStyle(oneDecimalFormat, valueE1 / 10);
}

/** Qepik as whole manat, e.g. 114338 -> «1 143 ₼» (the «Sezonlar» panel, prototype `fmt(Math.round(x))`). */
export function formatManat(qepik: number): string {
  return `${toPrototypeStyle(integerFormat, Math.round(qepik / QEPIK_PER_MANAT))}${NBSP}₼`;
}

/** Unit cost ₼/kq × 10⁴ from the API (`costPerKgE4`), e.g. 1611 -> "0,1611 ₼/kq" (4 decimals, 3.08:79). */
export function formatPerKg(valueE4: number, { unit = true }: { unit?: boolean } = {}): string {
  const rate = toPrototypeStyle(fourDecimalFormat, valueE4 / RATE_E4);
  return unit ? `${rate}${NBSP}₼/kq` : rate;
}

/** Formats an ISO date (YYYY-MM-DD) or timestamp as DD.MM.YYYY. */
export function formatDate(iso: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  // A bare date is a business day, not an instant: parse it as local midnight so it never shifts a day.
  const date = dateOnly ? new Date(`${iso}T00:00:00`) : new Date(iso);
  // Assembled from parts for the same reason as the number separators: no locale fallback may reorder it.
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    dateFormat.formatToParts(date).find((item) => item.type === type)?.value ?? '';
  return `${part('day')}.${part('month')}.${part('year')}`;
}

const timeFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Formats an ISO timestamp as local «DD.MM.YYYY HH:MM». */
export function formatDateTime(iso: string): string {
  const parts = timeFormat.formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${formatDate(iso)} ${part('hour')}:${part('minute')}`;
}

// Month names spelled out, not taken from Intl, for the same locale-fallback reason (prototype dateAz, P:7865).
const MONTHS_AZ = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'İyun',
  'İyul',
  'Avqust',
  'Sentyabr',
  'Oktyabr',
  'Noyabr',
  'Dekabr',
];

/** Formats an ISO date (YYYY-MM-DD) as «15 Mart 2026». */
export function formatDateLong(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return `${String(day)} ${MONTHS_AZ[(month ?? 1) - 1] ?? ''} ${String(year)}`;
}

const M2_PER_HECTARE = 10_000;
const CM_PER_METRE = 100;
const oneDecimalFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const upToTwoDecimalsFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const upToOneDecimalFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/**
 * Area from the API (integer m²) as hectares, e.g. 38808 -> "3,9"; with `digits: 2` -> "3,88" (plantings list,
 * P:16463).
 */
export function formatHectares(areaM2: number, { digits = 1 }: { digits?: 1 | 2 } = {}): string {
  return toPrototypeStyle(digits === 2 ? decimalFormat : oneDecimalFormat, areaM2 / M2_PER_HECTARE);
}

/** A number with its own decimals up to `digits`, no trailing zeros, e.g. 120.5 -> «120,5», 4 -> «4», 1200 -> «1 200». */
export function formatUpTo(value: number, digits: 1 | 2 | 3): string {
  const formats = { 1: upToOneDecimalFormat, 2: upToTwoDecimalsFormat, 3: upToThreeDecimalsFormat };
  return toPrototypeStyle(formats[digits], value);
}

/** Length from the API (integer cm) as metres, e.g. 21000 -> "210", 220 -> "2,2". */
export function formatMetres(lengthCm: number): string {
  return toPrototypeStyle(upToTwoDecimalsFormat, lengthCm / CM_PER_METRE);
}

// Azerbaijani ordinal suffix follows the vowel of the number word (prototype `ordAz`, L7742).
const ROUND_TENS_SUFFIX: Record<number, string> = {
  10: 'cu',
  20: 'ci',
  30: 'cu',
  40: 'cı',
  50: 'ci',
  60: 'cı',
  70: 'ci',
  80: 'cı',
  90: 'cı',
};

function azOrdinalSuffix(n: number): string {
  const unit = n % 10;
  if (unit === 0) return ROUND_TENS_SUFFIX[n % 100] ?? (n % 100 === 0 ? 'cü' : 'cu');
  if (unit === 3 || unit === 4) return 'cü';
  if (unit === 6) return 'cı';
  if (unit === 9) return 'cu';
  return 'ci';
}

/** "4-cü", "6-cı", "10-cu": Azerbaijani ordinal numerals for labels like «4-cü kvartal». */
export function formatOrdinalAz(n: number): string {
  return `${n}-${azOrdinalSuffix(n)}`;
}
