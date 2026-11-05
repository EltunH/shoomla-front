import { useTranslation } from 'react-i18next';
import { useFarmSettingsQuery } from '../api/farmSettings';
import { useSelectedFarm } from './useSelectedFarm';

export type Terms = {
  /** Land level 2: Kvartal / Parsel / custom (concepts/Terminology Config.md). */
  level2: string;
  /** Land level 3: Seksiya / Blok / custom. */
  level3: string;
};

/**
 * Tenant-chosen names for the land levels. They come from farm settings, not from i18n files; the i18n value
 * is only the base name shown while settings load or when the tenant left the level unnamed.
 */
export function useTerm(orchardId?: string): Terms {
  const { t } = useTranslation();
  const { farmId: selectedId } = useSelectedFarm();
  // An explicit orchard (the planting drawer «Bağ», gate G-4) wins over the selected one.
  const { data } = useFarmSettingsQuery(orchardId ?? selectedId);
  return {
    level2: data?.terminologyL2 ?? t('farm.terms.level2'),
    level3: data?.terminologyL3 ?? t('farm.terms.level3'),
  };
}
