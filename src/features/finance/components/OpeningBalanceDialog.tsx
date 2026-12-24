import { X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAccess, useFarmLockDates, useSelectedFarm } from '@/features/farm-scope';
import { todayIso } from '@/features/plantings';
import { usePartyPickerQuery } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { Button, DialogClose, ErrorState, Field, Input, Modal, Select, toast } from '@/shared/ui';
import {
  useCancelOpeningBalanceMutation,
  useCreateOpeningBalanceMutation,
} from '../api/useFinanceMutations';
import { useOpeningBalancesQuery } from '../api/useFinanceQueries';
import { financePermissions } from '../permissions';
import { moneyText } from '../records';
import { MAX_RECORD_AMOUNT } from '../schemas';
import type { OpeningBalance } from '../types';

type Direction = OpeningBalance['direction'];
/** The backend's refusal of a second live record of a farm × party × direction (openapi POST description). */
const PAIR_TAKEN = '3.9.5-opening-balance';

const REASON_MIN = 3;
// Prototype control sizes (live S-3, S-4, S-6): 44px, radius 9, 14px; labels 12px / 600.
const CONTROL = 'min-h-11 rounded-control px-3 py-[10px] text-input';
const TOGGLE =
  'min-h-10 flex-1 cursor-pointer rounded-[8px] border text-[13px] font-semibold transition-colors';

/**
 * A typed manat amount as the prototype reads it (`_pnum`, P:8379-8381; gate G-2): spaces between thousands dropped;
 * with both «,» and «.» the last one is the decimal point; several of one kind are thousands («1.234.567»), a single
 * one is the decimal point. Qepik rounded half up («12,345» → 1 235). App decision (gate G-3): anything else in the
 * text («12abc», «+5», «1e3») is refused where the prototype keeps the leading number. null when it is no positive amount.
 */
function parseManat(text: string): number | null {
  const plain = text.replace(/(\d)[\s\u00a0\u202f]+(?=\d{3}(?!\d))/g, '$1').trim();
  if (!/^[\d.,]+$/.test(plain) || !/\d/.test(plain)) return null;
  const comma = plain.lastIndexOf(',');
  const point = plain.lastIndexOf('.');
  const count = (mark: string) => plain.split(mark).length - 1;
  let normal = plain;
  if (comma >= 0 && point >= 0) {
    const at = Math.max(comma, point);
    normal = `${plain.slice(0, at).replace(/[.,]/g, '')}.${plain.slice(at + 1).replace(/[.,]/g, '')}`;
  } else if (comma >= 0) {
    normal = count(',') > 1 ? plain.replace(/,/g, '') : plain.replace(',', '.');
  } else if (count('.') > 1) {
    normal = plain.replace(/\./g, '');
  }
  const match = /^(\d*)(?:\.(\d*))?$/.exec(normal);
  if (!match) return null;
  const digits = (match[2] ?? '').padEnd(3, '0');
  const qepik =
    Number(match[1] || 0) * 100 + Number(digits.slice(0, 2)) + (Number(digits[2]) >= 5 ? 1 : 0);
  return qepik > 0 ? qepik : null;
}

type OpeningBalanceDialogProps = {
  farmId: string;
  farmName: string;
  /** Alacaq opens on «Bizə borcludur» (RECEIVABLE), Verəcək on «Biz borcluyuq» (PAYABLE) (P:15913). */
  initialDirection: Direction;
  onClose: () => void;
};

/**
 * «İlkin borc qalığı» (audit F-1, map Finance Kassa Logic.md §7, P:3325-3368, P:15889-15915): a party debt from before
 * the system, to the party balance only. The form, the farm's list and the cancel with a reason in one card; it
 * closes by the owner's one rule (Q717 a). The backend writes, checks and books it (AN-167).
 */
