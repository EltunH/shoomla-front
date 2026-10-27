import { useQuery } from '@tanstack/react-query';
import { partiesApi, partyKeys } from './partiesApi';

const LANDOWNER_FILTER = { type: 'LANDOWNER', q: '' } as const;

/** Active landowners of a farm, for pickers in other modules (land tenure). First page of up to 100 rows. */
export function useLandownersQuery(farmId: string) {
  return useQuery({
    queryKey: [...partyKeys.list(farmId, LANDOWNER_FILTER), 'picker'],
    queryFn: ({ signal }) => partiesApi.list(farmId, LANDOWNER_FILTER, 1, signal, 100),
    select: (page) => page.items.filter((party) => party.active),
  });
}
