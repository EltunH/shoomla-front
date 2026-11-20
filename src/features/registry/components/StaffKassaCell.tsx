import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { staffKassaFarms, staffKassaText } from '../staffText';
import type { StaffRow, StatusMode } from '../types';
import { KassaPermissionDialog } from './KassaPermissionDialog';

/**
 * «Kassa icazəsi» cell (P:10048, P:9596-9602; live L-4): the summary, 12.5px / 600, #94a3b8 for none, #15803d otherwise.
 * Only the Sahib changes it (R-53, Backend Handoff.md:302): for the Sahib on a writable list it is a text button
 * (underline, padding 6px 0, min-height 32) that opens the modal; anyone else, and «Bütün bağlar», read it as text
 * (owner Q327 a: no button that only says «no»).
 */
export function StaffKassaCell({ row, mode }: { row: StaffRow; mode: StatusMode }) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farms } = useSelectedFarm();
  const [isOpen, setOpen] = useState(false);
  const none = !row.canPayOut && !row.canReceive;
  const text = staffKassaText(row, t);
  const colour = none ? 'text-subtle' : 'text-brand-700';
  if (role !== 'OWNER' || mode !== 'switch') {
    return <span className={cn('text-compact font-semibold', colour)}>{text}</span>;
  }
  return (
    <>
      <button
        type="button"
        title={t('registry.kassa.hint')}
        aria-label={t('registry.kassa.hint')}
        onClick={() => setOpen(true)}
        className={cn(
          'min-h-8 cursor-pointer py-[6px] text-compact font-semibold underline underline-offset-3',
          colour,
        )}
      >
        {text}
      </button>
      {isOpen && (
        <KassaPermissionDialog
          personType="EMPLOYEE"
          personId={row.id}
          name={row.name}
          farms={staffKassaFarms(row, farms.find((farm) => farm.id === row.farmId)?.name ?? '')}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
