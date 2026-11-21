import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import type { Planting } from '../types';

/**
 * «− 280 itki · 40 köçürülüb»: moves are not losses (P:8993); empty when neither. The backend's `lostCount` adds the
 * moves and has no split yet (AN-293): without the split the badge is the one neutral «− N ağac» (owner Q532 b).
 */
export function useLossBadge() {
  const { t } = useTranslation();
  return ({
    lostCount,
    movedCount,
    lossOnlyCount,
  }: Pick<Planting, 'lostCount' | 'movedCount' | 'lossOnlyCount'>) => {
    if (movedCount === undefined || lossOnlyCount === undefined) {
      return lostCount > 0
        ? t('plantings.card.treesBadge', { count: formatNumber(lostCount) })
        : '';
    }
    return [
      lossOnlyCount > 0 && t('plantings.card.lossBadge', { count: formatNumber(lossOnlyCount) }),
      movedCount > 0 && t('plantings.card.movedBadge', { count: formatNumber(movedCount) }),
    ]
      .filter(Boolean)
      .join(' · ');
  };
}
