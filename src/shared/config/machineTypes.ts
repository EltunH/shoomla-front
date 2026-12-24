/**
 * The backend's system machine types (openapi `MachineTypeResponseDTO.systemKey`; BE registry-seed.constant.ts:176-190).
 * Here, not in a feature: the schemas of machinery and field work and the registry's labels all read it, and an import
 * between those barrels is a cycle.
 */
export const MACHINE_TYPE_KEYS = [
  'TRACTOR',
  'COMBINE',
  'TRUCK',
  'WATER_PUMP',
  'OTHER_SELF_PROPELLED',
  'PLOUGH',
  'DISC_HARROW',
  'CULTIVATOR',
  'SPRAYER',
  'SEEDER',
  'ROTARY_TILLER',
  'TRAILER',
  'OTHER_IMPLEMENT',
] as const;
