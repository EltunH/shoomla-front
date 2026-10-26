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

const CELL_MAX = 45; // prototype truncates long text cells at 45 characters (P:9637)

export function truncate(value: string | null) {
  if (!value) return '—';
  return value.length > CELL_MAX ? `${value.slice(0, CELL_MAX)}…` : value;
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
