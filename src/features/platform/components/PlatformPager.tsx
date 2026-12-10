import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui';

/** «1–10 / N» with «‹ Əvvəlki» / «Növbəti ›», shown on every page count (P:194-198, P:929-931; SA-11). */
export function PlatformPager({
  page,
  limit,
  total,
  onPage,
}: {
  page: number;
  limit: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(total / limit));
  const from = (page - 1) * limit + 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted">
      <span className="tnum">
        {total === 0
          ? '0'
          : t('platform.common.range', { from, to: Math.min(total, page * limit), total })}
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          className="min-h-11"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          {t('platform.common.prev')}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className="min-h-11"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          {t('platform.common.next')}
        </Button>
      </div>
    </div>
  );
}
