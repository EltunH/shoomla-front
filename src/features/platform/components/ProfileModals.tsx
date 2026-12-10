import { useState, type SyntheticEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Field, Input, Modal, Select, Textarea, toast } from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';
import type { LicencePlan, OrgStatus, PlatformOrgDetail, PlatformSessionMode } from '../schemas';
import { usePlatformAuthStore } from '../store/usePlatformAuthStore';

/** The prototype's 44 px footer buttons on every width (P:502, P:1056; SI-B2). */
function Footer({
  formId,
  okText,
  pending,
  danger = false,
}: {
  formId: string;
  okText: string;
  pending: boolean;
  danger?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      <DialogClose asChild>
        <Button variant="secondary" className="min-h-11" disabled={pending}>
          {t('platform.common.cancel')}
        </Button>
      </DialogClose>
      <Button
        type="submit"
        form={formId}
        variant={danger ? 'danger' : 'primary'}
        className="min-h-11"
        loading={pending}
      >
        {okText}
      </Button>
    </>
  );
}

/**
 * The prototype's modal frame (P:439-441, P:500) for the entry, status and edit dialogs: 540 px card, 16 px title
 * with the customer as a 12.5 px sub line, buttons at the end (gate SA-B G-2, G-11). The licence dialog keeps its
 * own until Phase LIC rebuilds it (Q733).
 */
const PROTO_FRAME = {
  width: 'lock',
  classNames: {
    title: 'text-modal-title',
    description: 'text-[12.5px] font-normal',
    footer: 'justify-end',
  },
} as const;

