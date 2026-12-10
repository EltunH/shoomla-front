import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, ConfirmDialog, toast } from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';
import { formatCountdown } from '../lib/platformFormat';
import { useNowMs } from '../lib/useNowMs';
import { usePlatformAuthStore } from '../store/usePlatformAuthStore';

export function SessionCountdown({ expiresAt }: { expiresAt: string }) {
  return <>{formatCountdown(expiresAt, useNowMs())}</>;
}

/**
 * «Sessiyanı bitir» behind a confirm (memory rule: destructive acts never in one click; SA-29), the same in the banner,
 * on «Sessiyalar» and in the customer app's bar. DOC3 does not name the end route's answer for a session that is already
 * over (BR-182), so any refusal is checked against a fresh read: success only when that session is gone (SA-22, SA-39).
 */
export function EndSessionButton({
  sessionId,
  end,
  onEnded,
  disabled,
  className,
}: {
  sessionId: string;
  end: () => Promise<unknown>;
  onEnded?: () => Promise<unknown>;
  disabled?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const setEntryToken = usePlatformAuthStore((s) => s.setEntryToken);
  const [open, setOpen] = useState(false);

  async function stillLive() {
    try {
      const fresh = await queryClient.query({
        queryKey: platformKeys.session,
        queryFn: ({ signal }) => platformApi.liveSession(signal),
        staleTime: 0,
      });
      return fresh.session?.sessionId === sessionId;
    } catch {
      return true;
    }
  }

  async function onConfirm() {
    let refused = false;
    try {
      await end();
    } catch {
      refused = true;
    }
    if (refused && (await stillLive())) {
      toast.error(t('platform.session.endFailed'));
      return;
    }
    setEntryToken(null);
    queryClient.setQueryData<{ session: { sessionId: string } | null }>(
      platformKeys.session,
      (old) => (old?.session?.sessionId === sessionId ? { session: null } : old),
    );
    setOpen(false);
    await onEnded?.();
    toast.success(t('platform.session.ended'));
    void queryClient.invalidateQueries({ queryKey: platformKeys.session });
    void queryClient.invalidateQueries({ queryKey: platformKeys.sessions() });
    void queryClient.invalidateQueries({ queryKey: platformKeys.audit() });
  }

  return (
    <>
      <Button
        size="sm"
        variant="danger"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={className}
      >
        <X aria-hidden className="size-3.5" />
        {t('platform.session.end')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('platform.session.endConfirmTitle')}
        confirmLabel={t('platform.session.end')}
        onConfirm={onConfirm}
        icon={<X aria-hidden className="size-4" />}
      >
        <p>{t('platform.session.endConfirmText')}</p>
      </ConfirmDialog>
    </>
  );
}
