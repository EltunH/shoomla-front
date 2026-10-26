import { Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton, Table, TableHead, Td, Th, Tr } from '@/shared/ui';
import { telHref, truncate } from '../partyFields';
import type { Party, PartyType } from '../types';
import { PartyActiveSwitch } from './PartyActiveSwitch';
import { PartyBalance } from './PartyBalance';

type PartyTableProps = {
  type: PartyType;
  parties: Party[];
  canWrite: boolean;
  onOpen: (party: Party) => void;
  onEdit: (party: Party) => void;
};

/** Desktop list (REGISTRY_SPEC.md 2.2). Columns follow the prototype per party type. */
export function PartyTable({ type, parties, canWrite, onOpen, onEdit }: PartyTableProps) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHead>
        <tr>
          <Th>{t('registry.columns.name')}</Th>
          {type === 'CUSTOMER' && <Th>{t('registry.columns.legalForm')}</Th>}
          {type === 'SUPPLIER' && <Th>{t('registry.columns.category')}</Th>}
          <Th>{t('registry.columns.phone')}</Th>
          <Th>{t('registry.columns.address')}</Th>
          <Th>{t('registry.columns.taxId')}</Th>
          <Th>{t('registry.columns.note')}</Th>
          <Th align="right">{t('registry.columns.balance')}</Th>
          {canWrite && <Th>{t('registry.columns.status')}</Th>}
          {canWrite && (
            <Th>
              <span className="sr-only">{t('registry.columns.actions')}</span>
            </Th>
          )}
        </tr>
      </TableHead>
      <tbody>
        {parties.map((party) => (
          <Tr key={party.id} isDimmed={!party.active}>
            <Td className="min-w-[130px]">
              <button
                type="button"
                onClick={() => onOpen(party)}
                className="text-left font-semibold text-ink hover:underline"
              >
                {party.name}
              </button>
            </Td>
            {type === 'CUSTOMER' && <Td>{t(`registry.legalForm.${party.legalForm ?? 'none'}`)}</Td>}
            {type === 'SUPPLIER' && (
              <Td title={party.category ?? undefined}>{truncate(party.category)}</Td>
            )}
            <Td className="whitespace-nowrap">
              {party.phone ? (
                <a
                  href={telHref(party.phone)}
                  title={t('registry.call')}
                  className="text-info hover:underline"
                >
                  {party.phone}
                </a>
              ) : (
                '—'
              )}
            </Td>
            <Td title={party.address ?? undefined}>{truncate(party.address)}</Td>
            <Td title={party.taxId ?? undefined}>{truncate(party.taxId)}</Td>
            <Td title={party.note ?? undefined}>{truncate(party.note)}</Td>
            <Td align="right">
              <PartyBalance balance={party.balance} />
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
        ))}
      </tbody>
    </Table>
  );
}
