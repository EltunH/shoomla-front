import type { TFunction } from 'i18next';
import {
  ClipboardList,
  MapPin,
  Package,
  Receipt,
  Search,
  Sprout,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { termVars, useSelectedFarm, useTerm, type Terms } from '@/features/farm-scope';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatOrdinalAz, formatQuantity } from '@/shared/lib/format';
import { SEARCH_MIN, useSearchQuery } from '../api/searchApi';
import type { SearchHit } from '../schemas';

/** A request after a pause in typing, not per character (inventory G-20). */
const DEBOUNCE_MS = 250;

const ICONS: Record<SearchHit['kind'], LucideIcon> = {
  PARCEL: MapPin,
  PLANTING: Sprout,
  MATERIAL: Package,
  WORK: ClipboardList,
  FINANCE: Receipt,
  PARTY: Users,
};

/** The Maliyyə tab of a finance hit (P:14340: gəlir → Gəlir, sərmayə → Sərmayə, kassa → Kassa, else Məsrəf). */
const FINANCE_TAB = { INCOME: 'income', EXPENSE: 'opex', CAPEX: 'capex', CASH: 'cash' } as const;

/**
 * A hit's two lines as the prototype words them (P:14330-14342); the farm's own term (owner Q128). Every hit names its
 * farm (owner Q433 c): the kvartal and planting lines as the prototype, the others before their second line.
 */
function hitText(hit: SearchHit, t: TFunction, { level2 }: Terms) {
  const term = level2.toLocaleLowerCase('az');
  const kv = (position: number | null) =>
    position === null
      ? level2
      : t('land.parcelLabel', { ordinal: formatOrdinalAz(position), n: position, term });
  const block = (product: string | null, position: number | null) =>
    product ? t('fieldWork.parcelName', { product, label: kv(position) }) : kv(position);
  switch (hit.kind) {
    case 'PARCEL':
      return {
        label: block(hit.productName, hit.parcelPosition),
        sub: `${hit.farmName} · ${term}`,
      };
    case 'PLANTING':
      return {
        label: t('shell.search.planting', {
          variety: hit.varietyName,
          product: hit.productName ?? '—',
        }),
        sub: t('shell.search.plantingSub', { farm: hit.farmName, parcel: kv(hit.parcelPosition) }),
      };
    case 'MATERIAL': {
      const places = hit.places.slice(0, 2).join(', ');
      const more = hit.places.length > 2 ? ` +${String(hit.places.length - 2)}` : '';
      return {
        label: hit.name,
        sub: [
          hit.farmName,
          t(`materials.stock.states.${hit.state}.label`),
          formatQuantity(hit.quantityMilli, hit.unit),
          places && `${places}${more}`,
        ]
          .filter(Boolean)
          .join(' · '),
      };
    }
    case 'WORK':
      return {
        label: `${hit.docNo} · ${hit.taskTypeName}`,
        sub: [
          hit.farmName,
          hit.parcel ? block(hit.parcel.productName, hit.parcel.position) : '—',
          formatDate(hit.businessDate),
          t(`fieldWork.status.${hit.status}`),
        ].join(' · '),
      };
    case 'FINANCE':
      return {
        label: [hit.docNo, hit.partyName ?? hit.categoryName].filter(Boolean).join(' · '),
        sub: `${hit.farmName} · ${t(`shell.search.kinds.${hit.entryKind}`)} · ${hit.amount === null ? '—' : formatMoney(hit.amount)}`,
      };
    case 'PARTY':
      return {
        // The party's farm as the «Bütün bağlar» Registry list names it (P:9799).
        label: t('registry.nameWithFarm', { name: hit.name, farm: hit.farmName }),
        sub: t(`shell.search.party.${hit.partyType}`),
      };
  }
}

function HitOption({
  hit,
  id,
  isActive,
  isMarked,
  onPick,
  onHover,
}: {
  hit: SearchHit;
  id: string;
  isActive: boolean;
  /** Some row carries the mark: then only that row is tinted (G-4); with none, the row under the pointer (G-12). */
  isMarked: boolean;
  onPick: () => void;
  /** true on enter, false on leave: the pointer and the arrows share one mark (one tinted row, P:210). */
  onHover: (isIn: boolean) => void;
}) {
  const { t } = useTranslation();
  // Each hit reads its own farm's term (owner Q147 b), also under «Bütün bağlar».
  const terms = useTerm(hit.farmId);
  const { label, sub } = hitText(hit, t, terms);
  const Icon = ICONS[hit.kind];
  return (
    <div
      id={id}
      role="option"
      aria-selected={isActive}
      tabIndex={-1}
      // Keeps the focus in the box, so the blur does not close the list before the click.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPick}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      // The keyboard works from the box (arrows + Enter, aria-activedescendant); this covers a focused option.
      onKeyDown={(event) => event.key === 'Enter' && onPick()}
      className={cn(
        'flex cursor-pointer items-center gap-[10px] border-t border-canvas px-[13px] py-[10px]',
        // A key that changes the text clears the mark; the resting pointer's row keeps the prototype's `:hover` tint.
        isActive ? 'bg-canvas' : !isMarked && 'hover:bg-canvas',
      )}
    >
      <Icon aria-hidden className="size-[14px] shrink-0 text-brand-600" />
      <div className="min-w-0 flex-1">
        <span className="block truncate text-compact font-semibold text-ink">{label}</span>
        <span className="block truncate text-[11px] text-subtle">{sub}</span>
      </div>
    </div>
  );
}

/**
 * The header search (P:205-219, P:14323-14344; AN-25 / BR-89): from 2 trimmed characters, after a pause, the backend's
 * hits; a hit opens its screen and clears the box. Unlike the prototype, Escape and a blur close the list and the
 * arrows with Enter pick a row (owner OQ-18 / OQ-24). Hidden on phones (P:8539).
 */
