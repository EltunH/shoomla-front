import { CalendarClock, StickyNote } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { accessOf, allowsToggle, canSee, useCurrentUser } from '@/features/auth';
import { termVars, useAccess, useTerm } from '@/features/farm-scope';
import { MODULE_PATHS } from '@/shared/config/routes';
import {
  formatDate,
  formatDateLong,
  formatDateTime,
  formatHectares,
  formatManat,
  formatMetres,
  formatNumber,
  formatUpTo,
} from '@/shared/lib/format';
import { useLeaseScheduleQuery, useSeasonWaterQuery } from '../api/useLandQueries';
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
  const terms = useTerm(parcel.farmId);
  const { level3 } = terms;
  const sections = parcel.sectionLengthsCm;
  if (!sections) {
    // «Seksiya bölgüsü yoxdur» with the orchard's level-3 term, no case ending (owner Q128, F1a2 I-5).
    const none = t('land.detail.noSections', termVars(terms));
    // «Seksiyasız · {rowLenOf} m[ (ən uzun)]» (P:10671): the longest row when the groups differ.
    const length = t('land.detail.noSectionsLength', {
      none,
      length: parcel.rowLengthCm === undefined ? '—' : formatMetres(parcel.rowLengthCm),
    });
    return parcel.rowGroups.length > 1 ? `${length} ${t('land.detail.longest')}` : length;
  }
  // Several groups: the cuts and each group's section count (P:10673-10674; LND-28); without the backend counts
  // (AN-153) the cuts alone, never the one-group text (gate G-4).
  if (parcel.rowGroups.length > 1) {
    const lengths = sections.map(formatMetres).join(' + ');
    const text = parcel.groupSectionCounts
      ? t('land.detail.sectionsGroups', {
          lengths,
          counts: parcel.groupSectionCounts.join(' / '),
          term: level3.toLocaleLowerCase('az'),
        })
      : t('land.detail.sectionsCuts', { lengths });
    return parcel.sectionGapCm === 0
      ? text
      : text + t('land.detail.gapValue', { gap: formatMetres(parcel.sectionGapCm) });
  }
  const text = t('land.detail.sectionsValue', {
    count: sections.length,
    term: level3.toLocaleLowerCase('az'),
    lengths: sections.map(formatMetres).join(' + '),
  });
  if (parcel.sectionGapCm === 0) return text;
  return text + t('land.detail.gapValue', { gap: formatMetres(parcel.sectionGapCm) });
}

const haUpTo2 = (areaM2: number) => formatUpTo(areaM2 / 10_000, 2);

