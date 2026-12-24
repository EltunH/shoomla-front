import { Box } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useWriteErrorText } from '@/features/farm-scope';
import { MILLI, toScaled } from '@/features/field-work';
import {
  systemFirst,
  unitName,
  unitOption,
  unitsSource,
  unitShort,
  useCatalogListQuery,
  useCreateCatalogRow,
} from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { cn } from '@/shared/lib/cn';
import { isMoney } from '@/shared/lib/isMoney';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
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
  useSaveTaraType,
  useTaraTypePreviewQuery,
  type CreateTaraTypeRequest,
  type TaraTypeRow,
} from '../api/taraApi';

/** Inputs 10px 12px, the select 10px 11px, 13.5px (P:6340-6374). */
const CONTROL = 'px-3 py-[10px] text-[13.5px]';
/** «+ Yeni vahid əlavə et…» (`__new`, P:11714). */
const NEW_UNIT = '__new';
/** The tara units of the prototype, in its order: ədəd, dəst, kq, litr, metr (P:11714). */
const TARA_UNIT_KEYS: readonly string[] = ['PIECE', 'SET', 'KILOGRAM', 'LITRE', 'METRE'];
const QEPIK = 100;
/** openapi `lifeYears` 1 .. 50, `name` 2 .. 120, `note` .. 200, a unit's name 2 .. 200. */
const LIFE_MAX = 50;
const NAME_MAX = 120;
const TEXT_MAX = 200;
const fold = (text: string) => text.trim().toLocaleLowerCase('az');

type Props = {
  farmId: string;
  farmName: string;
  /** null = «Yeni tara növü»; a row = its edit (P:11492, P:11611). */
  type: TaraTypeRow | null;
  onClose: () => void;
};

/**
 * The type form «Yeni tara növü · {farm}» / «Tara növü — redaktə · {farm}» (P:6332-6382, map `Materials Tara Modals
 * Logic.md` §6) on `POST` / `PATCH /v1/tara-types` (BW8h4). The units are «Reyestr › Vahidlər» by id; a «+ Yeni vahid»
 * goes with the new type (`newUnit`, one transaction), before an edit (`POST /v1/units`; owner Q495 a; only for a caller
 * who covers every farm, D20), one equal to a listed unit except for case takes the listed one (owner Q95 a). The preview
 * warns of a duplicate and of a similar inventory material (a warning only, owner Q252 a); the save never waits for it:
 * the backend refuses on save.
 */
