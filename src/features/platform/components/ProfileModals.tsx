import { useState, type SyntheticEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Field, Input, Modal, Select, toast } from '@/shared/ui';
import { invalidateLicenceReads, platformApi, platformKeys } from '../api/platformApi';
import { isPhone, NAME_MAX, PHONE_MAX, reasonProblem, REGION_MAX } from '../lib/limits';
import { addMonthIso, isMoney, todayIso, toQepik } from '../lib/paymentForm';
import type { OrgStatus, PlatformOrgDetail } from '../schemas';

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
 * The prototype's modal frame (P:439-441, P:500) for the status and edit dialogs: 540 px card, 16 px title
 * with the customer as a 12.5 px sub line, buttons at the end (gate SA-B G-2, G-11); also the payment and farm limit
 * dialogs (LIC2a A-13, A-21).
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

/** BR-170 422 `details.field` -> the same words as the form's own check (a21). */
const PAYMENT_FIELD_ERRORS = {
  amount: 'platform.profile.payment.amountBad',
  paidOn: 'platform.profile.payment.paidOnFuture',
  paidUntil: 'platform.profile.payment.paidUntilBefore',
  reference: 'platform.profile.payment.referenceMax',
} as const;

const isPaymentField = (field: unknown): field is keyof typeof PAYMENT_FIELD_ERRORS =>
  typeof field === 'string' && field in PAYMENT_FIELD_ERRORS;

/** LIC2a A-13 .. A-18 (Q734 a, BR-170): one bank transfer; the backend derives paid-until from the records. */
export function RecordPaymentDialog({
  org,
  open,
  onClose,
}: {
  org: Pick<PlatformOrgDetail, 'id' | 'name' | 'licence'>;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const submit = useInFlight();

  // A retry after a failure sends the same key, a corrected transfer or a new form a new one (A-18, a20, a22).
  const retryKey = useRetryKey();
  const [initial] = useState(() => ({
    paidOn: todayIso(),
    paidUntil: addMonthIso(org.licence.paidUntil ?? todayIso()),
  }));
  const [paidOn, setPaidOn] = useState(initial.paidOn);
  const [amount, setAmount] = useState('');
  const [paidUntil, setPaidUntil] = useState(initial.paidUntil);
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);

  const dirty =
    paidOn !== initial.paidOn ||
    amount !== '' ||
    paidUntil !== initial.paidUntil ||
    reference !== '';

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const ref = reference.trim();
    const problem = !paidOn
      ? 'platform.profile.payment.paidOnRequired'
      : paidOn > todayIso()
        ? 'platform.profile.payment.paidOnFuture'
        : amount.trim() === ''
          ? 'platform.profile.payment.amountBad'
          : !isMoney(amount)
            ? 'platform.profile.payment.amountInvalid'
            : toQepik(amount) < 1
              ? 'platform.profile.payment.amountBad'
              : !paidUntil
                ? 'platform.profile.payment.paidUntilRequired'
                : paidUntil < paidOn
                  ? 'platform.profile.payment.paidUntilBefore'
                  : ref.length > 100
                    ? 'platform.profile.payment.referenceMax'
                    : null;
    if (problem !== null) {
      setError(t(problem));
      return;
    }
    submit.run(async () => {
      try {
        const body = { paidOn, amount: toQepik(amount), paidUntil, reference: ref || null };
        await platformApi.recordPayment(org.id, { clientUuid: retryKey(body), ...body });
        await invalidateLicenceReads(queryClient, org.id);
        toast.success(t('platform.profile.payment.recorded'));
        onClose();
      } catch (err) {
        // A payment stored with a lost answer shows behind the form before the next try.
        void invalidateLicenceReads(queryClient, org.id);
        const field = isApiError(err)
          ? (err.details as { field?: unknown } | undefined)?.field
          : undefined;
        setError(
          t(
            isPaymentField(field) ? PAYMENT_FIELD_ERRORS[field] : 'platform.profile.payment.failed',
          ),
        );
      }
    });
  }

  const edit = (set: (value: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setError(null);
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t('platform.profile.licence.recordPayment')}
      description={org.name}
      {...PROTO_FRAME}
      dirty={dirty}
      busy={submit.pending}
      footer={
        <Footer
          formId="platform-payment-form"
          okText={t('platform.common.save')}
          pending={submit.pending}
        />
      }
    >
      <form id="platform-payment-form" onSubmit={onSubmit} className="space-y-3" noValidate>
        <Field label={t('platform.profile.payment.paidOn')} required>
          {(props) => (
            <Input
              {...props}
              type="date"
              max={todayIso()}
              className="min-h-11"
              value={paidOn}
              onChange={edit(setPaidOn)}
            />
          )}
        </Field>
        <Field label={t('platform.profile.payment.amount')} required>
          {(props) => (
            <Input
              {...props}
              inputMode="decimal"
              className="min-h-11"
              value={amount}
              onChange={edit(setAmount)}
            />
          )}
        </Field>
        <Field label={t('platform.profile.licence.paidUntil')} required>
          {(props) => (
            <Input
              {...props}
              type="date"
              className="min-h-11"
              value={paidUntil}
              onChange={edit(setPaidUntil)}
            />
          )}
        </Field>
        <Field label={t('platform.profile.payment.reference')}>
          {(props) => (
            <Input
              {...props}
              className="min-h-11"
              value={reference}
              onChange={edit(setReference)}
            />
          )}
        </Field>
        <ErrorBox error={error} />
      </form>
    </Modal>
  );
}

