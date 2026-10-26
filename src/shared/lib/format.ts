// Display formatting only. All values arrive computed from the backend; nothing here does business math.
// Formatting always uses az-AZ conventions (AZN amounts for an Azerbaijani business), whatever the UI language.

const LOCALE = 'az-AZ';
const NBSP = ' ';
const MINUS = '−';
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

// The prototype groups thousands with a non-breaking space and uses a true minus sign (L8222-8228).
function toPrototypeStyle(format: Intl.NumberFormat, value: number): string {
  return format
    .formatToParts(value)
    .map((part) => {
      if (part.type === 'group') return NBSP;
      if (part.type === 'minusSign') return MINUS;
      return part.value;
    })
    .join('');
}

export function formatNumber(value: number): string {
  return toPrototypeStyle(Number.isInteger(value) ? integerFormat : decimalFormat, value);
}

/** Formats an integer qepik amount from the API as AZN, e.g. 1240050 -> "12 400,50 ₼". */
export function formatMoney(qepik: number): string {
  const hasFraction = qepik % QEPIK_PER_MANAT !== 0;
  const format = hasFraction ? decimalFormat : integerFormat;
  return `${toPrototypeStyle(format, qepik / QEPIK_PER_MANAT)}${NBSP}₼`;
}

/** Formats an ISO date (YYYY-MM-DD) or timestamp as DD.MM.YYYY. */
export function formatDate(iso: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  // A bare date is a business day, not an instant: parse it as local midnight so it never shifts a day.
  const date = dateOnly ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return dateFormat.format(date);
}
