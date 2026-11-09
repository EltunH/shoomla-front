import { X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useFarmLockDates, useSelectedFarm } from '@/features/farm-scope';
import { todayIso } from '@/features/plantings';
import { usePartyPickerQuery } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Field, Input, Modal, Select, toast } from '@/shared/ui';
import {
  useCancelOpeningBalanceMutation,
  useCreateOpeningBalanceMutation,
} from '../api/useFinanceMutations';
import { useOpeningBalancesQuery } from '../api/useFinanceQueries';
import { financePermissions } from '../permissions';
import type { OpeningBalance } from '../types';

type Direction = OpeningBalance['direction'];

const REASON_MIN = 3;
// Prototype control sizes (live S-3, S-4, S-6): 44px, radius 9, 14px; labels 12px / 600.
const CONTROL = 'min-h-11 rounded-control px-3 py-[10px] text-input';
const TOGGLE =
  'min-h-10 flex-1 cursor-pointer rounded-[8px] border text-[13px] font-semibold transition-colors';

/**
 * A typed manat amount as the prototype reads it (`_pnum`, live B1-7): spaces dropped, comma or point, any decimals;
 * qepik rounded half up on the decimal digits («12,345» → 1 235). null when it is no positive number.
 */
function parseManat(text: string): number | null {
  const plain = text.replace(/[\s\u00a0]/g, '').replace(',', '.');
  const match = /^(\d+)(?:\.(\d+))?$/.exec(plain);
  if (!match) return null;
  const digits = (match[2] ?? '').padEnd(3, '0');
  const qepik =
    Number(match[1]) * 100 + Number(digits.slice(0, 2)) + (Number(digits[2]) >= 5 ? 1 : 0);
  return qepik > 0 ? qepik : null;
}

type OpeningBalanceDialogProps = {
  farmId: string;
  farmName: string;
  /** Alacaq opens on «Bizə borcludur», Verəcək on «Biz borcluyuq» (P:15892). */
  initialDirection: Direction;
  onClose: () => void;
};

/**
 * «İlkin borc qalığı» (audit F-1, map Finance Kassa Logic.md §7, P:3325-3368, P:15889-15915): a party debt from before
 * the system, to the party balance only. The form, the farm's list and the cancel with a reason in one card; Escape
 * and an outside click keep it open (live B1-12). The backend writes, checks and books it (AN-167).
 */
