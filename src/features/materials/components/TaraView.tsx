import { Box, Pencil, Trash2 } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatMoney, formatQuantity } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ComingSoon, ErrorState, ListSkeleton, toast } from '@/shared/ui';
import {
  useSetTaraTypeActive,
  useTaraSummaryQuery,
  useTaraTypesQuery,
  type TaraTypeRow,
} from '../api/taraApi';

type TaraViewProps = {
  /** null = «Bütün bağlar»: view only, types belong to one farm (P:11449). */
  farmId: string | null;
  farmName: string | null;
  /** «Aktiv» toggle, edit, delete (`matCanWrite`, P:3095-3099). */
  canWrite: boolean;
};

/** The card head shared by the Tara blocks (P:3050-3052, P:3074-3077). */
function CardHead({
  id,
  icon,
  title,
  subtitle,
}: {
  id: string;
  icon: ReactNode;
  title: ReactNode;
  subtitle: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-[10px] border-b border-divider px-[18px] py-[13px]">
      {icon}
      <div className="min-w-[190px] flex-[1_1_190px]">
        <h2 id={id} className="text-input font-bold text-ink">
          {title}
        </h2>
        <p className="text-[11px] text-subtle">{subtitle}</p>
      </div>
    </div>
  );
}

/** One type row's «Aktiv» / «Deaktiv» pill (P:3095, P:11489-11491). */
function ActiveToggle({ type, farmId }: { type: TaraTypeRow; farmId: string | null }) {
  const { t } = useTranslation();
  const inFlight = useInFlight();
  const setActive = useSetTaraTypeActive();
  const toggle = () => {
    // Types belong to one farm: «Bütün bağlar» is view only (`_ttNeedF`, P:11449).
    if (!farmId) {
      toast.error(t('materials.tara.needFarm'));
      return;
    }
    inFlight.run(() =>
      setActive.mutateAsync({ id: type.id, active: !type.active }).then(
        (next) =>
          toast.success(
            t(next.active ? 'materials.tara.types.activated' : 'materials.tara.types.deactivated', {
              name: next.name,
            }),
          ),
        (error: unknown) => toast.error(t(errorMessageKey(error))),
      ),
    );
  };
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={inFlight.pending}
      onClick={toggle}
      className={cn(
        'rounded-full px-[11px] py-1 text-[11px] font-bold',
        type.active ? 'border-brand-200 text-brand-700' : 'border-border text-subtle',
      )}
    >
      {t(type.active ? 'materials.tara.types.on' : 'materials.tara.types.off')}
    </Button>
  );
}

/**
 * Tab «Tara» (map `Materials Tara Logic.md` §5-§10, AN-90, owner Q49 a): intro, the empty card, and the «Tara növləri»
 * table with the backend totals. The balance block, the receipt journal and the inter-farm block are later slices.
 */
