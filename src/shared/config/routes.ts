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

// Registry "Tərəflər" (parties) sections in prototype order: URL segment <-> backend party type. Kept here, not in
// the registry feature, so the shell nav can list them without loading the registry code.
export const PARTY_TABS = [
  { segment: 'customers', type: 'CUSTOMER' },
  { segment: 'suppliers', type: 'SUPPLIER' },
  { segment: 'landowners', type: 'LANDOWNER' },
] as const;
export type PartyTabSegment = (typeof PARTY_TABS)[number]['segment'];

// Registry «Kataloq» sections that are built (owner Q198 a, planned: only built tabs are listed). The other catalogue
// tabs join in the sidebar order Məhsullar, Sortlar, Əməliyyatlar, Materiallar, Vahidlər, İtki səbəbləri, Maliyyə
// kateqoriyaları (P:8614) as their slices land (RC2 .. RC7).
export const CATALOG_TABS = [
  { segment: 'products' },
  { segment: 'varieties' },
  { segment: 'tasks' },
  { segment: 'materials' },
  { segment: 'units' },
  { segment: 'losses' },
  { segment: 'categories' },
] as const;
export type CatalogTabSegment = (typeof CATALOG_TABS)[number]['segment'];

export const ROUTES = {
  login: '/login',
  forgotPassword: '/forgot-password',
  registryTab: (tab: PartyTabSegment | CatalogTabSegment) => `${MODULE_PATHS.registry}/${tab}`,
  parcel: (parcelId: string) => `${MODULE_PATHS.orchards}/${encodeURIComponent(parcelId)}`,
} as const;
