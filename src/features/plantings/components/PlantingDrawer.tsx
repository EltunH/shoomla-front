import { zodResolver } from '@hookform/resolvers/zod';
import { NotebookPen, Sprout } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState, type ChangeEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { termVars, useSelectedFarm, useTerm, useWriteErrorText } from '@/features/farm-scope';
import { useParcelLabel, useProductName, useProductsQuery, type Parcel } from '@/features/land';
import { isUniqueClash, varietyName } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError, VALIDATION_KEYS } from '@/shared/i18n';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMetres, formatNumber, formatOrdinalAz } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import {
  Button,
  Callout,
  DialogClose,
  Drawer,
  ErrorState,
  Field,
  FormSearchSelect,
  Input,
  Select,
  toast,
} from '@/shared/ui';
import {
  useCreatePlantingMutation,
  useCreateVarietyMutation,
  useUpdatePlantingMutation,
} from '../api/usePlantingMutations';
import {
  usePlantingPreviewQuery,
  usePlantingsQuery,
  useVarietiesQuery,
} from '../api/usePlantingQueries';
import { useActiveParcels } from '../hooks/useActiveParcels';
import { formatRowList, formatRowRanges } from '../format';
import { CUSTOM_VARIETY, plantingFormSchema, VARIETY_NAME_MAX, YEARS_MAX } from '../schemas';
import { usePlantingDraftStore } from '../store/usePlantingDraftStore';
import type {
  Planting,
  PlantingFormValues,
  PlantingPreviewRequest,
  RowRangeInput,
  Variety,
} from '../types';
import { PlantingCalc } from './PlantingCalc';
import { PlantingChecks } from './PlantingChecks';
import { EMPTY_RANGE, isBadWhole, isOver, isWholeText } from '../rangeForm';
import { PlantingRanges } from './PlantingRanges';
import { PlantingStrip } from './PlantingStrip';

export type PlantingDrawerTarget =
  /** `parcelId` null = the header «Yeni əkmə»; a parcel = the list, panel and land entries (P:16678, P:10747). */
  | {
      kind: 'create';
      parcelId: string | null;
      /** The land empty-section prompts (P:10719, P:10775): that section and one row range. */
      preset?: PlantingPreset | undefined;
    }
  | { kind: 'edit'; planting: Planting };

export type PlantingPreset = { sectionIndex: number; fromRow: number; toRow: number };

type PlantingDrawerProps = {
  farmId: string;
  target: PlantingDrawerTarget;
  onClose: () => void;
  /** After a save, with the (first) saved planting: the screen marks the record expanded (P:13544). */
  onSaved?: (planting: Planting) => void;
};

/** Prototype drawer input lock (P:14786): a fast second click on the save does nothing. */
const CLICK_LOCK_MS = 400;

/** Business "today" for the date input default; the backend checks R-17 in the farm time zone. */
const todayIso = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

/** A typed variety name matches a listed one the way the backend keeps names unique (QS-005). */
const sameName = (a: string, b: string) => a.toLocaleLowerCase('az') === b.toLocaleLowerCase('az');

const byLabel = (a: { label: string }, b: { label: string }) =>
  a.label.localeCompare(b.label, 'az', { numeric: true });

/** The prototype's first sort of a product, or «Digər sort…» when it has none (P:13285, P:13454). */
function firstVarietyOf(varieties: Variety[] | undefined, productId: string) {
  if (!varieties) return '';
  return (
    varieties.find((item) => item.productId === productId && item.active)?.id ?? CUSTOM_VARIETY
  );
}

function emptyValues(farmId: string, parcel: Parcel | undefined): PlantingFormValues {
  return {
    mode: 'RETROSPECTIVE',
    farmId,
    parcelId: parcel?.id ?? '',
    sectionIndex: '',
    productId: parcel?.productId ?? '',
    varietyId: '',
    customVarietyName: '',
    ranges: [EMPTY_RANGE],
    plantDate: todayIso(),
    treeAge: '1',
    lifespanYears: '',
  };
}

/**
 * Where each entry starts (owner OQ-30 a): the header restores the kept draft while its orchard and parcel still fit,
 * else the first parcel with no variety (P:16651-16652); a parcel entry sets the parcel, its product and first variety
 * over the draft's date, age and lifespan (P:16678); an edit shows the planting (P:13547-13549).
 */
