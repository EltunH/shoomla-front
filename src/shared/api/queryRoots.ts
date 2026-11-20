/**
 * Query key roots that a feature other features read (the registry) refreshes without importing the reader: such an
 * import would be a cycle (the boundaries lint forbids registry → land). The reader builds its keys from its root here.
 */
export const queryRoots = {
  /** The signed-in user (`/me`) and its permissions: read again after any 403 (group RE5, owner Q492 a). */
  auth: ['auth'],
  land: ['land'],
  plantings: ['plantings'],
  fieldWork: ['field-work'],
  finance: ['finance'],
  materials: ['materials'],
} as const;
