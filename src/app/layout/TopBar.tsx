import { Bell, PanelLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAlertBellCount } from '@/features/alerts';
import { canSee, roleIn, roleLabelOf, useCurrentUser } from '@/features/auth';
import { FarmSwitcher, useAccess, useSelectedFarm } from '@/features/farm-scope';
import { GlobalSearch } from '@/features/search';
import { MODULE_PATHS } from '@/shared/config/routes';
import { IconButton, LanguageToggle, Logo } from '@/shared/ui';
import { useNavStore } from './useNavStore';

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

/** Sticky 60px header (prototype L8411): menu, logo, orchard switcher, language, alerts, profile. */
export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const access = useAccess();
  const roleLabel = roleLabelOf(user, t);
  const isCollapsed = useNavStore((state) => state.isCollapsed);
  const toggleCollapsed = useNavStore((state) => state.toggleCollapsed);
  const { farmId } = useSelectedFarm();
  const hasBell = canSee(access, 'alerts') && roleIn(access) !== 'AGRONOMIST';
  const bellCount = useAlertBellCount(farmId, hasBell);

  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center gap-1.5 border-b border-border bg-surface px-3 md:gap-4 md:px-[30px]">
      <IconButton
        label={t('shell.openMenu')}
        icon={<PanelLeft className="size-[19px]" />}
        onClick={onOpenMenu}
        className="md:hidden"
      />
      {/* Desktop: panel toggle + logo share a fixed 212px block (prototype R.logoWrap, L8416). */}
      <div className="hidden w-[212px] shrink-0 items-center gap-[10px] md:flex">
        <IconButton
          label={t(isCollapsed ? 'shell.expandNav' : 'shell.collapseNav')}
          icon={<PanelLeft className="size-[19px]" />}
          onClick={toggleCollapsed}
          aria-pressed={isCollapsed}
        />
        <Link to={MODULE_PATHS.dashboard} className="shrink-0">
          <Logo className="h-7" />
        </Link>
      </div>
      {/* Phones show the square mark only, like the prototype's mobile header: 30px, 10px after the button (P:171, P:8538). */}
      <Link to={MODULE_PATHS.dashboard} className="ms-1 shrink-0 md:hidden">
        <Logo variant="mark" className="size-[30px]" />
      </Link>
      <FarmSwitcher />
      <GlobalSearch />
      <div className="flex-1" />
      <LanguageToggle />
      {/* Hidden for Operator and Agronomist (L16667); the unseen count of the header farm (P:226-229, P:16879). */}
      {hasBell && (
        <Link
          to={MODULE_PATHS.alerts}
          aria-label={bellCount ? t('shell.alertsCount', { n: bellCount }) : t('shell.alerts')}
          className="relative flex size-9 items-center justify-center rounded-control border border-border bg-surface text-ink-3 hover:bg-canvas"
        >
          <Bell aria-hidden className="size-[18px]" />
          {/* No «99+» cap, as the prototype (P:16879). */}
          {bellCount !== null && bellCount > 0 && (
            <span
              aria-hidden
              className="absolute -top-[3px] -end-[3px] flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-surface bg-notify px-[3px] text-[10px] font-bold text-white"
            >
              {bellCount}
            </span>
          )}
        </Link>
      )}
      {/* The 6px start padding is the prototype's (P:230): the bell sits 22px before the avatar. */}
      <div className="flex items-center gap-2.5 ps-1.5" title={`${user.name} · ${roleLabel}`}>
        <span
          aria-hidden
          className="flex size-9 items-center justify-center rounded-full bg-linear-135 from-brand-600 to-brand-700 text-body font-bold text-white"
        >
          {initials(user.name)}
        </span>
        <span className="hidden leading-tight xl:block">
          <span className="block text-body font-semibold text-ink">{user.name}</span>
          <span className="block text-badge font-semibold text-brand-600">{roleLabel}</span>
        </span>
        <span className="sr-only">{`${user.name}, ${roleLabel}`}</span>
      </div>
    </header>
  );
}
