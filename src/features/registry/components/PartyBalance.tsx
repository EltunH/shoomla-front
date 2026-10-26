import { useTranslation } from 'react-i18next';
import { formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import type { Party } from '../types';

/**
 * Balance as computed by the backend (docs/API_NEEDS.md AN-2): sign only chooses the label and colour.
 * The prototype links it to Kassa & Balanslar; that module does not exist yet, so it is plain text for now.
 */
export function PartyBalance({ balance }: { balance: Party['balance'] }) {
  const { t } = useTranslation();
  if (balance === undefined) return <span className="text-subtle">—</span>;
  if (balance === null) return <span className="text-subtle">{t('registry.balance.none')}</span>;
  if (balance === 0) return <span className="tnum">{formatMoney(0)}</span>;

  const isReceivable = balance > 0;
  return (
    <span
      className={cn('tnum font-semibold', isReceivable ? 'text-info' : 'text-danger')}
      title={t(isReceivable ? 'registry.balance.receivable' : 'registry.balance.payable')}
    >
      {formatMoney(balance)}
    </span>
  );
}
