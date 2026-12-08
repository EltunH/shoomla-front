import { useState, type SyntheticEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Field, Input, Modal, Select, Textarea, toast } from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';
import type { LicencePlan, OrgStatus, PlatformOrgDetail, PlatformSessionMode } from '../schemas';
import { usePlatformAuthStore } from '../store/usePlatformAuthStore';

export function EnterSessionDialog({
  org,
  open,
  onClose,
}: {
  org: PlatformOrgDetail;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const setEntryToken = usePlatformAuthStore((s) => s.setEntryToken);
  const submit = useInFlight();

  const [mode, setMode] = useState<PlatformSessionMode>('A');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmed = reason.trim();
    if (mode === 'A' && trimmed.length < 10) {
      setError(t('platform.profile.enter.reasonMin'));
      return;
    }
    submit.run(async () => {
      try {
        const res = await platformApi.startSession(org.id, {
          mode,
          reason: mode === 'A' ? trimmed : undefined,
        });
        setEntryToken(res.accessToken);
        await queryClient.invalidateQueries({ queryKey: platformKeys.session });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'sessions'] });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.profile.enter.started'));
        onClose();
      } catch (err) {
        if (isApiError(err) && err.rule === 'platform-session-active') {
          setError(t('platform.profile.enter.alreadyActive'));
        } else if (isApiError(err) && err.rule === 'platform-session-reason') {
          setError(t('platform.profile.enter.reasonMin'));
        } else {
          setError(t('platform.profile.enter.failed'));
        }
      }
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t('platform.profile.enter.title', { name: org.name })}
      width="medium"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submit.pending}>
            {t('platform.common.cancel')}
          </Button>
          <Button type="submit" form="platform-enter-session-form" loading={submit.pending}>
            {t('platform.profile.enter.submit')}
          </Button>
        </>
      }
    >
      <form id="platform-enter-session-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        {error !== null && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <Field label={t('platform.profile.enter.mode')}>
          {(props) => (
            <Select
              {...props}
              value={mode}
              onChange={(e) => setMode(e.target.value as PlatformSessionMode)}
            >
              <option value="A">{t('platform.profile.enter.modeAOption')}</option>
              <option value="B">{t('platform.profile.enter.modeBOption')}</option>
            </Select>
          )}
        </Field>

        {mode === 'A' ? (
          <Field
            label={t('platform.profile.enter.reason')}
            hint={t('platform.profile.enter.reasonHint')}
            required
          >
            {(props) => (
              <Textarea
                {...props}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
            )}
          </Field>
        ) : (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {t('platform.profile.enter.modeBNote')}
          </p>
        )}
      </form>
    </Modal>
  );
}

function localYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function LicenceDialog({
  org,
  open,
  onClose,
}: {
  org: {
    id: string;
    name: string;
    farmLimit: number;
    activeFarmCount: number;
    licence: { plan: LicencePlan | null; startsOn: string | null; expiresOn: string | null };
  };
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const submit = useInFlight();

  const [today] = useState(() => localYmd(new Date()));
  const [nextYear] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return localYmd(d);
  });

  const [plan, setPlan] = useState<LicencePlan>(org.licence.plan ?? 'STANDARD');
  const [farmLimit, setFarmLimit] = useState(String(org.farmLimit));
  const [startsOn, setStartsOn] = useState(org.licence.startsOn ?? today);
  const [expiresOn, setExpiresOn] = useState(org.licence.expiresOn ?? nextYear);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const limitNum = Number.parseInt(farmLimit, 10);
    if (!Number.isFinite(limitNum) || limitNum < 1) {
      setError(t('platform.profile.licence.limitInvalid'));
      return;
    }
    if (!startsOn || !expiresOn || expiresOn < startsOn) {
      setError(t('platform.profile.licence.datesInvalid'));
      return;
    }
    if (reason.trim().length < 5) {
      setError(t('platform.profile.reasonMin'));
      return;
    }

    submit.run(async () => {
      try {
        await platformApi.updateLicence(org.id, {
          plan,
          farmLimit: limitNum,
          startsOn,
          expiresOn,
          reason: reason.trim(),
        });
        await queryClient.invalidateQueries({ queryKey: platformKeys.organization(org.id) });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'organizations'] });
        await queryClient.invalidateQueries({ queryKey: platformKeys.statistics });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'alerts'] });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.profile.licence.saved'));
        onClose();
      } catch (err) {
        if (isApiError(err) && err.rule === 'R-51') {
          const active =
            (err.details as { activeFarms?: number } | undefined)?.activeFarms ??
            org.activeFarmCount;
          setError(t('platform.profile.licence.r51Error', { count: active }));
        } else if (isApiError(err) && err.rule === 'platform-licence-dates') {
          setError(t('platform.profile.licence.datesInvalid'));
        } else {
          setError(t('platform.profile.licence.failed'));
        }
      }
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t('platform.profile.licence.modalTitle', { name: org.name })}
      width="medium"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submit.pending}>
            {t('platform.common.cancel')}
          </Button>
          <Button type="submit" form="platform-licence-form" loading={submit.pending}>
            {t('platform.common.save')}
          </Button>
        </>
      }
    >
      <form id="platform-licence-form" onSubmit={onSubmit} className="space-y-3" noValidate>
        {error !== null && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t('platform.profile.licence.plan')}>
            {(props) => (
              <Select
                {...props}
                value={plan}
                onChange={(e) => setPlan(e.target.value as LicencePlan)}
              >
                <option value="START">{t('platform.plan.START')}</option>
                <option value="STANDARD">{t('platform.plan.STANDARD')}</option>
                <option value="PRO">{t('platform.plan.PRO')}</option>
              </Select>
            )}
          </Field>

          <Field
            label={t('platform.profile.licence.farmLimit')}
            hint={t('platform.profile.licence.activeFarmsHint', { count: org.activeFarmCount })}
          >
            {(props) => (
              <Input
                {...props}
                type="number"
                min={1}
                max={99}
                value={farmLimit}
                onChange={(e) => setFarmLimit(e.target.value)}
              />
            )}
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t('platform.profile.licence.startsOn')}>
            {(props) => (
              <Input
                {...props}
                type="date"
                value={startsOn}
                onChange={(e) => setStartsOn(e.target.value)}
              />
            )}
          </Field>

          <Field label={t('platform.profile.licence.expiresOn')}>
            {(props) => (
              <Input
                {...props}
                type="date"
                value={expiresOn}
                onChange={(e) => setExpiresOn(e.target.value)}
              />
            )}
          </Field>
        </div>

        <Field label={t('platform.profile.reason')} required>
          {(props) => (
            <Textarea
              {...props}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

export function OrgStatusDialog({
  org,
  open,
  onClose,
}: {
  org: PlatformOrgDetail;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const submit = useInFlight();

  const [status, setStatus] = useState<OrgStatus>(
    org.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED',
  );
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (reason.trim().length < 5) {
      setError(t('platform.profile.reasonMin'));
      return;
    }
    submit.run(async () => {
      try {
        await platformApi.updateStatus(org.id, { status, reason: reason.trim() });
        await queryClient.invalidateQueries({ queryKey: platformKeys.organization(org.id) });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'organizations'] });
        await queryClient.invalidateQueries({ queryKey: platformKeys.statistics });
        await queryClient.invalidateQueries({ queryKey: platformKeys.alerts(8) });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.profile.statusModal.saved'));
        onClose();
      } catch {
        setError(t('platform.profile.statusModal.failed'));
      }
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t('platform.profile.statusModal.title', { name: org.name })}
      width="medium"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submit.pending}>
            {t('platform.common.cancel')}
          </Button>
          <Button
            type="submit"
            form="platform-status-form"
            variant={status === 'SUSPENDED' ? 'danger' : 'primary'}
            loading={submit.pending}
          >
            {t('platform.common.save')}
          </Button>
        </>
      }
    >
      <form id="platform-status-form" onSubmit={onSubmit} className="space-y-3" noValidate>
        {error !== null && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <Field label={t('platform.profile.statusModal.nextStatus')}>
          {(props) => (
            <Select
              {...props}
              value={status}
              onChange={(e) => setStatus(e.target.value as OrgStatus)}
            >
              <option value="ACTIVE">{t('platform.status.ACTIVE')}</option>
              <option value="TRIAL">{t('platform.status.TRIAL')}</option>
              <option value="SUSPENDED">{t('platform.status.SUSPENDED')}</option>
            </Select>
          )}
        </Field>

        <Field label={t('platform.profile.reason')} required>
          {(props) => (
            <Textarea
              {...props}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

export function EditOrganizationDialog({
  org,
  open,
  onClose,
}: {
  org: PlatformOrgDetail;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const submit = useInFlight();

  const [name, setName] = useState(org.name);
  const [phone, setPhone] = useState(org.phone ?? '');
  const [region, setRegion] = useState(org.region ?? '');
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError(t('platform.profile.editModal.nameRequired'));
      return;
    }
    submit.run(async () => {
      try {
        await platformApi.updateOrganization(org.id, {
          name: name.trim(),
          phone: phone.trim() || null,
          region: region.trim() || null,
        });
        await queryClient.invalidateQueries({ queryKey: platformKeys.organization(org.id) });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'organizations'] });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.profile.editModal.saved'));
        onClose();
      } catch {
        setError(t('platform.profile.editModal.failed'));
      }
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t('platform.profile.editModal.title')}
      width="medium"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submit.pending}>
            {t('platform.common.cancel')}
          </Button>
          <Button type="submit" form="platform-edit-org-form" loading={submit.pending}>
            {t('platform.common.save')}
          </Button>
        </>
      }
    >
      <form id="platform-edit-org-form" onSubmit={onSubmit} className="space-y-3" noValidate>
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
        <Field label={t('platform.customers.create.phone')} showOptional>
          {(props) => <Input {...props} value={phone} onChange={(e) => setPhone(e.target.value)} />}
        </Field>
        <Field label={t('platform.customers.create.region')} showOptional>
          {(props) => (
            <Input {...props} value={region} onChange={(e) => setRegion(e.target.value)} />
          )}
        </Field>
      </form>
    </Modal>
  );
}
