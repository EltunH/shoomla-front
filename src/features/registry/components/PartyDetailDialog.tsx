import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Modal } from '@/shared/ui';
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
    <div className="grid grid-cols-[130px_1fr] gap-3 border-t border-divider py-2 first:border-t-0">
      <dt className="text-label font-semibold text-muted">{label}</dt>
      <dd className="text-body break-words text-ink">{children}</dd>
    </div>
  );
}

/**
 * Read view of one party (REGISTRY_SPEC.md 2.9). "Related records" (sales, payments) need a backend read
 * model first (docs/API_NEEDS.md AN-3) and are not shown.
 */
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
          <>
            {canDelete && (
              <Button
                variant="dangerOutline"
                size="lg"
                className="mr-auto"
                onClick={() => onDelete(party)}
              >
                {t('common.actions.delete')}
              </Button>
            )}
            <Button size="lg" onClick={() => onEdit(party)}>
              {t('common.actions.edit')}
            </Button>
          </>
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
        <Row label={t('registry.detail.balanceTitle')}>
          <PartyBalance balance={party.balance} />
        </Row>
      </dl>
    </Modal>
  );
}
