import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatDateTime, formatMoney } from '@/shared/lib/format';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  ListSkeleton,
  Textarea,
  toast,
} from '@/shared/ui';
import { invalidateLicenceReads, platformApi, platformKeys } from '../api/platformApi';
import type { PlatformOrgDetail, PlatformPayment } from '../schemas';
import { PlatformPager } from './PlatformPager';

/** BR-170 «List» paging proposal: 25 a page (A-11). */
const PAGE_SIZE = 25;

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 font-semibold text-ink tnum">{value}</div>
    </div>
  );
}

/**
 * The profile «Lisenziya» tab without its journal section (LIC2a A-6 .. A-11, A-19, A-20; Q733 .. Q735): the backend's
 * paid-until figures, the two action buttons and the payment records with their void flow.
 */
export function LicenceTab({
  org,
  onRecordPayment,
  onChangeLimit,
}: {
  org: PlatformOrgDetail;
  /** LIC2a3 brings the record dialog; until then the button stays disabled. */
  onRecordPayment?: () => void;
  onChangeLimit: () => void;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [voiding, setVoiding] = useState<PlatformPayment | null>(null);
  const { daysLeft, paidUntil, lastPaidOn } = org.licence;

  const paymentsQuery = useQuery({
    queryKey: platformKeys.payments(org.id, page),
    queryFn: ({ signal }) => platformApi.payments(org.id, { page, limit: PAGE_SIZE }, signal),
  });

  return (
    <>
      <Card className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4 p-4">
        <Cell
          label={t('platform.profile.licence.paidUntil')}
          value={paidUntil ? formatDate(paidUntil) : '—'}
        />
        <Cell
          label={t('platform.profile.licence.left')}
          value={
            daysLeft === null
              ? '—'
              : daysLeft < 0
                ? t('platform.licences.daysAgo', { days: -daysLeft })
                : t('platform.licences.daysLeft', { days: daysLeft })
          }
        />
        <Cell
          label={t('platform.profile.licence.lastPaid')}
          value={lastPaidOn ? formatDate(lastPaidOn) : '—'}
        />
        {org.trialUntil && (
          <Cell
            label={t('platform.profile.licence.trialEnds')}
            value={formatDate(org.trialUntil)}
          />
        )}
        <Cell
          label={t('platform.profile.licence.farmUse')}
          value={`${org.activeFarmCount} / ${org.farmLimit}`}
        />
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <h2 className="me-auto text-sm font-semibold text-ink">
            {t('platform.profile.licence.paymentsTitle')}
          </h2>
          <Button
            size="lg"
            className="min-h-11"
            disabled={!onRecordPayment}
            onClick={onRecordPayment}
          >
            {t('platform.profile.licence.recordPayment')}
          </Button>
          <Button size="lg" variant="secondary" className="min-h-11" onClick={onChangeLimit}>
            {t('platform.profile.licence.changeLimit')}
          </Button>
        </div>
        {paymentsQuery.isPending ? (
          <div className="p-4">
            <ListSkeleton rows={3} />
          </div>
        ) : paymentsQuery.isError ? (
          <div className="p-4">
            <ErrorState error={paymentsQuery.error} onRetry={() => void paymentsQuery.refetch()} />
          </div>
        ) : paymentsQuery.data.meta.total === 0 ? (
          <div className="p-6">
            <EmptyState title={t('platform.profile.licence.paymentsEmpty')} />
          </div>
        ) : (
          <>
            <ul data-testid="lic-payments" className="divide-y divide-border text-sm">
              {paymentsQuery.data.items.map((p) => (
                <li key={p.id} className="flex flex-wrap items-start gap-2 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className={cn('text-ink tnum', p.voidedAt && 'text-muted line-through')}>
                      {[
                        formatDate(p.paidOn),
                        formatMoney(p.amount),
                        t('platform.profile.licence.paidUntilShort', {
                          date: formatDate(p.paidUntil),
                        }),
                        p.reference,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                    <div className="mt-0.5 text-xs text-muted tnum">
                      {p.createdBy.name} · {formatDateTime(p.createdAt)}
                    </div>
                    {p.voidedAt && (
                      <div className="mt-0.5 text-xs text-danger">
                        {t('platform.profile.licence.voidedLine', {
                          by: p.voidedBy?.name ?? '—',
                          at: formatDateTime(p.voidedAt),
                          reason: p.voidReason ?? '—',
                        })}
                      </div>
                    )}
                  </div>
                  {!p.voidedAt && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="min-h-11"
                      onClick={() => setVoiding(p)}
                    >
                      {t('platform.profile.licence.voidAction')}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {paymentsQuery.data.meta.total > PAGE_SIZE && (
              <PlatformPager
                page={page}
                limit={PAGE_SIZE}
                total={paymentsQuery.data.meta.total}
                onPage={setPage}
              />
            )}
          </>
        )}
      </Card>

      {voiding && (
        <VoidPaymentDialog orgId={org.id} payment={voiding} onClose={() => setVoiding(null)} />
      )}
    </>
  );
}

/** A-19 / A-20 (Q735 a): the record stays, marked; reason 5 .. 500 as BR-168. */
function VoidPaymentDialog({
  orgId,
  payment,
  onClose,
}: {
  orgId: string;
  payment: PlatformPayment;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [failed, setFailed] = useState(false);

  async function confirm() {
    const text = reason.trim();
    if (text.length < 5 || text.length > 500) {
      setReasonError(
        t(text.length < 5 ? 'platform.profile.reasonMin' : 'platform.profile.licence.reasonMax'),
      );
      return;
    }
    setFailed(false);
    try {
      await platformApi.voidPayment(orgId, payment.id, { reason: text });
      await invalidateLicenceReads(queryClient, orgId);
      toast.success(t('platform.profile.licence.voided'));
      onClose();
    } catch (err) {
      if (isApiError(err) && err.rule === 'platform-payment-voided') {
        toast.error(t('platform.profile.licence.alreadyVoided'));
        await invalidateLicenceReads(queryClient, orgId);
        onClose();
      } else if (isApiError(err) && err.rule === 'platform-reason') {
        setReasonError(t('platform.profile.reasonMin'));
      } else {
        setFailed(true);
      }
    }
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={t('platform.profile.licence.voidTitle')}
      confirmLabel={t('platform.profile.licence.voidAction')}
      cancelLabel={t('platform.profile.licence.voidCancel')}
      onConfirm={confirm}
      dirty={reason !== ''}
      grows
    >
      <p>
        {t('platform.profile.licence.voidText', {
          paidOn: formatDate(payment.paidOn),
          amount: formatMoney(payment.amount),
          paidUntil: formatDate(payment.paidUntil),
        })}
      </p>
      <Field label={t('platform.profile.reason')} required error={reasonError}>
        {(props) => (
          <Textarea
            {...props}
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setReasonError(undefined);
            }}
          />
        )}
      </Field>
      {failed && (
        <p role="alert" className="text-sm text-danger">
          {t('platform.profile.licence.voidFailed')}
        </p>
      )}
    </ConfirmDialog>
  );
}