export function OpeningBalanceDialog({
  farmId,
  farmName,
  initialDirection,
  onClose,
}: OpeningBalanceDialogProps) {
  const { t } = useTranslation();
  // A record's cancel also needs Maliyyə «Silə bilər» (owner Q580 a; BG1b G-31).
  const { canDelete } = financePermissions(useAccess());
  const [direction, setDirection] = useState<Direction>(initialDirection);
  const [partyId, setPartyId] = useState('');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(todayIso);
  const [note, setNote] = useState('');
  const retryKey = useRetryKey();
  // Counts the saves: the same record written again after its cancel is a new one.
  const [saves, setSaves] = useState(0);
  const [cancelling, setCancelling] = useState<OpeningBalance | null>(null);
  const [reason, setReason] = useState('');
  // The pair the backend refused as taken (a record the list did not show yet), until the party or direction changes.
  const [taken, setTaken] = useState<{ partyId: string; direction: Direction } | null>(null);
  // Owner Q717 a: a record or a cancel reason typed and not saved asks before the card closes; a save starts the next
  // record from the direction and date it keeps.
  const [start, setStart] = useState({ direction: initialDirection, date });
  const dirty =
    partyId !== '' ||
    amountText.trim() !== '' ||
    note.trim() !== '' ||
    reason.trim() !== '' ||
    direction !== start.direction ||
    date !== start.date;
  const list = useOpeningBalancesQuery(farmId);
  const customers = usePartyPickerQuery(farmId, 'CUSTOMER');
  const suppliers = usePartyPickerQuery(farmId, 'SUPPLIER');
  const landowners = usePartyPickerQuery(farmId, 'LANDOWNER');
  const lockDate = useFarmLockDates([farmId])?.[0] ?? null;
  const create = useCreateOpeningBalanceMutation();
  const cancel = useCancelOpeningBalanceMutation();
  const inFlight = useInFlight();

  const parties =
    direction === 'RECEIVABLE'
      ? (customers.data ?? [])
      : [...(suppliers.data ?? []), ...(landowners.data ?? [])];
  const amount = parseManat(amountText);
  const rows = list.data ?? [];
  const twin = rows.find(
    (row) => row.status === 'CONFIRMED' && row.partyId === partyId && row.direction === direction,
  );
  // The first unmet rule, shown live from the open like the prototype (P:15896, live B1-4).
  // No list, or a list whose re-read failed: the duplicate check cannot run (gate G-4, R2-1).
  const error =
    !list.data || list.isError
      ? ''
      : !partyId
        ? t('finance.opening.errors.party')
        : amount === null
          ? t('finance.opening.errors.amount')
          : amount > MAX_RECORD_AMOUNT
            ? t('validation.overLimit')
            : !date
              ? t('finance.opening.errors.dateEmpty')
              : date > todayIso()
                ? t('finance.opening.errors.dateFuture')
                : twin
                  ? t('finance.opening.errors.duplicate', { amount: moneyText(twin.amount) })
                  : taken?.partyId === partyId && taken.direction === direction
                    ? t('finance.opening.errors.taken')
                    : lockDate !== null && date <= lockDate
                      ? t('finance.opening.errors.locked')
                      : null;

  const switchDirection = (next: Direction) => {
    setDirection(next);
    setPartyId('');
  };

  const save = () => {
    if (error !== null || amount === null) return;
    const body = {
      farmId,
      partyId,
      direction,
      amount,
      businessDate: date,
      // An optional key the backend does not take as null: left out when empty.
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    return create.mutateAsync(
      { ...body, clientUuid: retryKey({ ...body, saves }) },
      {
        onSuccess: () => {
          toast.success(t('finance.opening.saved'));
          // The direction and date stay for the next one (P:15909): its start values.
          setStart({ direction, date });
          setPartyId('');
          setAmountText('');
          setNote('');
          setSaves((count) => count + 1);
        },
        onError: (failure) => {
          if (isApiError(failure) && failure.rule === PAIR_TAKEN) setTaken({ partyId, direction });
          else toast.error(t(errorMessageKey(failure)));
        },
      },
    );
  };

  const confirmCancel = () => {
    if (!cancelling || reason.trim().length < REASON_MIN) return;
    return cancel.mutateAsync(
      { id: cancelling.id, farmId: cancelling.farmId, reason: reason.trim() },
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
    <DialogClose asChild>
      <button
        type="button"
        aria-label={t('common.actions.close')}
        disabled={inFlight.pending}
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-divider text-ink-3 disabled:cursor-not-allowed"
      >
        <X aria-hidden className="size-[18px]" />
      </button>
    </DialogClose>
  );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={inFlight.pending}
      width="large"
      variant="card"
      title={t('finance.opening.title', { farm: farmName })}
      description={<span className="block leading-[18px]">{t('finance.opening.text')}</span>}
      headerAction={closeButton}
    >
      {/* 16px under the header (P:3334 margin-top), 18px card padding at the bottom (P:3328). */}
      <div className="mt-0.5 -mb-0.5">
        {cancelling ? (
          <div className="flex flex-col gap-3">
            <p className="text-[13px] font-semibold text-ink">
              {t('finance.opening.cancelTitle', {
                party: cancelling.partyName,
                amount: moneyText(cancelling.amount),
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
                  maxLength={200}
                  onChange={(event) => setReason(event.target.value)}
                  className={CONTROL}
                />
              )}
            </Field>
            <div className="flex justify-end gap-[10px]">
              <Button
                variant="secondary"
                size="lg"
                // P:3343, P:3351: no hover change.
                className="min-h-11 hover:brightness-100"
                onClick={() => {
                  setCancelling(null);
                  setReason('');
                }}
                disabled={inFlight.pending}
              >
                {t('finance.opening.back')}
              </Button>
              <Button
                variant="danger"
                size="lg"
                // P:17123: red, no hover change.
                className="min-h-11 hover:bg-danger"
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
                {(['RECEIVABLE', 'PAYABLE'] as const).map((value) => (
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
                    {t(value === 'RECEIVABLE' ? 'finance.opening.in' : 'finance.opening.out')}
                  </button>
                ))}
              </div>
            </div>
            <Field
              label={t(
                direction === 'RECEIVABLE' ? 'finance.opening.partyIn' : 'finance.opening.partyOut',
              )}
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
                  maxLength={2000}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t('finance.opening.notePlaceholder')}
                  className={CONTROL}
                />
              )}
            </Field>
            {list.isError && (
              // Gate G-4: without the list the duplicate check cannot run, so «Yaz» stays off.
              <ErrorState error={list.error} onRetry={() => void list.refetch()} />
            )}
            {error && (
              // The amber box of P:3342.
              <p
                role="status"
                className="rounded-control border border-warning-border bg-warning-tint px-[11px] py-2 text-label text-warning"
              >
                {error}
              </p>
            )}
            <div className="flex justify-end gap-[10px]">
              <DialogClose asChild>
                <Button
                  variant="secondary"
                  size="lg"
                  // P:3343, P:3351: no hover change.
                  className="min-h-11 hover:brightness-100"
                  disabled={inFlight.pending}
                >
                  {t('finance.opening.close')}
                </Button>
              </DialogClose>
              <Button
                size="lg"
                // P:17120: no hover change.
                className="min-h-11 hover:bg-brand-600"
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
                          row.direction === 'RECEIVABLE'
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
                    {moneyText(row.amount)}
                  </span>
                  {row.status === 'CONFIRMED' && canDelete && (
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
  const access = useAccess();
  const { farm } = useSelectedFarm();
  const [isOpen, setOpen] = useState(false);
  if (!farm || !financePermissions(access).canWrite) return null;
  return (
    <>
      <button
        type="button"
        title={t('finance.opening.buttonTitle')}
        onClick={() => setOpen(true)}
        className="min-h-8 cursor-pointer rounded-[8px] border border-border bg-surface px-[10px] py-1.5 text-label font-semibold text-ink-2 hover:brightness-[0.955]"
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
