import { useQueryClient } from '@tanstack/react-query';
import { Dialog } from 'radix-ui';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useNavigate } from 'react-router';
import { authApi, authKeys, RequireAuth, useCurrentUser, useSessionStore } from '@/features/auth';
import { ArchivedFarmNotice, useRereadOnFarmSwitch } from '@/features/farm-scope';
import { EndSessionButton, platformKeys, usePlatformAuthStore } from '@/features/platform';
import { isApiError } from '@/shared/api';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { formatDateTime } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ListSkeleton, toast } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { SidebarNav } from './SidebarNav';
import { useNavStore } from './useNavStore';
import { TopBar } from './TopBar';

/** Off-canvas nav for phones (< 820px, prototype L8422): overlay below the header, closes on navigation. */
function MobileNav({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-x-0 top-[60px] bottom-0 z-45 animate-fade bg-overlay md:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-[60px] bottom-0 start-0 z-46 w-[264px] animate-slide-in overflow-y-auto border-e border-border bg-surface px-3 py-[14px] shadow-nav md:hidden"
        >
          <Dialog.Title className="sr-only">{t('shell.mainNav')}</Dialog.Title>
          <SidebarNav onNavigate={() => onOpenChange(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SupportSessionBar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const endTenantSession = useSessionStore((s) => s.endSession);
  const extend = useInFlight();

  // An org-entry session whose entry token is gone (ended here, or refused by the server: SA-46 in App's session bridge)
  // ends with the customer app, never before: its guard would send the admin to the customer login.
  useEffect(
    () => () => {
      if (
        useSessionStore.getState().isPlatformEntry &&
        usePlatformAuthStore.getState().entryToken === null
      ) {
        endTenantSession();
        queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'platform' });
      }
    },
    [endTenantSession, queryClient],
  );

  const session = user.platformSession;
  if (!session) return null;

  const atCap = Date.parse(session.expiresAt) >= Date.parse(session.maxExpiresAt);
  // «A — auditli» / «B — səssiz» with a dash in the bar (FMS P:16716; AGV G-10).
  const modeLabel = session.mode === 'A' ? t('auth.supportBar.modeA') : t('auth.supportBar.modeB');
  const endTime = formatDateTime(session.expiresAt).slice(-5);

  function onExtend() {
    // At the cap the button stays and states the rule (FMS P:7549-7571; SI-7).
    if (atCap) {
      toast.warning(t('platform.session.capReached'));
      return;
    }
    extend.run(async () => {
      try {
        await authApi.extendPlatformSession();
        await queryClient.invalidateQueries({ queryKey: authKeys.me() });
        void queryClient.invalidateQueries({ queryKey: platformKeys.session });
        toast.success(t('platform.session.extended'));
      } catch (err) {
        if (isApiError(err) && err.rule === 'platform-session-cap') {
          toast.warning(t('platform.session.capReached'));
        } else {
          toast.error(t('platform.session.extendFailed'));
        }
      }
    });
  }

  // A refused end that leaves the session live stays here with the error (SA-31); an ended one returns to the panel
  // with the platform cache cleared (SA-38, `EndSessionButton`).
  async function onEnded() {
    // Leave at once: the unmount clears the tenant session and its reads (`EndSessionButton` cleared the entry token).
    await queryClient.cancelQueries({ predicate: (query) => query.queryKey[0] !== 'platform' });
    await navigate(PLATFORM_ROUTES.overview, { replace: true });
  }

  // The prototype's floating centred pill, 14 px above the bottom (FMS P:79; SI-14).
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-3.5 z-50 mx-auto w-fit max-w-[calc(100%-20px)] rounded-xl bg-amber-900 py-1.5 ps-3.5 pe-1.5 text-[12.5px] font-semibold text-white shadow-[0_10px_30px_rgba(15,23,42,0.3)]"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span>
          {t('auth.supportBar.text', {
            admin: session.platformAdminName,
            mode: modeLabel,
            time: endTime,
          })}
        </span>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            loading={extend.pending}
            onClick={onExtend}
            className="min-h-11 rounded-[9px] border-amber-400 bg-transparent px-3.5 text-[13px] font-bold text-white hover:brightness-100"
          >
            {t('platform.session.extend15')}
          </Button>
          <EndSessionButton
            sessionId={session.sessionId}
            end={() => authApi.endPlatformSession()}
            onEnded={onEnded}
            disabled={extend.pending}
            className="min-h-11 rounded-[9px] bg-white px-3.5 text-[13px] font-bold text-amber-900 hover:bg-amber-50"
          />
        </div>
      </div>
    </div>
  );
}

function Shell() {
  useRereadOnFarmSwitch();
  const user = useCurrentUser();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const isCollapsed = useNavStore((state) => state.isCollapsed);
  const inSupportSession = Boolean(user.platformSession);
  return (
    <div
      className={cn(
        'min-h-screen bg-canvas',
        inSupportSession && 'pb-28 ring-4 ring-inset ring-amber-400 sm:pb-16',
      )}
    >
      <TopBar onOpenMenu={() => setMenuOpen(true)} />
      <div className="flex">
        <aside
          className={cn(
            'sticky top-[60px] hidden h-[calc(100vh-60px)] shrink-0 overflow-x-hidden overflow-y-auto border-e border-border bg-surface py-[14px] transition-[width] duration-[180ms] ease-[ease] md:block',
            isCollapsed ? 'w-16 px-3' : 'w-[236px] px-3',
          )}
        >
          <SidebarNav onNavigate={() => undefined} isCollapsed={isCollapsed} />
        </aside>
        <main className="min-w-0 flex-1 px-[14px] pt-4 pb-[88px] md:px-[30px] md:pt-[26px] md:pb-[60px]">
          <ArchivedFarmNotice />
          <Suspense fallback={<ListSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <MobileNav open={isMenuOpen} onOpenChange={setMenuOpen} />
      <SupportSessionBar />
    </div>
  );
}

export function AppLayout() {
  return (
    <RequireAuth>
      <Shell />
    </RequireAuth>
  );
}
