/**
 * Query key roots that a feature other features read (the registry) refreshes without importing the reader: such an
 * import would be a cycle (the boundaries lint forbids registry → land). The reader builds its keys from its root here.
 */
export const queryRoots = {
  land: ['land'],
  plantings: ['plantings'],
  fieldWork: ['field-work'],
  finance: ['finance'],
  materials: ['materials'],
} as const;