export function GlobalSearch() {
  const { t } = useTranslation();
  // The placeholder names the selected orchard's term, the base one under «Bütün bağlar» (owner Q128, Q137 a).
  const terms = termVars(useTerm());
  const { select } = useSelectedFarm();
  const navigate = useNavigate();
  const listId = useId();
  const [text, setText] = useState('');
  const [isClosed, setIsClosed] = useState(false);
  // -1 = no row marked, as the prototype; the arrows start the marking.
  const [active, setActive] = useState(-1);
  const trimmed = text.trim();
  const debounced = useDebouncedValue(trimmed, DEBOUNCE_MS);
  const q = trimmed.length >= SEARCH_MIN && debounced.length >= SEARCH_MIN ? debounced : '';
  const query = useSearchQuery(q);
  const hits = query.data ?? [];
  const isOpen = q !== '' && !isClosed && (query.data !== undefined || query.isError);
  // The rows of an older text while the next one waits (pause + answer): shown dimmed and inert, as the prototype
  // never shows a row that does not match the box (P:14326-14327).
  const isStale = trimmed !== debounced || query.isPlaceholderData;

  const open = () => {
    setIsClosed(false);
    setActive(-1);
  };
  const go = (hit: SearchHit) => {
    // The hit's farm becomes the header farm (`activeFarm:kv.farm`, P:14330; every hit, owner Q433 c).
    select(hit.farmId);
    switch (hit.kind) {
      case 'PARCEL':
        void navigate(ROUTES.parcel(hit.id));
        return;
      case 'PLANTING':
        // The target screens read the navigation state once (PlantingsView, MaterialsView, FieldWorkView): the
        // «Kvartallar» search (`plantSearch`, P:14331), the Anbar row (`matFilter` + `expandedMat`, P:14337), the
        // detail (`detailId`, P:14339).
        void navigate(MODULE_PATHS.plantings, { state: { plantSearch: hit.varietyName } });
        return;
      case 'MATERIAL':
        void navigate(MODULE_PATHS.materials, {
          state: { stockRow: { state: hit.state, rowId: hit.id } },
        });
        return;
      case 'WORK':
        void navigate(MODULE_PATHS.fieldWork, {
          state: { openEntry: { id: hit.id, farmId: hit.farmId } },
        });
        return;
      case 'FINANCE':
        void navigate(`${MODULE_PATHS.finance}?tab=${FINANCE_TAB[hit.entryKind]}`);
        return;
      case 'PARTY':
        void navigate(ROUTES.registryTab(hit.partyType === 'CUSTOMER' ? 'customers' : 'suppliers'));
    }
  };
  // A hit runs its screen and clears the box (`globalQ:''`, P:14329).
  const pick = (hit: SearchHit) => {
    if (isStale) return;
    setText('');
    setActive(-1);
    go(hit);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      setIsClosed(true);
      setActive(-1);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        open();
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      // ArrowUp with no row marked marks the last one (WAI-ARIA APG list combobox).
      setActive((index) =>
        index < 0 && step < 0
          ? hits.length - 1
          : Math.min(Math.max(index + step, 0), hits.length - 1),
      );
    } else if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      const hit = hits[active];
      if (hit) pick(hit);
    }
  };

  return (
    <div className="relative hidden max-w-[340px] flex-1 md:flex">
      <label className="flex flex-1 items-center gap-[9px] rounded-control border border-border bg-canvas px-3 py-2">
        <Search aria-hidden className="size-4 text-subtle" />
        <input
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={isOpen && hits[active] ? `${listId}-${String(active)}` : undefined}
          aria-busy={query.isFetching || undefined}
          autoComplete="off"
          // The backend takes 100 characters at most (422 over it).
          maxLength={100}
          value={text}
          placeholder={t('shell.globalSearch', terms)}
          aria-label={t('shell.globalSearch', terms)}
          onChange={(event) => {
            setText(event.target.value);
            open();
          }}
          onClick={open}
          onBlur={() => setIsClosed(true)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent text-control text-ink outline-none placeholder:text-subtle"
        />
      </label>
      {isOpen && (
        <div
          role="presentation"
          // A press inside the list (its scroll bar, the empty text) keeps the focus in the box.
          onMouseDown={(event) => event.preventDefault()}
          className="absolute inset-x-0 top-[calc(100%+6px)] z-[60] max-h-[340px] overflow-y-auto rounded-card-sm border border-border bg-surface shadow-[0_14px_40px_rgb(15_23_42/0.14)]"
        >
          <div
            id={listId}
            role="listbox"
            aria-label={t('shell.search.results')}
            aria-busy={isStale || undefined}
            className={cn(isStale && 'opacity-60')}
          >
            {hits.map((hit, index) => (
              <HitOption
                key={`${hit.kind}|${hit.kind === 'MATERIAL' ? hit.state : ''}|${hit.id}`}
                hit={hit}
                id={`${listId}-${String(index)}`}
                isActive={index === active}
                isMarked={active >= 0}
                onPick={() => pick(hit)}
                onHover={(isIn) =>
                  setActive((current) => (isIn ? index : current === index ? -1 : current))
                }
              />
            ))}
          </div>
          {query.isError ? (
            <p className="px-[13px] py-3 text-label text-muted">{t('shell.search.failed')}</p>
          ) : (
            hits.length === 0 && (
              <p className={cn('px-[13px] py-3 text-label text-muted', isStale && 'opacity-60')}>
                {t('shell.search.empty')}
              </p>
            )
          )}
        </div>
      )}
    </div>
  );
}
