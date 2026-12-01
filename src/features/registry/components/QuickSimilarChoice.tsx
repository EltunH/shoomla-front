import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui';
import type { useQuickFinCategory } from '../hooks/useQuickFinCategory';

/**
 * Under a finance drawer's category picker: the quick add met a look-alike name («Kommunal.» / «Kommunal»): «Oxşar ad
 * var: «Kommunal»» with «Mövcudu seç» and «Yenisini yaz» (owner Q265 a, Z-18; gate BG1a G-23).
 */
export function QuickSimilarChoice({ quick }: { quick: ReturnType<typeof useQuickFinCategory> }) {
  const { t } = useTranslation();
  if (quick.similar === null) return null;
  return (
    <div
      role="status"
      className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] leading-[1.5] text-warning-strong"
    >
      <span>{t('registry.catalog.categories.quickSimilar', { names: `«${quick.similar}»` })}</span>
      <Button variant="secondary" size="sm" onClick={quick.pickSimilar}>
        {t('registry.catalog.categories.quickPick')}
      </Button>
      <Button variant="secondary" size="sm" loading={quick.isPending} onClick={quick.writeSimilar}>
        {t('registry.catalog.categories.quickWrite')}
      </Button>
    </div>
  );
}
