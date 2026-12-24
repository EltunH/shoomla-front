import { AlertTriangle, ClipboardCheck, Fuel, History, Pencil, Plus, Users, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { allowsToggle } from '@/features/auth';
import { termVars, useAccess, useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { ErrorState, InfoTip, ListSkeleton, toast } from '@/shared/ui';
import { useFuelDebts, useFuelMoves, useFuelTanks } from '../api/fuelApi';
import type { FuelDebt, FuelMove, FuelTank } from '../fuelSchemas';
import { voidsMachinery } from '../permissions';
import { FuelCountDialog } from './FuelCountDialog';
import { FuelIssueDialog } from './FuelIssueDialog';
import { FuelMoveDetail } from './FuelMoveDetail';
import { FuelReturnDialog } from './FuelReturnDialog';
import { FuelPurchaseDialog } from './FuelPurchaseDialog';
import { FuelTankDeleteDialog } from './FuelTankDeleteDialog';
import { FuelTankDialog } from './FuelTankDialog';
import { litres, moneyText, moveText, useMoveNames } from './fuelNames';

type Farm = { id: string; name: string };
type Props = { farmIds: readonly string[]; farms: readonly Farm[]; canWrite: boolean };

/** The TX7 dialog open on the tab; the writes run on the one orchard chosen (`canWrite`, OQ-2 c). */
type Dialog =
  | { kind: 'tank'; tank: FuelTank | null }
  | { kind: 'delete'; tank: FuelTank }
  | { kind: 'purchase' }
  | { kind: 'issue' }
  | { kind: 'count' }
  | { kind: 'return'; debt: FuelDebt };

const ACTION =
  'inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] px-4 py-2.5 text-[13px] font-semibold';

/**
 * The «Yanacaq» tab (P:2600-2670, map wiki/prototype/Machinery Fuel Logic.md §3): the no-tank box, the action row, the
 * tank cards, the litre debts per orchard, the YN journal (60 newest) with its detail, the footer. Loaded on first open:
 * the machinery barrel sits in the finance chunk (the ExpenseDrawer imports it). TX7 opens the tank form, the tank delete
 * and the purchase; TX8 «Verilmə», «Sayım» and «Qayıdış». «Bütün bağlar» reads every orchard and writes nothing
 * (OQ-2 c).
 */
export function FuelTab({ farmIds, farms, canWrite }: Props) {
  const { t } = useTranslation();
  const access = useAccess();
  const canDelete = canWrite && voidsMachinery(access);
  const seesMoney = allowsToggle(access, 'finance.SEE_MONEY');
  // The selected orchard's term, the base one under «Bütün bağlar» (owner Q128 / Q137 a, gate TX G-1).
  const terms = termVars(useTerm());
  const tanks = useFuelTanks(farmIds);
  const all = tanks.data?.flat() ?? [];
  // TX6-38: no tank, nothing else is read.
  const debts = useFuelDebts(farmIds, all.length > 0);
  const moves = useFuelMoves(farmIds, all.length > 0);
  const [open, setOpen] = useState<FuelMove | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const farmName = (id: string) => farms.find((farm) => farm.id === id)?.name ?? '';
  const tankName = (id: string) => all.find((tank) => tank.id === id)?.name ?? '—';
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const closeDialog = useCallback(() => setDialog(null), []);
  const writeFarmId = farmIds[0] ?? '';
  const farmTanks = all.filter((tank) => tank.farmId === writeFarmId);
  // TX7-19 (P:11291): a tank its journal names keeps its records; the toast without a request (else the backend's 422).
  const askDelete = (tank: FuelTank) =>
    moves.data?.some((move) => move.tankId === tank.id)
      ? toast.error(t('machinery.fuel.tankDelete.used'))
      : setDialog({ kind: 'delete', tank });
  const dialogs = canWrite && dialog && (
    <>
      {dialog.kind === 'tank' && (
        <FuelTankDialog
          farmId={writeFarmId}
          tank={dialog.tank}
          // P:11313: the first tank of an orchard starts as «Əsas çən».
          defaultName={all.length === 0 ? t('machinery.fuel.tankForm.firstName') : ''}
          onClose={closeDialog}
        />
      )}
      {dialog.kind === 'delete' && (
        <FuelTankDeleteDialog tank={dialog.tank} onClose={closeDialog} />
      )}
      {dialog.kind === 'purchase' && (
        <FuelPurchaseDialog
          farmId={writeFarmId}
          farmName={farmName(writeFarmId)}
          seesMoney={seesMoney}
          tanks={farmTanks}
          onClose={closeDialog}
        />
      )}
      {dialog.kind === 'issue' && (
        <FuelIssueDialog
          farmId={writeFarmId}
          farmName={farmName(writeFarmId)}
          tanks={farmTanks}
          onClose={closeDialog}
        />
      )}
      {dialog.kind === 'count' && (
        <FuelCountDialog
          farmId={writeFarmId}
          farmName={farmName(writeFarmId)}
          tanks={farmTanks}
          onClose={closeDialog}
        />
      )}
      {dialog.kind === 'return' && (
        <FuelReturnDialog
          farmId={writeFarmId}
          farmName={farmName(writeFarmId)}
          tanks={farmTanks}
          debt={dialog.debt}
          onClose={closeDialog}
        />
      )}
    </>
  );

  if (tanks.isError) return <ErrorState error={tanks.error} onRetry={tanks.refetch} />;
  if (!tanks.data) return <ListSkeleton />;
  if (all.length === 0) {
    return (
      <div className="rounded-[14px] border border-dashed border-[#cbd5e1] bg-surface p-[34px] text-center">
        <Fuel aria-hidden className="mx-auto size-[34px] text-[#94a3b8]" />
        <p className="mt-2 text-[15px] font-bold text-[#0f172a]">
          {t('machinery.fuel.noTank.title')}
        </p>
        <p className="mx-auto mt-1.5 max-w-[520px] text-[12.5px] text-[#64748b]">
          {t('machinery.fuel.noTank.text')}
        </p>
        {canWrite && (
          <button
            type="button"
            onClick={() => setDialog({ kind: 'tank', tank: null })}
            className="mt-3.5 cursor-pointer rounded-[9px] bg-[#16a34a] px-[18px] py-2.5 text-[13.5px] font-semibold text-white"
          >
            {t('machinery.fuel.noTank.create')}
          </button>
        )}
        {dialogs}
      </div>
    );
  }
  const debtGroups = (debts.data ?? [])
    .map((rows, index) => ({ farmId: farmIds[index] ?? '', rows }))
    .filter((group) => group.rows.length > 0);

  return (
    <>
      {canWrite && (
        <div className="mb-[14px] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDialog({ kind: 'purchase' })}
            className={cn(ACTION, 'bg-[#16a34a] text-white')}
          >
            <Plus aria-hidden className="size-[15px]" />
            {t('machinery.fuel.actions.purchase')}
          </button>
          <button
            type="button"
            onClick={() => setDialog({ kind: 'issue' })}
            className={cn(ACTION, 'border border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1]')}
          >
            <Fuel aria-hidden className="size-[15px]" />
            {t('machinery.fuel.actions.issue')}
          </button>
          <button
            type="button"
            onClick={() => setDialog({ kind: 'count' })}
            className={cn(ACTION, 'border border-[#fde68a] bg-[#fffbeb] text-[#92400e]')}
          >
            <ClipboardCheck aria-hidden className="size-[15px]" />
            {t('machinery.fuel.actions.count')}
          </button>
          <button
            type="button"
            onClick={() => setDialog({ kind: 'tank', tank: null })}
            className={cn(
              ACTION,
              'ms-auto border border-dashed border-[#cbd5e1] bg-surface text-[#334155]',
            )}
          >
            <Plus aria-hidden className="size-[15px]" />
            {t('machinery.fuel.actions.tank')}
          </button>
        </div>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3.5">
        {all.map((tank) => (
          <TankCard
            key={tank.id}
            tank={tank}
            farmName={farmName(tank.farmId)}
            canWrite={canWrite}
            canDelete={canDelete}
            onEdit={() => setDialog({ kind: 'tank', tank })}
            onDelete={() => askDelete(tank)}
          />
        ))}
      </div>
      {debts.isError && <ErrorState error={debts.error} onRetry={debts.refetch} />}
      {debtGroups.length > 0 && (
        <section className="mt-[14px] rounded-[14px] border border-[#e2e8f0] bg-surface px-[18px] py-[14px]">
          <h3 className="flex items-center gap-2 text-[13px] font-bold text-[#0f172a]">
            <Users aria-hidden className="size-[15px] text-[#b45309]" />
            {t('machinery.fuel.debts.title')}
            <InfoTip>{t('machinery.fuel.debts.foot')}</InfoTip>
          </h3>
          {debtGroups.map((group) => (
            <div key={group.farmId}>
              {farmIds.length > 1 && (
                <p className="mt-2 text-[11px] font-bold text-[#94a3b8]">
                  {farmName(group.farmId)}
                </p>
              )}
              {group.rows.map((debt) => (
                <DebtRow
                  key={debt.partyId}
                  debt={debt}
                  canWrite={canWrite}
                  onReturn={() => setDialog({ kind: 'return', debt })}
                />
              ))}
            </div>
          ))}
        </section>
      )}
      <section className="mt-[14px] overflow-hidden rounded-[14px] border border-[#e2e8f0] bg-surface">
        <h3 className="flex items-center gap-2 bg-[#f8fafc] px-4 py-3 text-[12.5px] font-bold text-[#0f172a]">
          <History aria-hidden className="size-[15px]" />
          {t('machinery.fuel.journal.title')}
          <span className="text-[11px] font-normal text-[#94a3b8]">
            {t('machinery.fuel.journal.last60')}
          </span>
          {/* LT (owner 2026-12-20): the fuel cost rules (the tab footer) sit in this «i». */}
          <InfoTip>{t('machinery.fuel.footer', terms)}</InfoTip>
        </h3>
        {moves.isError && <ErrorState error={moves.error} onRetry={moves.refetch} />}
        {!moves.data && !moves.isError && <ListSkeleton />}
        {moves.data?.length === 0 && (
          <p className="border-t border-[#f1f5f9] px-4 py-3 text-[12px] text-[#94a3b8]">
            {t('machinery.fuel.journal.empty')}
          </p>
        )}
        {moves.data?.map((move) => (
          <JournalRow
            key={move.id}
            move={move}
            tankName={tankName(move.tankId)}
            onOpen={() => setOpen(move)}
          />
        ))}
      </section>
      {open && (
        <FuelMoveDetail
          move={open}
          tankName={tankName(open.tankId)}
          farmName={farmName(open.farmId)}
          onClose={close}
        />
      )}
      {dialogs}
    </>
  );
}

function TankCard({
  tank,
  farmName,
  canWrite,
  canDelete,
  onEdit,
  onDelete,
}: {
  tank: FuelTank;
  farmName: string;
  canWrite: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const sub =
    (tank.capacityMilli === null
      ? t('machinery.fuel.tank.subNoCapacity', { farm: farmName })
      : t('machinery.fuel.tank.sub', { farm: farmName, capacity: litres(tank.capacityMilli) })) +
    (tank.minMilli ? t('machinery.fuel.tank.subMin', { min: litres(tank.minMilli) }) : '');
  const { batches } = tank;
  const more = tank.batchCount - batches.length;
  return (
    <article className="flex flex-col gap-2 rounded-[14px] border border-[#e2e8f0] bg-surface px-[18px] py-4">
      <div className="flex items-center gap-2.5">
        <span className="grid size-9 flex-none place-items-center rounded-[10px] bg-[#f0fdf4]">
          <Fuel aria-hidden className="size-[19px] text-[#16a34a]" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[14.5px] font-bold text-[#0f172a]">{tank.name}</h3>
          <p className="text-[11.5px] text-[#94a3b8]">{sub}</p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={t('machinery.fuel.tank.edit')}
            title={t('machinery.fuel.tank.edit')}
            className="grid size-8 cursor-pointer place-items-center rounded-[7px] text-[#94a3b8]"
          >
            <Pencil aria-hidden className="size-4" />
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={t('machinery.fuel.tank.delete')}
            title={t('machinery.fuel.tank.delete')}
            className="grid size-8 cursor-pointer place-items-center rounded-[7px] text-[#94a3b8]"
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </div>
      <p className="flex items-baseline gap-2">
        <span className="text-[22px] font-bold text-[#0f172a]">
          {t('machinery.fuel.tank.litres', { litres: litres(tank.leftMilli) })}
        </span>
        <span className="text-[12.5px] font-semibold text-[#475569]">
          {t('machinery.fuel.tank.value', { value: moneyText(tank.leftValue) })}
        </span>
      </p>
      {tank.fillPct !== null && (
        <div className="h-2 overflow-hidden rounded-[6px] bg-[#f1f5f9]">
          <div
            data-testid="fuel-fill"
            className={cn('h-full', tank.low ? 'bg-[#dc2626]' : 'bg-[#16a34a]')}
            // Display bounds only (P:11282): the percent is the backend's.
            style={{ width: `${String(Math.min(100, Math.max(2, tank.fillPct)))}%` }}
          />
        </div>
      )}
      {tank.low && (
        <p className="flex items-center gap-1.5 rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-2.5 py-1.5 text-[11px] font-bold text-[#b91c1c]">
          <AlertTriangle aria-hidden className="size-[13px] flex-none text-[#dc2626]" />
          {t('machinery.fuel.tank.low', {
            left: litres(tank.leftMilli),
            min: litres(tank.minMilli ?? 0),
          })}
        </p>
      )}
      {tank.recountDue && (
        <p className="flex items-center gap-1.5 rounded-[8px] border border-[#fde68a] bg-[#fffbeb] px-2.5 py-1.5 text-[11px] font-bold text-[#92400e]">
          <ClipboardCheck aria-hidden className="size-[13px] flex-none text-[#b45309]" />
          {t('machinery.fuel.tank.recount')}
        </p>
      )}
      {batches.length > 0 && (
        <div className="rounded-[10px] bg-[#f8fafc] px-3 py-[9px]">
          <p className="text-[10.5px] font-bold text-[#94a3b8]">
            {t('machinery.fuel.tank.batches')}
          </p>
          {batches.map((batch) => (
            <p key={batch.docNo} className="text-[11.5px] text-[#475569]">
              {t('machinery.fuel.tank.batch', {
                litres: litres(batch.litresLeftMilli),
                price: moneyText(batch.unitPrice),
                date: formatDate(batch.businessDate),
              })}
            </p>
          ))}
          {more > 0 && (
            <p className="text-[11.5px] text-[#94a3b8]">
              {t('machinery.fuel.tank.batchMore', { n: more })}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

function DebtRow({
  debt,
  canWrite,
  onReturn,
}: {
  debt: FuelDebt;
  canWrite: boolean;
  onReturn: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2.5 border-t border-[#f1f5f9] py-2 first:border-t-0">
      <span className="flex-1 text-[12.5px] font-semibold text-[#0f172a]">{debt.partyName}</span>
      <span className="text-[12.5px] font-bold text-[#b45309]">
        {t('machinery.fuel.tank.litres', { litres: litres(debt.openMilli) })}
      </span>
      <span className="text-[11px] text-[#94a3b8]">{moneyText(debt.openValue)}</span>
      {canWrite && (
        <button
          type="button"
          onClick={onReturn}
          className="cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-surface px-3 py-1.5 text-[11.5px] font-semibold"
        >
          {t('machinery.fuel.debts.return')}
        </button>
      )}
    </div>
  );
}

const KIND_CHIP: Record<FuelMove['kind'], string> = {
  PURCHASE: 'bg-[#dcfce7] text-[#15803d]',
  ISSUE: 'bg-[#e0f2fe] text-[#0369a1]',
  RETURN: 'bg-[#f1f5f9] text-[#475569]',
  COUNT: 'bg-[#fef3c7] text-[#92400e]',
};

function JournalRow({
  move,
  tankName,
  onOpen,
}: {
  move: FuelMove;
  tankName: string;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const names = useMoveNames(move);
  const short = move.kind === 'COUNT' && move.takenMilli > 0;
  const isVoid = move.status === 'VOID';
  return (
    <button
      type="button"
      title={t('machinery.fuel.journal.open')}
      onClick={onOpen}
      className="flex w-full cursor-pointer flex-wrap items-center gap-[11px] border-t border-[#f1f5f9] px-4 py-2.5 text-start"
    >
      <span className="w-14 text-[11.5px] font-bold text-[#334155]">{move.docNo}</span>
      <span
        className={cn('rounded-full px-[9px] py-0.5 text-[10.5px] font-bold', KIND_CHIP[move.kind])}
      >
        {t(`machinery.fuel.kind.${move.kind}`)}
      </span>
      {isVoid && (
        <span className="rounded-full bg-[#fee2e2] px-[9px] py-0.5 text-[10.5px] font-bold text-[#b91c1c]">
          {t('machinery.fuel.journal.void')}
        </span>
      )}
      <span className="text-[11.5px] text-[#64748b]">{formatDate(move.businessDate)}</span>
      <span className="text-[11.5px] text-[#64748b]">{tankName}</span>
      <span
        className={cn(
          'text-[12px]',
          short ? 'font-semibold text-[#b45309]' : 'text-[#475569]',
          isVoid && 'line-through opacity-55',
        )}
      >
        {moveText(t, move, names)}
      </span>
    </button>
  );
}
