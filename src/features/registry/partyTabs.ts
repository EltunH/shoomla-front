import { PARTY_TABS } from '@/shared/config/routes';
import type { PartyType } from './types';

// The tab list lives in shared/config/routes; this fails to compile if it drifts from the party type enum.
PARTY_TABS satisfies readonly { type: PartyType }[];

export function partyTypeFromSegment(segment: string | undefined): PartyType | null {
  return PARTY_TABS.find((tab) => tab.segment === segment)?.type ?? null;
}
