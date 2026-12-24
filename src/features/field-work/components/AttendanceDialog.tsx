import { zodResolver } from '@hookform/resolvers/zod';
import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useFarmLockDates, useWriteErrorText } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { useFieldError } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Input, Modal, openListProps, Select, toast } from '@/shared/ui';
import {
  useApproveAttendanceMutation,
  useSaveAttendanceMutation,
} from '../api/useFieldWorkMutations';
import { useAttendanceDaysQuery } from '../api/useFieldWorkQueries';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { headsOf } from '../format';
import { attendanceFormSchema } from '../schemas';
import type { AttendanceDay, AttendanceFormValues } from '../types';

type AttendanceDialogProps = {
  /** One orchard only: «Bütün bağlar» offers no dialog and so no «Bağ» select (owner Q407 b; P:1228-1232). */
  farmId: string;
  lookups: FieldWorkLookups;
  /** Records of the writable window (today − 3 … today), of every orchard in the dialog's scope. */
  records: AttendanceDay[];
  today: string;
  windowStart: string;
  canApprove: boolean;
  /** The day the dialog opens on: the last one picked, kept after a save or a cancel (P:14595, P:14614). */
  initialDay: string;
  onDayChange: (day: string) => void;
  onClose: () => void;
};

/** Backend note limit of the day record. */
const NOTE_MAX = 200;
/** The crew line a refusal names (`details.field` `crews[i]` / `crews[i].categoryId`). */
const CREW_FIELD = /^crews\[(\d+)\]/;
/** The backend's rule of a day rewritten after it was read (BE rule.constant.ts:4). */
const REWRITTEN = '3.0.4-1';

const control =
  'min-h-0 rounded-control px-[10px] py-2 text-compact pointer-coarse:min-h-11 pointer-coarse:text-[16px]';
const genderButton = (isOn: boolean) =>
  cn(
    'rounded-[8px] border px-[10px] py-1.5 text-[11.5px] font-bold pointer-coarse:min-h-11',
    isOn ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-border bg-surface text-subtle',
  );

const toValues = (day: string, record: AttendanceDay | undefined): AttendanceFormValues => ({
  day,
  staffIds: record?.staffIds ?? [],
  crews: (record?.crews ?? []).map((crew) => ({ ...crew, count: String(crew.count) })),
  // Not prefilled from the record (P:16885): a correction without retyping it stores no note (P:14591).
  note: '',
});

/**
 * F5 «Günlük davamiyyət» (P:1177-1243, PF F-s..F-u): who came today. A past day written by anyone but the Sahib is
 * saved as PENDING and waits for the Sahib's approval; the window and the status are the backend's.
 */
