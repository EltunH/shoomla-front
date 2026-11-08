import { CalendarClock, StickyNote } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { usePartyPickerQuery } from '@/features/registry';
import {
  formatDateLong,
  formatHectares,
  formatMetres,
  formatMoney,
  formatNumber,
} from '@/shared/lib/format';
import { useLakesQuery, useLeaseScheduleQuery } from '../api/useLandQueries';
import type { Parcel, ParcelTenure } from '../types';

// Measured on the prototype card (P:504-523): label 11px slate-400, value 13px/600 ink.
function Attribute({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] text-subtle">{label}</dt>
      <dd className="mt-0.5 text-body font-semibold text-ink tnum">{children}</dd>
    </div>
  );
}

function useSectionText(parcel: Parcel) {
  const { t } = useTranslation();
  const { level3 } = useTerm();
  const sections = parcel.sectionLengthsCm;
  if (!sections) {
    // «Seksiyasız» only reads right for the default term; a tenant term gets the neutral word.
    const none =
      level3 === t('farm.terms.level3')
        ? t('land.detail.noSections')
        : t('land.detail.noSectionsCustom');
    const [only] = parcel.rowGroups;
    if (parcel.rowGroups.length !== 1 || !only) return none;
    return t('land.detail.noSectionsLength', { none, length: formatMetres(only.lengthCm) });
  }
  const text = t('land.detail.sectionsValue', {
    count: sections.length,
    term: level3.toLocaleLowerCase('az'),
    lengths: sections.map(formatMetres).join(' + '),
  });
  if (parcel.sectionGapCm === 0) return text;
  return text + t('land.detail.gapValue', { gap: formatMetres(parcel.sectionGapCm) });
}

function LeaseTerms({ parcel, tenure }: { parcel: Parcel; tenure: ParcelTenure }) {
  const { t } = useTranslation();
  const schedule = useLeaseScheduleQuery(parcel.farmId, parcel.id);
  const annual = schedule.data?.annualAmount;
  const parts = [
    tenure.leaseFee === null
      ? t('land.tenure.noFee')
      : t('land.tenure.fee', { fee: formatMoney(tenure.leaseFee) }),
    annual == null ? null : t('land.tenure.annual', { amount: formatMoney(annual) }),
    // «—» without a pay schedule (`leasePay || '—'`, P:10693).
    tenure.leasePay ? t(`land.tenure.pay.${tenure.leasePay}`) : '—',
    tenure.contractNo ? t('land.tenure.contractNo', { no: tenure.contractNo }) : null,
    // Always printed, «—» for a missing date, the long date form (`leaseTermStr`, P:10692, audit LND-04).
    t('land.tenure.contract', {
      start: tenure.leaseStart ? formatDateLong(tenure.leaseStart) : '—',
      end: tenure.leaseEnd ? formatDateLong(tenure.leaseEnd) : '—',
    }),
  ];
  return <>{parts.filter(Boolean).join(' · ')}</>;
}

/** Lease expiry notice from the backend banner (PM:159); the threshold is the backend's, not a frontend clock. */
function LeaseExpiry({ tenure }: { tenure: ParcelTenure }) {
  const { t } = useTranslation();
  if (!tenure.banner || !tenure.leaseEnd) return null;
  // The long date of the prototype's `dateAz` (P:10675-10678, P:7974).
  const date = formatDateLong(tenure.leaseEnd);
  return (
    // Orange box, one calendar-clock 14 at the text top (P:565-570): 12 below the cells (the column gap is 14), #fff7ed, border #fed7aa, radius 9, 9px 12px, 12px /
    // 600 #9a3412, line 1.5.
    <div
      data-lease-notice
      className="-mt-0.5 flex items-start gap-2 rounded-[9px] border border-caution-border bg-caution-tint px-3 py-[9px] text-[12px] leading-[1.5] font-semibold text-caution-ink"
    >
      <CalendarClock aria-hidden className="mt-px size-[14px] flex-none text-caution" />
      <span>
        {tenure.banner === 'EXPIRED'
          ? t('land.tenure.expired', { date })
          : t('land.tenure.expiring', { date, days: tenure.remainingDays ?? 0 })}
      </span>
    </div>
  );
}

