import { AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { useToggleSet } from '@/shared/hooks/useToggleSet';
import { cn } from '@/shared/lib/cn';
import { formatKg, formatManat } from '@/shared/lib/format';
import type { MayaOverview } from '../types';

const NAMES_SHOWN = 4;
const manat = (value: number | null) => (value === null ? '—' : formatManat(value));

/**
 * «Maya hesabında diqqət tələb edən N məqam» (FINANCE_SPEC 2.4, P:1539-1555, items P:16691-16698): a suspect denominator
 * in amber, young kvartals and kvartals without harvest in plain rows. Closed until asked; every figure is the
 * backend's (AN-125). Only the text is put together here.
 */
export function MayaAttention({ attention }: { attention: MayaOverview['attention'] }) {
  const { t } = useTranslation();
  // A list over several kvartals: the selected orchard's term, the base term under «Bütün bağlar» (owner Q137 a).
  const terms = termVars(useTerm());
  const [isOpen, setIsOpen] = useState(false);
  const [open, toggle] = useToggleSet();
  const { denominator, young, noHarvest } = attention;

  const items = [
    denominator && {
      key: 'denominator',
      isWarning: true,
      ...(denominator.harvestedGram === 0
        ? {
            title: t('finance.maya.attention.denNoneTitle', {
              sold: formatKg(denominator.soldGram),
            }),
            detail: t('finance.maya.attention.denNoneDetail'),
          }
        : {
            title: t('finance.maya.attention.denHighTitle', {
              ratio: String(denominator.ratio).replace('.', ','),
            }),
            detail: t('finance.maya.attention.denHighDetail', {
              harvested: formatKg(denominator.harvestedGram),
              sold: formatKg(denominator.soldGram),
            }),
          }),
    },
    young && {
      key: 'young',
      isWarning: false,
      title: t('finance.maya.attention.youngTitle', {
        ...terms,
        count: young.parcels.length,
        amount: manat(young.cost),
      }),
      detail: [
        t('finance.maya.attention.youngDetail', {
          ...terms,
          amount: manat(young.cost),
          list: young.parcels
            .map((row) =>
              t('finance.maya.attention.youngItem', {
                name: row.name,
                amount: manat(row.cost),
                year: row.productiveYear,
              }),
            )
            .join('; '),
        }),
        young.parcels.some((row) => row.harvestGram > 0)
          ? t('finance.maya.attention.youngHarvest', {
              ...terms,
              list: young.parcels
                .filter((row) => row.harvestGram > 0)
                .map((row) => `${row.name} — ${formatKg(row.harvestGram)}`)
                .join(', '),
            })
          : null,
      ]
        .filter(Boolean)
        .join(' '),
    },
    noHarvest && {
      key: 'noHarvest',
      isWarning: false,
      title: t('finance.maya.attention.noHarvestTitle', {
        ...terms,
        count: noHarvest.parcels.length,
        amount: manat(noHarvest.amount),
      }),
      detail: t('finance.maya.attention.noHarvestDetail', {
        ...terms,
        amount: manat(noHarvest.amount),
        list:
          noHarvest.parcels.slice(0, NAMES_SHOWN).join(', ') +
          (noHarvest.parcels.length > NAMES_SHOWN ? ' …' : ''),
      }),
    },
  ].filter((item) => item !== null);

  if (items.length === 0) return null;

  return (
    <div className="mt-3 mb-[10px] overflow-hidden rounded-[11px] border border-border">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className="flex min-h-11 w-full items-center gap-[7px] bg-surface px-[13px] text-start hover:bg-canvas"
      >
        <AlertCircle aria-hidden className="size-[14px] flex-none text-warning" />
        <span className="flex-1 text-compact font-semibold text-ink-3">
          {t('finance.maya.attention.count', { count: items.length })}
        </span>
        <span className="text-[11.5px] font-semibold text-muted">
          {t(isOpen ? 'finance.maya.attention.hide' : 'finance.maya.attention.show')}
        </span>
      </button>
      {isOpen &&
        items.map((item) => {
          const isItemOpen = open.has(item.key);
          return (
            <div key={item.key} className="border-t border-divider">
              <button
                type="button"
                aria-expanded={isItemOpen}
                onClick={() => toggle(item.key)}
                className={cn(
                  'flex min-h-11 w-full flex-wrap items-center gap-[10px] px-[13px] py-2 text-start',
                  item.isWarning ? 'bg-warning-tint' : 'bg-surface',
                )}
              >
                <span
                  className={cn(
                    'min-w-[200px] flex-1 text-compact leading-[1.45] font-semibold',
                    item.isWarning ? 'text-warning-strong' : 'text-ink-2',
                  )}
                >
                  {item.title}
                </span>
                <span className="flex-none text-[11.5px] font-bold text-ink-3">
                  {t(isItemOpen ? 'finance.maya.attention.less' : 'finance.maya.attention.more')}
                </span>
              </button>
              {isItemOpen && (
                <div className="px-[13px] pt-0.5 pb-[11px] text-label leading-[1.55] text-pretty text-ink-2">
                  {item.detail}
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
}
