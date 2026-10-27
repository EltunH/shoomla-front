import { useTranslation } from 'react-i18next';
import { formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import type { Party } from '../types';

/**
 * Balance as computed by the backend (docs/API_NEEDS.md AN-2): sign only chooses the label and colour.
 * The prototype links it to Kassa & Balanslar; that module does not exist yet, so it is plain text for now.
 */
type PartyBalanceProps = {
  balance: Party['balance'];
  /** Phone cards print «— hərəkət yoxdur» in bold ink instead of the table's grey (prototype mobile card). */
  emphasis?: boolean;
};

export function PartyBalance({ balance, emphasis = false }: PartyBalanceProps) {
  const { t } = useTranslation();
  const quiet = emphasis ? 'text-ink' : 'text-subtle';
  if (balance === undefined) return <span className={quiet}>—</span>;
  if (balance === null) return <span className={quiet}>{t('registry.balance.none')}</span>;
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
