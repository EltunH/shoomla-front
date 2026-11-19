/** «Bütün bağlar» on the wire: the backend's own `farmId=all` (BE:src/common/models/farm-or-all-query.dto.ts), owner Q446 a. */
export const ALL_FARMS_ID = 'all';

/** The `farmId` query of a read: the chosen farm, or `all` for «Bütün bağlar» (null), never left out. */
export const farmScopeQuery = (farmId: string | null) => ({ farmId: farmId ?? ALL_FARMS_ID });
