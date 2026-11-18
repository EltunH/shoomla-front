import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { staffKassaText } from '../staffText';
import type { StaffRow } from '../types';

/**
 * «Kassa icazəsi» cell (P:10048; live L-4): the summary, 12.5px / 600, #94a3b8 for none, #15803d otherwise. The modal
 * that changes it (Sahib only, P:9600) is slice RS3a; until then the summary is text for every role (owner Q327 a: no
 * button that does nothing).
 */
export function StaffKassaCell({ row }: { row: StaffRow }) {
  const { t } = useTranslation();
  const none = !row.canPayOut && !row.canReceive;
  return (
    <span className={cn('text-compact font-semibold', none ? 'text-subtle' : 'text-brand-700')}>
      {staffKassaText(row, t)}
    </span>
  );
}
