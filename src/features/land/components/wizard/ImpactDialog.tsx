import { Scissors, ShieldAlert, Split } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import type { ImpactAnswer, ParcelImpact } from '@/features/land/types';
import { formatMetres, formatOrdinalAz } from '@/shared/lib/format';
import { Button, Modal, Select } from '@/shared/ui';

type ImpactDialogProps = {
  impact: ParcelImpact;
  isSaving: boolean;
  onCancel: () => void;
  onApply: (answers: ImpactAnswer[]) => void;
};

const DELETE = 'del';
/** Same input lock as the wizard's primary (P:14786): `isSaving` disables the button one render late. */
const CLICK_LOCK_MS = 400;

/**
 * «Diqqət: kəsilən cərgələrdə əkilmiş ağaclar var» (P:6868-6895, P:13126-13145, P:13196-13213): what happens to each
 * planting the edit touches, from the backend's 423 details (AN-18). «Razıyam» sends the edit again with the answers.
 */
export function ImpactDialog({ impact, isSaving, onCancel, onApply }: ImpactDialogProps) {
  const { t } = useTranslation();
  const terms = useTerm();
  const vars = termVars(terms);
  const term = vars.term3;
  const sectionCount = impact.sectionLengthsCm.length;
  // Prototype default: the same section while it still exists, else the first one, else delete (P:13137).
  const [choices, setChoices] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      impact.items
        .filter((item) => item.kind === 'SECTION')
        .map((item) => [
          item.plantingId,
          item.sectionIndex !== null && item.sectionIndex <= sectionCount
            ? String(item.sectionIndex)
            : sectionCount > 0
              ? '1'
              : DELETE,
        ]),
    ),
  );
  const lockedUntil = useRef(0);
  const rows = impact.rowCount;
  const rangesText = (ranges: ParcelImpact['items'][number]['rowRanges']) =>
    ranges
      .map((range) =>
        range.fromRow === range.toRow
          ? t('land.impact.oneRow', { row: range.fromRow })
          : t('land.impact.rowRange', { from: range.fromRow, to: range.toRow }),
      )
      .join(', ');

  const answers = (): ImpactAnswer[] =>
    impact.items.map((item) => {
      if (item.kind !== 'SECTION') {
        return { plantingId: item.plantingId, action: item.kind, sectionIndex: null };
      }
      const choice = choices[item.plantingId] ?? DELETE;
      return choice === DELETE
        ? { plantingId: item.plantingId, action: 'DELETE', sectionIndex: null }
        : { plantingId: item.plantingId, action: 'SECTION', sectionIndex: Number(choice) };
    });

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !isSaving && onCancel()}
      variant="confirm"
      // Prototype card max-width 520px (P:6870).
      width="large"
      icon={
        <span className="flex size-[38px] items-center justify-center rounded-[10px] bg-warning-soft">
          <ShieldAlert aria-hidden className="size-[18px] text-warning" />
        </span>
      }
      title={t('land.impact.title')}
      description={t('land.impact.intro')}
      footer={
        // One row, the long labels wrap inside the buttons (P:6889-6893).
        <div className="flex min-w-0 flex-1 justify-end gap-[10px]">
          <Button
            variant="secondary"
            size="lg"
            className="whitespace-normal"
            onClick={onCancel}
            disabled={isSaving}
          >
            {t('land.impact.cancel')}
          </Button>
          <Button
            size="lg"
            className="whitespace-normal"
            loading={isSaving}
            onClick={() => {
              if (Date.now() < lockedUntil.current) return;
              lockedUntil.current = Date.now() + CLICK_LOCK_MS;
              onApply(answers());
            }}
          >
            {t('land.impact.apply')}
          </Button>
        </div>
      }
    >
      <ul className="flex flex-col gap-[9px]">
        {impact.items.map((item) => {
          // A full delete is a clip too: amber scissors (P:13136, icon map P:13196).
          const Icon = item.kind === 'SECTION' ? Split : Scissors;
          const label =
            item.kind === 'SECTION'
              ? t('land.impact.section', {
                  variety: item.varietyName,
                  section: `${formatOrdinalAz(item.sectionIndex ?? 1)} ${term}`,
                  ...vars,
                })
              : t(item.kind === 'DELETE' ? 'land.impact.delete' : 'land.impact.clip', {
                  variety: item.varietyName,
                  ranges: rangesText(item.rowRanges),
                  rows,
                  ...vars,
                });
          return (
            <li
              key={`${item.plantingId}-${item.kind}`}
              className="rounded-callout border border-divider bg-canvas px-3 py-[10px]"
            >
              <div className="flex items-start gap-2">
                <Icon
                  aria-hidden
                  className={`mt-0.5 size-[14px] shrink-0 ${item.kind === 'SECTION' ? 'text-[#2563eb]' : 'text-warning'}`}
                />
                <span className="flex-1 text-compact leading-normal text-ink-2">{label}</span>
              </div>
              {item.kind === 'SECTION' && (
                <Select
                  aria-label={label}
                  value={choices[item.plantingId] ?? DELETE}
                  onChange={(event) =>
                    setChoices({ ...choices, [item.plantingId]: event.target.value })
                  }
                  className="mt-2 ms-[22px] w-auto px-[9px] py-[7px] text-compact"
                >
                  {impact.sectionLengthsCm.map((lengthCm, index) => (
                    <option key={index} value={String(index + 1)}>
                      {t('land.impact.sectionOption', {
                        section: `${formatOrdinalAz(index + 1)} ${term}`,
                        length: formatMetres(lengthCm),
                      })}
                    </option>
                  ))}
                  <option value={DELETE}>{t('land.impact.deletePlanting')}</option>
                </Select>
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
