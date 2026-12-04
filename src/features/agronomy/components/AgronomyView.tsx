import { Info, Leaf } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { Button, Callout, ErrorState, ListSkeleton } from '@/shared/ui';
import { useAgronomyLists } from '../api/agronomyApi';
import { agronomyPermissions } from '../permissions';
import { AgronomyCard } from './AgronomyCard';

/**
 * «Aqronomluq» (P:2232-2308, map wiki/prototype/Agronomy Logic.md §1, §2, §5, §11): no shell head; the view's own head
 * «Aqronom tövsiyələri», «Açıq: N», «N gecikmiş», «+ Tövsiyə yaz»; the list of the orchard(s) on screen, the empty block,
 * the footer. AG1 builds the shell, AG2 the cards; search and the feed come with AG3, the form with AG4 / AG5.
 */
export function AgronomyView() {
  const { t } = useTranslation();
  const { farmId, farms } = useSelectedFarm();
  const { canAdd, canEvaluate, canExecute, isViewOnly, readsOn } = agronomyPermissions(useAccess());
  const farmIds = farmId ? [farmId] : farms.map((farm) => farm.id).filter(readsOn);
  const list = useAgronomyLists(farmIds);
  const late = list.lateCount ?? 0;

  return (
    // The prototype's empty shell head still takes its room: the view starts 26px (phone 35px) below where a page title
    // would (ag1-agronomy-shell-proto-1280 / -390: shell title 0x0 at y 86 / 76, the head row at y 112 / 111).
    <div className="mt-[35px] md:mt-[26px]">
      {/* P:285-287 as measured (ag1 R): pad 9px 12px, border #e2e8f0, text #475569, pulled up 6px. */}
      {isViewOnly && (
        <Callout className="-mt-1.5 mb-[14px] border-border px-3 py-[9px] leading-[normal] text-ink-3">
          {t('common.readOnlyRole')}
        </Callout>
      )}
      {/* P:2235-2237: wraps on a phone, the button under the sub. */}
      <div className="mb-[14px] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[15px] font-bold text-ink">{t('agronomy.title')}</h1>
          <p className="mt-0.5 text-xs leading-[normal] text-muted">
            {t('agronomy.openCount', { n: list.openCount ?? '—' })}
          </p>
          {late > 0 && (
            <span className="mt-1.5 inline-flex rounded-full border border-warning-border bg-warning-tint px-2.5 py-[3px] text-xs leading-[normal] font-bold text-warning-strong">
              {t('agronomy.lateCount', { n: late })}
            </span>
          )}
        </div>
        {/* The «Yeni tövsiyə» form comes with AG4. */}
        {canAdd && (
          <Button className="min-h-11 px-4 py-2.5 text-[13px]">{t('agronomy.add')}</Button>
        )}
      </div>
      {list.isPending ? (
        <ListSkeleton />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={list.refetch} />
      ) : list.items.length === 0 ? (
        <div className="rounded-card border border-dashed border-disabled bg-surface p-[30px] text-center">
          <Leaf aria-hidden className="mx-auto size-8 text-subtle" />
          <p className="mt-2 text-sm leading-[normal] font-bold text-ink">
            {t('agronomy.empty.title')}
          </p>
          <p className="mt-1 text-xs leading-normal text-muted">{t('agronomy.empty.text')}</p>
        </div>
      ) : (
        // P:2254: the cards, gap 10, in the order of `useAgronomyLists`.
        <ul aria-label={t('agronomy.title')} className="flex flex-col gap-2.5">
          {list.items.map((item) => (
            <AgronomyCard
              key={item.id}
              task={item}
              farmName={farms.find((farm) => farm.id === item.farmId)?.name ?? '—'}
              canExecute={canExecute(item.farmId)}
              canEvaluate={canEvaluate(item.farmId)}
            />
          ))}
        </ul>
      )}
      <p className="mt-[14px] flex items-start gap-[7px] text-[11px] leading-normal text-subtle">
        <Info aria-hidden className="mt-px size-[13px] shrink-0" />
        {t('agronomy.footer')}
      </p>
    </div>
  );
}