function toFormValues(
  target: PlantingDrawerTarget,
  farmId: string,
  parcels: Parcel[],
  varieties: Variety[] | undefined,
  draft: PlantingFormValues | null,
): PlantingFormValues {
  if (target.kind === 'edit') {
    const { planting } = target;
    const parcel = parcels.find((item) => item.id === planting.parcelId);
    return {
      // The prototype opens every edit as «retro» (P:13549); the mode cards are hidden on edit.
      mode: 'RETROSPECTIVE',
      farmId,
      parcelId: planting.parcelId,
      sectionIndex: planting.sectionIndex === null ? '' : String(planting.sectionIndex),
      // The backend derives the product from the variety (3.05 LINT 2026-09-26).
      productId:
        varieties?.find((item) => item.id === planting.varietyId)?.productId ??
        parcel?.productId ??
        '',
      varietyId: planting.varietyId,
      customVarietyName: '',
      // An edit shows no override: every «sort/tarix fərqləndir» is off (P:13550).
      ranges: planting.rowRanges.map((range) => ({
        ...EMPTY_RANGE,
        fromRow: String(range.fromRow),
        toRow: String(range.toRow),
        treesPerRow: range.treesPerRow == null ? '' : String(range.treesPerRow),
      })),
      plantDate: planting.plantDate,
      treeAge: String(planting.treeAge),
      lifespanYears: planting.lifespanYears === null ? '' : String(planting.lifespanYears),
    };
  }
  if (target.parcelId === null) {
    if (draft?.farmId === farmId && parcels.some((item) => item.id === draft.parcelId))
      return draft;
    // Otherwise the orchard's first kvartal with no sort, over the draft's date, age and lifespan (P:16652).
    const first = parcels[0];
    return {
      ...(draft ?? emptyValues(farmId, first)),
      farmId,
      parcelId: first?.id ?? '',
      sectionIndex: '',
      productId: first?.productId ?? '',
      varietyId: '',
      customVarietyName: '',
      ranges: [EMPTY_RANGE],
    };
  }
  const parcel = parcels.find((item) => item.id === target.parcelId);
  return {
    ...(draft ?? emptyValues(farmId, parcel)),
    // A parcel entry always starts «retro» (P:16678); the header keeps the draft's mode (P:16652).
    mode: 'RETROSPECTIVE',
    farmId,
    parcelId: target.parcelId,
    sectionIndex: target.preset ? String(target.preset.sectionIndex) : '',
    productId: parcel?.productId ?? '',
    varietyId: parcel ? firstVarietyOf(varieties, parcel.productId) : '',
    customVarietyName: '',
    ranges: [
      target.preset
        ? {
            ...EMPTY_RANGE,
            fromRow: String(target.preset.fromRow),
            toRow: String(target.preset.toRow),
          }
        : EMPTY_RANGE,
    ],
  };
}

/**
 * The ranges as the API takes them (openapi `PlantingGroupRangeDTO`): `treesPerRow` only when counted, never null. A range
 * with «sort/tarix fərqləndir» on sends only what it sets; the save makes one planting per variety, date and age
 * (AN-137, P:13470-13483, owner Q529 c). `rangeVarietyIds[i]` = the resolved sort of range i.
 */
function toRanges(values: PlantingFormValues, rangeVarietyIds: (string | null)[]): RowRangeInput[] {
  // Owner OQ-34 a: an empty range is left out, one side typed is that row, 0 a row = automatic (P:13320-13325).
  return values.ranges.flatMap((range, index) => {
    const from = range.fromRow.trim() || range.toRow.trim();
    const to = range.toRow.trim() || range.fromRow.trim();
    if (!from) return [];
    const perRow = Number(range.treesPerRow || '0');
    return [
      {
        fromRow: Number(from),
        toRow: Number(to),
        ...(perRow > 0 ? { treesPerRow: perRow } : {}),
        ...(rangeVarietyIds[index] ? { varietyId: rangeVarietyIds[index] } : {}),
        ...(range.diff && range.plantDate ? { plantDate: range.plantDate } : {}),
        ...(range.diff && range.treeAge.trim() !== '' ? { treeAge: Number(range.treeAge) } : {}),
      },
    ];
  });
}

/** «rowRanges[2].varietyId» of a refusal: the place of the sent range; null for any other field. */
const refusedRangeIndex = (field: unknown) => {
  const match = /^rowRanges(?:\[|\.)(\d+)\]?\.varietyId$/.exec(
    typeof field === 'string' ? field : '',
  );
  return match ? Number(match[1]) : null;
};

// Backend `details.field` -> drawer field, for 422s that are not one of the named rules below.
const FORM_FIELDS = new Set<string>([
  'parcelId',
  'sectionIndex',
  'varietyId',
  'plantDate',
  'treeAge',
  'lifespanYears',
]);
const isFormField = (field: string | undefined): field is keyof PlantingFormValues =>
  field !== undefined && FORM_FIELDS.has(field);

type RowSpan = { fromRow: number; toRow: number };
const isSpan = (value: unknown): value is RowSpan =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Partial<RowSpan>).fromRow === 'number' &&
  typeof (value as Partial<RowSpan>).toRow === 'number';
/** Backend row spans (`details.same`, `details.rows` …) as the prototype writes them, «4–5, 9». */
const spansOf = (value: unknown) => (Array.isArray(value) ? value.filter(isSpan) : []);

/**
 * R-15 answer (openapi, `planting.service.ts:844-864`): the row spans of each kind; `carveRefused` when a whole-row
 * record on the rows cannot be split for one section (a recorded count, a loss, another section there).
 */
function overlapOf(error: unknown) {
  if (!isApiError(error) || error.code !== 'OVERLAP_CONFLICT') return null;
  const details = (error.details ?? {}) as Record<string, unknown>;
  const refused = spansOf(details.carveRefused);
  if (refused.length) return { key: 'carveRefused', rows: formatRowRanges(refused) } as const;
  const same = spansOf(details.same);
  if (same.length) return { key: 'same', rows: formatRowRanges(same) } as const;
  return { key: 'needCount', rows: formatRowRanges(spansOf(details.needCount)) } as const;
}

const dirty = { shouldDirty: true } as const;

const wholeOrNull = (value: string) => (/^\d+$/.test(value.trim()) ? Number(value) : null);

/** A sort as the preview reads it: a listed variety, or the typed «Digər sort…» name (P:13284, P:13316). */
const sortOf = (varietyId: string, customName: string) =>
  varietyId === CUSTOM_VARIETY
    ? { varietyId: null, varietyName: customName.trim() }
    : { varietyId: varietyId || null, varietyName: null };

/**
 * A range for the preview: one refused field and the whole range counts nothing (OQ-33 b); its own sort / date / age
 * only while «sort/tarix fərqləndir» is on (P:13316-13318), else null = the base.
 */
