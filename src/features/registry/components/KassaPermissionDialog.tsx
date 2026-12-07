import { Ban, Wallet } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ConfirmDialog, DialogClose, Modal, Switch, toast } from '@/shared/ui';
import { useSetCashPermission, type CashPerson } from '../api/cashPermissionsApi';
import type { KassaFarm } from '../kassaText';

type Direction = 'OUT' | 'IN';
const DIRECTIONS: readonly Direction[] = ['OUT', 'IN'];
const flagOf = (farm: KassaFarm, direction: Direction) =>
  direction === 'OUT' ? farm.canPayOut : farm.canReceive;

type KassaPermissionDialogProps = {
  personType: CashPerson;
  personId: string;
  name: string;
  /** The person's orchards (P:9594-9595): a staff person's own, a system user's scope (every orchard for «Bütün bağlar»). */
  farms: KassaFarm[];
  /** A system user's flags are still being read (one GET per orchard): the switches wait. */
  loading?: boolean;
  /** A read of those flags failed: the switches stay off and the dialog says so. */
  failed?: boolean;
  /** System users only: the «Dövr kilidini idarə edir» box (R-54, P:9608). */
  lock?: ReactNode;
  onClose: () => void;
};

/**
 * «Kassa icazəsi» (P:4411-4443, P:9603-9611): per orchard «Pul verir» / «Pul qəbul edir» with a switch each (R-53,
 * Backend Handoff.md:302). Granting is one click; taking a permission away asks first (owner Q328 b, the deactivation
 * rule: the person leaves the payer lists at once). One request at a time (owner rule 2026-11-09). The shown flags
 * follow the backend's answer.
 */
export function KassaPermissionDialog({
  personType,
  personId,
  name,
  farms,
  loading = false,
  failed = false,
  lock,
  onClose,
}: KassaPermissionDialogProps) {
  const { t } = useTranslation();
  const setPermission = useSetCashPermission();
  const inFlight = useInFlight();
  // The backend's answers since the dialog opened, by orchard; the list refetch catches up behind them.
  const [answers, setAnswers] = useState<Record<string, KassaFarm>>({});
  const [asking, setAsking] = useState<{ farm: KassaFarm; direction: Direction } | null>(null);
  const shown = farms.map((farm) => answers[farm.farmId] ?? farm);

  // Both flags go at once (openapi `pay`, `receive`): the changed one, the other as shown.
  const save = (farm: KassaFarm, direction: Direction, allowed: boolean) =>
    setPermission.mutateAsync(
      {
        personType,
        personId,
        farmId: farm.farmId,
        pay: direction === 'OUT' ? allowed : farm.canPayOut,
        receive: direction === 'IN' ? allowed : farm.canReceive,
      },
      {
        onSuccess: (answer) => {
          setAnswers((current) => ({
            ...current,
            [farm.farmId]: { ...farm, canPayOut: answer.canPayOut, canReceive: answer.canReceive },
          }));
          toast.success(
            t(`registry.kassa.${allowed ? 'granted' : 'revoked'}.${direction}`, {
              name,
              farm: farm.farmName,
            }),
          );
          setAsking(null);
        },
        onError: (error) =>
          toast.error(
            // A deactivated person is granted nothing (422 3.10.5-inactive / 3.2.5-inactive).
            isApiError(error) &&
              (error.rule === '3.10.5-inactive' || error.rule === '3.2.5-inactive')
              ? t('registry.kassa.errors.inactive')
              : t(errorMessageKey(error)),
          ),
      },
    );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      busy={inFlight.pending}
      width="movement"
      grows
      // No × (P:4413-4419: tile, 16px / 700 title, the name); «Bağla» closes.
      variant="confirm"
      // Overlay rgba(15,23,42,.42) (P:4411, live A2b), as the import modal's.
      overlay="import"
      maxHeight="90vh"
      title={t('registry.kassa.title')}
      description={name}
      icon={
        // Head tile (P:4414): 38×38, #f0fdf4, radius 10, `wallet` 18 #15803d.
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-brand-50 text-brand-700">
          <Wallet aria-hidden className="size-[18px]" />
        </span>
      }
      footer={
        <DialogClose asChild>
          <Button size="lg" className="min-h-11 bg-ink hover:bg-ink-2">
            {t('registry.kassa.close')}
          </Button>
        </DialogClose>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-compact leading-[1.55] text-ink-3">{t('registry.kassa.lead')}</p>
        {failed && (
          <p role="alert" className="text-compact text-danger">
            {t('registry.kassa.errors.read')}
          </p>
        )}
        {shown.map((farm) => (
          <div
            key={farm.farmId}
            role="group"
            aria-label={farm.farmName}
            className="rounded-[12px] border border-border px-[14px] py-3"
          >
            <p className="mb-2 text-body font-bold text-ink">{farm.farmName}</p>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
              {DIRECTIONS.map((direction) => {
                const isOn = flagOf(farm, direction);
                return (
                  <label
                    key={direction}
                    // P:4424: min-height 44, border #e2e8f0, radius 10, 13px / 600 #334155.
                    className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-border bg-surface px-3 text-body font-semibold text-ink-2"
                  >
                    {t(`registry.kassa.${direction}`)}
                    <Switch
                      checked={isOn}
                      label={t(`registry.kassa.${direction}`)}
                      loading={loading || inFlight.pending || setPermission.isPending}
                      disabled={failed}
                      onCheckedChange={(allowed) => {
                        if (inFlight.pending || setPermission.isPending) return;
                        if (allowed) inFlight.run(() => save(farm, direction, true));
                        else setAsking({ farm, direction });
                      }}
                    />
                  </label>
                );
              })}
            </div>
          </div>
        ))}
        <p className="text-badge leading-normal text-muted">
          {t(personType === 'USER' ? 'registry.kassa.noteUser' : 'registry.kassa.noteStaff')}
        </p>
        {lock}
      </div>
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(open) => !open && setAsking(null)}
        title={
          asking
            ? t(`registry.kassa.revokeAsk.${asking.direction}`, {
                name,
                farm: asking.farm.farmName,
              })
            : ''
        }
        confirmLabel={t('registry.kassa.revokeConfirm')}
        onConfirm={() => (asking ? save(asking.farm, asking.direction, false) : undefined)}
        isPending={setPermission.isPending}
        icon={<Ban aria-hidden className="size-4" />}
      >
        <p>{t('registry.kassa.revokeText')}</p>
      </ConfirmDialog>
    </Modal>
  );
}
