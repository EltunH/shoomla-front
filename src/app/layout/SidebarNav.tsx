import { ChevronDown, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useMatch, useNavigate } from 'react-router';
import { canSee, useCurrentUser, useLogoutMutation } from '@/features/auth';
import { useAccess } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { LoadingLabel } from '@/shared/ui';
import {
  CATALOG_TABS,
  MODULE_PATHS,
  PARTY_TABS,
  ROUTES,
  STAFF_TABS,
  systemTabsFor,
  type ModuleId,
} from '@/shared/config/routes';
import { NAV_GROUPS, NAV_ICONS } from './navItems';

const itemClasses = ({ isActive }: { isActive: boolean }) =>
  cn(
    // 12px rows on the phone, 10px from 820 px (P:8606, audit AR-20).
    'relative mb-0.5 flex items-center gap-3 rounded-control px-3 py-3 text-control md:py-[10px]',
    isActive
      ? 'bg-brand-50 font-semibold text-brand-700'
      : 'font-medium text-ink-3 hover:bg-brand-50 hover:text-brand-700',
  );

const subItemClasses = ({ isActive }: { isActive: boolean }) =>
  cn(
    'block rounded-lg px-[10px] py-[7px] text-compact max-md:py-[11px]',
    isActive ? 'bg-brand-50 font-bold text-brand-700' : 'font-medium text-ink-3 hover:bg-canvas',
  );

// Group head: 10px / 700, padding 8px 8px 2px (P:251); the column has 1px gaps (items 30px apart, live 1280).
const groupHeadClasses =
  'px-2 pt-2 pb-[2px] text-[10px] font-bold tracking-[0.06em] text-subtle uppercase';

function RegistrySubNav({ onNavigate }: { onNavigate: () => void }) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  return (
    <div className="mt-0.5 mb-2 ms-[22px] flex flex-col gap-px border-s border-border ps-[10px]">
      <p className={groupHeadClasses}>{t('registry.groups.parties')}</p>
      {PARTY_TABS.map((tab) => (
        <NavLink
          key={tab.segment}
          to={ROUTES.registryTab(tab.segment)}
          onClick={onNavigate}
          className={subItemClasses}
        >
          {t(`registry.tabs.${tab.type}`)}
        </NavLink>
      ))}
      <p className={groupHeadClasses}>{t('registry.groups.staff')}</p>
      {STAFF_TABS.map((tab) => (
        <NavLink
          key={tab.segment}
          to={ROUTES.registryTab(tab.segment)}
          onClick={onNavigate}
          className={subItemClasses}
        >
          {t(`registry.catalog.tabs.${tab.segment}`)}
        </NavLink>
      ))}
      <p className={groupHeadClasses}>{t('registry.groups.catalog')}</p>
      {CATALOG_TABS.map((tab) => (
        <NavLink
          key={tab.segment}
          to={ROUTES.registryTab(tab.segment)}
          onClick={onNavigate}
          className={subItemClasses}
        >
          {t(`registry.catalog.tabs.${tab.segment}`)}
        </NavLink>
      ))}
      {/* «Sistem» (P:8613): «Sistem girişi & Rollar» the Sahib's only (3.02-users.md:57, owner Q322 a), «Tənzimləmələr»
          every Registry reader (owner Q340 b). */}
      <>
        <p className={groupHeadClasses}>{t('registry.groups.system')}</p>
        {systemTabsFor(role === 'OWNER').map((tab) => (
          <NavLink
            key={tab.segment}
            to={ROUTES.registryTab(tab.segment)}
            onClick={onNavigate}
            className={subItemClasses}
          >
            {t(`registry.system.tabs.${tab.segment}`)}
          </NavLink>
        ))}
      </>
    </div>
  );
}

/** Module list in groups (LT1), filtered by role (UX only), Registry sub-sections, and sign-out at the bottom. */
type SidebarNavProps = {
  onNavigate: () => void;
  /** Icon rail (desktop collapse): labels move into tooltips, Registry sub-sections are hidden. */
  isCollapsed?: boolean;
};

