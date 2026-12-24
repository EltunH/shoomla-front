import { Ban } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { ConfirmDialog, Field, Input, Switch, toast } from '@/shared/ui';
import { useUpdateCatalogRow } from '../api/catalogApi';
import { staffSource } from '../api/staffApi';
import { staffLeftText, staffRefusal } from '../staffText';
import type { StaffRow } from '../types';

/** The local calendar day, the latest leave day the date field offers (the backend checks it, 3.10-registry.md:158). */
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

/**
 * «İşçilər» status (P:9617-9622, P:10048): the switch with the prototype titles and, for a leaver, «İşdən çıxıb ·
 * {day}». Switching off is leaving (backend 3.10-registry.md:50, :158; owner Q306 b): the confirm (owner rule
 * 2026-10-29) asks the leave day, empty = the orchard's today, a later day or one before the hire day is refused on
 * the field (422 `3.10.5-left`, `3.10.5-hired`), and so is a back-dated day the backend refuses the Manager (403
 * `3.10.5-pending-salary`, BW4 Q470 a). Switching on is one click and clears the day. One request at a time (2026-11-09).
 */
export function StaffStatusCell({ row }: { row: StaffRow }) {
  const { t } = useTranslation();
  const update = useUpdateCatalogRow(staffSource);
  const activate = useInFlight();
  const [isAsking, setAsking] = useState(false);
  const [leftOn, setLeftOn] = useState('');
  const [leftError, setLeftError] = useState<string>();
  const left = staffLeftText(row, t);

  const save = (active: boolean) =>
    update.mutateAsync(
      {
        id: row.id,
        body: { active, updatedAt: row.updatedAt, ...(!active && leftOn ? { leftOn } : {}) },
      },
      {
        onSuccess: () => {
          toast.success(
            t(active ? 'registry.toast.activated' : 'registry.toast.deactivated', {
              name: row.name,
            }),
          );
          setAsking(false);
        },
        onError: (error) => {
          const refusal = active ? null : staffRefusal(error, t);
          if (refusal?.field === 'leftOn') {
            setLeftError(refusal.text);
            return;
          }
          // Owner Q657 a: its own text.
          if (!active && isApiError(error) && error.rule === '3.10.5-pending-salary') {
            setLeftError(t('registry.catalog.staff.pendingSalary'));
            return;
          }
          toast.error(t(errorMessageKey(error)));
        },
      },
    );

  return (
    <span className="inline-flex items-center gap-[10px]">
      <Switch
        checked={row.active}
        onCheckedChange={(active) => {
          if (active) activate.run(() => save(true));
          else if (!activate.pending) {
            setLeftOn('');
            setLeftError(undefined);
            setAsking(true);
          }
        }}
        loading={activate.pending || update.isPending}
        label={t('registry.toggleActive', { name: row.name })}
        title={t(
          row.active ? 'registry.catalog.staff.activeHint' : 'registry.catalog.staff.inactiveHint',
        )}
      />
      {/* Leaver text P:10048: #b45309 / 700, nowrap. */}
      {left && <span className="font-bold whitespace-nowrap text-warning">{left}</span>}
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setAsking}
        title={t('registry.deactivate.title', { name: row.name })}
        confirmLabel={t('registry.deactivate.confirm')}
        onConfirm={() => save(false)}
        isPending={update.isPending}
        // A field inside: the content-rich card, 880 from 960px up (owner Q709 a).
        grows
        // A typed leave day is input: every close asks first (owner Q717 a; was «keep it», Q710, gate CF1 G-4).
        dirty={leftOn !== ''}
        icon={<Ban aria-hidden className="size-4" />}
      >
        <p>{t('registry.catalog.staff.leave.text')}</p>
        <Field label={t('registry.catalog.staff.leave.label')} error={leftError}>
          {(control) => (
            <Input
              {...control}
              type="date"
              max={today()}
              value={leftOn}
              onChange={(event) => {
                setLeftOn(event.target.value);
                setLeftError(undefined);
              }}
            />
          )}
        </Field>
      </ConfirmDialog>
    </span>
  );
}
