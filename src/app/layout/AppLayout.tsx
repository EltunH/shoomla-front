import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { RequireAuth } from '@/features/auth';
import { IconButton, ListSkeleton } from '@/shared/ui';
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
          className="fixed top-[60px] bottom-0 left-0 z-46 w-[264px] animate-slide-in overflow-y-auto border-r border-border bg-surface px-3 py-[14px] shadow-nav md:hidden"
        >
          <div className="mb-2 flex items-center justify-between">
            <Dialog.Title className="sr-only">{t('shell.mainNav')}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton
                label={t('shell.closeMenu')}
                icon={<X className="size-[19px]" />}
                className="ml-auto"
              />
            </Dialog.Close>
          </div>
          <SidebarNav onNavigate={() => onOpenChange(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Shell() {
  const [isMenuOpen, setMenuOpen] = useState(false);
  const isCollapsed = useNavStore((state) => state.isCollapsed);
  return (
    <div className="min-h-screen bg-canvas">
      <TopBar onOpenMenu={() => setMenuOpen(true)} />
      <div className="flex">
        <aside
          className={cn(
            'sticky top-[60px] hidden h-[calc(100vh-60px)] shrink-0 overflow-y-auto border-r border-border bg-surface py-[14px] md:block',
            isCollapsed ? 'w-16 px-3' : 'w-[236px] px-3',
          )}
        >
          <SidebarNav onNavigate={() => undefined} isCollapsed={isCollapsed} />
        </aside>
        <main className="min-w-0 flex-1 px-[14px] pt-4 pb-[88px] md:px-[30px] md:pt-[26px] md:pb-[60px]">
          <Suspense fallback={<ListSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <MobileNav open={isMenuOpen} onOpenChange={setMenuOpen} />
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
