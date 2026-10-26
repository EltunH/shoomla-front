import type { PartyTabSegment } from '@/shared/config/routes';
import type { PartyType } from './types';

/** Registry "Tərəflər" (parties) sections in prototype order; URL segment <-> party type. */
export const PARTY_TABS: readonly { segment: PartyTabSegment; type: PartyType }[] = [
  { segment: 'customers', type: 'CUSTOMER' },
  { segment: 'suppliers', type: 'SUPPLIER' },
  { segment: 'landowners', type: 'LANDOWNER' },
];

export function partyTypeFromSegment(segment: string | undefined): PartyType | null {
  return PARTY_TABS.find((tab) => tab.segment === segment)?.type ?? null;
}
