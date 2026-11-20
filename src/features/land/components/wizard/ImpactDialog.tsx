import { Ban, Scissors, ShieldAlert } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import type { ImpactBlock, ParcelImpact, RowSpan } from '@/features/land/types';
import { Button, Modal } from '@/shared/ui';

type ImpactDialogProps = {
  impact: ParcelImpact;
  /** The sort name of a planting by its id («—» when unknown). */
  plantingName: (plantingId: string) => string;
  isSaving: boolean;
  onCancel: () => void;
  onApply: () => void;
};

/** Same input lock as the wizard's primary (P:14786): `isSaving` disables the button one render late. */
const CLICK_LOCK_MS = 400;

/**
 * «Diqqət: kəsilən cərgələrdə əkilmiş ağaclar var» (P:6868-6895, P:13126-13145): what the edit does to the plantings,
 * from the backend's 423 R-19 `{blocks, clips}`. Clips only: each planting with the rows it loses and keeps, one
 * «Razıyam» sends the edit again with `applyImpact: true`. Any block: the edit cannot be saved, the blocks are listed
 * and only «Geri qayıt» stays (owner §12 B7, Q525 a; the prototype's section re-target is AN-292).
 */
export function ImpactDialog({
  impact,
  plantingName,
  isSaving,
  onCancel,
  onApply,
}: ImpactDialogProps) {
  const { t } = useTranslation();
  const vars = termVars(useTerm());
  const lockedUntil = useRef(0);
  const isBlocked = impact.blocks.length > 0;
  const rowsText = (spans: RowSpan[]) =>
    spans
      .map((span) =>
        span.fromRow === span.toRow
          ? t('land.impact.row', { row: span.fromRow })
          : t('land.impact.rows', { from: span.fromRow, to: span.toRow }),
      )
      .join(', ');
  const blockText = (block: ImpactBlock) =>
    block.kind === 'PRODUCT'
      ? t('land.impact.blockProduct', { count: block.plantingCount, ...vars })
      : t(block.kind === 'SECTION' ? 'land.impact.blockSection' : 'land.impact.blockAnchored', {
          variety: plantingName(block.plantingId),
          rows: rowsText(block.rows),
          ...vars,
        });
  const lines = isBlocked
    ? impact.blocks.map((block, index) => ({
        key: `${block.kind}-${index}`,
        text: blockText(block),
      }))
    : impact.clips.map((clip) => ({
        key: clip.plantingId,
        text:
          clip.keep.length === 0
            ? t('land.impact.delete', {
                variety: plantingName(clip.plantingId),
                cut: rowsText(clip.cut),
                ...vars,
              })
            : t('land.impact.clip', {
                variety: plantingName(clip.plantingId),
                cut: rowsText(clip.cut),
                keep: rowsText(clip.keep),
                ...vars,
              }),
      }));
  const Icon = isBlocked ? Ban : Scissors;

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
      title={t(isBlocked ? 'land.impact.blockedTitle' : 'land.impact.title')}
      description={t(isBlocked ? 'land.impact.blockedIntro' : 'land.impact.intro')}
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
          {!isBlocked && (
            <Button
              size="lg"
              className="whitespace-normal"
              loading={isSaving}
              onClick={() => {
                if (Date.now() < lockedUntil.current) return;
                lockedUntil.current = Date.now() + CLICK_LOCK_MS;
                onApply();
              }}
            >
              {t('land.impact.apply')}
            </Button>
          )}
        </div>
      }
    >
      <ul className="flex flex-col gap-[9px]">
        {lines.map((line) => (
          <li
            key={line.key}
            className="rounded-callout border border-divider bg-canvas px-3 py-[10px]"
          >
            <div className="flex items-start gap-2">
              {/* A full delete is a clip too: amber scissors (P:13136, icon map P:13196). */}
              <Icon aria-hidden className="mt-0.5 size-[14px] shrink-0 text-warning" />
              <span className="flex-1 text-compact leading-normal text-ink-2">{line.text}</span>
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
