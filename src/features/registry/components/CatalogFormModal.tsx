import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Modal } from '@/shared/ui';

type CatalogFormModalProps = {
  title: string;
  isEdit: boolean;
  /** The tab's input gate (P:16424-16435): until it passes the save is grey and inert. */
  canSave: boolean;
  /** The request; return its promise so the save stays busy (one request at a time, owner rule 2026-11-09). */
  onSubmit: () => unknown;
  onClose: () => void;
  /** Only from the row pencil (P:9725): «Sil» at the end of the button row (P:4259 `margin-left:auto; order:3`). */
  onDelete?: (() => void) | undefined;
  /** The prototype card widens to 880 from 960px up with five or more children (P:4229); one field stays 420. */
  width?: 'compact' | 'wide';
  /** false: Escape and an outside click keep the form (the role form, live L-6 N4). */
  dismissible?: boolean;
  /** The fields differ from their start values: every close asks first (owner Q717 a, Q722 a). */
  dirty?: boolean;
  /** false: no create note (the role form: there is no form to preselect a role in, draft RE C-4). */
  createNote?: boolean;
  children: ReactNode;
};

/**
 * The add / edit frame of every catalogue tab (prototype `catAdd`, P:4226-4264): fields, the create note or the amber
 * edit note, then «Əlavə et» / «Yadda saxla», «Ləğv et» and on an edit from the pencil «Sil».
 */
export function CatalogFormModal({
  title,
  isEdit,
  canSave,
  onSubmit,
  onClose,
  onDelete,
  width = 'wide',
  dismissible = true,
  dirty = false,
  createNote = true,
  children,
}: CatalogFormModalProps) {
  const { t } = useTranslation();
  const inFlight = useInFlight();
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width={width}
      dismissible={dismissible}
      dirty={dirty}
      busy={inFlight.pending}
      title={title}
      footer={
        <>
          <Button
            type="submit"
            form="catalog-form"
            size="lg"
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t(isEdit ? 'common.actions.save' : 'common.actions.add')}
          </Button>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          {onDelete && (
            <Button
              variant="dangerOutline"
              // #dc2626 like the prototype's «Sil» (P:4259), not the shared outline's #b91c1c.
              className="ms-auto px-[14px] py-[10px] text-danger"
              onClick={onDelete}
              disabled={inFlight.pending}
            >
              {t('common.actions.delete')}
            </Button>
          )}
        </>
      }
    >
      <form
        id="catalog-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSave) inFlight.run(onSubmit);
        }}
        noValidate
        className="flex flex-col gap-[14px]"
      >
        {children}
        {isEdit ? (
          // Amber edit note (P:4255): info icon 13px #b45309, 11.5px #92400e, radius 9, padding 9px 12px, gap 7.
          <div className="flex items-start gap-[7px] rounded-control border border-warning-border bg-warning-tint px-3 py-[9px]">
            <Info aria-hidden className="mt-px size-[13px] shrink-0 text-warning" />
            <span className="text-badge leading-normal text-warning-strong">
              {t('registry.form.editNote')}
            </span>
          </div>
        ) : (
          createNote && <p className="text-badge text-subtle">{t('registry.form.createNote')}</p>
        )}
      </form>
    </Modal>
  );
}
