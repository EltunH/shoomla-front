import { useQuery } from '@tanstack/react-query';
import { Waves } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { fromScaled, MILLI } from '@/features/field-work';
import { lakesQueryOptions, type Lake } from '@/features/land';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Field, Input, Modal, toast } from '@/shared/ui';
import {
  useCreateLakeMutation,
  useLakesRefresh,
  useUpdateLakeMutation,
  type CreateLakeBody,
  type UpdateLakeBody,
} from '../api/lakesApi';
import { CM_PER_M, metresText, scaledOf, typedNumber, volumeText } from '../format';
import { useFarmLookups } from '../hooks/useFarmLookups';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { refusalKey } from '../refusal';
import { LAKE_SOURCES, LAKE_STATUSES, type LakeSource } from '../schemas';
import { LakeRemoveDialog } from './LakeRemoveDialog';

/** Backend `LAKE_LIMIT` (land.constant.ts): a 200-character name, a 500-character note. */
const NAME_MAX = 200;
const NOTE_MAX = 500;
/** `LAKE_LIMIT`: 10^9 m³ in thousandths, a side of 10 km in centimetres. */
const VOLUME_MAX_MILLI = 1_000_000_000_000;
const SIDE_MAX_CM = 1_000_000;
/** P:10457 `lkOk`: a name of two characters at least. */
const NAME_MIN = 2;

/** The prototype's name fold (`_nrmNm`, P:7747): lower case, no marks, ə → e, ı → i, letters and digits only. */
const foldName = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, '');

/** The number fields in the prototype's check order (P:10477 `_lkNumF`; the pump and threshold are gone, N5). */
const NUMBER_FIELDS = ['volume', 'width', 'length', 'depth'] as const;
type NumberField = (typeof NUMBER_FIELDS)[number];

type Draft = {
  name: string;
  status: Lake['status'];
  sources: LakeSource[];
  mode: 'volume' | 'dimensions';
  parcelIds: string[];
  note: string;
} & Record<NumberField, string>;

/** «Yeni göl» empty (P:10475 `lkNew`); «Redaktə» with the lake's values and the kvartals of its card (P:10322). */
function draftOf(lake: Lake | null, served: readonly string[]): Draft {
  return {
    name: lake?.name ?? '',
    status: lake?.status ?? 'ACTIVE',
    sources: [...(lake?.sources ?? [])],
    mode: lake?.dimensions ? 'dimensions' : 'volume',
    volume: lake?.volumeMilli ? fromScaled(lake.volumeMilli, MILLI) : '',
    width: lake?.dimensions ? metresText(lake.dimensions.widthCm) : '',
    length: lake?.dimensions ? metresText(lake.dimensions.lengthCm) : '',
    depth: lake?.dimensions ? metresText(lake.dimensions.depthCm) : '',
    parcelIds: [...served],
    note: lake?.note ?? '',
  };
}

/** P:10445 `_lkChip`: 44 high, the chosen one sky blue. */
function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-11 cursor-pointer items-center rounded-input border px-[13px] text-compact font-semibold',
        on ? 'border-info-accent bg-info-tint text-info' : 'border-border bg-surface text-ink-2',
      )}
    >
      {children}
    </button>
  );
}

