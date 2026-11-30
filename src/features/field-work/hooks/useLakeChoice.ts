import { useQuery } from '@tanstack/react-query';
import { lakesQueryOptions } from '@/features/land';

/** Select value of «Göl yoxdur (su çəni / kanal)»: sent as `waterLakeId: null` (P:14973). */
export const NO_LAKE = 'none';

/**
 * Lake options of the water fact: the land read `GET /v1/lakes?farmId&active=true`, every page (B §3.4; the Operator
 * reads it). A form keeps the lake it holds (a pick, or the stored lake of a correction, even when no longer offered);
 * only an empty value takes the default - the lake serving the parcel, else the first lake, else none (P:14970). The
 * default exists once the options are loaded (`isReady`); until then the fact cannot be sent (owner Q587 a). A join, no
 * arithmetic.
 */
export function useLakeChoice(farmId: string, servingLakeId: string | null, enabled: boolean) {
  const query = useQuery({ ...lakesQueryOptions(farmId, true), enabled });
  const lakes = query.data ?? [];
  const fallback = lakes.find((lake) => lake.id === servingLakeId)?.id ?? lakes[0]?.id ?? NO_LAKE;
  return {
    query,
    lakes,
    isReady: query.data !== undefined,
    resolve: (held: string) => held || fallback,
  };
}

/**
 * A water fact's lake name by id: every lake of the orchard, archived ones too (`GET /v1/lakes?farmId`, no `active`;
 * B §3.3). Read only while a fact names a lake; an orchard the row does not name («Bütün bağlar» without BR-05) reads
 * nothing. Unknown: undefined (the line shows «—»).
 */
export function useLakeName(farmId: string, enabled: boolean) {
  const query = useQuery({ ...lakesQueryOptions(farmId), enabled: enabled && farmId !== '' });
  return (lakeId: string | null) =>
    lakeId === null ? undefined : query.data?.find((lake) => lake.id === lakeId)?.name;
}
