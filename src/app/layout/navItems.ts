import {
  BellRing,
  ClipboardList,
  Database,
  History,
  LayoutDashboard,
  Leaf,
  Package,
  Sprout,
  Tractor,
  Trees,
  Wallet,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import type { ModuleId } from '@/shared/config/routes';

// Sidebar groups (owner 2026-12-20, LT1): the dashboard first without a head, then three heads. `MODULES` keeps its
// own order, which also orders the permission columns.
export const NAV_GROUPS: readonly {
  head: 'farm' | 'money' | 'system' | null;
  modules: readonly ModuleId[];
}[] = [
  { head: null, modules: ['dashboard'] },
  {
    head: 'farm',
    modules: ['orchards', 'plantings', 'fieldWork', 'agronomy', 'irrigation', 'machinery'],
  },
  { head: 'money', modules: ['finance', 'materials'] },
  { head: 'system', modules: ['registry', 'alerts', 'audit'] },
];

// Same lucide icons as the prototype nav (docs/design/PATTERNS.md "Nav items").
export const NAV_ICONS: Record<ModuleId, LucideIcon> = {
  dashboard: LayoutDashboard,
  orchards: Trees,
  plantings: Sprout,
  fieldWork: ClipboardList,
  materials: Package,
  finance: Wallet,
  agronomy: Leaf,
  irrigation: Waves,
  machinery: Tractor,
  registry: Database,
  alerts: BellRing,
  audit: History,
};