function Group({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-[6px] text-label font-semibold text-ink-2">
        {label} {hint && <span className="font-medium text-muted">— {hint}</span>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const toggle = <T,>(list: readonly T[], item: T) =>
  list.includes(item) ? list.filter((value) => value !== item) : [...list, item];

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item) => b.includes(item));

type LakeDialogProps = {
  farmId: string;
  /** null: «Yeni göl». */
  lake: Lake | null;
  /** The kvartals the card names under «Suvarır» (`/v1/irrigation/lakes` `parcelIds`). */
  served: readonly string[];
  /** «Sil / Arxiv» (P:10460): the LAKES VOID right. */
  canVoid: boolean;
  onClose: () => void;
};

/**
 * «Yeni göl» / «Gölü redaktə et» (P:3614-3640, P:10442-10489): name (unique in the farm), stage, how it fills, the volume
 * typed or the three dimensions (the backend computes the volume: «= … m³» only from its figure, AN-324), the kvartals it waters, a
 * note; «Sil / Arxiv» opens the delete or archive dialog. A changed form asks before it closes (owner Q717 a).
 */
export function LakeDialog({ farmId, lake, served, canVoid, onClose }: LakeDialogProps) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(farmId));
  const lookups = useFarmLookups(farmId);
  const lakes = useQuery(lakesQueryOptions(farmId));
  const create = useCreateLakeMutation();
  const update = useUpdateLakeMutation();
  const refresh = useLakesRefresh();
  const inFlight = useInFlight();
  const retryKey = useRetryKey();
  const [draft, setDraft] = useState(() => draftOf(lake, served));
  const [isRemoveOpen, setRemoveOpen] = useState(false);
  const set = (next: Partial<Draft>) => setDraft((current) => ({ ...current, ...next }));

  const name = draft.name.trim();
  // Chips sorted: one toggled off and on again is no change.
  const dirty = useChanged(
    name,
    draft.status,
    [...draft.sources].sort(),
    draft.mode,
    [...draft.parcelIds].sort(),
    draft.note.trim(),
    NUMBER_FIELDS.map((field) => draft[field].trim()),
  );
  // P:10456 `lkDup`: the farm's other lakes, archived ones too.
  const isDuplicate =
    name !== '' &&
    (lakes.data ?? []).some(
      (item) => item.id !== lake?.id && foldName(item.name) === foldName(name),
    );
  const isReady = name.length >= NAME_MIN && !isDuplicate;
  const numbers = Object.fromEntries(
    NUMBER_FIELDS.map((field) => [field, typedNumber(draft[field])]),
  ) as Record<NumberField, ReturnType<typeof typedNumber>>;
  const volumeMilli = scaledOf(numbers.volume, MILLI);
  const dims = (['width', 'length', 'depth'] as const).map((field) =>
    scaledOf(numbers[field], CM_PER_M),
  );
  const dimensions =
    dims[0] && dims[1] && dims[2]
      ? { widthCm: dims[0], lengthCm: dims[1], depthCm: dims[2] }
      : null;
  const hasVolume = draft.mode === 'volume' ? volumeMilli !== null : dimensions !== null;
  // P:10448 «= {w·l·d} m³»: the volume is the backend's (`trg_lakes_volume`), so the app prints only the saved lake's own
  // figure for its own dimensions; other dimensions wait for the preview (AN-324, BR-81; gate BG4 G-1).
  const saved = lake?.dimensions;
  const savedVolume =
    dimensions &&
    saved &&
    lake.volumeMilli &&
    dimensions.widthCm === saved.widthCm &&
    dimensions.lengthCm === saved.lengthCm &&
    dimensions.depthCm === saved.depthCm
      ? volumeText(lake.volumeMilli)
      : '—';
  // Active kvartals of the farm by name (P:10452).
  const parcels = [...lookups.parcels]
    .map((parcel) => ({ id: parcel.id, name: lookups.parcelName(parcel.id, parcel.position) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'az', { numeric: true }));

  const onSaved = (key: 'created' | 'updated') => {
    toast.success(t(`irrigation.lakes.form.${key}`));
    onClose();
  };
  const onError = (error: unknown) => {
    if (isApiError(error) && error.rule === '3.10.5-unique') {
      toast.error(t('irrigation.lakes.form.duplicate'));
      return;
    }
    toast.error(t(refusalKey(error), vars));
    // 409: changed meanwhile; 404: deleted. The cards show the lake as it is now.
    if (isApiError(error) && (error.status === 404 || error.status === 409)) {
      onClose();
      void refresh(farmId);
    }
  };

  const submit = () => {
    if (!isReady) return;
    const bad = NUMBER_FIELDS.find((field) => numbers[field] === 'bad');
    if (bad) {
      toast.error(
        t('irrigation.lakes.form.badNumber', {
          field: t(`irrigation.lakes.form.fields.${bad}`),
          raw: draft[bad],
        }),
      );
      return;
    }
    // The limits of the way that is sent; the product of the sides is the backend's to refuse.
    const over =
      draft.mode === 'volume'
        ? volumeMilli !== null && volumeMilli > VOLUME_MAX_MILLI && 'volume'
        : (['width', 'length', 'depth'] as const).find(
            (_, index) => (dims[index] ?? 0) > SIDE_MAX_CM,
          );
    if (over) {
      toast.error(
        t('irrigation.lakes.form.tooLarge', {
          field: t(`irrigation.lakes.form.fields.${over}`),
          max:
            over === 'volume'
              ? `${volumeText(VOLUME_MAX_MILLI)} ${t('irrigation.lakes.form.unit')}`
              : `${formatNumber(SIDE_MAX_CM / CM_PER_M)} m`,
        }),
      );
      return;
    }
    const note = draft.note.trim();
    const { sources } = draft;
    const parcelIds = parcels
      .filter((parcel) => draft.parcelIds.includes(parcel.id))
      .map(({ id }) => id);
    if (lake === null) {
      const body: Omit<CreateLakeBody, 'clientUuid'> = {
        farmId,
        name,
        status: draft.status,
        ...(draft.mode === 'volume'
          ? volumeMilli !== null && { volumeMilli }
          : dimensions !== null && { dimensions }),
        ...(note && { note }),
        sources,
        parcelIds,
      };
      inFlight.run(() =>
        create.mutateAsync(
          { ...body, clientUuid: retryKey(body) },
          { onSuccess: () => onSaved('created'), onError },
        ),
      );
      return;
    }
    const body: UpdateLakeBody = {
      farmId,
      updatedAt: lake.updatedAt,
      name,
      status: draft.status,
      // A typed volume replaces the dimensions, the dimensions replace a typed volume; null clears (UpdateLakeRequestDTO).
      ...(draft.mode === 'volume' ? { volumeMilli } : { dimensions }),
      note,
      sources,
      // Only when a chip changed: the ticked ones are what the lake waters (bound to it, a fact drew from it, served), and
      // a sent list replaces the served set whole; left out, the backend keeps it (b4.md F-6b, R-7).
      ...(!sameSet(draft.parcelIds, served) && { parcelIds }),
    };
    inFlight.run(() =>
      update.mutateAsync(
        { lakeId: lake.id, body },
        { onSuccess: () => onSaved('updated'), onError },
      ),
    );
  };

  const numberInput = (field: NumberField, label: string, placeholder: string) => (
    <Input
      aria-label={label}
      inputMode="decimal"
      className="tabular-nums"
      placeholder={placeholder}
      value={draft[field]}
      onChange={(event) => set({ [field]: event.target.value })}
    />
  );

  return (
    <>
      <Modal
        open
        onOpenChange={(open) => !open && onClose()}
        dirty={dirty}
        busy={inFlight.pending}
        variant="confirm"
        overlay="import"
        width="medium"
        grows
        maxHeight="85vh"
        title={t(lake ? 'irrigation.lakes.form.edit' : 'irrigation.lakes.form.new')}
        icon={
          <span className="flex size-[34px] flex-none items-center justify-center rounded-control bg-info-tint">
            <Waves aria-hidden className="size-[18px] text-info-accent" />
          </span>
        }
        footer={
          <>
            {lake && canVoid && (
              <button
                type="button"
                onClick={() => setRemoveOpen(true)}
                disabled={inFlight.pending}
                className="me-auto min-h-11 cursor-pointer rounded-control border border-danger-border bg-surface px-[14px] text-control font-semibold text-danger hover:bg-danger-tint"
              >
                {t('irrigation.lakes.form.remove')}
              </button>
            )}
            <DialogClose asChild>
              <Button variant="secondary" size="lg" disabled={inFlight.pending}>
                {t('irrigation.lakes.form.cancel')}
              </Button>
            </DialogClose>
            <Button
              size="lg"
              data-ready={isReady}
              loading={inFlight.pending}
              onClick={submit}
              // P:10458 `lkSaveStyle`: grey and «not-allowed» until the name is valid; a click then does nothing.
              className={cn(!isReady && 'cursor-not-allowed bg-disabled hover:bg-disabled')}
            >
              {t('irrigation.lakes.form.save')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-[14px]">
          <Field
            label={t('irrigation.lakes.form.name')}
            required
            {...(isDuplicate && { error: t('irrigation.lakes.form.duplicate') })}
          >
            {(control) => (
              <Input
                {...control}
                maxLength={NAME_MAX}
                placeholder={t('irrigation.lakes.form.namePlaceholder')}
                value={draft.name}
                onChange={(event) => set({ name: event.target.value })}
              />
            )}
          </Field>
          <Group label={t('irrigation.lakes.form.status')}>
            {LAKE_STATUSES.map((status) => (
              <Chip key={status} on={draft.status === status} onClick={() => set({ status })}>
                {t(`irrigation.lakes.status.${status}`)}
              </Chip>
            ))}
          </Group>
          <Group
            label={t('irrigation.lakes.form.sources')}
            hint={t('irrigation.lakes.form.sourcesHint')}
          >
            {LAKE_SOURCES.map((source) => (
              <Chip
                key={source}
                on={draft.sources.includes(source)}
                onClick={() => set({ sources: toggle(draft.sources, source) })}
              >
                {t(`irrigation.lakes.sources.${source}`)}
              </Chip>
            ))}
          </Group>
          <div>
            <Group label={t('irrigation.lakes.form.volume')}>
              <Chip on={draft.mode === 'volume'} onClick={() => set({ mode: 'volume' })}>
                {t('irrigation.lakes.form.byVolume')}
              </Chip>
              <Chip on={draft.mode === 'dimensions'} onClick={() => set({ mode: 'dimensions' })}>
                {t('irrigation.lakes.form.byDimensions')}
              </Chip>
            </Group>
            <div className="mt-2">
              {draft.mode === 'volume' ? (
                <div className="flex items-center gap-2">
                  {numberInput(
                    'volume',
                    t('irrigation.lakes.form.volumeLabel'),
                    t('irrigation.lakes.form.volumePlaceholder'),
                  )}
                  <span className="flex-none text-body text-ink-3">
                    {t('irrigation.lakes.form.unit')}
                  </span>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {numberInput(
                      'width',
                      t('irrigation.lakes.form.width'),
                      t('irrigation.lakes.form.width'),
                    )}
                    {numberInput(
                      'length',
                      t('irrigation.lakes.form.length'),
                      t('irrigation.lakes.form.length'),
                    )}
                    {numberInput(
                      'depth',
                      t('irrigation.lakes.form.depth'),
                      t('irrigation.lakes.form.depth'),
                    )}
                  </div>
                  <div className="mt-[6px] text-compact font-semibold text-info">
                    {dimensions
                      ? t('irrigation.lakes.form.dimensionsVolume', { volume: savedVolume })
                      : t('irrigation.lakes.form.dimensionsHint')}
                  </div>
                </>
              )}
            </div>
            {isReady && !hasVolume && (
              <div className="mt-2 rounded-[8px] bg-warning-tint px-[10px] py-2 text-label leading-[1.5] text-warning-strong">
                {t('irrigation.lakes.form.volumeWarn')}
              </div>
            )}
          </div>
          <Group label={t('irrigation.lakes.form.parcels', vars)}>
            {parcels.map((parcel) => (
              <Chip
                key={parcel.id}
                on={draft.parcelIds.includes(parcel.id)}
                onClick={() => set({ parcelIds: toggle(draft.parcelIds, parcel.id) })}
              >
                {parcel.name}
              </Chip>
            ))}
          </Group>
          <Field label={t('irrigation.lakes.form.note')}>
            {(control) => (
              <Input
                {...control}
                maxLength={NOTE_MAX}
                placeholder={t('irrigation.lakes.form.notePlaceholder')}
                value={draft.note}
                onChange={(event) => set({ note: event.target.value })}
              />
            )}
          </Field>
        </div>
      </Modal>
      {isRemoveOpen && lake && (
        <LakeRemoveDialog
          lake={lake}
          onClose={() => setRemoveOpen(false)}
          onDone={() => {
            setRemoveOpen(false);
            onClose();
          }}
        />
      )}
    </>
  );
}
