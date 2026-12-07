import { ArrowLeftRight, Box, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MILLI } from '@/features/field-work';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, ErrorState, Input, ListSkeleton, Modal, toast } from '@/shared/ui';
import {
  useDeleteTaraType,
  useSetTaraTypeActive,
  useTaraSummaryQuery,
  useTaraTransfersQuery,
  useTaraTypesQuery,
  useTaraUnitOf,
  type TaraTypeRow,
} from '../api/taraApi';
import { taraQty, taraRaw } from '../format';
import { TaraBalanceBlock, TaraTypePlacesDialog } from './TaraBalance';
import { TaraJournal } from './TaraJournal';
import type { TaraMovePrefill } from './TaraReceiptForm';
import { TaraTypeForm } from './TaraTypeForm';

type TaraViewProps = {
  /** null = «Bütün bağlar»: view only, types belong to one farm (P:11449). */
  farmId: string | null;
  farmName: string | null;
  /** «Aktiv» toggle, edit, delete (`matCanWrite`, P:3095-3099). */
  canWrite: boolean;
  /** The type's delete also needs Materiallar «Silə bilər» (owner Q580 a; BG1b G-31). */
  canDelete: boolean;
  /** Writers: the location detail «Qaytar» opens the return receipt (P:11561). */
  onReturn: (location: string, typeId: string, qtyMilli: number) => void;
  /** Writers: the inter-farm «Qaytar» opens the kocur return receipt (P:11478). */
  onTransferReturn: (prefill: TaraMovePrefill) => void;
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

const SUBHEAD = 'px-[18px] pt-[10px] pb-1 text-[10.5px] font-bold tracking-[.06em] text-muted';
const ROW = 'flex items-center gap-[10px] border-t border-canvas px-[18px] py-[10px]';

/** A pending read (BR-55) the backend does not serve yet: its 404 reads «—» or hides the block (owner Q494 a). */
const isMissing = (error: unknown) => isApiError(error) && error.status === 404;

/**
 * «Bağlararası köçürmə» (P:3021-3047, map `Materials Tara Logic.md` §7, pending BR-55): the nets per farm pair from the
 * backend, shown only with a row (a 404 hides it); «Qaytar» (writers, one farm, qR from the backend) opens the kocur
 * return receipt (P:11478). The unit is the type's short (the types read).
 */
function TransferBlock({
  farmId,
  onReturn,
}: {
  farmId: string | null;
  onReturn: ((prefill: TaraMovePrefill) => void) | undefined;
}) {
  const id = useId();
  const { t } = useTranslation();
  const transfers = useTaraTransfersQuery(farmId);
  const { isReady, unitOf } = useTaraUnitOf(farmId);
  const data = isReady ? transfers.data : undefined;
  const failed = transfers.isError && !isMissing(transfers.error);
  if (!failed && !data?.inRows.length && !data?.outRows.length) return null;
  return (
    <section
      aria-labelledby={id}
      className="mb-4 overflow-hidden rounded-card border border-border bg-surface"
    >
      <CardHead
        id={id}
        icon={<ArrowLeftRight aria-hidden className="size-4 flex-none text-info" />}
        title={t('materials.tara.blocks.transfer.title')}
        subtitle={t('materials.tara.blocks.transfer.subtitle')}
      />
      {failed && (
        <div className="p-4">
          <ErrorState error={transfers.error} onRetry={() => void transfers.refetch()} />
        </div>
      )}
      {!!data?.inRows.length && (
        <>
          <h3 className={SUBHEAD}>{t('materials.tara.transfer.inTitle')}</h3>
          <ul>
            {data.inRows.map(({ returnMilli, ...row }) => (
              <li key={row.key} className={cn(ROW, 'flex-wrap')}>
                <span className="min-w-0 flex-[1_1_200px]">
                  <span className="block text-[13px] font-semibold text-ink">{row.name}</span>
                  <span className="block text-[11.5px] text-muted">
                    {t('materials.tara.transfer.from', { farm: row.ownerLabel })}
                  </span>
                </span>
                <span className="flex-none text-[13px] font-bold text-info tnum">
                  {taraQty(row.qtyMilli, unitOf(row.typeId))}
                </span>
                {onReturn && returnMilli !== null && (
                  <button
                    type="button"
                    onClick={() =>
                      onReturn({
                        kind: 'kocur',
                        typeId: row.typeId,
                        // The prototype fills the raw figure (`String(qR)`, P:11478).
                        qty: String(returnMilli / MILLI),
                        from: `f:${row.holderFarmId}`,
                        to: `f:${row.ownerFarmId}`,
                        note: t('materials.tara.transfer.returnNote', { farm: row.ownerLabel }),
                        link: { typeIdTo: row.typeIdTo, ret: true },
                      })
                    }
                    className="min-h-11 flex-none cursor-pointer rounded-[9px] border border-info-border bg-info-tint px-[14px] py-2 text-[12.5px] font-bold text-info"
                  >
                    {t('materials.tara.transfer.return')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {!!data?.outRows.length && (
        <>
          <h3 className={SUBHEAD}>{t('materials.tara.transfer.outTitle')}</h3>
          <ul>
            {data.outRows.map((row) => (
              <li key={row.key} className={ROW}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-ink">{row.name}</span>
                  <span className="block text-[11.5px] text-muted">
                    {t('materials.tara.transfer.to', { farm: row.holderLabel })}
                  </span>
                </span>
                <span className="flex-none text-[13px] font-bold text-warning tnum">
                  {taraQty(row.qtyMilli, unitOf(row.typeId))}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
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
      setActive
        .mutateAsync({
          id: type.id,
          farmId: type.farmId,
          updatedAt: type.updatedAt,
          active: !type.active,
        })
        .then(
          (next) =>
            toast.success(
              t(
                next.active ? 'materials.tara.types.activated' : 'materials.tara.types.deactivated',
                {
                  name: next.name,
                },
              ),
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
 * The row trash (P:3097, P:11493): «Bütün bağlar» asks for a farm (`_ttNeedF`), a type a receipt names (the BR-55 extra)
 * is refused with an error toast, any other asks ««{name}» silinsin?» (Modals map §7, P:6463-6474) with the reason the
 * backend requires (3+, owner Q547 a); its 422 3.7.5-tara-type-used gives the same toast.
 */
function DeleteType({ type, farmId }: { type: TaraTypeRow; farmId: string | null }) {
  const { t } = useTranslation();
  const reasonId = useId();
  const [isAsking, setIsAsking] = useState(false);
  const [reason, setReason] = useState('');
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
    setReason('');
    setIsAsking(true);
  };
  const confirm = () =>
    remove.mutateAsync({ id: type.id, farmId: type.farmId, reason: reason.trim() }).then(
      () => {
        toast.success(t('materials.tara.types.deleted', { name: type.name }));
        setIsAsking(false);
      },
      (error: unknown) => {
        if (isApiError(error) && error.rule === '3.7.5-tara-type-used') {
          toast.error(t('materials.tara.types.hasReceipts'));
          setIsAsking(false);
          return;
        }
        toast.error(t(errorMessageKey(error)));
      },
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
          onOpenChange={(open) => !open && setIsAsking(false)}
          // A typed reason asks before it closes (owner Q717 a).
          dirty={reason.trim() !== ''}
          busy={inFlight.pending}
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
              <DialogClose asChild>
                <Button variant="secondary" size="lg" disabled={inFlight.pending}>
                  {t('materials.tara.move.cancel')}
                </Button>
              </DialogClose>
              <Button
                variant="danger"
                size="lg"
                disabled={reason.trim().length < 3}
                loading={inFlight.pending}
                onClick={() => inFlight.run(confirm)}
              >
                {t('materials.tara.types.deleteConfirm')}
              </Button>
            </>
          }
        >
          <p className="-mt-1 text-compact leading-[1.5] text-muted">
            {t('materials.tara.types.deleteText')}
          </p>
          <label
            htmlFor={reasonId}
            className="mt-3 mb-1.5 block text-label font-semibold text-ink-2"
          >
            {t('materials.tara.types.deleteReason')}
          </label>
          <Input
            id={reasonId}
            controlSize="compact"
            className="px-3 py-[10px] text-[13.5px]"
            placeholder={t('materials.tara.types.deleteReasonPlaceholder')}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </Modal>
      )}
    </>
  );
}

/**
 * Tab «Tara» (map `Materials Tara Logic.md` §5-§10, AN-90, owner Q49 a): intro, the empty card, and the «Tara növləri»
 * table with the backend totals. The balance block, the receipt journal and the inter-farm block are later slices.
 */
export function TaraView({
  farmId,
  farmName,
  canWrite,
  canDelete,
  onReturn,
  onTransferReturn,
}: TaraViewProps) {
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
      {summary.isError && !isMissing(summary.error) && (
        <div className="mb-4">
          <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
        </div>
      )}
      {summary.data?.locationCount === 0 && (
        <div className="mb-4 rounded-card border border-dashed border-disabled bg-surface p-[26px] text-center">
          <p className="text-control font-semibold text-ink-2">{t('materials.tara.empty.title')}</p>
          <p className="mt-[5px] text-label leading-normal text-muted">
            {t('materials.tara.empty.text')}
          </p>
        </div>
      )}
      {/* «Bağlararası köçürmə» (P:3021-3047) under the empty card (P:3015, gate G-2): «Bütün bağlar» is view only (owner OQ-2 c). */}
      <TransferBlock farmId={farmId} onReturn={canWrite && farmId ? onTransferReturn : undefined} />
      {/* «Balans — kimdə nə var» (P:3048-3072, map §8). */}
      {/* Without the pending summary (a 404) the block shows the balance rows it reads itself. */}
      {((summary.data?.locationCount ?? 0) > 0 || isMissing(summary.error)) && (
        <TaraBalanceBlock
          farmId={farmId}
          sums={summary.data}
          // «Bütün bağlar» is view only (owner OQ-2 c, gate B11d1 G-1).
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
                  {/* The backend's figures (BR-55 extras); a missing one reads «—» (Q455 note: no app sum). */}
                  <span className="w-[120px] text-end">
                    <span className="block text-body font-bold text-ink tnum">
                      {type.totalMilli === undefined ? '—' : taraQty(type.totalMilli, type.unit)}
                    </span>
                    <span className="mt-px block whitespace-nowrap text-caption font-semibold text-muted">
                      {t('materials.tara.types.split', {
                        inFarm: type.inFarmMilli === undefined ? '—' : taraRaw(type.inFarmMilli),
                        out: type.outMilli === undefined ? '—' : taraRaw(type.outMilli),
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
                      {canDelete && <DeleteType type={type} farmId={farmId} />}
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
          // The row as last read: a save after a 409 STALE_UPDATE re-read sends the new `updatedAt`.
          type={types.data?.find((row) => row.id === editing.id) ?? editing}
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
