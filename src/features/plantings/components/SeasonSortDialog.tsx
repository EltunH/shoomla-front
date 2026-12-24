import { useRef } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { accessOf, canSee, useCurrentUser } from '@/features/auth';
import { errorMessageKey } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Input, Modal, toast } from '@/shared/ui';
import {
  useSetHarvestDoneMutation,
  useSetHarvestWindowMutation,
} from '../api/usePlantingMutations';
import type { Season } from '../types';

const LABEL = 'flex flex-col gap-[5px] text-badge font-semibold text-ink-3';
/** The card's 44px buttons, 13.5px (P:1018-1021). */
const BUTTON = 'min-h-11 px-4 py-0 text-[13.5px]';
const isIsoDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * A sort row's mark and window: `doneOn` from the season's `harvestDone` (owner Q534 a), the window and its warnings from
 * the pending status read (none when it failed, BR-39).
 */
export type SortMark = {
  varietyId: string;
  doneOn: string | null;
  windowFrom: string | null;
  windowTo: string | null;
  windowEnded: boolean;
  outOfWindowCount: number;
};

/**
 * Sort modal «{product} · {sort}» (map wiki/prototype/Season Dialogs Logic.md §2, P:1007-1026): the row's figures, the
 * window warning, the yearly harvest window (saved on change, AN-141) and the Sahib's «Yığım bitdi» / «Geri al».
 */
export function SeasonSortDialog({
  farmId,
  season,
  title,
  figures,
  mark,
  canManage,
  onClose,
}: {
  farmId: string;
  season: Season;
  /** «Alma · Fuji». */
  title: string;
  /** The row's own formatted figures: harvest, cost with its carry suffixes, maya (P:14482). */
  figures: { harvest: string; cost: string; maya: string };
  mark: SortMark;
  canManage: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const readsFinance = canSee(accessOf(useCurrentUser(), farmId), 'finance');
  const setWindow = useSetHarvestWindowMutation(farmId);
  const setDone = useSetHarvestDoneMutation(farmId);
  const year = season.startOn.slice(0, 4);
  const warning = [
    mark.outOfWindowCount > 0 &&
      t('plantings.sortDialog.warnOut', { count: mark.outOfWindowCount }),
    mark.windowEnded && t('plantings.sortDialog.warnEnded'),
  ]
    .filter(Boolean)
    .join(' · ');

  // The inputs are not re-mounted on a save, so typing a date digit by digit keeps the focus (gate G-2); a failed save
  // puts the saved value back (gate G-8).
  const inputs = useRef<Record<'from' | 'to', HTMLInputElement | null>>({ from: null, to: null });
  const shown = (side: 'from' | 'to') => {
    const monthDay = side === 'from' ? mark.windowFrom : mark.windowTo;
    return monthDay ? `${year}-${monthDay}` : '';
  };

  // A full date keeps its MM-DD, anything else clears that side; the same value again saves nothing (P:7296-7300).
  // «The same» is the last value sent, not the last status read, so retyping a date back before the read returns still
  // saves it (gate G-16); the other side goes with its own last value, not its field: a stored 02-29 shows empty in a
  // common year, and would be erased.
  const sent = useRef({ from: mark.windowFrom, to: mark.windowTo });
  const monthDayOf = (value: string) => (isIsoDate(value) ? value.slice(5) : null);
  const change = (side: 'from' | 'to', value: string) => {
    const monthDay = monthDayOf(value);
    if (monthDay === sent.current[side]) return;
    sent.current[side] = monthDay;
    const other = sent.current[side === 'from' ? 'to' : 'from'];
    // The promise, not mutate's callbacks: a later change would drop an earlier one's callbacks.
    setWindow
      .mutateAsync({
        varietyId: mark.varietyId,
        from: side === 'from' ? monthDay : other,
        to: side === 'to' ? monthDay : other,
      })
      .then(
        () => toast.success(t('plantings.sortDialog.windowSaved')),
        (error: unknown) => {
          toast.error(t(errorMessageKey(error)));
          sent.current[side] = side === 'from' ? mark.windowFrom : mark.windowTo;
          const input = inputs.current[side];
          if (input) input.value = shown(side);
        },
      );
  };

  // One request at a time (owner rule 2026-11-09).
  const inFlight = useInFlight();
  const toggleDone = () =>
    setDone.mutateAsync(
      { seasonId: season.id, varietyId: mark.varietyId, done: mark.doneOn === null },
      {
        onSuccess: () => toast.success(t('plantings.sortDialog.saved')),
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );

  const dateInput = (side: 'from' | 'to') => (
    <label className={LABEL}>
      {t(side === 'from' ? 'plantings.sortDialog.windowFrom' : 'plantings.sortDialog.windowTo')}
      <Input
        ref={(element) => {
          inputs.current[side] = element;
        }}
        type="date"
        defaultValue={shown(side)}
        disabled={!canManage}
        onChange={(event) => change(side, event.target.value)}
        className="min-h-11 rounded-control px-[10px] py-0 text-[13px]"
      />
    </label>
  );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // No `dirty`: a window date is saved as it is typed, nothing is left to lose (owner Q717 a).
      busy={inFlight.pending}
      width="movement"
      variant="card"
      title={title}
      description={t('plantings.sortDialog.figures', {
        harvest: figures.harvest,
        cost: figures.cost,
        maya: t('plantings.sortDialog.maya', { maya: figures.maya }),
      })}
      footer={
        <>
          {readsFinance && (
            <button
              type="button"
              disabled={inFlight.pending}
              onClick={() => {
                onClose();
                void navigate(
                  `${MODULE_PATHS.finance}?tab=cost-price&variety=${encodeURIComponent(mark.varietyId)}`,
                );
              }}
              // `.agri-ghost:hover` (P:34).
              className="me-auto min-h-11 cursor-pointer text-compact font-semibold text-brand-600 hover:brightness-[0.955] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t('plantings.sortDialog.mayaLink')}
            </button>
          )}
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending} className={BUTTON}>
              {t('plantings.sortDialog.close')}
            </Button>
          </DialogClose>
          {canManage && (
            <Button
              size="lg"
              onClick={() => inFlight.run(toggleDone)}
              loading={inFlight.pending}
              className={cn(BUTTON, 'font-bold hover:bg-brand-600')}
            >
              {t(mark.doneOn ? 'plantings.sortDialog.undo' : 'plantings.sortDialog.done')}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-[14px]">
        {warning && (
          <p className="rounded-callout border border-warning-border bg-warning-tint px-[11px] py-[9px] text-compact text-warning-strong">
            {warning}
          </p>
        )}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-[10px]">
          {dateInput('from')}
          {dateInput('to')}
        </div>
        <p className="text-badge leading-normal text-muted">{t('plantings.sortDialog.note')}</p>
      </div>
    </Modal>
  );
}
