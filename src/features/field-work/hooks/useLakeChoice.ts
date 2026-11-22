import { useLakeOptionsQuery } from '../api/useFieldWorkQueries';

/** Select value of «Göl yoxdur (su çəni / kanal)»: sent as `lakeId: null` (P:14973). */
export const NO_LAKE = 'none';

/**
 * Lake options of the water fact (AN-69). A form keeps the lake it holds (a pick, or the stored lake of a correction,
 * even when no longer offered); only an empty value takes the default - the lake serving the parcel, else the first
 * lake, else none (P:14970). The default exists once the options are loaded (`isReady`). A join, no arithmetic.
 */
export function useLakeChoice(farmId: string, servingLakeId: string | null, enabled: boolean) {
  const query = useLakeOptionsQuery(farmId, enabled);
  const lakes = query.data ?? [];
  const fallback = lakes.find((lake) => lake.id === servingLakeId)?.id ?? lakes[0]?.id ?? NO_LAKE;
  return {
    query,
    lakes,
    isReady: query.data !== undefined,
    /** The options failed (no list to pick from): «Tamamla» goes without the water write (owner Q584 a). */
    isFailed: query.data === undefined && query.isError,
    resolve: (held: string) => held || fallback,
  };
}