export function TaraView({ farmId, farmName, canWrite }: TaraViewProps) {
  const { t } = useTranslation();
  const typesTitle = useId();
  const types = useTaraTypesQuery(farmId);
  const summary = useTaraSummaryQuery(farmId);

  return (
    <>
      <p className="mb-3 text-badge text-subtle">{t('materials.tara.intro')}</p>
      {summary.data?.locationCount === 0 && (
        <div className="mb-4 rounded-card border border-dashed border-disabled bg-surface p-[26px] text-center">
          <p className="text-control font-semibold text-ink-2">{t('materials.tara.empty.title')}</p>
          <p className="mt-[5px] text-label leading-normal text-muted">
            {t('materials.tara.empty.text')}
          </p>
        </div>
      )}
      {/* The balance block «Balans — kimdə nə var» is S3 B11b, the inter-farm block and the journal S3 B11c / B11e
          (AN-90). */}

      <section
        aria-labelledby={typesTitle}
        className="mb-4 overflow-hidden rounded-card border border-border bg-surface"
      >
        <CardHead
          id={typesTitle}
          icon={<Box aria-hidden className="size-4 flex-none text-info" />}
          title={
            <>
              {t('materials.tara.types.title')}{' '}
              <span className="text-info">
                {farmName
                  ? t('materials.tara.types.farm', { farm: farmName })
                  : t('materials.tara.types.allFarms')}
              </span>
            </>
          }
          subtitle={t('materials.tara.types.subtitle')}
        />
        {types.isError ? (
          <div className="p-4">
            <ErrorState error={types.error} onRetry={() => void types.refetch()} />
          </div>
        ) : !types.data ? (
          <div className="p-4">
            <ListSkeleton rows={3} />
          </div>
        ) : (
          <>
            {types.data.length === 0 && (
              <p className="p-5 text-center text-compact text-muted">
                {t('materials.tara.types.none')}
              </p>
            )}
            <div
              aria-hidden
              className="flex gap-3 bg-canvas px-[18px] py-2 text-[10px] font-bold tracking-[.04em] text-subtle"
            >
              <span className="flex-1">{t('materials.tara.types.columns.name')}</span>
              <span className="w-[120px] text-end">{t('materials.tara.types.columns.count')}</span>
              <span className="w-[100px] text-end">{t('materials.tara.types.columns.price')}</span>
              <span className="w-5 max-md:hidden" />
              <span className="w-[148px] max-md:hidden" />
            </div>
            <ul>
              {types.data.map((type) => (
                // The row opens «{type} — harada nə qədər» in S3 B11b (P:11488, AN-90).
                <li
                  key={type.id}
                  className={cn(
                    // A phone wraps the row so its buttons stay inside the card (owner Q88 b; the prototype clips).
                    'flex flex-wrap items-center gap-3 border-t border-divider px-[18px] py-3',
                    !type.active && 'opacity-55',
                  )}
                >
                  <span className="min-w-[140px] flex-1 truncate text-control font-semibold text-ink">
                    {farmId ? type.name : `${type.name} · ${type.farmName}`}
                  </span>
                  <span className="w-[120px] text-end">
                    <span className="block text-body font-bold text-ink tnum">
                      {formatQuantity(type.inFarmMilli + type.outMilli, type.unit)}
                    </span>
                    <span className="block whitespace-nowrap text-caption font-semibold text-muted">
                      {t('materials.tara.types.split', {
                        inFarm: formatQuantity(type.inFarmMilli, null),
                        out: formatQuantity(type.outMilli, null),
                      })}
                    </span>
                  </span>
                  <span className="w-[100px] text-end text-compact font-semibold text-ink-3 tnum">
                    {type.price === null ? '—' : formatMoney(type.price)}
                  </span>
                  {canWrite ? (
                    <span className="flex flex-none items-center gap-[6px]">
                      <ActiveToggle type={type} farmId={farmId} />
                      {/* The type form and the delete are S3 B11e (AN-90). */}
                      <ComingSoon>
                        <button
                          type="button"
                          disabled
                          title={t('materials.tara.types.edit')}
                          aria-label={t('materials.tara.types.edit')}
                          className="rounded-lg border border-border px-2 py-[5px]"
                        >
                          <Pencil aria-hidden className="size-[13px] text-ink-3" />
                        </button>
                      </ComingSoon>
                      {/* The delete «Sil (yalnız qəbzsiz növ)» is S3 B11e (AN-90). */}
                      <ComingSoon>
                        <button
                          type="button"
                          disabled
                          title={t('materials.tara.types.delete')}
                          aria-label={t('materials.tara.types.delete')}
                          className="rounded-lg border border-danger-border px-2 py-[5px]"
                        >
                          <Trash2 aria-hidden className="size-[13px] text-danger" />
                        </button>
                      </ComingSoon>
                    </span>
                  ) : (
                    <span className="px-[11px] py-1 text-badge font-semibold text-muted">
                      {t(type.active ? 'materials.tara.types.on' : 'materials.tara.types.off')}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