type ParcelAttributesProps = {
  parcel: Parcel;
  tenure: ParcelTenure | undefined;
  /** «Sortlar» value from the plantings module (page slot); omitted for roles without plantings. */
  varieties?: ReactNode;
};

/** Attribute grid of the kvartal card (LAND_SPEC 2.2): stored inputs and backend figures, formatted only. */
export function ParcelAttributes({ parcel, tenure, varieties }: ParcelAttributesProps) {
  const { t } = useTranslation();
  const { level3 } = useTerm();
  const lakes = useLakesQuery(parcel.farmId);
  const landowners = usePartyPickerQuery(parcel.farmId, 'LANDOWNER');
  const sectionText = useSectionText(parcel);
  const lakeName = lakes.data?.find((lake) => lake.id === parcel.lakeId)?.name;
  const ownerName = landowners.data?.find((party) => party.id === tenure?.ownerPartyId)?.name;
  const isLeased = tenure !== undefined && tenure.tenure !== 'OWNED';

  return (
    <div className="flex flex-col gap-[14px]">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {/* Prototype order starts with «Sortlar» (P:504-523). */}
        {varieties !== undefined && (
          <Attribute label={t('land.detail.varieties')}>{varieties}</Attribute>
        )}
        <Attribute label={t('land.detail.size')}>
          {t('land.detail.sizeValue', {
            area: formatHectares(parcel.areaM2),
            trees: formatNumber(parcel.treeCount),
            rows: formatNumber(parcel.rowCount),
          })}
        </Attribute>
        <Attribute label={level3}>{sectionText}</Attribute>
        <Attribute label={t('land.detail.spacing')}>
          {t('land.detail.spacingValue', {
            row: formatMetres(parcel.rowSpacingCm),
            tree: formatMetres(parcel.treeSpacingCm),
          })}
        </Attribute>
        {tenure && (
          <Attribute label={t('land.tenure.label')}>
            {ownerName
              ? t('land.tenure.value', {
                  type: t(`land.tenure.types.${tenure.tenure}`),
                  owner: ownerName,
                })
              : t(`land.tenure.types.${tenure.tenure}`)}
          </Attribute>
        )}
        <Attribute label={t('land.detail.startPoint')}>{parcel.startPoint}</Attribute>
        {isLeased && (
          <Attribute label={t('land.tenure.leaseTerms')}>
            <LeaseTerms parcel={parcel} tenure={tenure} />
          </Attribute>
        )}
        <Attribute label={t('land.detail.irrigation')}>
          {t(`land.irrigation.${parcel.irrigation ?? 'none'}`)}
        </Attribute>
        {lakeName && <Attribute label={t('land.detail.waterSource')}>{lakeName}</Attribute>}
      </dl>
      {tenure && <LeaseExpiry tenure={tenure} />}
      {parcel.materialNote && (
        // The prototype sticky-note box (P:578-583, LAND_SPEC 185); 12px from the block above (LND-04 gate G-7).
        <div
          data-material-note
          className="-mt-0.5 flex items-start gap-2 rounded-[9px] border border-warning-soft bg-warning-tint px-3 py-[9px]"
        >
          <StickyNote aria-hidden className="mt-px size-[14px] flex-none text-warning" />
          <span className="text-[12px] leading-[1.5] text-warning-ink">{parcel.materialNote}</span>
        </div>
      )}
      {parcel.rowGroups.length > 1 && (
        // 13px under the block above, a 1px rule and 12px inside (P:602; land note gate G-1).
        <div data-row-groups className="-mt-px border-t border-divider pt-3">
          <p className="mb-2 text-[11px] text-subtle">{t('land.detail.rowGroups')}</p>
          <ul className="flex flex-wrap gap-2">
            {parcel.rowGroups.map((group, index) => (
              <li
                key={index}
                className="rounded-chip border border-border bg-canvas px-[10px] py-1 text-label font-semibold text-ink-3 tnum"
              >
                {t('land.detail.rowGroupChip', {
                  rows: formatNumber(group.rowCount),
                  length: formatMetres(group.lengthCm),
                })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
