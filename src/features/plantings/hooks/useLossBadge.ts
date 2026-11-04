import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import type { Planting } from '../types';

/** «− 280 itki · 40 köçürülüb»: moves are not losses (P:8993); empty when neither. */
export function useLossBadge() {
  const { t } = useTranslation();
  return (planting: Pick<Planting, 'lostCount' | 'movedCount'>) =>
    [
      planting.lostCount > 0 &&
        t('plantings.card.lossBadge', { count: formatNumber(planting.lostCount) }),
      planting.movedCount > 0 &&
        t('plantings.card.movedBadge', { count: formatNumber(planting.movedCount) }),
    ]
      .filter(Boolean)
      .join(' · ');
}
