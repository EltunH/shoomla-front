import {
  AlarmClock,
  Archive,
  CalendarClock,
  CalendarX,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Droplets,
  Fuel,
  HandCoins,
  Hourglass,
  Lock,
  Package,
  PackageOpen,
  Scale,
  ShieldAlert,
  Sprout,
  Tractor,
  TrendingDown,
  TriangleAlert,
  Truck,
  UserX,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { LoadingLabel } from '@/shared/ui';
import { DASH, NAMES_FARM, useAlertWords } from '../alertText';
import type { Alert } from '../schemas';

/** The icon of each kind (map `Alerts Logic.md` §3.1 «icon»; `fuel_recount_due` and `phi_sold` have no prototype row). */
const ICONS: Record<string, LucideIcon> = {
  period_lock_changed: Lock,
  salary_pending: Wallet,
  salary_start_missing: CalendarX,
  payday_missing: CalendarX,
  wage_payday_today: HandCoins,
  debt_overdue_out: AlarmClock,
  debt_due_today_out: AlarmClock,
  debt_overdue_in: Hourglass,
  debt_due_today_in: Hourglass,
  maya_incomplete: TriangleAlert,
  attendance_unassigned_today: UserX,
  attendance_pending: ClipboardCheck,
  sales_exceed_harvest: Scale,
  norma_below: TrendingDown,
  dose_deviation: Droplets,
  plan_overdue: Clock,
  phi_window: ShieldAlert,
  phi_sold: ShieldAlert,
  irrigation_due_today: Droplets,
  irrigation_overdue: Droplets,
  irrigation_plan_ended_by_other: Droplets,
  rei_hand_window: ShieldAlert,
  rei_machine_window: ShieldAlert,
  wash_window: Droplets,
  machine_service_due: Wrench,
  stock_below_min: PackageOpen,
  shipment_open_long: Truck,
  lot_open_long: Archive,
  lot_maya_incomplete: TriangleAlert,
  lot_ready_to_close: CircleCheck,
  fuel_tank_low: Fuel,
  fuel_count_shortage_streak: Fuel,
  fuel_count_variance: Fuel,
  fuel_norm_exceeded: Fuel,
  fuel_recount_due: Fuel,
  machine_inspection_due: Tractor,
  tara_out_long: Package,
  lease_expired: CalendarClock,
  lease_expiring: CalendarClock,
  rows_unplanted: Sprout,
};

type AlertRowProps = {
  row: Alert;
  /** The row's farm, named on the row under «Bütün bağlar» (owner OQ-2 c, S-12). */
  farmName: string;
  /** «Bütün bağlar»: the row names its farm. */
  showFarm: boolean;
  isSeenView: boolean;
  /** The caller's role opens the row's page; else the row is text. */
  canOpen: boolean;
  onOpen: (row: Alert) => void;
  onSeen: (row: Alert) => Promise<unknown>;
};

/**
 * One signal (P:2345-2355, P:14777-14782): icon box, title and sub, the category chip, «Görüldü» / «Geri qaytar»
 * (stops the row click, P:14778) and the chevron; a seen row is dimmed. The row is one button stretched over it.
 */
export function AlertRow({
  row,
  farmName,
  showFarm,
  isSeenView,
  canOpen,
  onOpen,
  onSeen,
}: AlertRowProps) {
  const { t } = useTranslation();
  const words = useAlertWords(row, farmName, showFarm);
  const seen = useInFlight();
  const Icon = ICONS[row.code] ?? TriangleAlert;
  const isRed = row.severity === 'RED';
  const sub =
    showFarm && !NAMES_FARM.has(row.code)
      ? t('alerts.farmSub', { farm: farmName, sub: words.sub || DASH })
      : words.sub;
  const text = (
    <>
      <span className="block text-control font-semibold text-ink">{words.title}</span>
      {sub && <span className="mt-0.5 block text-label leading-[1.45] text-muted">{sub}</span>}
    </>
  );

  return (
    <li
      className={cn(
        'relative flex min-h-12 items-center gap-[13px] border-t border-divider px-4 py-[13px]',
        canOpen && 'hover:bg-canvas',
        isSeenView && 'opacity-55',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex size-[34px] shrink-0 items-center justify-center rounded-control',
          isRed ? 'bg-danger-tint text-danger' : 'bg-warning-tint text-warning',
        )}
      >
        <Icon className="size-[17px]" />
      </span>
      {canOpen ? (
        <button
          type="button"
          onClick={() => onOpen(row)}
          className="min-w-0 flex-1 cursor-pointer text-start after:absolute after:inset-0"
        >
          {text}
        </button>
      ) : (
        <div className="min-w-0 flex-1">{text}</div>
      )}
      <span className="shrink-0 rounded-[6px] border border-border bg-canvas px-2 py-[3px] text-caption font-bold tracking-[.04em] text-subtle uppercase">
        {t(`alerts.categories.${row.category}`)}
      </span>
      {row.seenKey && (
        <button
          type="button"
          disabled={seen.pending}
          aria-busy={seen.pending || undefined}
          onClick={() => seen.run(() => onSeen(row))}
          className="relative z-10 min-h-9 shrink-0 cursor-pointer rounded-[8px] border border-border bg-surface px-[11px] py-1.5 text-label font-semibold text-ink-3 disabled:cursor-default"
        >
          <LoadingLabel loading={seen.pending}>
            {t(isSeenView ? 'alerts.unsee' : 'alerts.seen')}
          </LoadingLabel>
        </button>
      )}
      {canOpen && (
        <ChevronRight aria-hidden className="size-[15px] shrink-0 text-disabled rtl:-scale-x-100" />
      )}
    </li>
  );
}