/** LIC2a A-21 / A-22 (BR-169): the farm limit on its own, the prototype's limit / reason / R-51 order (P:783-789). */
export function FarmLimitDialog({
  org,
  open,
  onClose,
}: {
  org: Pick<PlatformOrgDetail, 'id' | 'name' | 'farmLimit' | 'activeFarmCount'>;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const submit = useInFlight();

  const [farmLimit, setFarmLimit] = useState(String(org.farmLimit));
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const dirty = farmLimit !== String(org.farmLimit) || reason.trim() !== '';
  // Gate A-5: the prototype's − / + stepper (P:464-471), from the typed whole number, within the active farms (R-51)
  // .. 99 (P:1069); typing stays.
  const minLimit = Math.max(1, org.activeFarmCount);
  const current = /^\d+$/.test(farmLimit.trim()) ? Number(farmLimit.trim()) : org.farmLimit;
  function step(by: number) {
    setFarmLimit(String(Math.min(99, Math.max(minLimit, current + by))));
    setError(null);
  }

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    // The prototype's stepper stays within 1 .. 99 (P:1069): a typed decimal or 100 is refused (SI-B14).
    const limitNum = Number(farmLimit.trim());
    if (!/^\d+$/.test(farmLimit.trim()) || limitNum < 1 || limitNum > 99) {
      setError(t('platform.profile.licence.limitInvalid'));
      return;
    }
    const badReason = reasonProblem(reason.trim());
    if (badReason !== null) {
      setError(t(badReason));
      return;
    }
    if (limitNum === org.farmLimit) {
      setError(t('platform.profile.nothingChanged'));
      return;
    }

    submit.run(async () => {
      try {
        await platformApi.updateFarmLimit(org.id, { farmLimit: limitNum, reason: reason.trim() });
        await invalidateLicenceReads(queryClient, org.id);
        toast.success(t('platform.profile.licence.saved'));
        onClose();
      } catch (err) {
        if (isApiError(err) && err.rule === 'R-51') {
          const active =
            (err.details as { activeFarms?: number } | undefined)?.activeFarms ??
            org.activeFarmCount;
          setError(t('platform.profile.licence.r51Error', { count: active }));
        } else if (isApiError(err) && err.rule === 'platform-reason') {
          setError(t('platform.profile.reasonMin'));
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
      title={t('platform.profile.licence.farmLimit')}
      description={org.name}
      {...PROTO_FRAME}
      dirty={dirty}
      busy={submit.pending}
      footer={
        <Footer
          formId="platform-farm-limit-form"
          okText={t('platform.common.save')}
          pending={submit.pending}
        />
      }
    >
      <form id="platform-farm-limit-form" onSubmit={onSubmit} className="space-y-3" noValidate>
        <Field
          label={t('platform.profile.licence.farmLimit')}
          hint={t('platform.profile.licence.activeFarmsHint', { count: org.activeFarmCount })}
        >
          {(props) => (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                className="size-11 shrink-0 p-0 text-lg"
                aria-label={t('platform.profile.licence.limitDec')}
                disabled={current <= minLimit}
                onClick={() => step(-1)}
              >
                −
              </Button>
              <Input
                {...props}
                type="number"
                min={1}
                max={99}
                step={1}
                className="min-h-11 w-20 text-center"
                value={farmLimit}
                onChange={(e) => {
                  setFarmLimit(e.target.value);
                  setError(null);
                }}
              />
              <Button
                type="button"
                variant="secondary"
                className="size-11 shrink-0 p-0 text-lg"
                aria-label={t('platform.profile.licence.limitInc')}
                disabled={current >= 99}
                onClick={() => step(1)}
              >
                +
              </Button>
            </div>
          )}
        </Field>
        <Field label={t('platform.profile.reason')} required>
          {(props) => (
            <Input
              {...props}
              className="min-h-11"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder={t('platform.profile.licence.reasonPlaceholder')}
            />
          )}
        </Field>
        <ErrorBox error={error} />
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
  // reachable as the second choice; the current status is never offered (SI-B16), except TRIAL on a TRIAL customer:
  // that extends the trial with a new date (Q747 a, BR-168).
  const preset: OrgStatus = org.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
  const choices = [
    preset,
    ...STATUS_ORDER.filter((s) => s !== preset && (s !== org.status || s === 'TRIAL')),
  ];
  // «Sınaq bitir» (Q737 a): empty from Aktiv / Dondurulub, the current date on a TRIAL customer (Q747 a).
  const initialTrialUntil = org.status === 'TRIAL' ? (org.trialUntil ?? '') : '';
  const [status, setStatus] = useState<OrgStatus>(preset);
  const [trialUntil, setTrialUntil] = useState(initialTrialUntil);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const trial = status === 'TRIAL';
  // The words of a TRIAL -> TRIAL write: «Sınaq müddətini uzat» / «Uzat» / «Sınaq müddəti uzadıldı».
  const wordKey = trial && org.status === 'TRIAL' ? 'EXTEND' : status;

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const problem = !trial
      ? null
      : !trialUntil
        ? 'platform.profile.statusModal.trialRequired'
        : org.status === 'TRIAL' && trialUntil === org.trialUntil
          ? 'platform.profile.nothingChanged'
          : trialUntil < todayIso()
            ? 'platform.profile.statusModal.trialPast'
            : null;
    if (problem !== null) {
      setError(t(problem));
      return;
    }
    const badReason = reasonProblem(reason.trim());
    if (badReason !== null) {
      setError(t(badReason));
      return;
    }
    submit.run(async () => {
      try {
        await platformApi.updateStatus(org.id, {
          status,
          reason: reason.trim(),
          ...(trial ? { trialUntil } : {}),
        });
        await queryClient.invalidateQueries({ queryKey: platformKeys.organization(org.id) });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'organizations'] });
        await queryClient.invalidateQueries({ queryKey: platformKeys.statistics });
        await queryClient.invalidateQueries({ queryKey: platformKeys.alerts(8) });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t(`platform.profile.statusModal.saved.${wordKey}`));
        onClose();
      } catch (err) {
        // BR-168 422 on trialUntil -> the form's own words by rule (c14).
        const field = isApiError(err)
          ? (err.details as { field?: unknown } | undefined)?.field
          : undefined;
        setError(
          t(
            field !== 'trialUntil'
              ? 'platform.profile.statusModal.failed'
              : isApiError(err) && err.rule === 'platform-trial-until-past'
                ? 'platform.profile.statusModal.trialPast'
                : 'platform.profile.statusModal.trialRequired',
          ),
        );
      }
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t(`platform.profile.statusModal.title.${wordKey}`)}
      description={org.name}
      {...PROTO_FRAME}
      dirty={status !== preset || trialUntil !== initialTrialUntil || reason.trim() !== ''}
      busy={submit.pending}
      footer={
        <Footer
          formId="platform-status-form"
          okText={t(`platform.profile.statusModal.ok.${wordKey}`)}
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

        {trial && (
          <Field label={t('platform.profile.statusModal.trialUntil')} required>
            {(props) => (
              <Input
                {...props}
                type="date"
                min={todayIso()}
                className="min-h-11"
                value={trialUntil}
                onChange={(e) => {
                  setTrialUntil(e.target.value);
                  setError(null);
                }}
              />
            )}
          </Field>
        )}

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
    if (next.phone !== null && !isPhone(next.phone)) {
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
              maxLength={NAME_MAX}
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
              maxLength={PHONE_MAX}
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
              maxLength={REGION_MAX}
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
