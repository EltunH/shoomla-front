import type { Party, PartyFields, PartyFormValues, PartyType } from './types';

const nullIfEmpty = (value: string) => (value === '' ? null : value);

/** Form values -> API fields. Empty optional text is not stored (prototype `_tv`), so it is sent as null. */
export function toPartyFields(values: PartyFormValues, type: PartyType): PartyFields {
  return {
    name: values.name,
    // Legal form exists only for customers; category only for suppliers (REGISTRY_SPEC.md 2.7).
    legalForm: type === 'CUSTOMER' && values.legalForm !== '' ? values.legalForm : null,
    category: type === 'SUPPLIER' ? nullIfEmpty(values.category) : null,
    phone: nullIfEmpty(values.phone),
    address: nullIfEmpty(values.address),
    taxId: nullIfEmpty(values.taxId),
    note: nullIfEmpty(values.note),
  };
}

export function toFormValues(party: Party | null): PartyFormValues {
  return {
    name: party?.name ?? '',
    legalForm: party?.legalForm ?? '',
    category: party?.category ?? '',
    phone: party?.phone ?? '',
    address: party?.address ?? '',
    taxId: party?.taxId ?? '',
    note: party?.note ?? '',
  };
}

const CELL_MAX = 45; // prototype cuts long text cells at 45 characters, trimmed before «…» (P:9792)

export function truncate(value: string | null) {
  if (!value) return '—';
  return value.length > CELL_MAX ? `${value.slice(0, CELL_MAX).trim()}…` : value;
}

/** Phone card sub-line: every filled cell, each cut at 45; an empty or «—» value is no part (P:10067). */
export function cardLine(values: (string | null)[]) {
  return values
    .filter((value): value is string => Boolean(value) && value !== '—')
    .map((value) => truncate(value))
    .join(' · ');
}

/**
 * The Registry sort compare on the cell text (P:10055-10059): both numbers after removing whitespace, the first «₼» and «−»
 * → numeric, else `localeCompare(…, 'az')` (a decimal-comma amount and «— hərəkət yoxdur» sort as text).
 */
export function compareCells(a: string, b: string) {
  const asNumber = (text: string) => {
    const plain = text.replace(/\s/g, '').replace('₼', '').replace(/−/g, '-');
    return /^-?\d+(\.\d+)?$/.test(plain) ? Number(plain) : null;
  };
  const [x, y] = [asNumber(a), asNumber(b)];
  return x !== null && y !== null ? x - y : a.localeCompare(b, 'az');
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
