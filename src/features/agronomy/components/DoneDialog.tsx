import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { isApiError, isFieldRefusal } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Input, Modal, toast } from '@/shared/ui';
import { useDoneAgroTask } from '../api/agronomyApi';
import type { AgroTask } from '../schemas';

type Props = { task: AgroTask; onClose: () => void };

/**
 * «Tövsiyə görülüb?» (P:3600-3612, P:11928-11936, map §7): an optional note, «İmtina» writes nothing, «Görülüb» closes the
 * recommendation on the card's own orchard. Escape and an outside click keep it open (owner Q691 a). A 409 / 404 means
 * someone closed or removed it meanwhile: the modal closes and the list is read again; 403 / 500 keep it open.
 */
export function DoneDialog({ task, onClose }: Props) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState<string>();
  const doneTask = useDoneAgroTask();
  const { pending, run } = useInFlight();
  const writeErrorText = useWriteErrorText();

  const confirm = () => {
    setNoteError(undefined);
    run(() =>
      doneTask.mutateAsync({ task, doneNote: note.trim() }).then(
        () => {
          toast.success(t('agronomy.toast.done'));
          onClose();
        },
        (error: unknown) => {
          if (isApiError(error) && (error.status === 409 || error.status === 404)) {
            toast.error(t('agronomy.done.stale'));
            onClose();
          } else if (isFieldRefusal(error) && error.field === 'doneNote') {
            setNoteError(t('agronomy.done.noteInvalid'));
          } else toast.error(writeErrorText(error));
        },
      ),
    );
  };

  return (
    <Modal
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={t('agronomy.done.title')}
      variant="confirm"
      width="doneAsk"
      overlay="import"
      dismissible={false}
      className="shadow-modal"
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('agronomy.done.cancel')}
          </Button>
          <Button size="lg" loading={pending} onClick={confirm}>
            {t('agronomy.done.confirm')}
          </Button>
        </>
      }
    >
      {/* P:3604: 5px under the title (the confirm body starts 12px under the head). */}
      <p className="-mt-[7px] text-compact leading-normal text-muted">{t('agronomy.done.text')}</p>
      <Input
        aria-label={t('agronomy.done.note')}
        placeholder={t('agronomy.done.note')}
        // AGRONOMY_LIMIT.noteMax (agronomy.constant.ts:17-21); the prototype has none (recorded, AG5-28).
        maxLength={200}
        value={note}
        aria-invalid={Boolean(noteError)}
        onChange={(event) => setNote(event.target.value)}
        // P:3605: 38 high, padding 10px 12px.
        className="mt-3 h-[38px] min-h-0 rounded-control px-3 py-2.5 text-body"
      />
      {noteError && <p className="mt-1 text-label text-danger-strong">{noteError}</p>}
    </Modal>
  );
}
