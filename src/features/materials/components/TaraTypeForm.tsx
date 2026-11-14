import { Box } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { MILLI, toScaled } from '@/features/field-work';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ErrorState, Field, Input, ListSkeleton, Modal, Select, toast } from '@/shared/ui';
import { useSaveTaraType, useTaraTypePreviewQuery, type TaraTypeRow } from '../api/taraApi';

/** Inputs 10px 12px, the select 10px 11px, 13.5px (P:6340-6374). */
const CONTROL = 'px-3 py-[10px] text-[13.5px]';
/** «+ Yeni vahid əlavə et…» (`__new`, P:11714). */
const NEW_UNIT = '__new';
const QEPIK = 100;

type Props = {
  farmId: string;
  farmName: string;
  /** null = «Yeni tara növü»; a row = its edit (P:11492, P:11611). */
  type: TaraTypeRow | null;
  onClose: () => void;
};

/**
 * The type form «Yeni tara növü · {farm}» / «Tara növü — redaktə · {farm}» (P:6332-6382, map `Materials Tara Modals
 * Logic.md` §6, AN-90). The backend checks the duplicate and the similar catalogue material and lists the units; the
 * form keeps the pure input checks (name ≥ 2, new unit, price for an opening stock, opening stock ≥ 0).
 */
