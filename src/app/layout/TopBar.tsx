import { Bell, PanelLeft, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { canSee, roleIn, roleLabelOf, useCurrentUser } from '@/features/auth';
import { FarmSwitcher, termVars, useAccess, useTerm } from '@/features/farm-scope';
import { MODULE_PATHS } from '@/shared/config/routes';
import { ComingSoon, IconButton, LanguageToggle, Logo } from '@/shared/ui';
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
  // The selected orchard's term, the base one under «Bütün bağlar» (owner Q128, Q137 a).
  const terms = termVars(useTerm());
  const isCollapsed = useNavStore((state) => state.isCollapsed);
  const toggleCollapsed = useNavStore((state) => state.toggleCollapsed);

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
      {/* Global search needs a search endpoint (AN-25); shown disabled per owner answer Q17. Hidden on phones (L8417). */}
      <ComingSoon className="hidden max-w-[340px] flex-1 md:flex">
        <label className="flex flex-1 items-center gap-[9px] rounded-control border border-border bg-canvas px-3 py-2">
          <Search aria-hidden className="size-4 text-subtle" />
          <input
            type="search"
            disabled
            placeholder={t('shell.globalSearch', terms)}
            aria-label={t('shell.globalSearch', terms)}
            className="min-w-0 flex-1 bg-transparent text-control text-ink outline-none placeholder:text-subtle"
          />
        </label>
      </ComingSoon>
      <div className="flex-1" />
      <LanguageToggle />
      {/* Alert count needs an endpoint (docs/API_NEEDS.md AN-6); hidden for Operator and Agronomist (L16667). */}
      {canSee(access, 'alerts') && roleIn(access) !== 'AGRONOMIST' && (
        <Link
          to={MODULE_PATHS.alerts}
          aria-label={t('shell.alerts')}
          className="relative flex size-9 items-center justify-center rounded-control border border-border bg-surface text-ink-3 hover:bg-canvas"
        >
          <Bell aria-hidden className="size-[18px]" />
          {/* Count placeholder until AN-6 delivers the number (owner answer Q17). */}
          <span
            aria-hidden
            title={t('common.soon')}
            className="absolute -top-[3px] -end-[3px] flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-surface bg-disabled px-[3px] text-[10px] font-bold text-white"
          >
            –
          </span>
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
