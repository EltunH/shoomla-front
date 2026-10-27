import { Bell, PanelLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { canSee, useCurrentUser } from '@/features/auth';
import { FarmSwitcher } from '@/features/farm-scope';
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
  const roleLabel = t(`shell.roles.${user.role}`);
  const isCollapsed = useNavStore((state) => state.isCollapsed);
  const toggleCollapsed = useNavStore((state) => state.toggleCollapsed);

  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center gap-1.5 border-b border-border bg-surface px-3 md:gap-4 md:px-[18px]">
      <IconButton
        label={t('shell.openMenu')}
        icon={<PanelLeft className="size-[19px]" />}
        onClick={onOpenMenu}
        className="md:hidden"
      />
      <IconButton
        label={t(isCollapsed ? 'shell.expandNav' : 'shell.collapseNav')}
        icon={<PanelLeft className="size-[19px]" />}
        onClick={toggleCollapsed}
        aria-pressed={isCollapsed}
        className="hidden md:flex"
      />
      <Link to={MODULE_PATHS.dashboard} className="hidden w-[150px] shrink-0 md:block">
        <Logo className="h-7" />
      </Link>
      {/* Phones show the square mark only, like the prototype's mobile header. */}
      <Link to={MODULE_PATHS.dashboard} className="shrink-0 md:hidden">
        <Logo variant="mark" className="size-8" />
      </Link>
      <FarmSwitcher />
      <div className="flex-1" />
      <LanguageToggle />
      {/* Alert count needs an endpoint (docs/API_NEEDS.md AN-6); hidden for Operator and Agronomist (L16667). */}
      {canSee(user.role, 'alerts') && user.role !== 'AGRONOMIST' && (
        <Link
          to={MODULE_PATHS.alerts}
          aria-label={t('shell.alerts')}
          className="flex size-9 items-center justify-center rounded-control border border-border bg-surface text-ink-3 hover:bg-canvas"
        >
          <Bell aria-hidden className="size-[18px]" />
        </Link>
      )}
      <div className="flex items-center gap-2.5" title={`${user.name} · ${roleLabel}`}>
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
