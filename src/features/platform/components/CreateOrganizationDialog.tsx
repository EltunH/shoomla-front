import { useRef, useState, type SyntheticEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Field, Input, Modal, toast } from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';

export function CreateOrganizationDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const submit = useInFlight();

  const [clientUuid] = useState(() => crypto.randomUUID());
  const [name, setName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const linkRef = useRef<HTMLInputElement>(null);

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!name.trim() || !ownerName.trim() || !ownerEmail.trim()) {
      setError(t('platform.customers.create.required'));
      return;
    }
    // The one-time invite goes to this address: a malformed one is refused before any request (SI-3).
    if (!z.email().safeParse(ownerEmail.trim()).success) {
      setError(t('platform.customers.create.emailInvalid'));
      return;
    }
    submit.run(async () => {
      try {
        const res = await platformApi.createOrganization({
          clientUuid,
          name: name.trim(),
          owner: { name: ownerName.trim(), email: ownerEmail.trim() },
          phone: phone.trim() || null,
          region: region.trim() || null,
        });
        setInviteLink(res.inviteLink);
        await queryClient.invalidateQueries({ queryKey: ['platform', 'organizations'] });
        await queryClient.invalidateQueries({ queryKey: platformKeys.statistics });
        await queryClient.invalidateQueries({ queryKey: platformKeys.alerts(8) });
        toast.success(t('platform.customers.create.created'));
      } catch {
        setError(t('platform.customers.create.failed'));
      }
    });
  }

  function onCopy() {
    if (!inviteLink) return;
    // A refused clipboard selects the link for a manual copy and says so (SA-32).
    navigator.clipboard.writeText(inviteLink).then(
      () => toast.success(t('platform.customers.create.copied')),
      () => {
        linkRef.current?.select();
        toast.error(t('platform.customers.create.copyFailed'));
      },
    );
  }

  const typed = [name, ownerName, ownerEmail, phone, region].some((v) => v.trim() !== '');

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t('platform.customers.create.title')}
      width="medium"
      // Typed input, and the one-time link while it is shown (SA-20), ask before any close (Q717 a; SA-28).
      dirty={inviteLink !== null || typed}
      busy={submit.pending}
      footer={
        inviteLink ? (
          <DialogClose asChild>
            <Button>{t('platform.common.close')}</Button>
          </DialogClose>
        ) : (
          <>
            <DialogClose asChild>
              <Button variant="secondary" disabled={submit.pending}>
                {t('platform.common.cancel')}
              </Button>
            </DialogClose>
            <Button type="submit" form="create-platform-org-form" loading={submit.pending}>
              {t('platform.customers.create.submit')}
            </Button>
          </>
        )
      }
    >
      {inviteLink ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-ink">
            {t('platform.customers.create.inviteHeading')}
          </p>
          <p className="text-xs text-muted">{t('platform.customers.create.inviteHint')}</p>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-slate-50 p-2.5">
            <input
              ref={linkRef}
              readOnly
              value={inviteLink}
              aria-label={t('platform.customers.create.inviteHeading')}
              className="min-w-0 flex-1 truncate bg-transparent font-mono text-xs text-ink outline-none"
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button size="sm" variant="secondary" onClick={onCopy} className="min-h-11">
              <Copy aria-hidden className="size-3.5" />
              {t('platform.customers.create.copyLink')}
            </Button>
          </div>
        </div>
      ) : (
        <form id="create-platform-org-form" onSubmit={onSubmit} className="space-y-3" noValidate>
          {error !== null && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <Field label={t('platform.customers.create.name')} required>
            {(props) => <Input {...props} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>

          <Field label={t('platform.customers.create.ownerName')} required>
            {(props) => (
              <Input {...props} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
            )}
          </Field>

          <Field label={t('platform.customers.create.ownerEmail')} required>
            {(props) => (
              <Input
                {...props}
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
              />
            )}
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t('platform.customers.create.phone')} showOptional>
              {(props) => (
                <Input {...props} value={phone} onChange={(e) => setPhone(e.target.value)} />
              )}
            </Field>
            <Field label={t('platform.customers.create.region')} showOptional>
              {(props) => (
                <Input {...props} value={region} onChange={(e) => setRegion(e.target.value)} />
              )}
            </Field>
          </div>
        </form>
      )}
    </Modal>
  );
}
