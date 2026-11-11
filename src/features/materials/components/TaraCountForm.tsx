import { ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { MILLI, toScaled } from '@/features/field-work';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ErrorState, Field, Input, ListSkeleton, Modal, Select, toast } from '@/shared/ui';
import {
  useCreateTaraCount,
  useTaraCountPreviewQuery,
  type TaraCountPreview,
} from '../api/taraApi';

/** Selects 9px 11px, the inputs 10px 12px (P:6305-6322). */
const SELECT = 'px-[11px] py-[9px] text-[13.5px]';
const CONTROL = 'px-3 py-[10px] text-[13.5px]';
/** The prototype prints tara figures raw with a dot (`String(n)`): «-533.5». */
const raw = (milli: number) => String(milli / MILLI);
const fold = (name: string) => name.trim().toLocaleLowerCase('az');
const WAIT = '…';

type Props = {
  farmId: string;
  /** `_actFarmLoc` (P:11463). */
  homeLoc: string;
  typeId: string;
  onClose: () => void;
};

/**
 * «Tara sayımı» (P:6295-6331, map `Materials Tara Modals Logic.md` §5, AN-90): the user writes the counted total, the
 * backend gives the system figure and the difference; no difference writes nothing, a shortfall also writes a Ziyan row.
 */
export function TaraCountForm({ farmId, homeLoc, typeId: firstType, onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const [location, setLocation] = useState(homeLoc);
  const [typeId, setTypeId] = useState(firstType);
  const [total, setTotal] = useState('');
  const [reason, setReason] = useState('');
  // '' = no figure; a negative one counts as 0 (`nn`, P:11806); the backend takes it as typed.
  const totalMilli = total.trim() === '' ? null : Math.max(0, toScaled(total, MILLI)) || 0;
  const typed = useDebouncedBody({ totalMilli });
  const preview = useTaraCountPreviewQuery({ farmId, location, typeId, ...typed.debounced });
  const data = preview.data;
  const isFresh = isFreshAnswer(preview, typed.isCurrent);
  // A place in another farm takes its same-name type, else its first (owner Q89 a, as the receipt form).
  const [lastAnswer, setLastAnswer] = useState<TaraCountPreview | undefined>();
  // The last difference of this place and type, held while a new figure waits for its answer (the prototype works it
  // out at once, P:11697-11699; gate G-3).
  const key = `${location}|${typeId}`;
  const [heldDiff, setHeldDiff] = useState<{ key: string; diff: number | null } | null>(null);
  if (data && !preview.isPlaceholderData && lastAnswer !== data) {
    setLastAnswer(data);
    setHeldDiff({ key, diff: data.diffMilli });
    if (data.types.length && !data.types.some((type) => type.id === typeId)) {
      const name = data.type ? fold(data.type.name) : null;
      const next = data.types.find((type) => fold(type.name) === name) ?? data.types[0];
      if (next) setTypeId(next.id);
    }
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
  // A new place or type waits for its own answer: no stale figure, and the card keeps its reason field (gate R2-2).
  const isOtherPlace = heldDiff !== null && heldDiff.key !== key;
  const isWaiting = isOtherPlace && totalMilli !== null;
  const showsReason = hasDiff || (isWaiting && !!heldDiff.diff);
  const canSave =
    !!data &&
    isFresh &&
    data.types.some((type) => type.id === typeId) &&
    diff !== null &&
    (!hasDiff || reason.trim().length >= 3);

  const submit = () => {
    if (!canSave || totalMilli === null) return;
    // No difference: nothing is written (P:11701).
    if (!hasDiff) {
      // The prototype's «!» toast is its error kind (P:7538 `_toastKind`, gate G-1).
      toast.error(t('materials.tara.count.noDiff'));
      onClose();
      return;
    }
    return save.mutateAsync({ farmId, location, typeId, totalMilli, reason: reason.trim() }).then(
      (created) => {
        const signed = `${created.diffMilli > 0 ? '+' : ''}${raw(created.diffMilli)}`;
        toast.success(
          t(
            created.lossRecorded ? 'materials.tara.count.savedLoss' : 'materials.tara.count.saved',
            {
              diff: signed,
            },
          ),
        );
        onClose();
      },
      (failure: unknown) => toast.error(writeErrorText(failure)),
    );
  };

  const diffBox = isWaiting
    ? { text: WAIT, tone: 'bg-canvas text-muted' }
    : diff === null
      ? { text: t('materials.tara.count.diffNone'), tone: 'bg-canvas text-muted' }
      : diff === 0
        ? { text: t('materials.tara.count.diffZero'), tone: 'bg-brand-50 text-brand-700' }
        : diff < 0
          ? {
              text: t('materials.tara.count.diffShort', { diff: raw(diff), unit }),
              tone: 'bg-danger-tint text-danger',
            }
          : {
              text: t('materials.tara.count.diffOver', { diff: raw(diff), unit }),
              tone: 'bg-warning-tint text-warning',
            };

  return (
    <Modal
      open
      // Escape and an outside click keep it (Modals map §0).
      onOpenChange={() => undefined}
      dismissible={false}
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
          <Button variant="secondary" size="lg" onClick={onClose} disabled={inFlight.pending}>
            {t('materials.tara.move.cancel')}
          </Button>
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
      {preview.isError ? (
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
                  onChange={(event) => setLocation(event.target.value)}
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
            <Field label={t('materials.tara.count.type')} size="compact">
              {(control) => (
                <Select
                  {...control}
                  className={SELECT}
                  value={typeId}
                  onChange={(event) => setTypeId(event.target.value)}
                >
                  {data.types.map((type) => (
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
                {isOtherPlace ? WAIT : `${raw(data.systemMilli)} ${unit}`}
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
              <Field label={t('materials.tara.count.reason')} required size="compact">
                {(control) => (
                  <Input
                    {...control}
                    className={CONTROL}
                    placeholder={t('materials.tara.count.reasonPlaceholder')}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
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
