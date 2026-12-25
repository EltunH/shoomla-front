import { ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { MILLI, toScaled } from '@/features/field-work';
import { isApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { cn } from '@/shared/lib/cn';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  ErrorState,
  Field,
  Input,
  ListSkeleton,
  Modal,
  Select,
  toast,
} from '@/shared/ui';
import {
  useCreateTaraCount,
  useTaraCountPreviewQuery,
  useTaraTypesQuery,
  type TaraCountPreview,
} from '../api/taraApi';
import { taraRaw } from '../format';

/** Selects 9px 11px, the inputs 10px 12px (P:6305-6322). */
const SELECT = 'px-[11px] py-[9px] text-[13.5px]';
const CONTROL = 'px-3 py-[10px] text-[13.5px]';
const fold = (name: string) => name.trim().toLocaleLowerCase('az');
const WAIT = '…';
/** The farm whose types a place counts: its own, a party's is the active one. */
const farmOf = (location: string, homeLoc: string) =>
  (location.startsWith('f:') ? location : homeLoc).slice(2);

type Props = {
  farmId: string;
  /** `_actFarmLoc` (P:11463). */
  homeLoc: string;
  typeId: string;
  onClose: () => void;
};

/**
 * «Tara sayımı» (P:6295-6331, map `Materials Tara Modals Logic.md` §5, AN-90): the user writes the counted total, the
 * backend gives the system figure and the difference; no difference writes nothing (but where the place is to be counted
 * again), a shortfall also writes a Ziyan row.
 */
export function TaraCountForm({ farmId, homeLoc, typeId: firstType, onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const [location, setLocation] = useState(homeLoc);
  const [typeId, setTypeId] = useState(firstType);
  const [total, setTotal] = useState('');
  const [reason, setReason] = useState('');
  // The opener's place and type are start values (owner Q722 a); the type the answer puts in follows a place change.
  const dirty = useChanged(location, typeId, total.trim(), reason.trim());
  // '' = no figure; a negative one counts as 0 (`nn`, P:11806); the backend takes it as typed.
  const totalMilli = total.trim() === '' ? null : Math.max(0, toScaled(total, MILLI)) || 0;
  const typed = useDebouncedBody({ totalMilli });
  // openapi: the same `clientUuid` returns the count it wrote.
  const retryKey = useRetryKey();
  const preview = useTaraCountPreviewQuery({ farmId, location, typeId, ...typed.debounced });
  const [lastAnswer, setLastAnswer] = useState<TaraCountPreview | undefined>();
  // A draft the backend refuses (422) keeps the form with its last answer and says why; any other failure is an error.
  const refusal =
    preview.isError && isApiError(preview.error) && preview.error.status === 422
      ? preview.error
      : null;
  const data = preview.data ?? (refusal || typeId === '' ? lastAnswer : undefined);
  const isFresh = typeId !== '' && isFreshAnswer(preview, typed.isCurrent) && !preview.isError;
  // The backend's R-12 refusal stays under the reason until it changes.
  const [reasonRefused, setReasonRefused] = useState<string | null>(null);
  // The backend counts only a type of the place's farm: a place in another farm drops the type, then that farm's same-name
  // type takes its place, else none until a pick (owner Q89 a, Q762 a, as the receipt form).
  const placeFarm = farmOf(location, homeLoc);
  const farmTypes = useTaraTypesQuery(placeFarm, typeId === '').data?.filter((type) => type.active);
  const hasNoType = typeId === '' && farmTypes?.length === 0;
  const name = lastAnswer?.type ? fold(lastAnswer.type.name) : null;
  const nextType =
    typeId === ''
      ? farmTypes?.find((type) => name === null || fold(type.name) === name)
      : undefined;
  if (nextType) setTypeId(nextType.id);
  const needsType = typeId === '' && farmTypes !== undefined && !nextType;
  // The last difference of this place and type, held while a new figure waits for its answer (the prototype works it
  // out at once, P:11697-11699; gate G-3).
  const key = `${location}|${typeId}`;
  const [heldDiff, setHeldDiff] = useState<{ key: string; diff: number | null } | null>(null);
  if (preview.data && !preview.isPlaceholderData && lastAnswer !== preview.data) {
    setLastAnswer(preview.data);
    setHeldDiff({ key, diff: preview.data.diffMilli });
  }
  const save = useCreateTaraCount();
  const inFlight = useInFlight();
  const diff =
    totalMilli === null
      ? null
      : isFresh
        ? (data?.diffMilli ?? null)
        : heldDiff?.key === key
          ? heldDiff.diff
          : null;
  const unit = data?.type?.unit ?? '';
  const hasDiff = diff !== null && diff !== 0;
  // A place to be counted again takes a count without a difference too (BE tara-move.service.ts:273).
  const isRecount = isFresh && data?.recountDue === true;
  // A new place or type waits for its own answer: no stale figure, and the card keeps its reason field (gate R2-2).
  const isOtherPlace = heldDiff !== null && heldDiff.key !== key;
  const isWaiting = isOtherPlace && totalMilli !== null;
  const showsReason = hasDiff || (isWaiting && !needsType && !!heldDiff.diff);
  const canSave =
    !!data &&
    isFresh &&
    data.types.some((type) => type.id === typeId) &&
    diff !== null &&
    (!hasDiff || reason.trim().length >= 3);

  /** No difference: nothing is written (P:11701); the prototype's «!» toast is its error kind (P:7538, gate G-1). */
  const noDifference = () => {
    toast.error(t('materials.tara.count.noDiff'));
    onClose();
  };
  const submit = () => {
    if (!canSave || totalMilli === null) return;
    if (!hasDiff && !isRecount) {
      noDifference();
      return;
    }
    const body = { farmId, location, typeId, totalMilli, reason: hasDiff ? reason.trim() : '' };
    return save.mutateAsync({ body, clientUuid: retryKey(body) }).then(
      (saved) => {
        const signed = `${saved.diffMilli > 0 ? '+' : ''}${taraRaw(saved.diffMilli)}`;
        toast.success(
          t(saved.isLoss ? 'materials.tara.count.savedLoss' : 'materials.tara.count.saved', {
            diff: signed,
          }),
        );
        onClose();
      },
      (failure: unknown) => {
        // openapi `POST /v1/tara-moves/counts`: no difference writes nothing; a difference says why (R-12).
        if (isApiError(failure) && failure.rule === '3.7.5-tara-count-same') {
          noDifference();
          return;
        }
        if (isApiError(failure) && failure.rule === 'R-12') {
          setReasonRefused(t('materials.tara.count.reasonRefused'));
          return;
        }
        // The type moved on a later day: no field of this form carries a date.
        toast.error(
          isApiError(failure) && failure.rule === '3.7.5-tara-backdate'
            ? t('materials.tara.count.backdate')
            : writeErrorText(failure),
        );
      },
    );
  };

  const diffBox = isWaiting
    ? { text: needsType ? '—' : WAIT, tone: 'bg-canvas text-muted' }
    : diff === null
      ? { text: t('materials.tara.count.diffNone'), tone: 'bg-canvas text-muted' }
      : diff === 0
        ? { text: t('materials.tara.count.diffZero'), tone: 'bg-brand-50 text-brand-700' }
        : diff < 0
          ? {
              text: t('materials.tara.count.diffShort', { diff: taraRaw(diff), unit }),
              tone: 'bg-danger-tint text-danger',
            }
          : {
              text: t('materials.tara.count.diffOver', { diff: taraRaw(diff), unit }),
              tone: 'bg-warning-tint text-warning',
            };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={inFlight.pending}
      width="taraCount"
      grows
      // Card padding 22 (P:6297) under 960 px; the frame's 34px from there.
      className="max-lg:px-[22px]"
      variant="confirm"
      overlay="agri"
      icon={
        // 11px to the title (P:6298).
        <span className="me-px flex size-[38px] flex-none items-center justify-center rounded-[10px] bg-brand-100">
          <ClipboardCheck aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      title={t('materials.tara.count.title')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('materials.tara.move.cancel')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            disabled={!canSave}
            loading={inFlight.pending}
            onClick={() => inFlight.run(submit)}
          >
            {t('materials.tara.count.save')}
          </Button>
        </>
      }
    >
      {preview.isError && !data ? (
        <ErrorState error={preview.error} onRetry={() => void preview.refetch()} />
      ) : !data ? (
        <ListSkeleton rows={4} />
      ) : (
        <div className="flex flex-col gap-3">
          {/* The sub sits under the icon row, full width (P:6302). */}
          <p className="-mt-2 mb-[2px] text-compact text-muted">
            {t('materials.tara.count.subtitle')}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('materials.tara.count.place')} size="compact">
              {(control) => (
                <Select
                  {...control}
                  className={SELECT}
                  value={location}
                  onChange={(event) => {
                    const next = event.target.value;
                    setLocation(next);
                    if (farmOf(next, homeLoc) !== placeFarm) setTypeId('');
                  }}
                >
                  {/* The farms, then the parties, no separator (`_locAllOpts`, P:11465-11467; gate G-2). */}
                  {[
                    ...data.places.filter((place) => place.kind === 'FARM'),
                    ...data.places.filter((place) => place.kind === 'PARTY'),
                  ].map((place) => (
                    <option key={place.value} value={place.value}>
                      {place.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field
              label={t('materials.tara.count.type')}
              size="compact"
              error={
                hasNoType
                  ? t('materials.tara.move.noType')
                  : needsType
                    ? t('materials.tara.move.errors.type')
                    : refusal
                      ? refusal.rule === '3.7.5-tara-inactive'
                        ? t('materials.tara.move.errors.inactive')
                        : writeErrorText(refusal)
                      : undefined
              }
            >
              {(control) => (
                <Select
                  {...control}
                  className={SELECT}
                  value={typeId}
                  onChange={(event) => setTypeId(event.target.value)}
                >
                  {typeId === '' && <option value="">—</option>}
                  {(typeId === '' ? (farmTypes ?? []) : data.types).map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="mb-[6px] block text-label font-semibold text-ink-2">
                {t('materials.tara.count.system')}
              </span>
              <div
                data-testid="tara-count-system"
                className="rounded-control border border-border bg-canvas px-3 py-[10px] text-[14px] font-bold text-ink tnum"
              >
                {needsType ? '—' : isOtherPlace ? WAIT : `${taraRaw(data.systemMilli)} ${unit}`}
              </div>
            </div>
            <Field label={t('materials.tara.count.total')} required size="compact">
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  min={0}
                  className={cn(CONTROL, 'text-[14px] tnum')}
                  placeholder={t('materials.tara.count.totalPlaceholder')}
                  value={total}
                  onChange={(event) => setTotal(event.target.value)}
                />
              )}
            </Field>
          </div>
          {isRecount && (
            <Callout tone="warning" className="text-label">
              {t('materials.tara.count.recount')}
            </Callout>
          )}
          <div
            data-testid="tara-count-diff"
            className={cn(
              'rounded-control px-3 py-[10px] text-compact font-semibold',
              diffBox.tone,
            )}
          >
            {diffBox.text}
          </div>
          {showsReason && (
            // 8px under the reason input (P:6322, gate R2-3).
            <div className="-mb-1">
              <Field
                label={t('materials.tara.count.reason')}
                required
                size="compact"
                error={reasonRefused ?? undefined}
              >
                {(control) => (
                  <Input
                    {...control}
                    className={CONTROL}
                    placeholder={t('materials.tara.count.reasonPlaceholder')}
                    // openapi `CreateTaraCountRequestDTO.reason` maxLength 200 (FF-e-4).
                    maxLength={200}
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value);
                      setReasonRefused(null);
                    }}
                  />
                )}
              </Field>
            </div>
          )}
          {/* 16px above the buttons (P:6324). */}
          <p className="-mb-1 text-badge leading-[1.5] text-subtle">
            {t('materials.tara.count.note')}
          </p>
        </div>
      )}
    </Modal>
  );
}
