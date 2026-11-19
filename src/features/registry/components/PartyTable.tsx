import { Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton, Table, TableHead, Td, Th, Tr } from '@/shared/ui';
import { telHref, truncate } from '../partyFields';
import type { RegistrySort } from '../store/useRegistrySortStore';
import type { Party, PartyType } from '../types';
import { PartyActiveSwitch } from './PartyActiveSwitch';
import { PartyBalance } from './PartyBalance';

type PartyTableProps = {
  type: PartyType;
  parties: Party[];
  canWrite: boolean;
  nameOf: (party: Party) => string;
  sort: RegistrySort;
  onSort: (column: string) => void;
  onOpen: (party: Party) => void;
  onEdit: (party: Party) => void;
};

/** Desktop list (REGISTRY_SPEC.md 2.2). Columns follow the prototype per party type. */
export function PartyTable({
  type,
  parties,
  canWrite,
  nameOf,
  sort,
  onSort,
  onOpen,
  onEdit,
}: PartyTableProps) {
  const { t } = useTranslation();
  // A labelled header sorts on click; « ↑» / « ↓» after the label (P:9755-9760).
  // The whole cell is the target (P:2835, P:9759): the button's ::after covers it.
  const head = (column: string, label: string, align?: 'end') => (
    <Th
      align={align}
      className="relative cursor-pointer select-none"
      aria-sort={
        sort?.column === column ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined
      }
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className="cursor-pointer uppercase select-none after:absolute after:inset-0"
      >
        {label}
        {sort?.column === column && (sort.dir === 'asc' ? ' ↑' : ' ↓')}
      </button>
    </Th>
  );
  return (
    <Table>
      <TableHead>
        <tr>
          {head('name', t('registry.columns.name'))}
          {type === 'CUSTOMER' && head('kind', t('registry.columns.legalForm'))}
          {type === 'SUPPLIER' && head('kind', t('registry.columns.category'))}
          {head('phone', t('registry.columns.phone'))}
          {head('address', t('registry.columns.address'))}
          {head('taxId', t('registry.columns.taxId'))}
          {head('note', t('registry.columns.note'))}
          {head('balance', t('registry.columns.balance'), 'end')}
          {canWrite && head('status', t('registry.columns.status'))}
          {canWrite && (
            <Th>
              <span className="sr-only">{t('registry.columns.actions')}</span>
            </Th>
          )}
        </tr>
      </TableHead>
      <tbody>
        {parties.map((party) => {
          // Every text cell opens the detail (`_pdCell`, P:9792-9799; audit AR-08); the balance, status and action
          // cells do not (P:9783-9788). A mouse target only: the name button is the keyboard path, its click bubbles.
          const open = () => onOpen(party);
          return (
            // Only an actionable list dims an inactive row (P:10053): not «Bütün bağlar», not a read-only role.
            <Tr key={party.id} isDimmed={canWrite && !party.active}>
              <Td onClick={open} className="min-w-[130px] cursor-pointer">
                <button
                  type="button"
                  className="text-start font-semibold text-ink hover:underline"
                  // The name is cut at 45 like every text cell (P:9792); the prototype gives it no title.
                >
                  {truncate(nameOf(party))}
                </button>
              </Td>
              {type === 'CUSTOMER' && (
                <Td onClick={open} className="cursor-pointer">
                  {t(`registry.legalForm.${party.legalForm ?? 'none'}`)}
                </Td>
              )}
              {type === 'SUPPLIER' && (
                <Td onClick={open} className="cursor-pointer" title={party.category ?? undefined}>
                  {truncate(party.category)}
                </Td>
              )}
              <Td onClick={open} className="cursor-pointer whitespace-nowrap">
                {party.phone ? (
                  <a
                    href={telHref(party.phone)}
                    title={t('registry.call')}
                    className="text-info hover:underline"
                    // The link dials; the rest of the cell opens the detail (`stopP`, P:9795-9796).
                    onClick={(event) => event.stopPropagation()}
                  >
                    {party.phone}
                  </a>
                ) : (
                  '—'
                )}
              </Td>
              <Td onClick={open} className="cursor-pointer" title={party.address ?? undefined}>
                {truncate(party.address)}
              </Td>
              <Td onClick={open} className="cursor-pointer" title={party.taxId ?? undefined}>
                {truncate(party.taxId)}
              </Td>
              <Td onClick={open} className="cursor-pointer" title={party.note ?? undefined}>
                {truncate(party.note)}
              </Td>
              <Td align="end">
                <PartyBalance balance={party.balance} isLink />
              </Td>
              {canWrite && (
                <Td>
                  <PartyActiveSwitch party={party} />
                </Td>
              )}
              {canWrite && (
                <Td>
                  <IconButton
                    variant="row"
                    size="sm"
                    label={`${t('common.actions.edit')}: ${party.name}`}
                    icon={<Pencil className="size-[13px]" />}
                    onClick={() => onEdit(party)}
                  />
                </Td>
              )}
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );
}
