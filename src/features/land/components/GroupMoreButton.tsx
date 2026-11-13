import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { Button } from '@/shared/ui';
import { PAGE_STEP, type PagedGroup } from '../parcelGroups';

/**
 * Paging button under a fruit group (P:10909, P:813, P:848): «Göstər — {more} kvartal» when the group shows nothing,
 * else «Daha {min(25, more)} kvartal göstər ({more} qalıb)»; the word follows the terminology (P:16981). UI state only,
 * so every role that sees the list may click it (live qa-baxis).
 */
export function GroupMoreButton({
  group,
  onMore,
  className,
}: {
  /** Its orchard gives the word (owner N5 a). */
  group: PagedGroup;
  onMore: () => void;
  className: string;
}) {
  const { t } = useTranslation();
  const term = useTerm(group.farmId).level2.toLocaleLowerCase('az');
  return (
    <Button variant="secondary" className={className} onClick={onMore}>
      {group.shown.length === 0
        ? t('land.paging.show', { count: group.more, term })
        : t('land.paging.more', {
            step: Math.min(PAGE_STEP, group.more),
            count: group.more,
            term,
          })}
    </Button>
  );
}
