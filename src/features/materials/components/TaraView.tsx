import { ArrowLeftRight, Box, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatMoney, formatQuantity } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ComingSoon, ErrorState, ListSkeleton, Modal, toast } from '@/shared/ui';
import {
  useDeleteTaraType,
  useSetTaraTypeActive,
  useTaraSummaryQuery,
  useTaraTypesQuery,
  type TaraTypeRow,
} from '../api/taraApi';
import { TaraBalanceBlock, TaraTypePlacesDialog } from './TaraBalance';
import { TaraJournal } from './TaraJournal';
import { TaraTypeForm } from './TaraTypeForm';

type TaraViewProps = {
  /** null = «Bütün bağlar»: view only, types belong to one farm (P:11449). */
  farmId: string | null;
  farmName: string | null;
  /** «Aktiv» toggle, edit, delete (`matCanWrite`, P:3095-3099). */
  canWrite: boolean;
  /** Writers: the location detail «Qaytar» opens the return receipt (P:11561). */
  onReturn: (location: string, typeId: string, qtyMilli: number) => void;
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

/** The inter-farm block until S3 B11e: its head and «Tezliklə» (AN-90; gate B11a G-1). */
function LaterBlock({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
}) {
  const id = useId();
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby={id}
      className="mb-4 overflow-hidden rounded-card border border-border bg-surface"
    >
      <CardHead id={id} icon={icon} title={title} subtitle={subtitle} />
      <p className="p-5 text-center text-compact text-muted">
        {/* S3 B11e (inter-farm), AN-90. */}
        <ComingSoon>
          <span>{t('common.soon')}</span>
        </ComingSoon>
      </p>
    </section>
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
 * The row trash (P:3097, P:11493): «Bütün bağlar» asks for a farm (`_ttNeedF`), a type a receipt names is refused with an
 * error toast, any other asks ««{name}» silinsin?» (Modals map §7, P:6463-6474) first.
 */
function DeleteType({ type, farmId }: { type: TaraTypeRow; farmId: string | null }) {
  const { t } = useTranslation();
  const [isAsking, setIsAsking] = useState(false);
  const remove = useDeleteTaraType();
  const inFlight = useInFlight();
  const ask = () => {
    if (!farmId) {
      toast.error(t('materials.tara.needFarm'));
      return;
    }
    if (type.hasReceipts) {
      // The prototype's «!» toast is its error kind (P:7538 `_toastKind`, gate G-1).
      toast.error(t('materials.tara.types.hasReceipts'));
      return;
    }
    setIsAsking(true);
  };
  const confirm = () =>
    remove.mutateAsync(type.id).then(
      () => {
        toast.success(t('materials.tara.types.deleted', { name: type.name }));
        setIsAsking(false);
      },
      (error: unknown) => toast.error(t(errorMessageKey(error))),
    );
  return (
    <>
      <button
        type="button"
        onClick={ask}
        title={t('materials.tara.types.delete')}
        aria-label={`${t('materials.tara.types.delete')} · ${type.name}`}
        // A white fill on any row background (P:3097, gate G-5).
        className="cursor-pointer rounded-lg border border-danger-border bg-surface px-2 py-[5px]"
      >
        <Trash2 aria-hidden className="size-[13px] text-danger" />
      </button>
      {isAsking && (
        <Modal
          open
          // Escape and an outside click keep it (Modals map §0).
          onOpenChange={() => undefined}
          dismissible={false}
          width="taraDelete"
          // Card padding 22 (P:6464) under 960 px.
          className="max-lg:px-[22px]"
          variant="confirm"
          overlay="agri"
          // 15px / 700, 8px above the text (P:6465).
          title={
            <span className="block text-[15px]">
              {t('materials.tara.types.deleteTitle', { name: type.name })}
            </span>
          }
          footer={
            <>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => setIsAsking(false)}
                disabled={inFlight.pending}
              >
                {t('materials.tara.move.cancel')}
              </Button>
              <Button
                variant="danger"
                size="lg"
                loading={inFlight.pending}
                onClick={() => inFlight.run(confirm)}
              >
                {t('materials.tara.types.deleteConfirm')}
              </Button>
            </>
          }
        >
          <p className="-mt-1 -mb-1 text-compact leading-[1.5] text-muted">
            {t('materials.tara.types.deleteText')}
          </p>
        </Modal>
      )}
    </>
  );
}

/**
 * Tab «Tara» (map `Materials Tara Logic.md` §5-§10, AN-90, owner Q49 a): intro, the empty card, and the «Tara növləri»
 * table with the backend totals. The balance block, the receipt journal and the inter-farm block are later slices.
 */
export function TaraView({ farmId, farmName, canWrite, onReturn }: TaraViewProps) {
  const { t } = useTranslation();
  const typesTitle = useId();
  const types = useTaraTypesQuery(farmId);
  const summary = useTaraSummaryQuery(farmId);
  const [placesOf, setPlacesOf] = useState<TaraTypeRow | null>(null);
  const [editing, setEditing] = useState<TaraTypeRow | null>(null);
  // «Bağla» gives the focus back to the type row (gate B11b G-16).
  const placesOpener = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (placesOf === null) placesOpener.current?.focus();
  }, [placesOf]);

  return (
    <>
      <p className="mb-3 text-badge text-subtle">{t('materials.tara.intro')}</p>
      {summary.isError && (
        <div className="mb-4">
          <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
        </div>
      )}
      {/* Inter-farm block (P:3021-3047): S3 B11e (AN-90). */}
      {(summary.data?.locationCount ?? 0) > 0 && (
        <LaterBlock
          icon={<ArrowLeftRight aria-hidden className="size-4 flex-none text-info" />}
          title={t('materials.tara.blocks.transfer.title')}
          subtitle={t('materials.tara.blocks.transfer.subtitle')}
        />
      )}
      {summary.data?.locationCount === 0 && (
        <div className="mb-4 rounded-card border border-dashed border-disabled bg-surface p-[26px] text-center">
          <p className="text-control font-semibold text-ink-2">{t('materials.tara.empty.title')}</p>
          <p className="mt-[5px] text-label leading-normal text-muted">
            {t('materials.tara.empty.text')}
          </p>
        </div>
      )}
      {/* «Balans — kimdə nə var» (P:3048-3072, map §8). */}
      {(summary.data?.locationCount ?? 0) > 0 && (
        <TaraBalanceBlock
          farmId={farmId} // «Bütün bağlar» is view only (owner OQ-2 c, gate B11d1 G-1).
          onReturn={canWrite && farmId ? onReturn : undefined}
        />
      )}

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
              className="flex gap-3 border-t border-divider bg-canvas px-[18px] py-2 text-[10px] font-bold tracking-[.04em] text-subtle"
            >
              <span className="flex-1">{t('materials.tara.types.columns.name')}</span>
              <span className="w-[120px] text-end">{t('materials.tara.types.columns.count')}</span>
              <span className="w-[100px] text-end">{t('materials.tara.types.columns.price')}</span>
              <span className="w-5 max-md:hidden" />
              <span className="w-[148px] max-md:hidden" />
            </div>
            <ul>
              {types.data.map((type) => (
                <li
                  key={type.id}
                  className={cn(
                    // A phone wraps the row so its buttons stay inside the card (owner Q88 b; the prototype clips).
                    'relative flex flex-wrap items-center gap-3 border-t border-divider px-[18px] py-3 hover:bg-canvas',
                    !type.active && 'opacity-55',
                  )}
                >
                  {/* The row opens «{type} — harada nə qədər» (P:3089, P:11488); the row buttons sit above it. */}
                  <button
                    type="button"
                    title={t('materials.tara.types.rowTitle')}
                    aria-label={farmId ? type.name : `${type.name} · ${type.farmName}`}
                    onClick={(event) => {
                      placesOpener.current = event.currentTarget;
                      setPlacesOf(type);
                    }}
                    className="absolute inset-0 cursor-pointer focus-visible:-outline-offset-2"
                  />
                  <span className="min-w-[140px] flex-1 truncate text-control font-semibold text-ink">
                    {farmId ? type.name : `${type.name} · ${type.farmName}`}
                  </span>
                  <span className="w-[120px] text-end">
                    <span className="block text-body font-bold text-ink tnum">
                      {formatQuantity(type.inFarmMilli + type.outMilli, type.unit)}
                    </span>
                    <span className="mt-px block whitespace-nowrap text-caption font-semibold text-muted">
                      {t('materials.tara.types.split', {
                        inFarm: formatQuantity(type.inFarmMilli, null),
                        out: formatQuantity(type.outMilli, null),
                      })}
                    </span>
                  </span>
                  <span className="w-[100px] text-end text-compact font-semibold text-ink-3 tnum">
                    {/* No price and a price of 0 read «—» (P:11487). */}
                    {type.price ? formatMoney(type.price) : '—'}
                  </span>
                  {/* The 20px spacer and the 148px button column of the header (P:3093, gate B11a G-2). */}
                  <span aria-hidden className="w-5 max-md:hidden" />
                  {canWrite ? (
                    <span className="relative flex w-[148px] flex-none items-center gap-3">
                      <ActiveToggle type={type} farmId={farmId} />
                      {/* The edit (P:3096, P:11492): «Bütün bağlar» asks for one farm (`_ttNeedF`). */}
                      <button
                        type="button"
                        onClick={() =>
                          farmId ? setEditing(type) : toast.error(t('materials.tara.needFarm'))
                        }
                        title={t('materials.tara.types.edit')}
                        aria-label={`${t('materials.tara.types.edit')} · ${type.name}`}
                        className="cursor-pointer rounded-lg border border-border bg-surface px-2 py-[5px]"
                      >
                        <Pencil aria-hidden className="size-[13px] text-ink-3" />
                      </button>
                      <DeleteType type={type} farmId={farmId} />
                    </span>
                  ) : (
                    <span className="w-[148px] flex-none px-[11px] py-1 text-badge font-semibold text-muted">
                      {t(type.active ? 'materials.tara.types.on' : 'materials.tara.types.off')}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {editing && farmId && farmName && (
        <TaraTypeForm
          farmId={farmId}
          farmName={farmName}
          type={editing}
          onClose={() => setEditing(null)}
        />
      )}
      {placesOf && (
        <TaraTypePlacesDialog
          type={placesOf}
          farmId={farmId}
          farmName={farmName}
          onClose={() => setPlacesOf(null)}
        />
      )}
      {/* «Qəbz jurnalı» (P:3103-3158, map §10). */}
      <TaraJournal farmId={farmId} />
    </>
  );
}
