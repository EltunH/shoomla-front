import type { Role } from '@/features/auth';

/**
 * The six roles in the owner's order (Q335 a, Q331 a): the prototype's base roles (Operator, Aqronom, Baxış, P:7858),
 * then the two app roles it lacks, Sahib last. The user form's role select reads it as is; the role matrix puts the
 * Sahib first, as the prototype's columns (P:10096).
 */
export const ROLE_ORDER: readonly Role[] = [
  'OPERATOR',
  'AGRONOMIST',
  'VIEWER',
  'ACCOUNTANT',
  'MANAGER',
  'OWNER',
];