function ErrorBox({ error }: { error: string | null }) {
  if (error === null) return null;
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
    >
      {error}
    </div>
  );
}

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
        toast.success(
          mode === 'A'
            ? t('platform.profile.enter.startedA', { name: org.name })
            : t('platform.profile.enter.startedB', { name: org.name }),
        );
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

  // A / B as the prototype's two described cards (P:447-450, P:1057).
  const cards: { value: PlatformSessionMode; title: string; text: string }[] = [
    {
      value: 'A',
      title: t('platform.profile.enter.modeATitle'),
      text: t('platform.profile.enter.modeAText'),
    },
    {
      value: 'B',
      title: t('platform.profile.enter.modeBTitle'),
      text: t('platform.profile.enter.modeBText'),
    },
  ];

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t('platform.profile.enter.title')}
      description={org.name}
      {...PROTO_FRAME}
      dirty={mode !== 'A' || reason.trim() !== ''}
      busy={submit.pending}
      footer={
        <Footer
          formId="platform-enter-session-form"
          okText={t('platform.profile.enter.submit')}
          pending={submit.pending}
        />
      }
    >
      <form id="platform-enter-session-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        <div
          role="radiogroup"
          aria-label={t('platform.profile.enter.mode')}
          className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2.5"
        >
          {cards.map((card) => (
            <label
              key={card.value}
              className={cn(
                'flex cursor-pointer flex-col gap-1.5 rounded-xl border-2 px-3.5 py-[13px] text-start has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600',
                mode === card.value ? 'border-brand-600 bg-brand-50' : 'border-border bg-surface',
              )}
            >
              <input
                type="radio"
                name="platform-entry-mode"
                value={card.value}
                checked={mode === card.value}
                onChange={() => {
                  setMode(card.value);
                  setError(null);
                }}
                className="sr-only"
              />
              <span className="text-sm font-bold text-ink">{card.title}</span>
              <span className="text-xs leading-normal text-ink-3">{card.text}</span>
            </label>
          ))}
        </div>

        {mode === 'A' && (
          <Field
            label={t('platform.profile.enter.reason')}
            hint={t('platform.profile.enter.reasonHint')}
            required
          >
            {(props) => (
              <Textarea
                {...props}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setError(null);
                }}
                placeholder={t('platform.profile.enter.reasonPlaceholder')}
                rows={3}
              />
            )}
          </Field>
        )}

        <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-muted">
          {t('platform.profile.enter.durationNote')}
        </p>

        <ErrorBox error={error} />
      </form>
    </Modal>
  );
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

  // A customer without a licence opens with empty plan and dates, all required (owner Q731 a; SA-18).
  const [plan, setPlan] = useState<LicencePlan | ''>(org.licence.plan ?? '');
  const [farmLimit, setFarmLimit] = useState(String(org.farmLimit));
  const [startsOn, setStartsOn] = useState(org.licence.startsOn ?? '');
  const [expiresOn, setExpiresOn] = useState(org.licence.expiresOn ?? '');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const dirty =
    plan !== (org.licence.plan ?? '') ||
    farmLimit !== String(org.farmLimit) ||
    startsOn !== (org.licence.startsOn ?? '') ||
    expiresOn !== (org.licence.expiresOn ?? '') ||
    reason.trim() !== '';

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!plan) {
      setError(t('platform.profile.licence.planRequired'));
      return;
    }
    // The prototype's stepper stays within 1 .. 99 (P:1069): a typed decimal or 100 is refused (SI-B14).
    const limitNum = Number(farmLimit.trim());
    if (!/^\d+$/.test(farmLimit.trim()) || limitNum < 1 || limitNum > 99) {
      setError(t('platform.profile.licence.limitInvalid'));
      return;
    }
    if (!startsOn) {
      setError(t('platform.profile.licence.startRequired'));
      return;
    }
    if (!expiresOn) {
      setError(t('platform.profile.licence.expiryRequired'));
      return;
    }
    if (expiresOn < startsOn) {
      setError(t('platform.profile.licence.datesInvalid'));
      return;
    }
    if (reason.trim().length < 5) {
      setError(t('platform.profile.reasonMin'));
      return;
    }
    if (
      plan === org.licence.plan &&
      limitNum === org.farmLimit &&
      startsOn === org.licence.startsOn &&
      expiresOn === org.licence.expiresOn
    ) {
      setError(t('platform.profile.nothingChanged'));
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
      dirty={dirty}
      busy={submit.pending}
      footer={
        <Footer
          formId="platform-licence-form"
          okText={t('platform.common.save')}
          pending={submit.pending}
        />
      }
    >
      <form id="platform-licence-form" onSubmit={onSubmit} className="space-y-3" noValidate>
        <ErrorBox error={error} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t('platform.profile.licence.plan')}>
            {(props) => (
              <Select
                {...props}
                value={plan}
                onChange={(e) => {
                  setPlan(e.target.value as LicencePlan);
                  setError(null);
                }}
              >
                {org.licence.plan === null && (
                  <option value="">{t('platform.profile.licence.planPlaceholder')}</option>
                )}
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
                step={1}
                value={farmLimit}
                onChange={(e) => {
                  setFarmLimit(e.target.value);
                  setError(null);
                }}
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
                onChange={(e) => {
                  setStartsOn(e.target.value);
                  setError(null);
                }}
              />
            )}
          </Field>

          <Field label={t('platform.profile.licence.expiresOn')}>
            {(props) => (
              <Input
                {...props}
                type="date"
                value={expiresOn}
                onChange={(e) => {
                  setExpiresOn(e.target.value);
                  setError(null);
                }}
              />
            )}
          </Field>
        </div>

        <Field label={t('platform.profile.reason')} required>
          {(props) => (
            <Textarea
              {...props}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder={t('platform.profile.licence.reasonPlaceholder')}
              rows={2}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

const STATUS_ORDER: OrgStatus[] = ['ACTIVE', 'TRIAL', 'SUSPENDED'];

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

  // The prototype's target (P:965): a frozen customer is activated, any other is frozen. TRIAL (owner Q724 a) stays
  // reachable as the second choice; the current status is never offered, so the same status cannot be saved (SI-B16).
  const preset: OrgStatus = org.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
  const choices = [preset, ...STATUS_ORDER.filter((s) => s !== org.status && s !== preset)];
  const [status, setStatus] = useState<OrgStatus>(preset);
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
        toast.success(t(`platform.profile.statusModal.saved.${status}`));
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
      title={t(`platform.profile.statusModal.title.${status}`)}
      description={org.name}
      {...PROTO_FRAME}
      dirty={status !== preset || reason.trim() !== ''}
      busy={submit.pending}
      footer={
        <Footer
          formId="platform-status-form"
          okText={t(`platform.profile.statusModal.ok.${status}`)}
          pending={submit.pending}
          danger={status === 'SUSPENDED'}
        />
      }
    >
      <form id="platform-status-form" onSubmit={onSubmit} className="space-y-3" noValidate>
        <p className="text-sm leading-relaxed text-ink-2">
          {t(`platform.profile.statusModal.info.${status}`)}
        </p>

        <Field label={t('platform.profile.statusModal.nextStatus')}>
          {(props) => (
            <Select
              {...props}
              className="min-h-11"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as OrgStatus);
                setError(null);
              }}
            >
              {choices.map((s) => (
                <option key={s} value={s}>
                  {t(`platform.status.${s}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>

        {/* A single-line 44 px input as P:489. */}
        <Field label={t('platform.profile.reason')} required>
          {(props) => (
            <Input
              {...props}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder={t('platform.profile.statusModal.reasonPlaceholder')}
            />
          )}
        </Field>

        <ErrorBox error={error} />
      </form>
    </Modal>
  );
}

// BR-176: phone digits, «+» and spaces, at most 32; region at most 100; name at most 200.
const PHONE = /^[\d+ ]*$/;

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

  const dirty = name !== org.name || phone !== (org.phone ?? '') || region !== (org.region ?? '');

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const next = { name: name.trim(), phone: phone.trim() || null, region: region.trim() || null };
    if (!next.name) {
      setError(t('platform.profile.editModal.nameRequired'));
      return;
    }
    if (!PHONE.test(next.phone ?? '')) {
      setError(t('platform.profile.editModal.phoneInvalid'));
      return;
    }
    if (
      next.name === org.name &&
      next.phone === (org.phone ?? null) &&
      next.region === (org.region ?? null)
    ) {
      setError(t('platform.profile.nothingChanged'));
      return;
    }
    submit.run(async () => {
      try {
        await platformApi.updateOrganization(org.id, next);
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
      description={org.name}
      {...PROTO_FRAME}
      dirty={dirty}
      busy={submit.pending}
      footer={
        <Footer
          formId="platform-edit-org-form"
          okText={t('platform.common.save')}
          pending={submit.pending}
        />
      }
    >
      <form id="platform-edit-org-form" onSubmit={onSubmit} className="space-y-3" noValidate>
        <Field label={t('platform.customers.create.name')} required>
          {(props) => (
            <Input
              {...props}
              value={name}
              maxLength={200}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
            />
          )}
        </Field>
        <Field label={t('platform.customers.create.phone')} showOptional>
          {(props) => (
            <Input
              {...props}
              type="tel"
              value={phone}
              maxLength={32}
              onChange={(e) => {
                setPhone(e.target.value);
                setError(null);
              }}
            />
          )}
        </Field>
        <Field label={t('platform.customers.create.region')} showOptional>
          {(props) => (
            <Input
              {...props}
              value={region}
              maxLength={100}
              onChange={(e) => {
                setRegion(e.target.value);
                setError(null);
              }}
            />
          )}
        </Field>

        <ErrorBox error={error} />
      </form>
    </Modal>
  );
}
