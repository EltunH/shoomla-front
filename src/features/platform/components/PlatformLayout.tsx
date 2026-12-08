import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Building2,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Plus,
  ScrollText,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useSessionStore } from '@/features/auth';
import { isApiError } from '@/shared/api';
import { MODULE_PATHS, PLATFORM_ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, toast } from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';
import { platformSignedOutMarker } from '../api/platformClient';
import type { PlatformLiveSession } from '../schemas';
import { usePlatformAuthStore } from '../store/usePlatformAuthStore';
import { RequirePlatformAuth } from './RequirePlatformAuth';

function formatCountdown(expiresAt: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.parse(expiresAt) - nowMs) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function LiveSessionBanner({
  session,
  adminName,
}: {
  session: PlatformLiveSession;
  adminName: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const entryToken = usePlatformAuthStore((s) => s.entryToken);
  const setEntryToken = usePlatformAuthStore((s) => s.setEntryToken);
  const startTenantSession = useSessionStore((s) => s.startSession);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const extend = useInFlight();
  const ending = useInFlight();

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (now >= Date.parse(session.expiresAt)) {
        setEntryToken(null);
        void queryClient.invalidateQueries({ queryKey: platformKeys.session });
        void queryClient.invalidateQueries({ queryKey: ['platform', 'sessions'] });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [queryClient, session.expiresAt, setEntryToken]);

  const atCap = Date.parse(session.expiresAt) >= Date.parse(session.maxExpiresAt);
  const modeLabel =
    session.mode === 'A' ? t('platform.session.modeA') : t('platform.session.modeB');

  function onEnterTenant() {
    if (!entryToken) {
      toast.error(t('platform.session.noEntryToken'));
      return;
    }
    startTenantSession(entryToken, { platformEntry: true });
    void navigate(MODULE_PATHS.dashboard);
  }

  function onExtend() {
    extend.run(async () => {
      try {
        await platformApi.extendSession(session.orgId, session.sessionId);
        await queryClient.invalidateQueries({ queryKey: platformKeys.session });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'sessions'] });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.session.extended'));
      } catch (err) {
        if (isApiError(err) && err.rule === 'platform-session-cap') {
          toast.error(t('platform.session.capReached'));
        } else {
          toast.error(t('platform.session.extendFailed'));
        }
      }
    });
  }

  function onEnd() {
    ending.run(async () => {
      try {
        await platformApi.endSession(session.orgId, session.sessionId);
        setEntryToken(null);
        await queryClient.invalidateQueries({ queryKey: platformKeys.session });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'sessions'] });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.session.ended'));
      } catch {
        toast.error(t('platform.session.endFailed'));
      }
    });
  }

  return (
    <div
      role="status"
      className="border-b-2 border-amber-400 bg-amber-50 px-4 py-2 text-sm text-amber-950"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
          <span className="inline-block size-2 rounded-full bg-amber-500" aria-hidden />
          <span>
            {t('platform.session.bannerText', {
              orgName: session.orgName,
              mode: modeLabel,
              admin: adminName,
              left: formatCountdown(session.expiresAt, nowMs),
            })}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {entryToken !== null && (
            <Button size="sm" variant="secondary" onClick={onEnterTenant}>
              <ExternalLink aria-hidden className="size-3.5" />
              {t('platform.session.openTenant')}
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            loading={extend.pending}
            disabled={atCap || ending.pending}
            onClick={onExtend}
          >
            <Plus aria-hidden className="size-3.5" />
            {t('platform.session.extend15')}
          </Button>
          <Button
            size="sm"
            variant="danger"
            loading={ending.pending}
            disabled={extend.pending}
            onClick={onEnd}
          >
            <X aria-hidden className="size-3.5" />
            {t('platform.session.end')}
          </Button>
        </div>
      </div>
    </div>
  );
}

function PlatformShell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const endPlatformAuth = usePlatformAuthStore((s) => s.endSession);
  const logout = useInFlight();

  const meQuery = useQuery({
    queryKey: platformKeys.me,
    queryFn: ({ signal }) => platformApi.me(signal),
  });

  const liveSessionQuery = useQuery({
    queryKey: platformKeys.session,
    queryFn: ({ signal }) => platformApi.liveSession(signal),
  });

  const admin = meQuery.data;
  const liveSession = liveSessionQuery.data?.session ?? null;

  function onLogout() {
    logout.run(async () => {
      platformSignedOutMarker.set();
      try {
        await platformApi.logout();
      } catch {
        // Clear local session even if network fails.
      }
      endPlatformAuth();
      queryClient.removeQueries({ queryKey: platformKeys.all });
      void navigate(PLATFORM_ROUTES.login, { replace: true });
    });
  }

  const navItems = [
    {
      to: PLATFORM_ROUTES.overview,
      label: t('platform.nav.overview'),
      icon: LayoutDashboard,
      end: true,
      badge: null as string | null,
    },
    {
      to: PLATFORM_ROUTES.customers,
      label: t('platform.nav.customers'),
      icon: Building2,
      end: false,
      badge: null as string | null,
    },
    {
      to: PLATFORM_ROUTES.licences,
      label: t('platform.nav.licences'),
      icon: CreditCard,
      end: false,
      badge: null as string | null,
    },
    {
      to: PLATFORM_ROUTES.sessions,
      label: t('platform.nav.sessions'),
      icon: Activity,
      end: false,
      badge: liveSession ? t('platform.nav.oneActive') : null,
    },
    {
      to: PLATFORM_ROUTES.audit,
      label: t('platform.nav.audit'),
      icon: ScrollText,
      end: false,
      badge: null as string | null,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-3">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
              S
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold">{t('platform.brand')}</div>
              <div className="text-xs text-slate-400">{t('platform.subtitle')}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {admin && (
              <div className="hidden text-end sm:block">
                <div className="text-sm font-medium text-white">{admin.name}</div>
                <div className="text-xs text-slate-400">{admin.email}</div>
              </div>
            )}
            <Button
              size="sm"
              variant="secondary"
              loading={logout.pending}
              onClick={onLogout}
              className="border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
            >
              <LogOut aria-hidden className="size-3.5" />
              {t('platform.logout')}
            </Button>
          </div>
        </div>
      </header>

      {liveSession && admin && <LiveSessionBanner session={liveSession} adminName={admin.name} />}

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col md:flex-row">
        <nav
          aria-label={t('platform.nav.label')}
          className="border-b border-slate-200 bg-white md:w-[232px] md:shrink-0 md:border-e md:border-b-0"
        >
          <ul className="flex gap-1 overflow-x-auto p-2 md:flex-col md:p-3">
            {navItems.map(({ to, label, icon: Icon, end, badge }) => (
              <li key={to} className="shrink-0">
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon aria-hidden className="size-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {badge && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      {badge}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function PlatformLayout() {
  return (
    <RequirePlatformAuth>
      <PlatformShell />
    </RequirePlatformAuth>
  );
}
