import { useQuery } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { formatMoney } from '@/shared/lib/format';
import { Button, ErrorState, Modal, Skeleton } from '@/shared/ui';
import { partiesApi, partyKeys } from '../api/partiesApi';
import type { Party } from '../types';
import { PartyBalance } from './PartyBalance';

type PartyDetailDialogProps = {
  party: Party | null;
  farmName: string;
  onOpenChange: (open: boolean) => void;
  canWrite: boolean;
  canDelete: boolean;
  onEdit: (party: Party) => void;
  onDelete: (party: Party) => void;
};

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    // Measured on the prototype (L4104-4107): 130px label column, 14px gap, faint row divider.
    <div className="grid grid-cols-[130px_1fr] gap-[14px] border-b border-canvas py-2">
      <dt className="text-label font-semibold text-muted">{label}</dt>
      <dd className="text-body leading-normal break-words text-ink-2">{children}</dd>
    </div>
  );
}

const RELATED = {
  CUSTOMER: ['sales', 'openCredit', 'paymentsIn'],
  SUPPLIER: ['purchases', 'expenses', 'paymentsOut'],
  LANDOWNER: ['purchases', 'expenses', 'paymentsOut'],
} as const;

/**
 * «Əlaqəli qeydlər — canlı» (P:4202-4212, P:9843-9854): the backend's summary of the party on its own orchard (AN-3,
 * owner Q143 a), read again each time the detail opens. Rows: padding 6px 0, no divider. The backend has no summary
 * route yet (BR-30): its 404 shows «—» in every row (owner Q494 a); any other failure keeps the retry.
 */
function PartyRelations({ party }: { party: Party }) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: partyKeys.summary(party.farmId, party.id),
    queryFn: ({ signal }) => partiesApi.summary(party.id, party.farmId, signal),
    staleTime: 0,
  });
  const missing = isApiError(query.error) && query.error.status === 404;
  const valueOf = (key: (typeof RELATED)[Party['type']][number]) => {
    if (missing) return '—';
    if (!query.data) return <Skeleton className="h-4 w-24" />;
    if (key === 'openCredit') {
      return query.data.openCredit > 0
        ? formatMoney(query.data.openCredit)
        : t('registry.related.noneShort');
    }
    const { count, amount } = query.data[key];
    return count > 0
      ? t('registry.related.count', { n: count, amount: formatMoney(amount) })
      : t('registry.related.none');
  };
  return (
    <div className="mt-3 border-t border-divider pt-[10px]">
      <p className="mb-1 text-caption font-bold tracking-[.06em] text-subtle uppercase">
        {t('registry.related.title')}
      </p>
      {query.isError && !missing ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <dl>
          {RELATED[party.type].map((key) => (
            <div key={key} className="grid grid-cols-[130px_1fr] gap-[14px] py-[6px]">
              <dt className="text-label font-semibold text-muted">
                {t(`registry.related.${key}`)}
              </dt>
              <dd className="text-body leading-normal text-ink-2">{valueOf(key)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/** Read view of one party (REGISTRY_SPEC.md 2.9, P:9829-9854). */
export function PartyDetailDialog({
  party,
  farmName,
  onOpenChange,
  canWrite,
  canDelete,
  onEdit,
  onDelete,
}: PartyDetailDialogProps) {
  const { t } = useTranslation();
  if (!party) return null;

  return (
    <Modal
      open
      onOpenChange={onOpenChange}
      width="wide"
      title={party.name}
      footer={
        canWrite ? (
          // Both actions on the right, delete first (prototype regDetail L4128-4131).
          <div className="flex w-full justify-end gap-[10px]">
            {canDelete && (
              <Button
                variant="dangerOutline"
                // #dc2626 text like the prototype's detail «Sil» (P:4214), not the shared outline's #b91c1c.
                className="px-4 py-[9px] text-danger"
                onClick={() => onDelete(party)}
              >
                <Trash2 aria-hidden className="size-[14px]" />
                {t('common.actions.delete')}
              </Button>
            )}
            <Button className="px-4 py-[9px]" onClick={() => onEdit(party)}>
              <Pencil aria-hidden className="size-[14px]" />
              {t('common.actions.edit')}
            </Button>
          </div>
        ) : undefined
      }
    >
      <dl>
        <Row label={t('registry.detail.type')}>{t(`registry.partyType.${party.type}`)}</Row>
        <Row label={t('registry.detail.farm')}>
          {t('registry.detail.farmNote', { farm: farmName })}
        </Row>
        {party.type === 'CUSTOMER' && (
          <Row label={t('registry.form.legalForm')}>
            {t(`registry.legalForm.${party.legalForm ?? 'none'}`)}
          </Row>
        )}
        {party.type === 'SUPPLIER' && (
          <Row label={t('registry.form.category')}>{party.category ?? '—'}</Row>
        )}
        <Row label={t('registry.form.phone')}>{party.phone ?? '—'}</Row>
        <Row label={t('registry.form.address')}>{party.address ?? '—'}</Row>
        <Row label={t('registry.form.taxId')}>{party.taxId ?? '—'}</Row>
        <Row label={t('registry.form.note')}>{party.note ?? '—'}</Row>
        {/* «Mənbə» (P:9840, owner Q142 a); a landowner has no «Kateqoriya» row (owner Q141 b). */}
        {party.source && (
          <Row label={t('registry.detail.source')}>
            {t(`registry.detail.sourceKind.${party.source}`)}
          </Row>
        )}
        <Row label={t('registry.detail.balanceTitle')}>
          <PartyBalance
            balance={party.balance}
            isLink
            isDetail
            onLeave={() => onOpenChange(false)}
          />
        </Row>
      </dl>
      <PartyRelations party={party} />
    </Modal>
  );
}
