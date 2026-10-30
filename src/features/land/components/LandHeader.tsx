import { Plus, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { Button, ComingSoon, PageHeader } from '@/shared/ui';

/** «Bağlar & Torpaq» page header shared by the list and the parcel detail (both show it in the prototype). */
export function LandHeader({ onCreate }: { onCreate: (() => void) | undefined }) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  return (
    <PageHeader
      title={t('shell.nav.orchards')}
      subtitle={t('land.subtitle')}
      actions={
        <>
          {/* Sort finder needs per-row varieties (L-35); visible, disabled (owner answer Q17). */}
          {/* «Filtr» shares the phone row with the primary (landFiltBtnStyle grows, unlike İmport / İxrac). */}
          <ComingSoon className="*:flex-1 max-md:grow max-md:basis-7">
            <Button variant="secondary" size="page" disabled>
              <SlidersHorizontal aria-hidden className="size-[15px]" />
              {t('land.filter')}
            </Button>
          </ComingSoon>
          {onCreate && (
            <Button size="page" onClick={onCreate}>
              <Plus aria-hidden className="size-[15px]" />
              {t('land.add', { term: level2 })}
            </Button>
          )}
        </>
      }
    />
  );
}
