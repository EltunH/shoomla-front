import { History } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { formatDateTime } from '@/shared/lib/format';
import { Modal } from '@/shared/ui';
import { useAuditFields } from '../api/auditApi';
import { detailParts, type DetailPart } from '../change';
import { actorLabel, moduleLabel, operationBadge } from '../labels';
import type { AuditEntry } from '../schemas';

// «Audit qeydinin təfsilatı» (map `wiki/prototype/Audit Logic.md` §7, P:446-484, P:10133-10168).

// Section heads: 11px uppercase .03em `#94a3b8` 700, 4px under, a `#f1f5f9` line (P:457, P:466).
const HEAD =
  'border-b border-divider pb-1 text-[11px] font-bold tracking-[.03em] text-subtle uppercase';

/** One «key · value» line: gap 12, 8px 0, a `#f8fafc` line; key 92 wide (P:459-461). */
function Lines({ parts }: { parts: DetailPart[] }) {
  return (
    <dl>
      {parts.map((part, index) => (
        <div key={index} className="flex gap-3 border-b border-canvas py-2">
          <dt className="w-[92px] shrink-0 text-[11px] font-bold tracking-[.03em] text-subtle uppercase">
            {part.key}
          </dt>
          <dd className="min-w-0 text-body font-medium break-words text-ink">{part.value}</dd>
        </div>
      ))}
    </dl>
  );
}

type AuditDetailProps = {
  row: AuditEntry | null;
  onClose: () => void;
  /** Focus goes back to the row's «Bax» (stated deviation LG4-28: the prototype leaves it on `body`). */
  returnTo: HTMLElement | null;
};

/** ×, Escape and an outside click close it (owner Q679 b: read only, nothing to lose; the prototype keeps it, P:448). */
export function AuditDetail({ row, onClose, returnTo }: AuditDetailProps) {
  const { t } = useTranslation();
  const { farms } = useSelectedFarm();
  const fields = useAuditFields().data;
  const recordId = useId();
  const changeId = useId();
  return (
    <Modal
      open={row !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t('audit.detail.title')}
      icon={
        // P:450-452: a 36px `#f0fdf4` tile, `history` 17 `#16a34a`.
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-50">
          <History aria-hidden className="size-[17px] text-brand-600" />
        </span>
      }
      variant="list"
      width="audit"
      maxHeight="85vh"
      // P:449 `padding: … 26px`, from 960px `0 34px` (P:57): sides 26 / 34 (gate LG G-2).
      className="px-[26px] lg:px-[34px]"
      onCloseAutoFocus={(event) => {
        if (!returnTo?.isConnected) return;
        event.preventDefault();
        returnTo.focus();
      }}
    >
      {row && (
        // P:455, P:465: `1fr 1.25fr`, gap 0 30, from the phone break (820) up; below one column, 14 between. The body
        // is the card's last child (P:40): a `#eef2f7` line and 10px over it, 14px under the header (P:450), and no
        // space under it but the card's own (gate LG G-2): `mt-2` and `-mb-4` offset the list body's 6px / 16px.
        <div className="mt-2 -mb-4 items-start border-t border-hairline pt-[10px] md:grid md:grid-cols-[1fr_1.25fr] md:gap-x-[30px]">
          <section aria-labelledby={recordId}>
            <h3 id={recordId} className={HEAD}>
              {t('audit.detail.record')}
            </h3>
            <Lines
              parts={[
                { key: t('audit.heads.who'), value: actorLabel(row, t) },
                {
                  key: t('audit.detail.role'),
                  value: row.actorRole ? t(`shell.roles.${row.actorRole}`) : '—',
                },
                { key: t('audit.heads.module'), value: moduleLabel(row.sourceModule, t) },
                { key: t('audit.heads.operation'), value: operationBadge(row.operation, t).label },
                { key: t('audit.heads.when'), value: formatDateTime(row.occurredAt) },
              ]}
            />
          </section>
          <section aria-labelledby={changeId} className="mt-[14px] md:mt-0">
            <h3 id={changeId} className={HEAD}>
              {t('audit.detail.change')}
            </h3>
            <Lines parts={detailParts(row, t, farms, fields)} />
          </section>
        </div>
      )}
    </Modal>
  );
}
