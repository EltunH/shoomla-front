import { useTranslation } from 'react-i18next';
import { Badge, Button } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { cardLine, truncate } from '../partyFields';
import type { Party } from '../types';
import { PartyActiveSwitch } from './PartyActiveSwitch';
import { PartyBalance } from './PartyBalance';

type PartyCardListProps = {
  parties: Party[];
  canWrite: boolean;
  nameOf: (party: Party) => string;
  onOpen: (party: Party) => void;
  onEdit: (party: Party) => void;
};

/**
 * Phone layout (< 820px, REGISTRY_SPEC.md 2.4): one card per party. Deviation from the prototype: the active
 * switch is on the card too (prototype gap G-25 left no way to toggle it on a phone).
 */
export function PartyCardList({ parties, canWrite, nameOf, onOpen, onEdit }: PartyCardListProps) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-col gap-2 p-[10px]">
      {parties.map((party) => {
        // Prototype card line: every filled text cell, each cut at 45 (P:10067-10068, audit AR-06).
        const kind =
          party.type === 'CUSTOMER' && party.legalForm
            ? t(`registry.legalForm.${party.legalForm}`)
            : party.category;
        const details = cardLine([
          kind ?? null,
          party.phone,
          party.address,
          party.taxId,
          party.note,
        ]);
        return (
          // A click anywhere on the card opens the detail, the balance and the status pill too (`rc.open`, P:2833;
          // audit AR-07). A mouse target only: the name button is the keyboard path, its click bubbles.
          // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
          <li
            key={party.id}
            onClick={() => onOpen(party)}
            className={cn(
              'flex cursor-pointer flex-col gap-2 rounded-card-sm border border-border bg-surface px-[14px] py-3',
              // Dimmed only in an actionable list, like the table (P:10053, P:10067-10068; gate G-12).
              canWrite && !party.active && 'opacity-60',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <button type="button" className="min-w-0 text-start">
                <span className="block text-input font-bold text-ink" title={nameOf(party)}>
                  {truncate(nameOf(party))}
                </span>
                {details && <span className="mt-0.5 block text-label text-muted">{details}</span>}
              </button>
              {/* A landowner card has no balance (its 7th cell is the status, P:10067). */}
              {party.type !== 'LANDOWNER' && (
                <span className="shrink-0 text-input font-bold">
                  <PartyBalance balance={party.balance} emphasis />
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={party.active ? 'success' : 'neutral'}>
                {t(party.active ? 'common.status.active' : 'common.status.inactive')}
              </Badge>
              {canWrite && (
                // The switch and its confirm (a portal, its clicks bubble through React) do not open the detail.
                // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
                <span className="contents" onClick={(event) => event.stopPropagation()}>
                  <PartyActiveSwitch party={party} />
                </span>
              )}
              {canWrite && (
                <Button
                  variant="secondary"
                  className="ms-auto min-h-11 px-[14px] text-body"
                  // «Redaktə» opens the edit form only (`stopPropagation`, P:10068).
                  onClick={(event) => {
                    event.stopPropagation();
                    onEdit(party);
                  }}
                >
                  {t('registry.cardEdit')}
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