export function SidebarNav({ onNavigate, isCollapsed = false }: SidebarNavProps) {
  const { t } = useTranslation();
  const access = useAccess();
  const navigate = useNavigate();
  const logout = useLogoutMutation();
  const isOnRegistry = useMatch(`${MODULE_PATHS.registry}/*`) !== null;
  // Expanded on the registry pages; the chevron folds it, like the prototype's Reyestr toggle.
  const [registryToggle, setRegistryToggle] = useState<boolean | null>(null);
  const isRegistryOpen = registryToggle ?? isOnRegistry;

  // One logout at a time (owner rule 2026-11-09); the spinner stays until the navigate on settle. The promise, not
  // mutate's callbacks: the ended session makes the guard unmount this nav (to the login page with `from`) before the
  // logout settles, and TanStack drops the callbacks of an unmounted observer; the plain login page drops that `from`,
  // or the next user would land on this user's page (MX-6).
  const inFlight = useInFlight();
  const handleLogout = () =>
    inFlight.run(() =>
      logout.mutateAsync().finally(() => void navigate(ROUTES.login, { replace: true })),
    );

  const renderModule = (module: ModuleId) => {
    const Icon = NAV_ICONS[module];
    const label = t(`shell.nav.${module}`);
    return (
      <div key={module}>
        {/* Row box only (the sub-nav stays outside), so the chevron centres on the row. */}
        <div className="relative">
          <NavLink
            to={MODULE_PATHS[module]}
            end={module === 'dashboard'}
            onClick={onNavigate}
            className={itemClasses}
            {...(isCollapsed ? { 'aria-label': label, title: label } : {})}
          >
            {({ isActive }) => (
              <>
                {/* Active side bar at the aside's start edge (its px-3), owner 2026-12-20, LT1. */}
                {isActive && (
                  <span
                    aria-hidden
                    data-nav-bar
                    className="absolute inset-y-2 -start-3 w-[3px] rounded-e-[3px] bg-brand-600"
                  />
                )}
                <Icon aria-hidden className="size-[19px] shrink-0" />
                {/* Never wraps: the aside is still narrow while its width animates (P:8607). */}
                {!isCollapsed && <span className="overflow-hidden whitespace-nowrap">{label}</span>}
                {/* The prototype's 24px chevron sits in the row's flow; a button cannot live inside a link, so
                    this slot reserves its space and the real button below is centred over it. */}
                {module === 'registry' && !isCollapsed && (
                  <span aria-hidden className="ms-auto size-6 shrink-0" />
                )}
              </>
            )}
          </NavLink>
          {module === 'registry' && !isCollapsed && (
            <button
              type="button"
              aria-expanded={isRegistryOpen}
              aria-label={t('shell.registrySections')}
              onClick={() => setRegistryToggle(!isRegistryOpen)}
              className="absolute top-1/2 end-3 flex size-6 -translate-y-1/2 items-center justify-center rounded-chip bg-divider text-muted hover:brightness-[0.955]"
            >
              <ChevronDown
                aria-hidden
                className={cn('size-4 transition-transform', isRegistryOpen && 'rotate-180')}
              />
            </button>
          )}
        </div>
        {module === 'registry' && isRegistryOpen && !isCollapsed && (
          <RegistrySubNav onNavigate={onNavigate} />
        )}
      </div>
    );
  };

  return (
    <nav aria-label={t('shell.mainNav')} className="flex flex-col">
      {NAV_GROUPS.flatMap(({ head, modules }) => {
        const visible = modules.filter((module) => canSee(access, module));
        if (visible.length === 0) return [];
        // A head (owner 2026-12-20, LT1) reuses the Registry sub-nav head style; none on the collapsed rail.
        const groupHead =
          head && !isCollapsed ? (
            <p key={`head-${head}`} data-nav-group className={cn(groupHeadClasses, 'mt-2')}>
              {t(`shell.navGroups.${head}`)}
            </p>
          ) : null;
        return [groupHead, ...visible.map((module) => renderModule(module))];
      })}
      {/* 14px gaps like the prototype, where the last item's 2px margin collapses into this one (flex does not). */}
      <div className="mx-2 mt-3 mb-[14px] h-px bg-divider" />
      <button
        type="button"
        onClick={handleLogout}
        disabled={inFlight.pending}
        aria-busy={inFlight.pending || undefined}
        {...(isCollapsed ? { 'aria-label': t('auth.logout'), title: t('auth.logout') } : {})}
        className="relative flex items-center gap-3 rounded-control px-3 py-[10px] text-control font-medium text-muted hover:bg-brand-50 hover:text-brand-700 disabled:cursor-not-allowed"
      >
        <LoadingLabel loading={inFlight.pending}>
          <LogOut aria-hidden className="size-[19px]" />
          {!isCollapsed && (
            <span className="overflow-hidden whitespace-nowrap">{t('auth.logout')}</span>
          )}
        </LoadingLabel>
      </button>
    </nav>
  );
}
