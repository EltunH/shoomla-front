import { useQueryClient } from '@tanstack/react-query';
import { Dialog } from 'radix-ui';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useNavigate } from 'react-router';
import { authApi, authKeys, RequireAuth, useCurrentUser, useSessionStore } from '@/features/auth';
import { ArchivedFarmNotice, useRereadOnFarmSwitch } from '@/features/farm-scope';
import { usePlatformAuthStore } from '@/features/platform';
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
  const ending = useInFlight();
  const endingRef = useRef(false);

  useEffect(
    () => () => {
      if (endingRef.current) {
        usePlatformAuthStore.getState().setEntryToken(null);
        endTenantSession();
        queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'platform' });
      }
    },
    [endTenantSession, queryClient],
  );

  const session = user.platformSession;
  if (!session) return null;

  const atCap = Date.parse(session.expiresAt) >= Date.parse(session.maxExpiresAt);
  const modeLabel =
    session.mode === 'A' ? t('platform.session.modeA') : t('platform.session.modeB');
  const endTime = formatDateTime(session.expiresAt).slice(-5);

  function onExtend() {
    extend.run(async () => {
      try {
        await authApi.extendPlatformSession();
        await queryClient.invalidateQueries({ queryKey: authKeys.me() });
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
      endingRef.current = true;
      await queryClient.cancelQueries();
      try {
        await authApi.endPlatformSession();
      } catch {
        // Still leave tenant app back to platform panel.
      }
      await navigate(PLATFORM_ROUTES.overview, { replace: true });
    });
  }

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-amber-400 bg-amber-50 px-4 py-2 text-sm text-amber-950 shadow-lg"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <span className="font-medium">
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
            disabled={atCap || ending.pending}
            onClick={onExtend}
          >
            {t('platform.session.extend15')}
          </Button>
          <Button
            size="sm"
            variant="danger"
            loading={ending.pending}
            disabled={extend.pending}
            onClick={onEnd}
          >
            {t('platform.session.end')}
          </Button>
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
        inSupportSession && 'pb-14 ring-4 ring-inset ring-amber-400',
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
