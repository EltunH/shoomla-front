import { Pencil, Trash2 } from 'lucide-react';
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
    // Measured on the prototype (L4104-4107): 130px label column, 14px gap, faint row divider.
    <div className="grid grid-cols-[130px_1fr] gap-[14px] border-b border-canvas py-2">
      <dt className="text-label font-semibold text-muted">{label}</dt>
      <dd className="text-body leading-normal break-words text-ink-2">{children}</dd>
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
          // Both actions on the right, delete first (prototype regDetail L4128-4131).
          <div className="flex w-full justify-end gap-[10px]">
            {canDelete && (
              <Button
                variant="dangerOutline"
                className="px-4 py-[9px]"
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
        <Row label={t('registry.detail.balanceTitle')}>
          <PartyBalance
            balance={party.balance}
            isLink
            isDetail
            onLeave={() => onOpenChange(false)}
          />
        </Row>
      </dl>
    </Modal>
  );
}
