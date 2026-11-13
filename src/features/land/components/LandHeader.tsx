import { Plus, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { Button, PageHeader } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { useSortFinderStore } from '../store/useSortFinderStore';
import { SORT_FINDER_ID } from './SortFinder';

type LandHeaderProps = {
  onCreate: (() => void) | undefined;
};

/** «Bağlar & Torpaq» page header shared by the list and the parcel detail (both show it in the prototype). */
export function LandHeader({ onCreate }: LandHeaderProps) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  const isOpen = useSortFinderStore((state) => state.open);
  const variety = useSortFinderStore((state) => state.variety);
  const toggle = useSortFinderStore((state) => state.toggle);
  // «Filtr» shares the phone row with the primary (landFiltBtnStyle grows, unlike İmport / İxrac).
  const grow = 'max-md:grow max-md:basis-7';
  return (
    <PageHeader
      title={t('shell.nav.orchards')}
      subtitle={t('land.subtitle')}
      actions={
        <>
          {/* Opens the sort finder; a picked sort names and colours it, open or closed (P:16965, P:16976-16977). */}
          <Button
            variant="secondary"
            size="page"
            aria-expanded={isOpen}
            aria-controls={SORT_FINDER_ID}
            onClick={toggle}
            className={cn(
              grow,
              'px-[13px]',
              variety !== null && 'border-brand-600 bg-brand-50 text-brand-700',
            )}
          >
            <SlidersHorizontal aria-hidden className="size-[15px]" />
            {variety === null ? t('land.filter') : t('land.filterPicked', { name: variety })}
          </Button>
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