function previewRange(range: PlantingFormValues['ranges'][number]) {
  const rows = [range.fromRow, range.toRow, range.treesPerRow].some(isBadWhole)
    ? { fromRow: null, toRow: null, treesPerRow: null }
    : {
        fromRow: wholeOrNull(range.fromRow),
        toRow: wholeOrNull(range.toRow),
        treesPerRow: wholeOrNull(range.treesPerRow),
      };
  if (!range.diff) {
    return { ...rows, varietyId: null, varietyName: null, plantDate: null, treeAge: null };
  }
  return {
    ...rows,
    ...(range.varietyId === ''
      ? { varietyId: null, varietyName: null }
      : sortOf(range.varietyId, range.customVarietyName)),
    plantDate: range.plantDate || null,
    treeAge: wholeOrNull(range.treeAge),
  };
}

/**
 * Planting drawer F1 (PLANTINGS_SPEC 3.1). Slice D1 (A3-PD): frame and place fields. The ranges, live calculation,
 * pre-save banners and the NEW mode are the next slices (docs/inventory/drafts/plantings-drawer-*.md); until then
 * the backend answers R-15 / R-17 after submit.
 */
export function PlantingDrawer({ farmId, target, onClose, onSaved }: PlantingDrawerProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const user = useCurrentUser();
  const { farms } = useSelectedFarm();
  // Declared below the orchard state: the labels use the land term of the orchard the drawer reads (gate G-4).
  const draft = usePlantingDraftStore((state) =>
    state.draft?.userId === user.id ? state.draft.values : null,
  );
  const setDraft = usePlantingDraftStore((state) => state.setDraft);
  const isEdit = target.kind === 'edit';
  // «Bağ» switches the orchard the pickers read (P:13449); the entry orchard only seeds the first values.
  const [activeFarmId, setActiveFarmId] = useState(farmId);
  const fillFirstParcel = useRef(false);
  const entry = useActiveParcels(farmId);
  const entryVarieties = useVarietiesQuery(farmId);
  const { parcels, isPending: parcelsPending } = useActiveParcels(activeFarmId);
  const productName = useProductName(activeFarmId);
  const parcelLabel = useParcelLabel(activeFarmId);
  // The texts name the land term of the orchard the drawer reads too (owner Q128, gate G-4). The save error handler
  // builds its own variables from `landTerms`: capturing the render-made `terms` object there makes the React lint
  // read the form's click handler as render code (react(purity) on its Date.now).
  const landTerms = useTerm(activeFarmId);
  const terms = termVars(landTerms);
  const plantings = usePlantingsQuery(activeFarmId);
  const products = useProductsQuery(activeFarmId);
  const varieties = useVarietiesQuery(activeFarmId);
  const create = useCreatePlantingMutation(activeFarmId);
  const update = useUpdatePlantingMutation(activeFarmId);
  const createVariety = useCreateVarietyMutation(activeFarmId);
  const writeErrorText = useWriteErrorText();
  // A retried POST after a lost response does not create a second planting.
  const retryKey = useRetryKey();
  // Varieties created by «Digər sort…» before a failed planting save are reused on the retry.
  const [createdVarieties, setCreatedVarieties] = useState<Variety[]>([]);
  // The retry key of each typed sort (openapi `clientUuid`): a lost answer's retry returns the sort it created.
  const [varietyUuids] = useState(() => new Map<string, string>());
  const varietyUuid = (productIdOf: string, name: string) => {
    const key = `${productIdOf}|${name.toLocaleLowerCase('az')}`;
    const known = varietyUuids.get(key) ?? crypto.randomUUID();
    varietyUuids.set(key, known);
    return known;
  };

  // Edit saves against the newest copy in the cache, so a retry after 409 STALE_UPDATE sends the fresh lock.
  const current = isEdit
    ? (plantings.data?.find((item) => item.id === target.planting.id) ?? target.planting)
    : null;

  const form = useForm<PlantingFormValues>({
    resolver: zodResolver(plantingFormSchema),
    values: toFormValues(target, farmId, entry.parcels, entryVarieties.data, draft),
    resetOptions: { keepDirtyValues: true },
  });
  // A save answer (409 shortage, R-15 rows) belongs to the values it answered: shown only while the form still holds
  // them, so any change takes it away (gate G-15).
  const [savedError, setSavedError] = useState<{ text: string; values: string } | null>(null);
  const watchedValues = useWatch({ control: form.control });
  const formValuesKey = JSON.stringify(watchedValues);
  const formError = savedError?.values === formValuesKey ? savedError.text : null;
  const setFormError = (text: string | null) =>
    setSavedError(text === null ? null : { text, values: JSON.stringify(form.getValues()) });
  const [
    parcelId,
    productId,
    varietyId,
    customVarietyName,
    mode,
    sectionIndex,
    watchedRanges,
    plantDate,
    treeAge,
    lifespanYears,
  ] = useWatch({
    control: form.control,
    name: [
      'parcelId',
      'productId',
      'varietyId',
      'customVarietyName',
      'mode',
      'sectionIndex',
      'ranges',
      'plantDate',
      'treeAge',
      'lifespanYears',
    ],
  });
  // «Canlı hesablama» (AN-26): the form as typed, asked once the typing stops (shared preview debounce).
  const previewRequest: PlantingPreviewRequest = {
    farmId: activeFarmId,
    // No kvartal: the figures are 0 and NEW still shows the stock (P:5136, gate G-3).
    parcelId: parcelId || null,
    plantingId: isEdit ? target.planting.id : null,
    sectionIndex: sectionIndex === '' ? null : Number(sectionIndex),
    productId,
    mode: isEdit ? 'RETROSPECTIVE' : mode,
    ...sortOf(varietyId, customVarietyName),
    plantDate,
    // An empty age is 0 (P:13459).
    treeAge: treeAge.trim() === '' ? 0 : wholeOrNull(treeAge),
    rowRanges: watchedRanges.map(previewRange),
  };
  // Not asked before the product is known (a «Bağ» change clears it until that orchard is read): the backend wants one.
  const { debounced: previewBody, isCurrent: previewIsCurrent } = useDebouncedBody(
    productId === '' ? null : previewRequest,
  );
  const preview = usePlantingPreviewQuery(previewBody);
  const previewIsFresh = isFreshAnswer(preview, previewIsCurrent);

  // Per range, only the answer to that same range as typed now (gate G-6): after a remove or an edit the old answer of
  // another range never shows here; the range reads «avto —» until its own answer comes.
  const answeredRequest = preview.data?.request;
  // The last answer is for this form apart from its ranges (kvartal, section, sort, date, age): else nothing of
  // it shows, the strip stays empty and every range reads «avto —» until the new answer (gate R2-2).
  const sameForm =
    answeredRequest !== undefined &&
    // The mode reads only the sapling stock, so a mode card click keeps the strip and the ranges.
    JSON.stringify({ ...answeredRequest, mode: null, rowRanges: [] }) ===
      JSON.stringify({ ...previewRequest, mode: null, rowRanges: [] });
  const ownRanges = watchedRanges.map((range, index) =>
    sameForm &&
    JSON.stringify(answeredRequest.rowRanges[index]) === JSON.stringify(previewRange(range))
      ? preview.data?.ranges[index]
      : undefined,
  );

  const parcel = parcels.find((item) => item.id === parcelId);
  const productVarieties: Pick<Variety, 'id' | 'name'>[] = (varieties.data ?? []).filter(
    (item) =>
      item.productId === productId &&
      (item.active || (isEdit && item.id === target.planting.varietyId)),
  );
  // A deleted sort is no longer listed (owner Q450 a): an edited planting keeps its own under the stored name (AN-280).
  if (
    isEdit &&
    varieties.data &&
    productId === parcel?.productId &&
    !varieties.data.some((item) => item.id === target.planting.varietyId)
  ) {
    productVarieties.push({
      id: target.planting.varietyId,
      name: target.planting.varietyName,
    });
  }

  // After a «Bağ» change: that orchard's first parcel, its product and first variety once they are read (P:13449).
  useEffect(() => {
    if (!fillFirstParcel.current || parcelsPending || !varieties.data) return;
    fillFirstParcel.current = false;
    const first = parcels[0];
    if (!first) return;
    form.setValue('parcelId', first.id, dirty);
    form.setValue('productId', first.productId, dirty);
    form.setValue('varietyId', firstVarietyOf(varieties.data, first.productId), dirty);
  }, [activeFarmId, parcelsPending, parcels, varieties.data, form]);

  // The create form is kept whenever the drawer goes away: a close or leaving the screen (gate G-13); after a save the
  // draft the save wrote stays (P:13544).
  const [drawerId] = useState(() => crypto.randomUUID());
  const keepDraftInStore = usePlantingDraftStore((state) => state.keepDraft);
  const keepDraft = useEffectEvent(() => {
    if (!isEdit) keepDraftInStore(user.id, form.getValues(), drawerId);
  });
  useEffect(() => () => keepDraft(), []);

  const errors = form.formState.errors;

  const handleError = (error: unknown) => {
    if (isApiError(error) && error.code === 'STOCK_INSUFFICIENT') {
      // The missing count is the backend's `shortage`, never a frontend subtraction (owner Q455 note).
      const { shortage } = (error.details ?? {}) as { shortage?: unknown };
      setFormError(
        typeof shortage === 'number'
          ? t('plantings.drawer.errors.saplingShort', { count: formatNumber(shortage) })
          : t('plantings.drawer.errors.saplingShortUnknown'),
      );
      return;
    }
    const overlap = overlapOf(error);
    if (overlap) {
      setFormError(
        t(`plantings.drawer.errors.${overlap.key}`, { rows: overlap.rows, ...termVars(landTerms) }),
      );
      return;
    }
    if (isApiError(error) && error.code === 'VALIDATION') {
      const details = (error.details ?? {}) as Record<string, unknown>;
      if (error.rule === 'R-17') {
        // A range's own date in the future is marked on that range (D3 G-9); the base date is a toast (P:13464).
        const message = t('plantings.drawer.errors.futureDate');
        const late = form
          .getValues('ranges')
          .flatMap((range, index) => (range.diff && range.plantDate > todayIso() ? [index] : []));
        for (const index of late) form.setError(`ranges.${index}.plantDate`, { message });
        if (!late.length || form.getValues('plantDate') > todayIso()) toast.error(message);
        return;
      }
      if (error.rule === 'R-15-mix') {
        // Two ranges claim one row with another sort / date / age or count (AN-137); a long list is cut (`rowsCapped`).
        const { rows, rowsCapped } = details;
        setFormError(
          t('plantings.drawer.errors.mix', {
            rows:
              (Array.isArray(rows) ? formatRowList(rows.map(Number)) : '') +
              (rowsCapped === true ? ' …' : ''),
          }),
        );
        return;
      }
      if (error.rule === 'R-15-clip') {
        setFormError(t('plantings.drawer.errors.clip', termVars(landTerms)));
        return;
      }
      if (error.rule === '3.10.5-fk') {
        // A sort switched off meanwhile is marked where it was picked; the ranges were sent without the empty lines.
        const message = t('plantings.drawer.errors.varietyOff');
        const sent = refusedRangeIndex(details.field);
        const place = form
          .getValues('ranges')
          .flatMap((range, index) => (range.fromRow.trim() || range.toRow.trim() ? [index] : []))[
          sent ?? -1
        ];
        if (place !== undefined) {
          form.setError(`ranges.${place}.varietyId`, { message });
          return;
        }
        if (details.field === 'varietyId') {
          form.setError('varietyId', { message });
          return;
        }
        setFormError(t('plantings.drawer.errors.archived', termVars(landTerms)));
        return;
      }
      if (error.rule === '3.5.5-rows') {
        setFormError(t('plantings.drawer.errors.rows', termVars(landTerms)));
        return;
      }
      if (error.rule === '3.5.5-section') {
        form.setError('sectionIndex', {
          message: t('plantings.drawer.errors.section', termVars(landTerms)),
        });
        return;
      }
      // An edit that leaves the rows a loss stands on, or fewer trees than the losses (`planting.service.ts:892-903`).
      if (error.rule === '3.5.5-loss-rows') {
        toast.error(
          t('plantings.drawer.errors.lossRows', { rows: formatRowRanges(spansOf(details.rows)) }),
        );
        return;
      }
      if (error.rule === '3.5.5-loss-qty') {
        const figure = (value: unknown) => (typeof value === 'number' ? formatNumber(value) : '—');
        toast.error(
          t('plantings.drawer.errors.lossQty', {
            lost: figure(details.lostCount),
            trees: figure(details.treeCount),
          }),
        );
        return;
      }
      // The trees of a move or a replant fill one loss's place: an edit cannot split them into several plantings.
      if (error.rule === '3.5.5-move' || error.rule === '3.5.5-replant') {
        setFormError(
          t(
            error.rule === '3.5.5-move'
              ? 'plantings.drawer.errors.movedSplit'
              : 'plantings.drawer.errors.replantSplit',
          ),
        );
        return;
      }
      // An edit cannot put the plant date after a loss of the planting.
      if (error.rule === '3.5.5-loss-date' && typeof details.lossDate === 'string') {
        form.setError('plantDate', {
          message: t('plantings.drawer.errors.lossDate', { date: formatDate(details.lossDate) }),
        });
        return;
      }
      // Nor before the loss whose place a replant fills (BE 3.5.5-replant-date).
      if (error.rule === '3.5.5-replant-date' && typeof details.lossDate === 'string') {
        form.setError('plantDate', {
          message: t('plantings.drawer.errors.replantDate', {
            date: formatDate(details.lossDate),
          }),
        });
        return;
      }
      // A nested DTO refusal names only the outer field (BW8e3).
      if (error.field === 'rowRanges') {
        setFormError(t('plantings.drawer.errors.rows', termVars(landTerms)));
        return;
      }
      if (isFormField(error.field)) {
        form.setError(error.field, { message: t(errorMessageKey(error)) });
        return;
      }
    }
    // A 423 R-52 (a NEW planting on a closed day) names the orchard and its lock date (P:7649).
    toast.error(writeErrorText(error));
  };

  /**
   * «Digər sort…»: a listed name is that variety (P:13284); a new one is created first (AN-33, two calls). `field` is
   * where a refused name shows its error.
   */
  const resolveName = async (
    name: string,
    productIdOf: string,
    field: 'customVarietyName' | `ranges.${number}.customVarietyName`,
  ) => {
    const trimmed = name.trim();
    // A name a listed sort of the product answers to, by its chip or registry label («Golden» = «Golden Delicious»),
    // is that sort (resolved Q275 a: the drawer matches its own list); a switched-off one is the name error (the
    // backend's 3.10.5-unique for a user sort; owner Q498 a for a base sort's label, until AN-285).
    const listed = [...(varieties.data ?? []), ...createdVarieties].find(
      (item) =>
        item.productId === productIdOf &&
        (sameName(item.name, trimmed) || sameName(varietyName(item, t), trimmed)),
    );
    if (listed?.active) return listed.id;
    if (listed) {
      form.setError(field, { message: t('plantings.drawer.errors.varietyExists') });
      return null;
    }
    try {
      // The name as typed, no «({product})» suffix (owner Q232 b).
      const created = await createVariety.mutateAsync({
        clientUuid: varietyUuid(productIdOf, trimmed),
        productId: productIdOf,
        name: trimmed,
      });
      setCreatedVarieties((list) => [...list, created]);
      return created.id;
    } catch (error) {
      if (isUniqueClash(error) || (isApiError(error) && error.field === 'name')) {
        form.setError(field, {
          message: t(
            isUniqueClash(error) ? 'plantings.drawer.errors.varietyExists' : errorMessageKey(error),
          ),
        });
      } else handleError(error);
      return null;
    }
  };

  /** The base sort and each range's own sort (null = the base), created first when typed (AN-33, AN-137). */
  const resolveVarieties = async (values: PlantingFormValues) => {
    const base =
      values.varietyId === CUSTOM_VARIETY
        ? await resolveName(values.customVarietyName, values.productId, 'customVarietyName')
        : values.varietyId;
    if (!base) return null;
    const perRange: (string | null)[] = [];
    for (const [index, range] of values.ranges.entries()) {
      if (!range.diff || range.varietyId === '') perRange.push(null);
      else if (range.varietyId !== CUSTOM_VARIETY) perRange.push(range.varietyId);
      else {
        const id = await resolveName(
          range.customVarietyName,
          values.productId,
          `ranges.${index}.customVarietyName`,
        );
        if (!id) return null;
        perRange.push(id);
      }
    }
    return { base, perRange };
  };

  // One save at a time (owner rule 2026-11-09): held from the submit, through the new sorts, to the answer.
  const inFlight = useInFlight();
  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    const resolved = await resolveVarieties(values);
    if (!resolved) return;
    const rowRanges = toRanges(values, resolved.perRange);
    const onError = (error: unknown) => handleError(error);
    const sectionIndex = values.sectionIndex === '' ? null : Number(values.sectionIndex);
    // An empty lifespan: the product's standard on a create, the planting's own on an edit (P:13481); left out.
    const lifespan =
      values.lifespanYears === '' ? {} : { lifespanYears: Number(values.lifespanYears) };
    const fields = {
      varietyId: resolved.base,
      rowRanges,
      plantDate: values.plantDate,
      treeAge: Number(values.treeAge),
      ...lifespan,
    };
    if (current) {
      return update.mutateAsync(
        // `sectionIndex: null` makes it whole rows (openapi `UpdatePlantingRequestDTO`).
        { planting: current, body: { ...fields, sectionIndex } },
        {
          onSuccess: (saved) => {
            toast.success(t('plantings.drawer.saved'));
            onSaved?.(saved);
            onClose();
          },
          onError,
        },
      );
    }
    const body = {
      ...fields,
      // Optional and not nullable on a create: whole rows leave it out (openapi `CreatePlantingRequestDTO`).
      ...(sectionIndex === null ? {} : { sectionIndex }),
      parcelId: values.parcelId,
      mode: values.mode,
    };
    return create.mutateAsync(
      { ...body, clientUuid: retryKey(body) },
      {
        onSuccess: (saved) => {
          toast.success(t('plantings.drawer.saved'));
          // A save clears only the ranges and the typed name (P:13544).
          setDraft(user.id, { ...values, ranges: [EMPTY_RANGE], customVarietyName: '' }, drawerId);
          onSaved?.(saved);
          onClose();
        },
        onError,
      },
    );
  });

  // A range sort belongs to the form's product (its picker lists that product's sorts, P:13309): a change of product
  // clears it, so no sort of another product stays hidden behind an empty picker (gate G-5).
  const clearRangeSorts = () =>
    form.getValues('ranges').forEach((range, index) => {
      if (range.varietyId === '' && range.customVarietyName === '') return;
      form.setValue(`ranges.${index}.varietyId`, '', dirty);
      form.setValue(`ranges.${index}.customVarietyName`, '', dirty);
    });

  // Picks reset what depends on them, as the prototype handlers do (P:13449-13455).
  const pickParcel = (value: string) => {
    const next = parcels.find((item) => item.id === value);
    form.setValue('sectionIndex', '', dirty);
    form.setValue('customVarietyName', '', dirty);
    // `productId` is still the one before this pick: only another product clears the range sorts (gate R2-1).
    if (next?.productId !== productId) clearRangeSorts();
    if (!next) return;
    form.setValue('productId', next.productId, dirty);
    form.setValue('varietyId', firstVarietyOf(varieties.data, next.productId), dirty);
  };
  const pickProduct = (value: string) => {
    if (value !== productId) clearRangeSorts();
    form.setValue('varietyId', firstVarietyOf(varieties.data, value), dirty);
    form.setValue('customVarietyName', '', dirty);
  };
  const pickFarm = (value: string) => {
    setActiveFarmId(value);
    form.setValue('farmId', value, dirty);
    for (const name of ['parcelId', 'sectionIndex', 'productId', 'varietyId'] as const) {
      form.setValue(name, '', dirty);
    }
    form.setValue('customVarietyName', '', dirty);
    clearRangeSorts();
    fillFirstParcel.current = true;
  };

  // The product's default productive life (P:16924, `GET /v1/products` lifespanYears).
  const lifespanDefault =
    products.data?.find((product) => product.id === productId)?.lifespanYears ??
    (isEdit ? target.planting.lifespanDefault : null);
  const ageBad = isBadWhole(treeAge);
  const customNameError =
    fieldError(errors.customVarietyName) ??
    (customVarietyName.trim().length > VARIETY_NAME_MAX
      ? t(VALIDATION_KEYS.textTooLong)
      : undefined);
  const lifespanBad =
    lifespanYears.trim() !== '' && !(isWholeText(lifespanYears) && Number(lifespanYears) >= 1);

  // The save is grey until the form can be saved (P:13427, P:16662): the typed values hold, and the backend answer for
  // the form as typed has rows and trees, no blocking check (same, needCnt, rangeBad, mix, clip) and, NEW, enough
  // saplings. A failed preview is no check: it shows its error with a retry and the save waits.
  const answer = previewIsFresh ? preview.data : undefined;
  const checks = answer?.checks;
  const previewAllows =
    !preview.isError &&
    answer !== undefined &&
    answer.selectedRows > 0 &&
    answer.treeCount > 0 &&
    !checks?.rangeBad &&
    !checks?.same.length &&
    !checks?.needCount.length &&
    !checks?.mix.length &&
    !checks?.clip.length &&
    !checks?.carveRefused.length &&
    (isEdit || mode !== 'NEW' || answer.sapling?.shortage === 0);
  const canSave = plantingFormSchema.safeParse(watchedValues).success && previewAllows;
  const lockedUntil = useRef(0);
  // «Alma bağı · 1-ci kvartal», sorted by label with numbers in order (kvOptsSorted, P:7765-7766).
  const parcelOptions = parcels
    .map((item) => ({
      value: item.id,
      label: t('plantings.drawer.parcelOption', {
        product: productName(item.productId, item.productName),
        label: parcelLabel(item),
      }),
    }))
    .toSorted(byLabel);

  return (
    <Drawer
      open
      onOpenChange={(open) => !open && onClose()}
      // A create keeps its draft on every way out, so it closes at once (owner Q721 a, OQ-30 a); an edit keeps nothing
      // and asks once changed (Q717 a).
      dirty={isEdit && form.formState.isDirty}
      busy={inFlight.pending}
      width="ml"
      title={t(isEdit ? 'plantings.drawer.editTitle' : 'plantings.drawer.newTitle')}
      description={isEdit ? undefined : t('plantings.drawer.newSubtitle')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="planting-drawer"
            size="lg"
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t(isEdit ? 'plantings.drawer.save' : 'plantings.drawer.create')}
          </Button>
        </>
      }
    >
      <form
        id="planting-drawer"
        onSubmit={(event) => {
          event.preventDefault();
          // A grey save does nothing (P:14787); a second click within 400 ms neither (P:14786).
          if (!canSave || Date.now() < lockedUntil.current) return;
          lockedUntil.current = Date.now() + CLICK_LOCK_MS;
          inFlight.run(submit);
        }}
        noValidate
        // From 960px the prototype adds 4px under each row block of the drawer body (`.agri-drawer-body > * > div`,
        // P:55); the bare custom name input gets none.
        className="flex flex-col gap-[14px] lg:*:mb-1"
      >
        {!isEdit && (
          // Mode cards (P:4989-4998, styles P:13441-13447): «Mövcud əkinin qeydi» records an orchard already planted,
          // «Yeni əkin» takes the saplings out of the stock on save (AN-32).
          <div className="flex gap-[10px]">
            {(
              [
                ['RETROSPECTIVE', NotebookPen, 'modeRetro', 'modeRetroText'],
                ['NEW', Sprout, 'modeNew', 'modeNewText'],
              ] as const
            ).map(([value, Icon, title, text]) => {
              const on = mode === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => form.setValue('mode', value, dirty)}
                  className={cn(
                    'min-w-0 flex-1 cursor-pointer rounded-[11px] px-[13px] py-[11px] text-start hover:brightness-[0.955]',
                    on
                      ? 'border-[1.5px] border-brand-600 bg-brand-50'
                      : 'border border-border bg-surface',
                  )}
                >
                  <span className="flex items-center gap-[7px]">
                    <Icon
                      aria-hidden
                      className={cn('size-4 flex-none', on ? 'text-brand-600' : 'text-subtle')}
                    />
                    <span
                      className={cn('text-[13px] font-bold', on ? 'text-brand-700' : 'text-ink-2')}
                    >
                      {t(`plantings.drawer.${title}`)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'mt-[3px] block text-[11px] leading-[1.45]',
                      on ? 'text-brand-800' : 'text-subtle',
                    )}
                  >
                    {t(`plantings.drawer.${text}`)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('plantings.drawer.farm')} size="compact">
            {(control) => (
              // «Bağ» (P:5002): the orchards of the user's scope (P:7898); read-only on edit (owner OQ-31).
              <Select
                {...control}
                {...form.register('farmId', {
                  onChange: (event: ChangeEvent<HTMLSelectElement>) => pickFarm(event.target.value),
                })}
                disabled={isEdit}
              >
                {farms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field
            label={t('plantings.drawer.parcel', terms)}
            size="compact"
            error={fieldError(errors.parcelId)}
          >
            {(control) => (
              // Search picker «kvartal axtar…» (selPlK, P:5003, P:16200): no «×»; a re-pick runs the reset again
              // (P:7772). Read-only on edit: the backend never moves a planting (PLAN-plantings P-l, owner OQ-31).
              <FormSearchSelect
                {...control}
                control={form.control}
                name="parcelId"
                disabled={isEdit}
                clearable={false}
                compact
                repick
                options={parcelOptions}
                onPicked={pickParcel}
                placeholder={t('plantings.drawer.parcelPlaceholder', terms)}
                emptyText={t('plantings.drawer.noMatch')}
              />
            )}
          </Field>
        </div>

        {parcel?.sectionLengthsCm && (
          <Field
            label={t('plantings.drawer.scope')}
            size="compact"
            hint={t('plantings.drawer.scopeHint', terms)}
            error={fieldError(errors.sectionIndex)}
          >
            {(control) => (
              <Select {...control} {...form.register('sectionIndex')}>
                <option value="">{t('plantings.drawer.wholeRow')}</option>
                {parcel.sectionLengthsCm?.map((lengthCm, index) => (
                  <option key={index} value={String(index + 1)}>
                    {t('plantings.drawer.sectionOption', {
                      ordinal: formatOrdinalAz(index + 1),
                      n: index + 1,
                      length: formatMetres(lengthCm),
                      ...terms,
                    })}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('plantings.drawer.product')} size="compact">
            {(control) => (
              // Search picker «məhsul axtar…» (selPlP, P:5013, P:16201): the orchard's products.
              <FormSearchSelect
                {...control}
                control={form.control}
                name="productId"
                clearable={false}
                compact
                repick
                // A product switched off in the registry leaves the picker (P:13282, AN-136); an edited planting
                // keeps its own.
                options={(products.data ?? [])
                  .filter((product) => product.active || product.id === productId)
                  .map((product) => ({
                    value: product.id,
                    label: product.name,
                  }))}
                onPicked={pickProduct}
                placeholder={t('plantings.drawer.productPlaceholder')}
                emptyText={t('plantings.drawer.noMatch')}
              />
            )}
          </Field>
          <Field
            label={t('plantings.drawer.variety')}
            size="compact"
            error={fieldError(errors.varietyId)}
          >
            {(control) => (
              // Search picker «sort axtar…» (selPlS, P:5014, P:16204): active sorts, then «Digər sort…» (P:13282).
              <FormSearchSelect
                {...control}
                control={form.control}
                name="varietyId"
                clearable={false}
                compact
                options={[
                  ...productVarieties.map((item) => ({ value: item.id, label: item.name })),
                  { value: CUSTOM_VARIETY, label: t('plantings.drawer.otherVariety') },
                ]}
                placeholder={t('plantings.drawer.varietyPlaceholder')}
                emptyText={t('plantings.drawer.noMatch')}
              />
            )}
          </Field>
        </div>

        {varietyId === CUSTOM_VARIETY && (
          // The typed sort name (P:5016-5018); it becomes a farm variety on save (AN-33).
          <div className="lg:mb-0!">
            <Input
              {...form.register('customVarietyName')}
              controlSize="compact"
              aria-label={t('plantings.drawer.customVarietyLabel')}
              placeholder={t('plantings.drawer.customVarietyPlaceholder')}
              aria-invalid={Boolean(customNameError)}
            />
            {customNameError && (
              <p role="alert" className="mt-1.5 text-label text-danger-strong">
                {customNameError}
              </p>
            )}
          </div>
        )}

        <PlantingRanges
          form={form}
          rowCount={parcel?.rowCount ?? 0}
          previewRanges={ownRanges}
          varietyOptions={[
            ...productVarieties.map((item) => ({ value: item.id, label: item.name })),
            { value: CUSTOM_VARIETY, label: t('plantings.drawer.otherVariety') },
          ]}
          emptyText={t('plantings.drawer.noMatch')}
          terms={terms}
        />
        <PlantingStrip
          rowCount={parcel?.rowCount ?? 0}
          strip={sameForm ? (preview.data?.strip ?? []) : []}
        />
        <PlantingChecks
          checks={sameForm ? (preview.data?.checks ?? null) : null}
          rowCount={parcel?.rowCount ?? 0}
          sortName={
            varietyId === CUSTOM_VARIETY
              ? customVarietyName.trim()
              : (productVarieties.find((item) => item.id === varietyId)?.name ?? '')
          }
          inSection={sectionIndex !== ''}
          hasSections={Boolean(parcel?.sectionLengthsCm)}
          terms={terms}
        />
        {preview.isError && previewIsCurrent && (
          <ErrorState error={preview.error} onRetry={() => void preview.refetch()} />
        )}

        {formError && (
          <div role="alert">
            <Callout tone="danger">{formError}</Callout>
          </div>
        )}

        {/* Three cells in a 1fr 1fr grid at every width: the lifespan takes half a row (P:5120-5124). */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Field
              label={t('plantings.drawer.plantDate')}
              size="compact"
              required
              error={fieldError(errors.plantDate)}
            >
              {(control) => <Input {...control} {...form.register('plantDate')} type="date" />}
            </Field>
            {plantDate !== '' && plantDate < '1990-01-01' && (
              // Not blocking (P:16925).
              <p className="mt-[3px] text-[11px] font-semibold text-warning">
                {t('plantings.drawer.dateBefore1990')}
              </p>
            )}
          </div>
          <Field
            label={t('plantings.drawer.treeAge')}
            size="compact"
            error={
              fieldError(errors.treeAge) ??
              (ageBad ? t(VALIDATION_KEYS.nonNegativeWhole) : undefined) ??
              (isOver(treeAge, YEARS_MAX) ? t(VALIDATION_KEYS.overLimit) : undefined)
            }
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('treeAge')}
                inputMode="numeric"
                placeholder={t('plantings.drawer.treeAgePlaceholder')}
              />
            )}
          </Field>
          <Field
            label={t('plantings.drawer.lifespan')}
            labelHint={t('plantings.drawer.lifespanHint')}
            size="compact"
            error={
              fieldError(errors.lifespanYears) ??
              (lifespanBad ? t(VALIDATION_KEYS.positiveWhole) : undefined) ??
              (isOver(lifespanYears, YEARS_MAX) ? t(VALIDATION_KEYS.overLimit) : undefined)
            }
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('lifespanYears')}
                inputMode="numeric"
                placeholder={
                  lifespanDefault === null
                    ? t('plantings.drawer.lifespanPlaceholderNone')
                    : t('plantings.drawer.lifespanPlaceholder', {
                        count: lifespanDefault,
                        product: productName(productId),
                      })
                }
              />
            )}
          </Field>
        </div>

        {/* Geometry box (P:5125-5128): from the kvartal record; no kvartal = 0 m; a kvartal without the longest
            row (AN-138, BR-39) «—». */}
        <div className="rounded-control border border-divider bg-canvas px-[11px] py-2">
          <p className="text-[10.5px] font-medium text-subtle">
            {t('plantings.drawer.geometryTitle', terms)}
          </p>
          <p className="mt-0.5 text-[12.5px] font-semibold text-ink-3 tnum">
            {t('plantings.drawer.geometry', {
              length:
                parcel && parcel.rowLengthCm === undefined
                  ? '—'
                  : formatMetres(parcel?.rowLengthCm ?? 0),
              rowSpacing: formatMetres(parcel?.rowSpacingCm ?? 0),
              treeSpacing: formatMetres(parcel?.treeSpacingCm ?? 0),
            })}
          </p>
        </div>

        <PlantingCalc
          preview={preview.data}
          isError={preview.isError}
          isFresh={previewIsFresh}
          isNew={!isEdit && mode === 'NEW'}
          productName={productId ? productName(productId) : ''}
          terms={terms}
        />
      </form>
    </Drawer>
  );
}