export function OpeningBalanceDialog({
  farmId,
  farmName,
  initialDirection,
  onClose,
}: OpeningBalanceDialogProps) {
  const { t } = useTranslation();
  const [direction, setDirection] = useState<Direction>(initialDirection);
  const [partyId, setPartyId] = useState('');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(todayIso);
  const [note, setNote] = useState('');
  const [clientUuid, setClientUuid] = useState(() => crypto.randomUUID());
  const [cancelling, setCancelling] = useState<OpeningBalance | null>(null);
  const [reason, setReason] = useState('');
  const list = useOpeningBalancesQuery(farmId);
  const customers = usePartyPickerQuery(farmId, 'CUSTOMER');
  const suppliers = usePartyPickerQuery(farmId, 'SUPPLIER');
  const landowners = usePartyPickerQuery(farmId, 'LANDOWNER');
  const lockDate = useFarmLockDates([farmId])?.[0] ?? null;
  const create = useCreateOpeningBalanceMutation();
  const cancel = useCancelOpeningBalanceMutation();
  const inFlight = useInFlight();

  const parties =
    direction === 'IN'
      ? (customers.data ?? [])
      : [...(suppliers.data ?? []), ...(landowners.data ?? [])];
  const amount = parseManat(amountText);
  const rows = list.data ?? [];
  const twin = rows.find(
    (row) => row.status === 'ACTIVE' && row.partyId === partyId && row.direction === direction,
  );
  // The first unmet rule, shown live from the open like the prototype (P:15896-15903, live B1-4).
  const error = !partyId
    ? t('finance.opening.errors.party')
    : amount === null
      ? t('finance.opening.errors.amount')
      : !date
        ? t('finance.opening.errors.dateEmpty')
        : date > todayIso()
          ? t('finance.opening.errors.dateFuture')
          : twin
            ? t('finance.opening.errors.duplicate', { amount: formatMoney(twin.amount) })
            : lockDate !== null && date <= lockDate
              ? t('finance.opening.errors.locked')
              : null;

  const switchDirection = (next: Direction) => {
    setDirection(next);
    setPartyId('');
  };

  const save = () => {
    if (error || amount === null) return;
    return create.mutateAsync(
      {
        farmId,
        partyId,
        direction,
        amount,
        businessDate: date,
        note: note.trim() || null,
        clientUuid,
      },
      {
        onSuccess: () => {
          toast.success(t('finance.opening.saved'));
          // The direction and date stay for the next one (P:15908).
          setPartyId('');
          setAmountText('');
          setNote('');
          setClientUuid(crypto.randomUUID());
        },
        onError: (failure) => toast.error(t(errorMessageKey(failure))),
      },
    );
  };

  const confirmCancel = () => {
    if (!cancelling || reason.trim().length < REASON_MIN) return;
    return cancel.mutateAsync(
      { id: cancelling.id, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success(t('finance.opening.cancelled'));
          setCancelling(null);
          setReason('');
        },
        onError: (failure) => {
          toast.error(t(errorMessageKey(failure)));
          // Gone or voided elsewhere: the list re-reads, the view goes back to the form.
          if (isApiError(failure) && (failure.status === 404 || failure.status === 409)) {
            setCancelling(null);
          }
        },
      },
    );
  };

  const closeButton = (
    <button
      type="button"
      aria-label={t('common.actions.close')}
      onClick={onClose}
      disabled={inFlight.pending}
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-divider text-ink-3 disabled:cursor-not-allowed"
    >
      <X aria-hidden className="size-[18px]" />
    </button>
  );

  return (
    <Modal
      open
      // Escape and an outside click keep it (live B1-12); × and «Bağla» close.
      onOpenChange={() => undefined}
      width="large"
      variant="card"
      title={t('finance.opening.title', { farm: farmName })}
      description={<span className="block leading-[18px]">{t('finance.opening.text')}</span>}
      headerAction={closeButton}
    >
      {/* 16px under the header (P:3333 margin-top), 18px card padding at the bottom (P:3328). */}
      <div className="mt-0.5 -mb-0.5">
        {cancelling ? (
          <div className="flex flex-col gap-3">
            <p className="text-[13px] font-semibold text-ink">
              {t('finance.opening.cancelTitle', {
                party: cancelling.partyName,
                amount: formatMoney(cancelling.amount),
              })}
            </p>
            <p className="rounded-control border border-warning-border bg-warning-tint px-[11px] py-2 text-[12px] leading-[18px] text-warning">
              {t('finance.opening.cancelWarn')}
            </p>
            <Field label={t('finance.opening.reason')} size="compact">
              {(control) => (
                <Input
                  {...control}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className={CONTROL}
                />
              )}
            </Field>
            <div className="flex justify-end gap-[10px]">
              <Button
                variant="secondary"
                size="lg"
                className="min-h-11"
                onClick={() => {
                  setCancelling(null);
                  setReason('');
                }}
                disabled={inFlight.pending}
              >
                {t('finance.opening.back')}
              </Button>
              <Button
                size="lg"
                className="min-h-11"
                onClick={() => inFlight.run(confirmCancel)}
                disabled={reason.trim().length < REASON_MIN}
                loading={inFlight.pending}
              >
                {t('finance.opening.cancelConfirm')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div>
              <p className="mb-1.5 text-label font-semibold text-ink-2">
                {t('finance.opening.direction')}
              </p>
              <div className="flex gap-2">
                {(['IN', 'OUT'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={direction === value}
                    onClick={() => switchDirection(value)}
                    className={cn(
                      TOGGLE,
                      direction === value
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-border bg-surface text-ink-2',
                    )}
                  >
                    {t(value === 'IN' ? 'finance.opening.in' : 'finance.opening.out')}
                  </button>
                ))}
              </div>
            </div>
            <Field
              label={t(direction === 'IN' ? 'finance.opening.partyIn' : 'finance.opening.partyOut')}
              size="compact"
              required
            >
              {(control) => (
                <Select
                  {...control}
                  value={partyId}
                  onChange={(event) => setPartyId(event.target.value)}
                  className={CONTROL}
                >
                  <option value="">{t('finance.opening.partyPlaceholder')}</option>
                  {parties.map((party) => (
                    <option key={party.id} value={party.id}>
                      {party.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('finance.opening.amount')} size="compact" required>
                {(control) => (
                  <Input
                    {...control}
                    inputMode="decimal"
                    value={amountText}
                    onChange={(event) => setAmountText(event.target.value)}
                    placeholder={t('finance.opening.amountPlaceholder')}
                    className={CONTROL}
                  />
                )}
              </Field>
              <Field label={t('finance.opening.date')} size="compact" required>
                {(control) => (
                  <Input
                    {...control}
                    type="date"
                    max={todayIso()}
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    className={CONTROL}
                  />
                )}
              </Field>
            </div>
            <Field label={t('finance.opening.note')} size="compact">
              {(control) => (
                <Input
                  {...control}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t('finance.opening.notePlaceholder')}
                  className={CONTROL}
                />
              )}
            </Field>
            {error && (
              // The amber box of P:3352.
              <p
                role="status"
                className="rounded-control border border-warning-border bg-warning-tint px-[11px] py-2 text-label text-warning"
              >
                {error}
              </p>
            )}
            <div className="flex justify-end gap-[10px]">
              <Button
                variant="secondary"
                size="lg"
                className="min-h-11"
                onClick={onClose}
                disabled={inFlight.pending}
              >
                {t('finance.opening.close')}
              </Button>
              <Button
                size="lg"
                className="min-h-11"
                onClick={() => inFlight.run(save)}
                disabled={error !== null}
                loading={inFlight.pending}
              >
                {t('finance.opening.save')}
              </Button>
            </div>
          </div>
        )}
        {rows.length > 0 && (
          <div className="mt-[18px]">
            <p
              id={`opening-list-${farmId}`}
              className="text-[11px] font-bold tracking-[.03em] text-subtle"
            >
              {t('finance.opening.listTitle')}
            </p>
            <ul aria-labelledby={`opening-list-${farmId}`} className="flex flex-col">
              {rows.map((row) => (
                // P:15900: every row ruled on top, a voided one at .55.
                <li
                  key={row.id}
                  className={cn(
                    'flex items-start gap-[10px] border-t border-divider py-[10px]',
                    row.status === 'VOID' && 'opacity-55',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink">{row.partyName}</p>
                    <p className="text-[11.5px] text-muted">
                      {[
                        t(
                          row.direction === 'IN'
                            ? 'finance.opening.rowIn'
                            : 'finance.opening.rowOut',
                        ),
                        formatDate(row.businessDate),
                        row.note,
                        row.status === 'VOID'
                          ? t('finance.opening.voided', { reason: row.voidReason ?? '' })
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span className="text-[13px] font-bold whitespace-nowrap text-ink tnum">
                    {formatMoney(row.amount)}
                  </span>
                  {row.status === 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() => {
                        setCancelling(row);
                        setReason('');
                      }}
                      disabled={inFlight.pending}
                      className="min-h-9 shrink-0 cursor-pointer rounded-[8px] border border-danger-border bg-surface px-[10px] text-label font-semibold text-danger-strong disabled:cursor-not-allowed"
                    >
                      {t('finance.opening.cancel')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}

/**
 * «+ İlkin qalıq» in the Alacaq / Verəcək header (P:2115, P:2134; live S-1): only for a writer with one orchard
 * picked (`obCan`, P:15891).
 */
export function OpeningBalanceButton({ direction }: { direction: Direction }) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farm } = useSelectedFarm();
  const [isOpen, setOpen] = useState(false);
  if (!farm || !financePermissions(role).canWrite) return null;
  return (
    <>
      <button
        type="button"
        title={t('finance.opening.buttonTitle')}
        onClick={() => setOpen(true)}
        className="min-h-8 cursor-pointer rounded-[8px] border border-border bg-surface px-[10px] py-1.5 text-label font-semibold text-ink-2 hover:bg-canvas"
      >
        {t('finance.opening.button')}
      </button>
      {isOpen && (
        <OpeningBalanceDialog
          farmId={farm.id}
          farmName={farm.name}
          initialDirection={direction}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
