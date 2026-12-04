import { Info, Leaf, Search } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { accessOf, useCurrentUser } from '@/features/auth';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { fieldWorkPermissions } from '@/features/field-work';
import { nameKey } from '@/shared/lib/nameKeys';
import { Button, Callout, ErrorState, ListSkeleton } from '@/shared/ui';
import { useAgronomyLists } from '../api/agronomyApi';
import { agronomyPermissions } from '../permissions';
import type { AgroTask } from '../schemas';
import { AgronomyCard } from './AgronomyCard';
import { ObservationFeed } from './ObservationFeed';
import { RecommendationForm } from './RecommendationForm';

/**
 * «Aqronomluq» (P:2232-2308, map wiki/prototype/Agronomy Logic.md §1, §2, §5, §11): no shell head; the view's own head
 * «Aqronom tövsiyələri», «Açıq: N», «N gecikmiş», «+ Tövsiyə yaz»; the search, the list of the orchard(s) on screen, the
 * empty block, the observation feed, the footer. AG1 builds the shell, AG2 the cards, AG3 the search and the feed, AG4
 * the form's fields; its save comes with AG5.
 */
export function AgronomyView() {
  const { t } = useTranslation();
  const { farmId, farms } = useSelectedFarm();
  const { canAdd, canEvaluate, canExecute, isViewOnly, readsOn } = agronomyPermissions(useAccess());
  // «Bütün bağlar» is view only (OQ-2 c, as owner Q397 b / Q407 b): no add, no card write; the user picks an orchard in
  // the header first (the prototype writes there, AG6 A run; gate AG G-1).
  const writes = farmId !== null;
  const farmIds = farmId ? [farmId] : farms.map((farm) => farm.id).filter(readsOn);
  // «Bağ» of the form: every orchard of the user the role writes on, whatever the header shows (AG4-10).
  const user = useCurrentUser();
  const { canAddOn } = agronomyPermissions(accessOf(user, null));
  const writable = farms.filter((farm) => canAddOn(farm.id));
  // The open «Yeni tövsiyə»: a plain one, or the repeat of an executed one («Təkrar lazımdır», AG6).
  const [adding, setAdding] = useState<{ repeatOf: AgroTask | null } | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const list = useAgronomyLists(farmIds);
  const late = list.lateCount ?? 0;
  // The search text lives in the URL (owner Q696 a): an orchard switch, a reload and «back» keep it.
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(() => params.get('q') ?? '');
  // Trimmed, İ / I / ı → i, lower case (the backend's own name fold): «MONILIOZ» finds «Monilioz».
  const query = nameKey(text);
  const input = useRef<HTMLInputElement>(null);
  const [misses, setMisses] = useState<ReadonlySet<string>>(new Set());
  const onMatch = useCallback((id: string, hit: boolean) => {
    setMisses((current) => {
      if (current.has(id) === !hit) return current;
      const next = new Set(current);
      if (hit) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const search = (value: string) => {
    setText(value);
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        // Trimmed: blanks only are no query (gate AG G-7).
        if (value.trim()) next.set('q', value.trim());
        else next.delete('q');
        return next;
      },
      { replace: true },
    );
  };
  const noHit = query !== '' && list.items.every((item) => misses.has(item.id));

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
      {/* Not in the prototype: why a writer finds no write here (OQ-2 c; as Sahə işləri, Suvarma, Materiallar). */}
      {!writes && !isViewOnly && (
        <Callout tone="info" className="mb-[14px]">
          {t('agronomy.allFarmsNotice')}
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
        {canAdd && writes && (
          <Button
            ref={addButton}
            className="min-h-11 px-4 py-2.5 text-[13px]"
            onClick={() => setAdding({ repeatOf: null })}
          >
            {t('agronomy.add')}
          </Button>
        )}
      </div>
      {adding && writable[0] && (
        <RecommendationForm
          farms={writable}
          // The repeat's own orchard; else the orchard on screen (the form opens on a picked orchard only, gate G-1).
          farmId={
            adding.repeatOf?.farmId ??
            writable.find((farm) => farm.id === farmId)?.id ??
            writable[0].id
          }
          repeatOf={adding.repeatOf}
          onClose={() => setAdding(null)}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            addButton.current?.focus();
          }}
        />
      )}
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
        <>
          {/* P:2246-2253: the box filters on every key stroke (no debounce); × only while the trimmed text is not empty. */}
          <div className="mb-3 flex min-h-11 max-w-[520px] items-center gap-2 rounded-[10px] border border-border bg-surface px-3">
            <Search aria-hidden className="size-4 shrink-0 text-subtle" />
            <input
              ref={input}
              value={text}
              onChange={(event) => {
                search(event.target.value);
              }}
              placeholder={t('agronomy.search.placeholder')}
              aria-label={t('agronomy.search.placeholder')}
              className="min-w-0 flex-1 self-stretch border-0 bg-transparent text-control text-ink outline-none"
            />
            {text.trim() !== '' && (
              <button
                type="button"
                aria-label={t('agronomy.search.clear')}
                onClick={() => {
                  search('');
                  // The prototype drops the focus; the app keeps it in the box (a11y, AG3-7).
                  input.current?.focus();
                }}
                className="flex size-11 shrink-0 items-center justify-center text-lg text-muted"
              >
                ×
              </button>
            )}
          </div>
          {noHit && (
            <p className="px-0.5 py-[14px] text-[13px] text-muted">{t('agronomy.search.none')}</p>
          )}
          {/* P:2254: the cards, gap 10, in the order of `useAgronomyLists`. */}
          <ul aria-label={t('agronomy.title')} className="flex flex-col gap-2.5">
            {list.items.map((item) => (
              <AgronomyCard
                key={item.id}
                task={item}
                farmName={farms.find((farm) => farm.id === item.farmId)?.name ?? '—'}
                canExecute={writes && canExecute(item.farmId)}
                canPlan={writes && fieldWorkPermissions(accessOf(user, item.farmId)).canPlan}
                canEvaluate={writes && canEvaluate(item.farmId)}
                query={query}
                onMatch={onMatch}
                onRepeat={(repeatOf) => setAdding({ repeatOf })}
              />
            ))}
          </ul>
        </>
      )}
      <ObservationFeed farmIds={farmIds} />
      <p className="mt-[14px] flex items-start gap-[7px] text-[11px] leading-normal text-subtle">
        <Info aria-hidden className="mt-px size-[13px] shrink-0" />
        {t('agronomy.footer')}
      </p>
    </div>
  );
}
