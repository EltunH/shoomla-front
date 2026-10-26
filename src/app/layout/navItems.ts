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
