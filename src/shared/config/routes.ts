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

// Registry «İşçilər» group (P:8613-8614, owner Q198 a: only built tabs): the named staff and the day-labour categories
// (S3 RS2a). The tabs run on the catalogue frame.
export const STAFF_TABS = [{ segment: 'staff' }, { segment: 'workers' }] as const;
export type StaffTabSegment = (typeof STAFF_TABS)[number]['segment'];
/** A Registry tab on the catalogue frame. */
export type RegistryListSegment = CatalogTabSegment | StaffTabSegment;

// Registry «Sistem» group (P:8613-8614, S3 RS3a): «Sistem girişi & Rollar», the Sahib's only (3.02-users.md:57, :119,
// owner Q322 a); «Tənzimləmələr» (S3 RS4a) for every role that sees the Registry (owner Q340 b; only the Sahib writes).
export const SYSTEM_TABS = [
  { segment: 'users', ownerOnly: true },
  { segment: 'config', ownerOnly: false },
] as const;
export type SystemTabSegment = (typeof SYSTEM_TABS)[number]['segment'];
/** The «Sistem» tabs a role gets: the users tab is the Sahib's only. */
export const systemTabsFor = (isOwner: boolean) =>
  SYSTEM_TABS.filter((tab) => isOwner || !tab.ownerOnly);

export const ROUTES = {
  login: '/login',
  forgotPassword: '/forgot-password',
  // Fixed by the backend mail (account-mail.service.ts:49), not an app choice: invite and reset links land here.
  setPassword: '/parol-teyin-et',
  registryTab: (tab: PartyTabSegment | RegistryListSegment | SystemTabSegment) =>
    `${MODULE_PATHS.registry}/${tab}`,
  parcel: (parcelId: string) => `${MODULE_PATHS.orchards}/${encodeURIComponent(parcelId)}`,
} as const;

export const PLATFORM_ROUTES = {
  login: '/platform/login',
  overview: '/platform',
  customers: '/platform/customers',
  customer: (orgId: string) => `/platform/customers/${encodeURIComponent(orgId)}`,
  licences: '/platform/licences',
  sessions: '/platform/sessions',
  audit: '/platform/audit',
} as const;
