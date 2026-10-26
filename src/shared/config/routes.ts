// Every route path lives here; components never spell a path string themselves.

export const MODULES = [
  'dashboard',
  'orchards',
  'plantings',
  'fieldWork',
  'materials',
  'finance',
  'agronomy',
  'irrigation',
  'machinery',
  'registry',
  'alerts',
  'audit',
] as const;

export type ModuleId = (typeof MODULES)[number];

export const MODULE_PATHS: Record<ModuleId, string> = {
  dashboard: '/',
  orchards: '/orchards',
  plantings: '/plantings',
  fieldWork: '/field-work',
  materials: '/materials',
  finance: '/finance',
  agronomy: '/agronomy',
  irrigation: '/irrigation',
  machinery: '/machinery',
  registry: '/registry',
  alerts: '/alerts',
  audit: '/audit',
};

export const PARTY_TAB_SEGMENTS = ['customers', 'suppliers', 'landowners'] as const;
export type PartyTabSegment = (typeof PARTY_TAB_SEGMENTS)[number];

export const ROUTES = {
  login: '/login',
  forgotPassword: '/forgot-password',
  registryTab: (tab: PartyTabSegment) => `${MODULE_PATHS.registry}/${tab}`,
} as const;