export function TaraTypeForm({ farmId, farmName, type, onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const user = useCurrentUser();
  // Unit writes need a caller who covers every orchard (openapi `/v1/units`, D20; empty `farmIds` = every orchard).
  const canWriteUnits = user.farmIds.length === 0;
  const units = useCatalogListQuery(unitsSource, null);
  const createUnit = useCreateCatalogRow(unitsSource);
  // openapi: the same `clientUuid` returns the type it created.
  const retryKey = useRetryKey();
  const [name, setName] = useState(type?.name ?? '');
  // null = the default: the row's own unit, a new type's PIECE (P:11709 «ədəd») once the units are read.
  const [picked, setPicked] = useState<string | null>(type?.unitId ?? null);
  const [newUnit, setNewUnit] = useState('');
  // Without the money the backend leaves the stored price out: the field says so, and an untouched one sends no price.
  const isPriceHidden = type !== null && type.price === undefined;
  // The prototype puts the stored price back as typed text (P:11492).
  const [price, setPrice] = useState(type?.price == null ? '' : String(type.price / QEPIK));
  const [note, setNote] = useState(type?.note ?? '');
  const [life, setLife] = useState(type ? String(type.lifeYears) : '5');
  const [init, setInit] = useState('');
  // A new type's start values, or the edited row's (owner Q717 a, Q722 a).
  const dirty = useChanged(
    name.trim(),
    picked,
    newUnit.trim(),
    price.trim(),
    note.trim(),
    life.trim(),
    init.trim(),
  );
  const [nameError, setNameError] = useState<string>();
  const [unitError, setUnitError] = useState<string>();
  const [lifeError, setLifeError] = useState<string>();
  const [initError, setInitError] = useState<string>();
  // The name of a new type whose answer was lost: this very form may have stored it, and the same save returns it.
  const [lostName, setLostName] = useState<string>();
  const typed = useDebouncedBody({ name });
  const preview = useTaraTypePreviewQuery({ farmId, typeId: type?.id ?? null, ...typed.debounced });
  const data = preview.data;
  const isFresh = isFreshAnswer(preview, typed.isCurrent);
  // The five tara units in the prototype's order, then the user's own active units; an edited type keeps its own unit
  // (P:11714 `['ədəd','dəst','kq','litr','metr', ...regUnitNames]`, gate BG5 G-18).
  const listed = systemFirst(
    (units.data ?? []).filter(
      (item) =>
        (item.active && (item.systemKey === null || TARA_UNIT_KEYS.includes(item.systemKey))) ||
        item.id === type?.unitId,
    ),
    TARA_UNIT_KEYS,
  );
  const unit =
    picked ?? listed.find((item) => item.systemKey === 'PIECE')?.id ?? listed[0]?.id ?? '';
  const isNewUnit = unit === NEW_UNIT;
  // A new type, or one no receipt names yet (P:11717; without the BR-55 extra the backend decides).
  const showsInit = !type?.hasReceipts;
  const initMilli = showsInit && init.trim() !== '' ? toScaled(init, MILLI) || 0 : 0;
  const priceQepik = price.trim() === '' ? null : toScaled(price, QEPIK) || 0;
  const hasPrice = priceQepik !== null && priceQepik > 0;
  const isPriceBad = price.trim() !== '' && !isMoney(price);
  // A hidden price may be there: the backend decides.
  const needsPrice = initMilli > 0 && !hasPrice && !isPriceHidden;
  const isTaken = !!data?.duplicate && fold(name) !== lostName;
  const duplicate = isFresh && isTaken;
  // Only for the typed name: an answer for an earlier name does not warn (the save does not wait for it).
  const similar = isFresh && !data?.duplicate ? (data?.similarMaterial ?? null) : null;
  const canSave =
    units.isSuccess &&
    unit !== '' &&
    name.trim().length >= 2 &&
    !duplicate &&
    (!isNewUnit || newUnit.trim().length >= 2) &&
    !needsPrice &&
    !isPriceBad &&
    initMilli >= 0;
  const save = useSaveTaraType();
  const inFlight = useInFlight();
  // A mouse or trackpad (owner Q96 b): only then does a field take the focus by itself.
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /** The unit to save: a listed one, the typed one equal to a listed one (Q95 a), or a new one; null = refused. */
  const unitToSave = async () => {
    if (!isNewUnit) return { unitId: unit };
    const typedUnit = newUnit.trim();
    const match = listed.find((item) =>
      [unitOption(item, t), unitName(item, t), unitShort(item, t), item.name, item.shortName].some(
        (text) => fold(text) === fold(typedUnit),
      ),
    );
    if (match) {
      setPicked(match.id);
      return { unitId: match.id };
    }
    const row = { name: typedUnit, shortName: typedUnit };
    if (!type) return { newUnit: row };
    // An edit takes a unit by id only: it is written first.
    try {
      const created = await createUnit.mutateAsync(row);
      // The select holds the written unit: a refused type leaves it (owner Q495 a).
      setPicked(created.id);
      return { unitId: created.id };
    } catch (error) {
      toast.error(t(errorMessageKey(error)));
      return null;
    }
  };

  const refused = (failure: unknown) => {
    if (isApiError(failure)) {
      if (failure.field?.startsWith('newUnit')) {
        setUnitError(t('materials.tara.typeForm.unitTaken'));
        return;
      }
      if (failure.code === 'DUPLICATE' || failure.rule === '3.10.5-unique') {
        setNameError(t('materials.tara.typeForm.duplicate'));
        return;
      }
      if (failure.rule === '3.7.5-unit') {
        setUnitError(t('materials.tara.typeForm.unitLocked'));
        return;
      }
      if (failure.rule === '3.7.5-tara-opening') {
        setInitError(t('materials.tara.typeForm.initRefused'));
        return;
      }
    }
    if (!type && (!isApiError(failure) || failure.code === 'NETWORK' || failure.status >= 500))
      setLostName(fold(name));
    toast.error(writeErrorText(failure));
  };

  const submit = async () => {
    if (!canSave) return;
    const lifeText = life.trim();
    const lifeNumber = Number(lifeText);
    // Empty or ≤ 0 is the default life (P:11720): the key is left out and the backend takes its 5 years.
    const lifeYears = lifeText === '' || !(lifeNumber > 0) ? undefined : lifeNumber;
    if (lifeYears !== undefined && !(Number.isInteger(lifeYears) && lifeYears <= LIFE_MAX)) {
      setLifeError(t('materials.tara.typeForm.lifeRange'));
      return;
    }
    const unitKeys = await unitToSave();
    if (unitKeys === null) return;
    const fields = {
      farmId,
      name: name.trim(),
      ...unitKeys,
      ...(lifeYears === undefined ? {} : { lifeYears }),
      ...(initMilli > 0 ? { openingMilli: initMilli } : {}),
    };
    const trimmedNote = note.trim();
    const typedBody = {
      ...fields,
      ...(hasPrice ? { price: priceQepik } : {}),
      ...(trimmedNote ? { note: trimmedNote } : {}),
    };
    // The unit as picked or typed: after a lost answer a typed one is found in the list and goes by its id.
    const clientUuid = retryKey({
      ...typedBody,
      unitId: undefined,
      newUnit: isNewUnit ? newUnit.trim() : unit,
    });
    const body: CreateTaraTypeRequest = { clientUuid, ...typedBody };
    return save
      .mutateAsync(
        type
          ? {
              id: type.id,
              body: {
                ...fields,
                updatedAt: type.updatedAt,
                // null erases the stored price (tara-type.service.ts:194): a hidden one is never sent as null.
                ...(isPriceHidden && !hasPrice ? {} : { price: hasPrice ? priceQepik : null }),
                note: trimmedNote || null,
              },
            }
          : { id: null, body },
      )
      .then((row) => {
        toast.success(
          t(type ? 'materials.tara.typeForm.updated' : 'materials.tara.typeForm.created', {
            name: row.name,
          }),
        );
        onClose();
      }, refused);
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={inFlight.pending}
      // Touch: no field takes the focus on open, also when the cached units render «Ad» at once (owner Q96 b, gate
      // fw19 G-1).
      focusField={finePointer}
      width="taraType"
      grows
      // Card padding 22 (P:6334) under 960 px; the frame's 34px from there.
      className="max-lg:px-[22px]"
      variant="confirm"
      overlay="agri"
      icon={
        <span className="me-px flex size-[38px] flex-none items-center justify-center rounded-[10px] bg-info-soft">
          <Box aria-hidden className="size-[18px] text-info" />
        </span>
      }
      title={t(type ? 'materials.tara.typeForm.editTitle' : 'materials.tara.typeForm.newTitle', {
        farm: farmName,
      })}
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
            {t('materials.tara.typeForm.save')}
          </Button>
        </>
      }
    >
      {units.isError ? (
        <ErrorState error={units.error} onRetry={() => void units.refetch()} />
      ) : !units.data ? (
        <ListSkeleton rows={4} />
      ) : (
        // The icon row keeps 14px under it (P:6335): 2px more than the dialog head gives.
        <div className="mt-0.5">
          <div className="mb-3">
            <Field
              label={t('materials.tara.typeForm.name')}
              required
              size="compact"
              error={nameError}
            >
              {(control) => (
                <Input
                  {...control}
                  // The skeleton has no field, so the dialog's first focus lands on «İmtina»; the name takes it once
                  // the units answer (gate G-3), with a mouse or trackpad only: on a touch screen the focus stays on
                  // the dialog card, so no on-screen keyboard opens before the user taps «Ad» (owner Q96 b).
                  // oxlint-disable-next-line jsx-a11y/no-autofocus
                  autoFocus={finePointer}
                  className={CONTROL}
                  placeholder={t('materials.tara.typeForm.namePlaceholder')}
                  maxLength={NAME_MAX}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setNameError(undefined);
                  }}
                />
              )}
            </Field>
          </div>
          {isTaken && !nameError && (
            <p className="-mt-1.5 mb-[10px] text-[11.5px] font-semibold text-danger">
              {t('materials.tara.typeForm.duplicate')}
            </p>
          )}
          {similar && (
            <p className="-mt-1 mb-3 rounded-control border border-warning-border bg-warning-tint px-3 py-[10px] text-[11.5px] leading-[1.5] text-warning-strong">
              {t('materials.tara.typeForm.similar', { material: similar })}
            </p>
          )}
          <div className="mb-3 grid grid-cols-2 gap-3">
            <div>
              <Field label={t('materials.tara.typeForm.unit')} size="compact" error={unitError}>
                {(control) => (
                  <Select
                    {...control}
                    className="px-[11px] py-[10px] text-[13.5px]"
                    value={unit}
                    onChange={(event) => {
                      setPicked(event.target.value);
                      setUnitError(undefined);
                    }}
                  >
                    {listed.map((item) => (
                      <option key={item.id} value={item.id}>
                        {unitOption(item, t)}
                      </option>
                    ))}
                    {canWriteUnits && (
                      <option value={NEW_UNIT}>{t('materials.tara.typeForm.unitNew')}</option>
                    )}
                  </Select>
                )}
              </Field>
              {isNewUnit && (
                <>
                  <Input
                    aria-label={t('materials.tara.typeForm.unitNewLabel')}
                    controlSize="compact"
                    className="mt-1.5 px-[11px] py-2 text-[12.5px]"
                    placeholder={t('materials.tara.typeForm.unitNewPlaceholder')}
                    maxLength={TEXT_MAX}
                    value={newUnit}
                    onChange={(event) => {
                      setNewUnit(event.target.value);
                      setUnitError(undefined);
                    }}
                  />
                  <p className="mt-[3px] text-[10px] text-subtle">
                    {t('materials.tara.typeForm.unitNewHint')}
                  </p>
                </>
              )}
            </div>
            <Field
              label={t('materials.tara.typeForm.price')}
              size="compact"
              error={isPriceBad ? t('validation.moneyDecimals') : undefined}
            >
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  min={0}
                  className={cn(CONTROL, 'tnum')}
                  placeholder={
                    isPriceHidden
                      ? t('materials.moneyHidden')
                      : t('materials.tara.typeForm.optional')
                  }
                  value={price}
                  onChange={(event) => {
                    setPrice(event.target.value);
                    setInitError(undefined);
                  }}
                />
              )}
            </Field>
          </div>
          <div className="mb-3 grid grid-cols-2 gap-3">
            <Field label={t('materials.tara.typeForm.life')} size="compact" error={lifeError}>
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  min={1}
                  max={LIFE_MAX}
                  className={cn(CONTROL, 'tnum')}
                  placeholder="5"
                  value={life}
                  onChange={(event) => {
                    setLife(event.target.value);
                    setLifeError(undefined);
                  }}
                />
              )}
            </Field>
            {showsInit && (
              <Field label={t('materials.tara.typeForm.init')} size="compact" error={initError}>
                {(control) => (
                  <Input
                    {...control}
                    type="number"
                    min={0}
                    className={cn(CONTROL, 'tnum')}
                    placeholder={t('materials.tara.typeForm.initPlaceholder')}
                    value={init}
                    onChange={(event) => {
                      setInit(event.target.value);
                      setInitError(undefined);
                    }}
                  />
                )}
              </Field>
            )}
          </div>
          {needsPrice && (
            <p className="-mt-1 mb-[10px] text-[11.5px] font-semibold text-warning">
              {t('materials.tara.typeForm.needPrice')}
            </p>
          )}
          <div className="mb-1.5">
            <Field label={t('materials.tara.typeForm.note')} size="compact">
              {(control) => (
                <Input
                  {...control}
                  className={CONTROL}
                  placeholder={t('materials.tara.typeForm.optional')}
                  maxLength={TEXT_MAX}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              )}
            </Field>
          </div>
          {/* 16px above the buttons (P:6375). */}
          <p className="-mb-1 text-[11px] leading-[1.5] text-subtle">
            {t('materials.tara.typeForm.hint')}
          </p>
        </div>
      )}
    </Modal>
  );
}