export function AttendanceDialog({
  farmId,
  lookups,
  records: scopeRecords,
  today,
  windowStart,
  canApprove,
  initialDay,
  onDayChange,
  onClose,
}: AttendanceDialogProps) {
  const { t } = useTranslation();
  const records = scopeRecords.filter((item) => item.farmId === farmId);
  const writeErrorText = useWriteErrorText();
  const fieldError = useFieldError();
  const save = useSaveAttendanceMutation(farmId);
  const approve = useApproveAttendanceMutation(farmId);
  const [query, setQuery] = useState('');
  const [isPickerOpen, setPickerOpen] = useState(false);
  const form = useForm<AttendanceFormValues>({
    resolver: zodResolver(attendanceFormSchema),
    defaultValues: toValues(
      initialDay,
      records.find((item) => item.day === initialDay),
    ),
  });
  // The version the form was loaded from: a 409 must not be overwritten by a silent retry with a newer lock.
  const [baseVersion, setBaseVersion] = useState(
    () => records.find((item) => item.day === initialDay)?.updatedAt,
  );
  const crews = useFieldArray({ control: form.control, name: 'crews' });
  const [day, staffIds, crewValues, note] = useWatch({
    control: form.control,
    name: ['day', 'staffIds', 'crews', 'note'],
  });
  // «Dəyişiklik var» = the staff or the day-wage rows were touched, or a note was typed; no comparison with the record
  // (P:14580: ticking the same set again is a change).
  const [isTouched, setTouched] = useState(false);
  const touch = () => setTouched(true);
  const isDirty = isTouched || note.trim() !== '';
  const known = records.find((item) => item.day === day);
  // Any other day shows its own record too (P:14556): read on demand.
  const other = useAttendanceDaysQuery(farmId, day, day, Boolean(day) && !known);
  const record = known ?? other.data?.find((item) => item.day === day);
  // The fetched record fills an untouched form once it arrives (the staff and day-wage rows, P:14557-14558).
  const fetched = known ? undefined : record;
  useEffect(() => {
    // Edits made while it loads win (gate R2-2).
    if (!fetched || isTouched || form.getValues('day') !== fetched.day) return;
    form.reset({ ...toValues(fetched.day, fetched), note: form.getValues('note') });
  }, [fetched, form, isTouched]);
  const isOutside = Boolean(day) && (day > today || day < windowStart);
  const canSave = isDirty && !isOutside;
  const { farms } = useCurrentUser();
  const lockDate = useFarmLockDates([farmId])?.[0] ?? null;

  const staff = lookups.employees;
  const needle = query.trim().toLocaleLowerCase('az');
  const matches = staff
    .filter((person) => !needle || person.name.toLocaleLowerCase('az').includes(needle))
    .sort(
      (a, b) =>
        Number(staffIds.includes(b.id)) - Number(staffIds.includes(a.id)) ||
        a.name.localeCompare(b.name, 'az'),
    );
  // Ticked people who are no longer active (a record written before they left): the backend refuses the day while it
  // names them, so they are shown to be unticked (b4.md F-1, D-2).
  const gone =
    isOutside || lookups.isPending || lookups.error
      ? []
      : staffIds.filter((id) => !staff.some((person) => person.id === id));
  const toggle = (id: string) => {
    touch();
    form.setValue(
      'staffIds',
      staffIds.includes(id) ? staffIds.filter((item) => item !== id) : [...staffIds, id],
      { shouldDirty: true },
    );
  };

  // Heads typed in the day-wage rows, read like the prototype's `nn` (P:14576, P:8379-8382).
  const crewHeads = crewValues.reduce((sum, crew) => sum + headsOf(crew.count), 0);
  // The writer (the mock's extra; the backend has none, AN-298) and the approver: the extra, me by `approvedBy`, else
  // «—» (no user-name read, AN-299).
  const writer = (item: AttendanceDay) => item.updatedByName ?? '—';
  const approver = (item: AttendanceDay) =>
    item.approvedByName ?? (item.approvedBy === lookups.me.id ? lookups.me.name : '—');

  // One save and one approve at a time (owner rule 2026-11-09): held from the click to the answer.
  const saveOnce = useInFlight();
  const approveOnce = useInFlight();
  // Either request keeps the dialog open: its answer is said in its flow (Q74 a, gate G-3).
  const isBusy = saveOnce.pending || approveOnce.pending;
  // «Saxla» is always clickable; a grey click says why, the period lock first (P:14582-14583, P:7757-7758).
  const onSave = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (lockDate !== null && day <= lockDate) {
      toast.error(
        t('common.errors.periodLocked', {
          farm: farms.find((farm) => farm.id === farmId)?.name ?? '',
          date: formatDate(lockDate),
        }),
      );
      return;
    }
    if (isOutside) {
      toast.error(
        t('fieldWork.attendance.outsideToast', {
          from: formatDate(windowStart),
          to: formatDate(today),
        }),
      );
      return;
    }
    if (!isDirty) {
      // Red, like every prototype toast with «yoxdur —» (`_toastKind`, P:7538).
      toast.error(t('fieldWork.attendance.noChange'));
      return;
    }
    saveOnce.run(submit);
  };

  const submit = form.handleSubmit((values) =>
    save.mutateAsync(
      {
        day: values.day,
        body: {
          staffIds: values.staffIds,
          crews: values.crews
            // Rows of 0, negative or text are dropped silently (P:14584).
            .filter((crew) => crew.categoryId && headsOf(crew.count) > 0)
            // No gender chosen is left out (openapi `AttendanceCrewDTO.gender`).
            .map((crew) => ({
              categoryId: crew.categoryId,
              ...(crew.gender ? { gender: crew.gender } : {}),
              count: headsOf(crew.count),
            })),
          // An empty note is left out, not null (openapi `note?: string`).
          ...(values.note.trim() ? { note: values.note.trim() } : {}),
          ...((baseVersion ?? fetched?.updatedAt)
            ? { updatedAt: baseVersion ?? fetched?.updatedAt }
            : {}),
        },
      },
      {
        onSuccess: (saved) => {
          const isEmpty = saved.staffIds.length === 0 && saved.crews.length === 0;
          toast.success(
            saved.status === 'PENDING'
              ? t('fieldWork.attendance.savedPending', { date: formatDate(saved.day) })
              : isEmpty
                ? t('fieldWork.attendance.savedEmpty', { date: formatDate(saved.day) })
                : t('fieldWork.attendance.saved', { date: formatDate(saved.day) }),
          );
          onClose();
        },
        onError: (error) => {
          // Today and the three days before only (BE attendance-day.service.ts:87).
          if (isApiError(error) && error.rule === '3.6.4-14') {
            form.setError('day', { message: t('fieldWork.attendance.outside') });
            return;
          }
          // A crew line the backend names: the category is switched off, not paid by the day, or counted twice.
          const field = isApiError(error) ? (error.field ?? '') : '';
          const isGone = isApiError(error) && error.rule === '3.10.5-fk';
          const line =
            isGone || (isApiError(error) && error.rule === '3.6.4-14-crew')
              ? CREW_FIELD.exec(field)
              : null;
          if (line) {
            form.setError(`crews.${Number(line[1])}.categoryId`, {
              message: t(
                isGone
                  ? 'fieldWork.attendance.crewGone'
                  : field.endsWith('.categoryId')
                    ? 'fieldWork.attendance.crewNotDaily'
                    : 'fieldWork.attendance.crewTwice',
              ),
            });
            return;
          }
          if (isGone && field.startsWith('staffIds')) {
            // Switched off since the list was read: read again, the person shows among the ones to untick.
            toast.error(t('fieldWork.attendance.staffRefused'));
            lookups.refetchEmployees();
            return;
          }
          toast.error(writeErrorText(error));
          // 409: someone saved this day meanwhile; reopening shows their record.
          if (isApiError(error) && error.status === 409) onClose();
        },
      },
    ),
  );

  /** The approver sees the rewritten day before approving it: the ticks and rows are the fresh record's, the note stays. */
  const showFresh = async (freshDay: string) => {
    const fresh = (await other.refetch()).data?.find((item) => item.day === freshDay);
    if (!fresh || form.getValues('day') !== freshDay) return;
    form.reset({ ...toValues(freshDay, fresh), note: form.getValues('note') });
    setBaseVersion(fresh.updatedAt);
    setTouched(false);
  };

  // «Təsdiqlə» inside the banner, whatever its state: #16a34a, radius 8, 7px 14px, 12px / 700 (P:1238-1240).
  const approveButton = (shownDay: AttendanceDay) => (
    <Button
      size="sm"
      className="flex-none rounded-[8px] px-[14px] py-[7px] text-[12px] font-bold"
      loading={approveOnce.pending}
      onClick={() =>
        approveOnce.run(() =>
          approve.mutateAsync(
            // The version the form shows, not a newer one read behind it.
            { day: shownDay.day, updatedAt: baseVersion ?? shownDay.updatedAt },
            {
              onSuccess: () => toast.success(t('fieldWork.attendance.approved')),
              onError: (error) => {
                if (isApiError(error) && error.rule === REWRITTEN) {
                  toast.error(t('fieldWork.attendance.approveStale'));
                  void showFresh(shownDay.day);
                  return;
                }
                toast.error(writeErrorText(error));
              },
            },
          ),
        )
      }
    >
      {t('fieldWork.attendance.approve')}
    </Button>
  );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // The day picked is kept by the page (`onDayChange`): only the ticks, rows and note are lost (owner Q717 a).
      dirty={isDirty}
      busy={isBusy}
      // A content-rich card: 880px from 960px up, like the prototype's :has(> *:nth-child(5)) rule.
      width="wide"
      title={t('fieldWork.attendance.dialogTitle')}
      footer={
        // Note, summary and buttons share the bottom strip, buttons on the right (P:1236-1240).
        <>
          <Input
            {...form.register('note')}
            maxLength={NOTE_MAX}
            form="attendance-day"
            aria-label={t('fieldWork.attendance.note')}
            placeholder={t('fieldWork.attendance.note')}
            className={cn(control, 'min-w-[180px] flex-1 self-center')}
          />
          <span className="flex-none self-center text-label text-muted tnum">
            {t('fieldWork.attendance.summary', {
              count: staffIds.length,
              // The typed sum as the prototype prints it («2.5», P:16891).
              heads: String(crewHeads),
            })}
          </span>
          <DialogClose asChild>
            <Button
              variant="secondary"
              size="lg"
              disabled={isBusy}
              // «Ləğv et» 10px 15px, 13px / 600 (P:1279).
              className="self-center px-[15px] text-[13px] leading-4 font-semibold"
            >
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="attendance-day"
            size="lg"
            loading={saveOnce.pending}
            // 13.5px / 700, the hover only dims (P:1280, P:34); grey until something changed in the window, still
            // clickable (P:16892).
            className={cn(
              'self-center text-[13.5px] leading-4 font-bold hover:bg-brand-600 hover:brightness-[.955]',
              !canSave && 'bg-disabled hover:bg-disabled',
            )}
          >
            {t('fieldWork.attendance.save')}
          </Button>
        </>
      }
    >
      <form id="attendance-day" onSubmit={onSave} noValidate className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-[10px]">
          <Input
            {...form.register('day', {
              // Another day shows its own record (a re-write is a correction, PF F-t).
              // The staff and day-wage edits go, the note stays; an emptied date is today (P:14606, P:14555).
              onChange: (event: { target: { value: string } }) => {
                const value = event.target.value || today;
                const next = records.find((item) => item.day === value);
                setBaseVersion(next?.updatedAt);
                setTouched(false);
                onDayChange(value);
                form.reset({ ...toValues(value, next), note: form.getValues('note') });
              },
            })}
            type="date"
            aria-label={t('fieldWork.attendance.day')}
            aria-invalid={Boolean(form.formState.errors.day)}
            className={cn(control, 'w-auto tnum')}
          />
          <span className="text-[11px] text-subtle">
            {t('fieldWork.attendance.window', {
              from: formatDate(windowStart),
              to: formatDate(today),
            })}
          </span>
        </div>
        {(isOutside || form.formState.errors.day) && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-[10px] rounded-[8px] border border-danger-border bg-danger-tint px-[10px] py-[7px] text-[11.5px] font-semibold text-danger-strong"
          >
            <span className="min-w-0 flex-1">
              {fieldError(form.formState.errors.day) ??
                t('fieldWork.attendance.outsideRange', {
                  from: formatDate(windowStart),
                  to: formatDate(today),
                })}
            </span>
            {canApprove && record?.status === 'PENDING' && approveButton(record)}
          </div>
        )}
        {/* Banners in the prototype's order (P:14602-14604): outside › pending › correction › the record shown. */}
        {!isOutside && record && record.status !== 'PENDING' && (
          <p
            className={cn(
              'rounded-[8px] border px-[10px] py-1.5 text-[11.5px]',
              isDirty
                ? 'border-warning-border bg-warning-tint text-warning'
                : 'border-border bg-canvas text-muted',
            )}
          >
            {isDirty
              ? t('fieldWork.attendance.correction', { date: formatDate(record.day) })
              : t('fieldWork.attendance.shown', {
                  who: writer(record),
                  when: formatDateTime(record.updatedAt),
                  approved:
                    record.approvedBy !== null || record.approvedByName !== null
                      ? t('fieldWork.attendance.shownApproved', { who: approver(record) })
                      : '',
                })}
          </p>
        )}
        {!isOutside && record?.status === 'PENDING' && (
          <div className="flex flex-wrap items-center gap-[10px] rounded-[8px] border border-aging-mid bg-warning-tint px-[10px] py-[7px] text-[11.5px] font-semibold text-warning">
            <span className="min-w-0 flex-1">
              {t(
                canApprove ? 'fieldWork.attendance.pending' : 'fieldWork.attendance.pendingOther',
                {
                  who: writer(record),
                  when: formatDateTime(record.updatedAt),
                },
              )}
            </span>
            {canApprove && approveButton(record)}
          </div>
        )}

        <div className="mt-1 flex flex-wrap items-center gap-[10px]">
          <span className="text-label font-semibold text-ink-2">
            {t('fieldWork.attendance.staff')}{' '}
            <span className="font-medium text-subtle">
              {t('fieldWork.attendance.staffSelected', {
                count: staffIds.length,
                total: staff.length,
              })}
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              touch();
              form.setValue(
                'staffIds',
                staff.map((person) => person.id),
                { shouldDirty: true },
              );
            }}
            className="rounded-[8px] border border-border bg-surface px-[11px] py-1.5 text-[11.5px] font-semibold text-brand-700"
          >
            {t('fieldWork.attendance.selectAll')}
          </button>
          <button
            type="button"
            onClick={() => {
              touch();
              form.setValue('staffIds', [], { shouldDirty: true });
            }}
            className="rounded-[8px] border border-border bg-surface px-[11px] py-1.5 text-[11.5px] font-semibold text-muted"
          >
            {t('common.actions.clear')}
          </button>
        </div>
        {staff.length === 0 ? (
          <p className="text-label text-muted">{t('fieldWork.plan.noStaff')}</p>
        ) : (
          <div {...openListProps(isPickerOpen, () => setPickerOpen(false))}>
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setPickerOpen(true)}
              onKeyDown={(event) => {
                // Enter picks the first match instead of saving a half-filled day.
                if (event.key !== 'Enter') return;
                event.preventDefault();
                const first = matches[0];
                if (first) toggle(first.id);
              }}
              aria-label={t('fieldWork.attendance.staffSearch')}
              placeholder={t('fieldWork.attendance.staffSearch')}
              className={control}
            />
            {isPickerOpen && (
              <div className="mt-1.5 overflow-hidden rounded-[10px] border border-border bg-surface shadow-dropdown">
                <div className="max-h-[200px] overflow-y-auto">
                  {matches.length === 0 && (
                    <p className="px-3 py-[10px] text-label text-muted">
                      {t('fieldWork.attendance.noMatch')}
                    </p>
                  )}
                  {matches.map((person) => {
                    const isOn = staffIds.includes(person.id);
                    return (
                      <button
                        key={person.id}
                        type="button"
                        aria-pressed={isOn}
                        onClick={() => toggle(person.id)}
                        className={cn(
                          'flex min-h-11 w-full items-center gap-[9px] border-t border-canvas px-3 text-start text-compact',
                          isOn ? 'bg-brand-50 font-bold text-brand-700' : 'bg-surface text-ink-2',
                        )}
                      >
                        <span className="min-w-0 flex-1">{person.name}</span>
                        {isOn && <Check aria-hidden className="size-[15px]" />}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-end border-t border-divider px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(false)}
                    className="rounded-[8px] border border-border bg-surface px-3 py-1.5 text-[11.5px] font-semibold text-ink-2"
                  >
                    {t('common.actions.close')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {gone.length > 0 && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2 rounded-[8px] border border-warning-border bg-warning-tint px-[10px] py-[7px] text-[11.5px] font-semibold text-warning-strong"
          >
            <span className="basis-full">{t('fieldWork.attendance.staffGone')}</span>
            {gone.map((id) => {
              const name = lookups.personName(id, record?.names);
              return (
                <button
                  key={id}
                  type="button"
                  aria-label={t('fieldWork.attendance.staffGoneRemove', { name })}
                  onClick={() => toggle(id)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-[8px] border border-warning-border bg-surface px-[10px] pointer-coarse:min-h-11"
                >
                  {name}
                  <X aria-hidden className="size-[13px]" />
                </button>
              );
            })}
          </div>
        )}

        <p className="mt-1 text-label font-semibold text-ink-2">
          {t('fieldWork.attendance.crews')}{' '}
          <span className="font-medium text-subtle">{t('fieldWork.attendance.crewsHint')}</span>
        </p>
        <div className="flex flex-col gap-2">
          {crews.fields.map((field, index) => {
            const gender = crewValues[index]?.gender ?? field.gender;
            // A category no longer listed (switched off or deleted) keeps its line: the record's stored name, the
            // list, else «—» (owner Q450 a, BR-22).
            const categoryId = crewValues[index]?.categoryId ?? field.categoryId;
            const isUnlisted =
              categoryId !== '' && !lookups.categories.some((item) => item.id === categoryId);
            const lineError =
              form.formState.errors.crews?.[index]?.count ??
              form.formState.errors.crews?.[index]?.categoryId;
            return (
              <div key={field.id} className="flex flex-wrap items-center gap-2">
                <Select
                  {...form.register(`crews.${index}.categoryId`, { onChange: touch })}
                  aria-label={t('fieldWork.plan.category')}
                  className={cn(control, 'w-auto min-w-[180px]')}
                >
                  <option value="">{t('fieldWork.plan.category')}</option>
                  {isUnlisted && (
                    <option value={categoryId}>
                      {lookups.categoryName(categoryId, record?.names)}
                    </option>
                  )}
                  {lookups.categories.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
                {(['MALE', 'FEMALE'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={gender === value}
                    onClick={() => {
                      touch();
                      form.setValue(`crews.${index}.gender`, value);
                    }}
                    className={genderButton(gender === value)}
                  >
                    {t(`fieldWork.gender.${value}`)}
                  </button>
                ))}
                {gender === null && (
                  <span className="text-[11.5px] text-subtle">
                    {t('fieldWork.attendance.noGender')}
                  </span>
                )}
                <Input
                  {...form.register(`crews.${index}.count`, { onChange: touch })}
                  inputMode="numeric"
                  aria-label={t('fieldWork.attendance.count')}
                  aria-invalid={Boolean(form.formState.errors.crews?.[index]?.count)}
                  placeholder={t('fieldWork.attendance.count')}
                  className={cn(control, 'w-[74px] tnum')}
                />
                <button
                  type="button"
                  onClick={() => {
                    touch();
                    crews.remove(index);
                  }}
                  aria-label={t('fieldWork.attendance.removeCrew')}
                  className="flex size-[30px] items-center justify-center rounded-chip text-muted pointer-coarse:size-11"
                >
                  <X aria-hidden className="size-[15px]" />
                </button>
                {lineError && (
                  <p role="alert" className="basis-full text-[11.5px] font-semibold text-danger">
                    {fieldError(lineError)}
                  </p>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => {
              touch();
              crews.append({
                categoryId: lookups.categories[0]?.id ?? '',
                gender: 'MALE',
                count: '',
              });
            }}
            className="self-start rounded-control border border-dashed border-disabled bg-surface px-[13px] py-2 text-label font-semibold text-ink-3"
          >
            {t('fieldWork.attendance.addCrew')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
