import { useQueryClient } from '@tanstack/react-query';
import { XCircle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDate } from '@/shared/lib/format';
import { ConfirmDialog, Field, Input, toast } from '@/shared/ui';
import { irrigationKeys, useCancelLogMutation } from '../api/irrigationApi';
import { hoursText } from '../format';
import type { JournalRow } from '../schemas';

/** Backend `IRRIGATION_LIMIT` reason 3 .. 200 (P:10406 `trim().length >= 3`). */
const REASON_MIN = 3;
const REASON_MAX = 200;

/**
 * «Suvarma qeydini ləğv et» (P:2445-2450, P:10405-10411): a module log with a reason; it stays in the journal struck
 * through and leaves the sums. Escape and an outside click keep it open (no overlay handler, live).
 */
export function CancelLogDialog({
  row,
  parcelName,
  onClose,
}: {
  row: JournalRow;
  parcelName: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(row.farmId));
  const client = useQueryClient();
  const cancel = useCancelLogMutation();
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();

  const confirm = () =>
    cancel.mutateAsync(
      { logId: row.id, body: { farmId: row.farmId, reason: trimmed } },
      {
        onSuccess: () => {
          toast.success(t('irrigation.cancel.done'));
          onClose();
        },
        onError: (error) => {
          toast.error(t(errorMessageKey(error)));
          // 409: someone cancelled it meanwhile; the journal shows the row as it is now.
          if (isApiError(error) && error.status === 409) {
            onClose();
            void client.invalidateQueries({ queryKey: irrigationKeys.all });
          }
        },
      },
    );

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      dismissible={false}
      // 440 wide as the prototype card (P:2445 `max-width:440px`).
      width="salaryStart"
      title={t('irrigation.cancel.title')}
      icon={<XCircle aria-hidden className="size-4" />}
      confirmLabel={t('irrigation.cancel.confirm')}
      cancelLabel={t('irrigation.cancel.close')}
      isBlocked={trimmed.length < REASON_MIN}
      onConfirm={confirm}
    >
      <div className="text-body text-ink-2 tabular-nums">
        {t('irrigation.cancel.line', {
          parcel: parcelName,
          date: formatDate(row.day),
          hours: hoursText(row.hoursMilli),
        })}
      </div>
      <Field label={t('irrigation.cancel.reason')} required>
        {(control) => (
          <Input
            {...control}
            maxLength={REASON_MAX}
            placeholder={t('irrigation.cancel.placeholder', vars)}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        )}
      </Field>
      <p className="text-badge text-muted">{t('irrigation.cancel.note')}</p>
    </ConfirmDialog>
  );
}
