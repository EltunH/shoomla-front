import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { Button, PageHeader } from '@/shared/ui';

/** «Bağlar & Torpaq» page header shared by the list and the parcel detail (both show it in the prototype). */
export function LandHeader({ onCreate }: { onCreate: (() => void) | undefined }) {
  const { t } = useTranslation();
  const { level2 } = useTerm();
  return (
    <PageHeader
      title={t('shell.nav.orchards')}
      subtitle={t('land.subtitle')}
      actions={
        onCreate && (
          <Button onClick={onCreate}>
            <Plus aria-hidden className="size-[15px]" />
            {t('land.add', { term: level2 })}
          </Button>
        )
      }
    />
  );
}