export function TaraTypeForm({ farmId, farmName, type, onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const similarId = useId();
  const [name, setName] = useState(type?.name ?? '');
  const [unit, setUnit] = useState(type?.unit ?? 'ədəd');
  const [newUnit, setNewUnit] = useState('');
  // The prototype puts the stored price back as typed text (P:11492).
  const [price, setPrice] = useState(type?.price == null ? '' : String(type.price / QEPIK));
  const [note, setNote] = useState(type?.note ?? '');
  const [life, setLife] = useState(type ? String(type.lifeYears) : '5');
  const [init, setInit] = useState('');
  const [reason, setReason] = useState('');
  const typed = useDebouncedBody({ name });
  const preview = useTaraTypePreviewQuery({ farmId, typeId: type?.id ?? null, ...typed.debounced });
  const data = preview.data;
  const isFresh = isFreshAnswer(preview, typed.isCurrent);
  // A new type, or one no receipt names yet (P:11717).
  const showsInit = !type?.hasReceipts;
  const initMilli = showsInit && init.trim() !== '' ? toScaled(init, MILLI) || 0 : 0;
  const priceQepik = price.trim() === '' ? null : toScaled(price, QEPIK) || 0;
  const needsPrice = initMilli > 0 && !(priceQepik !== null && priceQepik > 0);
  const isNewUnit = unit === NEW_UNIT;
  const similar = data?.similarMaterial ?? null;
  const canSave =
    !!data &&
    isFresh &&
    name.trim().length >= 2 &&
    !data.duplicate &&
    (!similar || reason.trim().length >= 3) &&
    (!isNewUnit || newUnit.trim().length >= 1) &&
    !needsPrice &&
    initMilli >= 0;
  const save = useSaveTaraType();
  const inFlight = useInFlight();
  // A mouse or trackpad (owner Q96 b): only then does a field take the focus by itself.
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const submit = () => {
    if (!canSave) return;
    const lifeYears = Number(life);
    return save
      .mutateAsync({
        id: type?.id ?? null,
        farmId,
        body: {
          name: name.trim(),
          unit: isNewUnit ? newUnit.trim() : unit,
          price: priceQepik !== null && priceQepik > 0 ? priceQepik : null,
          note,
          lifeYears: lifeYears > 0 ? lifeYears : null,
          initMilli,
          similarReason: similar ? reason.trim() : null,
        },
      })
      .then(
        (row) => {
          toast.success(
            t(type ? 'materials.tara.typeForm.updated' : 'materials.tara.typeForm.created', {
              name: row.name,
            }),
          );
          onClose();
        },
        (failure: unknown) => toast.error(writeErrorText(failure)),
      );
  };

  return (
    <Modal
      open
      // Escape and an outside click keep it (Modals map §0).
      onOpenChange={() => undefined}
      dismissible={false}
      // Touch: no field takes the focus on open, also when the cached checks render «Ad» at once (owner Q96 b, gate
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
          <Button variant="secondary" size="lg" onClick={onClose} disabled={inFlight.pending}>
            {t('materials.tara.move.cancel')}
          </Button>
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
      {preview.isError && !data ? (
        <ErrorState error={preview.error} onRetry={() => void preview.refetch()} />
      ) : !data ? (
        <ListSkeleton rows={4} />
      ) : (
        // The icon row keeps 14px under it (P:6335): 2px more than the dialog head gives.
        <div className="mt-0.5">
          <div className="mb-3">
            <Field label={t('materials.tara.typeForm.name')} required size="compact">
              {(control) => (
                <Input
                  {...control}
                  // The skeleton has no field, so the dialog's first focus lands on «İmtina»; the name takes it once
                  // the checks answer (gate G-3), with a mouse or trackpad only: on a touch screen the focus stays on
                  // the dialog card, so no on-screen keyboard opens before the user taps «Ad» (owner Q96 b).
                  // oxlint-disable-next-line jsx-a11y/no-autofocus
                  autoFocus={finePointer}
                  className={CONTROL}
                  placeholder={t('materials.tara.typeForm.namePlaceholder')}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              )}
            </Field>
          </div>
          {data.duplicate && (
            <p className="-mt-1.5 mb-[10px] text-[11.5px] font-semibold text-danger">
              {t('materials.tara.typeForm.duplicate')}
            </p>
          )}
          {similar && !data.duplicate && (
            <div className="-mt-1 mb-3 rounded-control border border-warning-border bg-warning-tint px-3 py-[10px]">
              <p id={similarId} className="mb-2 text-[11.5px] leading-[1.5] text-warning-strong">
                {t('materials.tara.typeForm.similar', { material: similar })}
              </p>
              <Input
                aria-labelledby={similarId}
                controlSize="compact"
                className="min-h-[44px] border-warning-ring px-3 py-[10px] text-[13px]"
                placeholder={t('materials.tara.typeForm.similarPlaceholder')}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
          )}
          <div className="mb-3 grid grid-cols-2 gap-3">
            <div>
              <Field label={t('materials.tara.typeForm.unit')} size="compact">
                {(control) => (
                  <Select
                    {...control}
                    className="px-[11px] py-[10px] text-[13.5px]"
                    value={unit}
                    onChange={(event) => setUnit(event.target.value)}
                  >
                    {data.units.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                    <option value={NEW_UNIT}>{t('materials.tara.typeForm.unitNew')}</option>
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
                    value={newUnit}
                    onChange={(event) => setNewUnit(event.target.value)}
                  />
                  <p className="mt-[3px] text-[10px] text-subtle">
                    {t('materials.tara.typeForm.unitNewHint')}
                  </p>
                </>
              )}
            </div>
            <Field label={t('materials.tara.typeForm.price')} size="compact">
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  min={0}
                  className={cn(CONTROL, 'tnum')}
                  placeholder={t('materials.tara.typeForm.optional')}
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                />
              )}
            </Field>
          </div>
          <div className="mb-3 grid grid-cols-2 gap-3">
            <Field label={t('materials.tara.typeForm.life')} size="compact">
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  min={1}
                  className={cn(CONTROL, 'tnum')}
                  placeholder="5"
                  value={life}
                  onChange={(event) => setLife(event.target.value)}
                />
              )}
            </Field>
            {showsInit && (
              <Field label={t('materials.tara.typeForm.init')} size="compact">
                {(control) => (
                  <Input
                    {...control}
                    type="number"
                    min={0}
                    className={cn(CONTROL, 'tnum')}
                    placeholder={t('materials.tara.typeForm.initPlaceholder')}
                    value={init}
                    onChange={(event) => setInit(event.target.value)}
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