function LeaseTerms({ parcel, tenure }: { parcel: Parcel; tenure: ParcelTenure }) {
  const { t } = useTranslation();
  // The schedule is money only: read with «Pul məbləğlərini görür» on the parcel's orchard (FF-X-2, Q488 a; the backend
  // refuses it 403 otherwise and journals the denial).
  const readsFinance = allowsToggle(accessOf(useCurrentUser(), parcel.farmId), 'finance.SEE_MONEY');
  const schedule = useLeaseScheduleQuery(parcel.farmId, parcel.id, readsFinance).data;
  const parts = [
    // The fee with its own decimals (`String(leaseFee)`, P:10689), grouped in the app's number format. Absent = hidden
    // from a role without the finance read: left out, like every masked amount (not «no fee»).
    tenure.leaseFee === undefined
      ? null
      : tenure.leaseFee === null
        ? t('land.tenure.noFee')
        : t('land.tenure.fee', { fee: `${formatUpTo(tenure.leaseFee / 100, 2)}\u00a0₼` }),
    // «illik ≈ {whole manat} ({müqavilə | sistem} {ha} ha)» from the backend (AN-179); out until the read answers. The
    // area is the one the backend's `areaBasis` names (Z-21 3 b), picked, not computed.
    tenure.leaseFee == null || schedule?.annualAmount == null
      ? null
      : t('land.tenure.annual', {
          amount: formatManat(schedule.annualAmount),
          basis: t(`land.tenure.basis.${schedule.areaBasis}`),
          area: haUpTo2(
            schedule.areaBasis === 'CONTRACT' && schedule.contractAreaM2 !== null
              ? schedule.contractAreaM2
              : schedule.areaM2,
          ),
        }),
    // «—» without a pay schedule (`leasePay || '—'`, P:10693); absent (hidden) left out.
    tenure.leasePay === undefined
      ? null
      : tenure.leasePay
        ? t(`land.tenure.pay.${tenure.leasePay}`)
        : '—',
    tenure.contractNo ? t('land.tenure.contractNo', { no: tenure.contractNo }) : null,
    // Always printed, «—» for a missing date, the long date form (`leaseTermStr`, P:10692, audit LND-04).
    t('land.tenure.contract', {
      start: tenure.leaseStart ? formatDateLong(tenure.leaseStart) : '—',
      end: tenure.leaseEnd ? formatDateLong(tenure.leaseEnd) : '—',
    }),
  ];
  return (
    <>
      {parts.filter(Boolean).join(' · ')}
      {/* Amber box under the value (P:554): 6 above, 12px #92400e on #fffbeb, #fde68a border, radius 8, 7px 10px. */}
      {schedule?.contractAreaDiff && schedule.contractAreaM2 !== null && (
        <span className="mt-1.5 block rounded-lg border border-warning-border bg-warning-tint px-2.5 py-[7px] text-[12px] leading-[1.5] font-normal text-warning-strong">
          {t('land.tenure.areaMismatch', {
            contract: haUpTo2(schedule.contractAreaM2),
            system: formatHectares(schedule.areaM2, { digits: 2 }),
          })}
        </span>
      )}
    </>
  );
}

/**
 * «Bu sezon su» (P:559-561, P:10698-10701): hours over the count and season start, from the irrigation read
 * `GET /v1/irrigation/parcels/{id}/season-water` (C 2.11). No cell without an irrigation this season
 * (`waterSznHas: irr.length > 0`, P:10699) or while the read has not answered.
 */
function SeasonWater({ parcel }: { parcel: Parcel }) {
  const { t } = useTranslation();
  const access = useAccess();
  const water = useSeasonWaterQuery(parcel.farmId, parcel.id).data;
  if (!water || water.count === 0) return null;
  const body = (
    <>
      <span className="block text-body font-semibold text-info">
        {t('land.detail.seasonWaterHours', { hours: formatUpTo(water.hoursMilli / 1000, 1) })}
      </span>
      <span className="mt-px block text-[11px] font-normal text-muted">
        {t('land.detail.seasonWaterSub', {
          count: water.count,
          date: water.seasonStartOn ? formatDate(water.seasonStartOn) : '—',
        })}
      </span>
    </>
  );
  return (
    <Attribute label={t('land.detail.seasonWater')}>
      {/* A link only for a role with the irrigation module; the others read it as text (owner Q115 b). */}
      {canSee(access, 'irrigation') ? (
        <Link
          // On its «Jurnal» tab (P:10701 `irTab jurnal`).
          to={`${MODULE_PATHS.irrigation}?tab=journal`}
          title={t('land.detail.seasonWaterTitle')}
          // A block button is as wide as its text in the prototype (188 at 1280, the cell width 154 at 390).
          className="block w-fit text-start"
        >
          {body}
        </Link>
      ) : (
        body
      )}
    </Attribute>
  );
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
  /** «Sahədəki materiallar» from the materials module (page slot, AN-182), under the material note (P:584). */
  fieldMaterials?: ReactNode;
  /** The empty-section chips (P:571-577), between the lease warning and the material note. */
  emptySections?: ReactNode;
};

