import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import type { Party } from '../types';

/**
 * Balance as computed by the backend (docs/API_NEEDS.md AN-2). With movements it links to Maliyyə › Kassa on «Alacaq —
 * kənar» (v > 0) or «Verəcək — kənar» (v < 0): the sign decides, not the party type (P:9783-9788, audit AR-05).
 */
type PartyBalanceProps = {
  balance: Party['balance'];
  /** Phone cards print the text only: red when negative, else ink (P:10067-10068). */
  emphasis?: boolean;
  /** Table and detail: a link; `onLeave` runs before the move (the detail closes, P:9842, P:4198). */
  isLink?: boolean;
  onLeave?: () => void;
  /** Detail «Balans — canlı»: «— hərəkət yoxdur» in #334155, the link title without the side (P:4196-4199). */
  isDetail?: boolean;
};

export function PartyBalance({
  balance,
  emphasis = false,
  isLink = false,
  onLeave,
  isDetail = false,
}: PartyBalanceProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const quiet = emphasis ? 'text-ink' : isDetail ? 'text-ink-2' : 'text-subtle';
  if (balance === undefined) return <span className={quiet}>—</span>;
  if (balance === null) return <span className={quiet}>{t('registry.balance.none')}</span>;
  if (balance === 0) return <span className="tnum">{formatMoney(0)}</span>;

  const isReceivable = balance > 0;
  if (!isLink) {
    return (
      <span className={cn('tnum font-bold', isReceivable ? 'text-ink' : 'text-danger')}>
        {formatMoney(balance)}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        onLeave?.();
        void navigate(
          `${MODULE_PATHS.finance}?tab=cash&section=${isReceivable ? 'receivable' : 'payable'}`,
        );
      }}
      className={cn(
        'cursor-pointer text-[13px] font-bold whitespace-nowrap underline underline-offset-3 tnum hover:brightness-[.955]',
        isReceivable ? 'text-info' : 'text-danger',
      )}
      title={t(
        isDetail
          ? 'registry.balance.link'
          : isReceivable
            ? 'registry.balance.linkReceivable'
            : 'registry.balance.linkPayable',
      )}
    >
      {formatMoney(balance)}
    </button>
  );
}