/** Attribute grid of the kvartal card (LAND_SPEC 2.2): stored inputs and backend figures, formatted only. */
export function ParcelAttributes({
  parcel,
  tenure,
  varieties,
  fieldMaterials,
  emptySections,
}: ParcelAttributesProps) {
  const { t } = useTranslation();
  const { level3 } = useTerm(parcel.farmId);
  const sectionText = useSectionText(parcel);
  const waterSources = parcel.waterSources ?? [];
  // The landowner as the registry has it now, from the card (`ownerName`): a switched-off one is still named.
  const ownerName = tenure?.ownerName;
  const isLeased = tenure !== undefined && tenure.tenure !== 'OWNED';

  return (
    <div className="flex flex-col gap-[14px]">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {/* Prototype order starts with «Sortlar» (P:504-523). */}
        {varieties !== undefined && (
          <Attribute label={t('land.detail.varieties')}>{varieties}</Attribute>
        )}
        <Attribute label={t('land.detail.size')}>
          {/* Live trees, the capacity only when the kvartal is not full (P:10680, AN-274). */}
          {t(parcel.isBelowCapacity ? 'land.detail.sizeValueCapacity' : 'land.detail.sizeValue', {
            area: formatHectares(parcel.areaM2),
            trees: parcel.liveTreeCount === undefined ? '—' : formatNumber(parcel.liveTreeCount),
            capacity: formatNumber(parcel.treeCount),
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
        {/* «~{density} ağac/ha · bar ili: {year | əkmə yoxdur}» (P:10683); «—» without a density (P:7241). */}
        <Attribute label={t('land.detail.density')}>
          {`${
            parcel.densityPerHa == null
              ? '—'
              : t('land.detail.densityValue', { density: formatNumber(parcel.densityPerHa) })
          } · ${t('land.detail.bearingYear', {
            // Absent (the backend does not send it yet, AN-44) «—»; null = no planting.
            year:
              parcel.matureFrom === undefined
                ? '—'
                : (parcel.matureFrom ?? t('land.detail.noPlantingYear')),
          })}`}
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
        {waterSources.length > 0 && (
          <Attribute label={t('land.detail.waterSource')}>{waterSources.join(', ')}</Attribute>
        )}
        <SeasonWater parcel={parcel} />
        <Attribute label={t('land.detail.irrigation')}>
          {t(`land.irrigation.${parcel.irrigation ?? 'none'}`)}
        </Attribute>
        {/* «{who} · DD.MM.YYYY HH:MM», «—» for records without a creator (P:10705, AN-132). */}
        <Attribute label={t('land.detail.createdBy')}>
          {parcel.createdBy
            ? t('land.detail.createdByValue', {
                name: parcel.createdBy.name,
                at: formatDateTime(parcel.createdBy.at),
              })
            : '—'}
        </Attribute>
      </dl>
      {tenure && <LeaseExpiry tenure={tenure} />}
      {emptySections}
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
      {fieldMaterials}
      {parcel.rowGroups.length > 1 && (
        // 13px under the block above, a 1px rule and 12px inside (P:602; land note gate G-1).
        <div data-row-groups className="-mt-px border-t border-divider pt-3">
          <p className="mb-1.5 text-[11px] text-subtle">
            {t('land.detail.rowGroups', {
              Term3: level3,
              term3: level3.toLocaleLowerCase('az'),
            })}
          </p>
          <ul className="flex flex-wrap gap-[7px]">
            {parcel.rowGroups.map((group, index) => (
              <li
                key={index}
                className="rounded-[8px] border border-brand-100 bg-brand-50 px-[11px] py-[5px] text-[12px] font-semibold text-brand-800 tnum"
              >
                {t('land.detail.rowGroupChip', {
                  rows: formatNumber(group.rowCount),
                  length: formatMetres(group.lengthCm),
                })}
                {/* «· {n} seksiya» when the kvartal has sections (P:10704). */}
                {parcel.groupSectionCounts?.[index]
                  ? t('land.detail.rowGroupSections', {
                      count: parcel.groupSectionCounts[index],
                      term: level3.toLocaleLowerCase('az'),
                    })
                  : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
