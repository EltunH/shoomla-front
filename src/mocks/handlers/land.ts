import i18n from 'i18next';
import { http } from '../journal';
import { z } from 'zod';
import type { Role } from '@/features/auth';
import {
  irrigationSchema,
  materialUnitSchema,
  parcelStatusSchema,
  type Parcel,
  type ParcelPreviewRequest,
} from '@/features/land';
import { env } from '@/shared/config/env';
import { formatOrdinalAz } from '@/shared/lib/format';
import { db, withFigures } from '../db';
import {
  FARM_LIMITS,
  FARM_SETTINGS,
  FARMS,
  LAKES,
  newFarmSettings,
  type LakeSeed,
  PRODUCTS,
  STAMP,
  USERS,
} from '../fixtures';
import { groupSectionCounts, parcelRows, parcelRuleViolation } from '../land';
import { applyClips, parcelImpact } from '../parcelImpact';
import { createdNote, editNote, renumberNote } from '../parcelNotes';
import { parcelPreview, trellisPreview, validGroups } from '../parcelPreview';
import {
  maturityOf,
  parcelRowDetail,
  parcelRowList,
  parcelVarietyOverlay,
  treeFiguresOf,
  varietyFinder,
} from '../plantings';
import { apiError, ok, page } from '../respond';
import { askedFarmId, deleteRefusal, guard, toggleOnRequest, userFromRequest } from '../session';
import {
  geometryAmountViolation,
  segmentOf,
  tenureBodySchema,
  tenureCard,
  tenureViolation,
} from '../tenure';
import { parcelTimeline } from '../timeline';
import { ACCOUNTS, orgUsers } from '../users';

/** `CreateFarmRequestDTO` (BW8d5): `location?` not nullable. */
const farmCreateSchema = z.object({
  clientUuid: z.string().min(1),
  name: z.string().trim().min(1).max(200),
  location: z.string().max(200).optional(),
});

const timelineGroupSchema = z.enum(['ALL', 'FIELD_WORK', 'PLANTING', 'STRUCTURE']);

// Mock of /v1/farms, /v1/parcels, /v1/products, /v1/lakes following backend 3.03 / PLAN-land (LAND_SPEC section 4).
const v1 = `${env.apiBaseUrl}/v1`;
const ALL_ROLES: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'VIEWER',
  'AGRONOMIST',
  'OPERATOR',
];
// AGRONOMIST reads the whole land module (owner LND-27, AN-178); OPERATOR has none.
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER', 'AGRONOMIST'];
const WRITERS: readonly Role[] = ['OWNER', 'MANAGER'];
const LAKE_READERS: readonly Role[] = [...READERS, 'OPERATOR'];
// LAKES: Owner every letter, Manager / Operator R C U; the archive, restore and delete need VOID (farm-cells.ts:231).
const LAKE_WRITERS: readonly Role[] = ['OWNER', 'MANAGER', 'OPERATOR'];

/** The lake as `LakeResponseDTO` (keys absent on a seed = null / ACTIVE / no `sources`). */
const lakeDto = (lake: LakeSeed) => ({
  id: lake.id,
  createdAt: STAMP,
  updatedAt: lake.updatedAt ?? STAMP,
  farmId: lake.farmId,
  name: lake.name,
  capacity: null,
  source: lake.source,
  status: lake.status ?? 'ACTIVE',
  active: !lake.archived,
  volumeMilli: lake.volumeMilli ?? null,
  dimensions: lake.dimensions ?? null,
  note: lake.note ?? null,
  archiveReason: lake.archiveReason ?? null,
  archivedAt: lake.archivedAt ?? null,
  archivedById: lake.archivedById ?? null,
  sources: lake.sources ?? [],
});

/** Backend `LAKE_LIMIT` (land.constant.ts): 10^9 m³ in thousandths, 10 km a side, a 500-character note. */
const lakeDimensions = z.object({
  widthCm: z.number().int().min(1).max(1_000_000),
  lengthCm: z.number().int().min(1).max(1_000_000),
  depthCm: z.number().int().min(1).max(1_000_000),
});
const LAKE_VOLUME_MAX = 1_000_000_000_000;
const lakeVolume = z.number().int().min(1).max(LAKE_VOLUME_MAX);
const lakeSource = z.enum(['CANAL', 'WELL', 'RAIN', 'PUMP_FROM_LAKE']);
const lakeCreateBody = z.object({
  clientUuid: z.string().min(1),
  farmId: z.string(),
  name: z.string().trim().min(1).max(200),
  capacity: z.string().max(200).optional(),
  source: z.string().trim().max(200).optional(),
  status: z.enum(['PLANNED', 'UNDER_CONSTRUCTION', 'ACTIVE']).default('ACTIVE'),
  volumeMilli: lakeVolume.optional(),
  dimensions: lakeDimensions.optional(),
  note: z.string().trim().max(500).optional(),
  sources: z.array(lakeSource).optional(),
  parcelIds: z.array(z.string()).optional(),
});
const lakeUpdateBody = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  name: z.string().trim().min(1).max(200).optional(),
  capacity: z.string().max(200).optional(),
  source: z.string().trim().max(200).optional(),
  status: z.enum(['PLANNED', 'UNDER_CONSTRUCTION', 'ACTIVE']).optional(),
  active: z.boolean().optional(),
  archiveReason: z.string().trim().min(3).max(200).optional(),
  volumeMilli: lakeVolume.nullable().optional(),
  dimensions: lakeDimensions.nullable().optional(),
  note: z.string().trim().max(500).optional(),
  sources: z.array(lakeSource).optional(),
  parcelIds: z.array(z.string()).optional(),
});
/** `clientUuid` → the lake it created (3.0.5). */
const lakesByClient = new Map<string, string>();

/** A typed volume, or the dimensions with the volume the backend's trigger writes (half up to the litre). */
const volumeOf = (
  volumeMilli: number | null,
  dimensions: z.infer<typeof lakeDimensions> | null,
): Pick<LakeSeed, 'volumeMilli' | 'dimensions'> =>
  dimensions
    ? {
        dimensions,
        volumeMilli: Math.round(
          (dimensions.widthCm * dimensions.lengthCm * dimensions.depthCm) / 1000,
        ),
      }
    : { volumeMilli, dimensions: null };

/** AN-321: the served kvartals are the lake's farm's own, an archived one too (lake.service.ts `replaceServed`). */
const servedRefusal = (farmId: string, parcelIds: readonly string[] = []) =>
  parcelIds.every((id) => db.parcels.some((parcel) => parcel.id === id && parcel.farmId === farmId))
    ? null
    : apiError(422, 'VALIDATION', 'parcelIds must name live parcels of the lake’s farm', {
        rule: '3.10.5-fk',
        details: { field: 'parcelIds' },
      });

/** A lake name the farm already has (any case, archived lakes too) or a volume with dimensions. */
function lakeWriteRefusal(
  farmId: string,
  ownId: string | null,
  name: string,
  volumeMilli: number | null | undefined,
  dimensions: z.infer<typeof lakeDimensions> | null | undefined,
) {
  if (volumeMilli && dimensions) {
    return apiError(422, 'VALIDATION', 'Type the volume or give the dimensions, not both', {
      rule: '3.3.5-lake-volume',
      details: { field: 'dimensions' },
    });
  }
  if (dimensions && (volumeOf(null, dimensions).volumeMilli ?? 0) > LAKE_VOLUME_MAX) {
    return apiError(422, 'VALIDATION', 'The dimensions give a volume above the bound', {
      rule: '3.3.5-lake-volume',
      details: { field: 'dimensions' },
    });
  }
  const taken = LAKES.some(
    (lake) =>
      lake.farmId === farmId &&
      lake.id !== ownId &&
      lake.name.toLocaleLowerCase('az') === name.toLocaleLowerCase('az'),
  );
  return taken
    ? apiError(422, 'VALIDATION', 'This farm already has a lake with this name', {
        rule: '3.10.5-unique',
      })
    : null;
}

// `ParcelRowGroupDTO`; AN-21 / BR-40 extra: a group may come with `lengthCm: null` when it has trees per row, the
// length is derived below. `treesPerRow` is optional, not nullable (as the backend).
const rowGroupBody = z.object({
  rowCount: z.number().int().min(1),
  lengthCm: z.number().int().min(1).nullable(),
  treesPerRow: z.number().int().min(1).optional(),
});
const intervalBody = z.object({
  fromRow: z.number().int().nullable(),
  toRow: z.number().int().nullable(),
  perRowMilli: z.number().int().min(0).nullable(),
});
// AN-128: trellis material of the wizard's step 4. (inferred) names.
const trellisBody = z.object({
  wireRows: z.number().int().min(0).nullable(),
  cablesPerRow: z.number().int().min(0).nullable(),
  lines: z.array(
    z.object({
      group: z.number().int(),
      key: z.string(),
      isOff: z.boolean(),
      quantityMilli: z.number().int().min(0).nullable(),
      note: z.string().max(200).nullable(),
      intervals: z.array(intervalBody).nullable(),
    }),
  ),
  custom: z.array(
    z.object({
      name: z.string().max(200),
      unit: materialUnitSchema,
      perRowMilli: z.number().int().min(0).nullable(),
      rows: z.string().max(50),
      intervals: z.array(intervalBody).nullable(),
    }),
  ),
});
const nullableSize = (max: number) => z.number().int().min(1).max(max).nullable();
/** Every number of a preview a safe integer (the contract's `int()` figures). */
const holdsFigures = (value: unknown): boolean =>
  typeof value === 'number'
    ? Number.isSafeInteger(value)
    : typeof value !== 'object' || value === null || Object.values(value).every(holdsFigures);
const previewBody = z.object({
  farmId: z.string(),
  productId: z.string(),
  parcelId: z.string().nullable(),
  position: z.number().int().nullable(),
  rowSpacingCm: nullableSize(10_000),
  treeSpacingCm: nullableSize(10_000),
  rowGroups: z.array(
    z.object({
      rowCount: nullableSize(10_000),
      lengthCm: nullableSize(1_000_000),
      treesPerRow: nullableSize(100_000),
    }),
  ),
  sectionLengthsCm: z.array(z.number().int().min(0)).nullable(),
  sectionGapCm: z.number().int().min(0),
  trellis: trellisBody.nullable(),
}) satisfies z.ZodType<ParcelPreviewRequest>;
const sectionsBody = z.array(z.number().int().min(1)).min(1).max(100);
/** `CreateParcelRequestDTO` (BW8e3): no optional key is nullable; `trellis` is its own write (owner Q526 a). */
const createBody = z.object({
  clientUuid: z.string(),
  farmId: z.string(),
  productId: z.string(),
  position: z.number().int().min(1).optional(),
  rowSpacingCm: z.number().int().min(1),
  treeSpacingCm: z.number().int().min(1),
  rowGroups: z.array(rowGroupBody).min(1).max(100),
  sectionLengthsCm: sectionsBody.optional(),
  // Optional with the backend's default 0 (openapi `CreateParcelRequestDTO`).
  sectionGapCm: z.number().int().min(0).default(0),
  irrigation: irrigationSchema.optional(),
  lakeId: z.string().optional(),
  startPoint: z.string().trim().min(1).max(200),
  materialNote: z.string().max(200).optional(),
  tenure: tenureBodySchema.optional(),
});
/** `UpdateParcelRequestDTO` (BW8e3): `null` clears irrigation, the lake and the sections, `''` the note. */
const updateBody = z.object({
  farmId: z.string(),
  updatedAt: z.string(),
  productId: z.string().optional(),
  rowSpacingCm: z.number().int().min(1).optional(),
  treeSpacingCm: z.number().int().min(1).optional(),
  rowGroups: z.array(rowGroupBody).min(1).max(100).optional(),
  sectionLengthsCm: sectionsBody.nullable().optional(),
  sectionGapCm: z.number().int().min(0).optional(),
  irrigation: irrigationSchema.nullable().optional(),
  lakeId: z.string().nullable().optional(),
  startPoint: z.string().trim().min(1).max(200).optional(),
  materialNote: z.string().max(200).optional(),
  status: parcelStatusSchema.optional(),
  applyImpact: z.boolean().optional(),
  // BR-37 extra (owner Q459 a, Q523 a): why a parcel is archived; the backend has no such key yet.
  archiveReason: z.string().optional(),
});
/** POST /parcels/{id}/trellis (BR-41, owner Q526 a; frontend path): wizard step 4 after the create. */
const trellisWriteBody = trellisBody.extend({ clientUuid: z.string(), farmId: z.string() });

const ruleError = (rule: string, message: string) => apiError(422, 'VALIDATION', message, { rule });

/**
 * A lake the parcel may name: live, active, of the same farm (the backend's `assertUsable`, 3.10.5-fk on `lakeId`); the
 * mock's switched-off lake is `archived`.
 */
const lakeRefusal = (lakeId: string, farmId: string) =>
  LAKES.some((lake) => lake.id === lakeId && lake.farmId === farmId && !lake.archived)
    ? null
    : apiError(422, 'VALIDATION', 'Unknown lake', {
        rule: '3.10.5-fk',
        details: { field: 'lakeId' },
      });

type GroupBody = z.infer<typeof rowGroupBody>;

/** AN-21: an empty length is trees per row × tree spacing; null when neither is known. */
function withLengths(groups: GroupBody[], treeSpacingCm: number) {
  const derived = groups.map((group) => ({
    rowCount: group.rowCount,
    treesPerRow: group.treesPerRow ?? null,
    lengthCm: group.lengthCm ?? (group.treesPerRow ?? 0) * treeSpacingCm,
  }));
  return derived.every((group) => group.lengthCm > 0) ? derived : null;
}

/** Parcels of the same fruit in the orchard: the position is counted inside this group (LAND_SPEC L-20). */
const siblingsOf = (farmId: string, productId: string) =>
  db.parcels.filter((parcel) => parcel.farmId === farmId && parcel.productId === productId);

// AN-24: the list and card carry the tenure type, which the real backend only has on /tenure.
const tenureKeys = (parcel: Parcel) => ({
  groupSectionCounts: groupSectionCounts(parcel),
  tenure: tenureCard(parcel.id).tenure,
});

/** The open season of the parcel's fruit: its first day, null without one. */
const seasonStartOf = (parcel: Parcel) =>
  db.seasons.find(
    (item) => item.farmId === parcel.farmId && item.productId === parcel.productId && !item.endOn,
  )?.startOn ?? null;

/**
 * `GET /v1/irrigation/parcels/{parcelId}/season-water` (openapi `SeasonWaterDTO`, backend `cdf4568`, C 2.11): the
 * completed water lines with a fact and the live «Suvarma & Göllər» logs since the open season of the parcel's fruit
 * began (`irrigation_facts`, W12-11: the module's logs count, unlike the prototype's P:10698); no open season =
 * `seasonStartOn` null and zeros.
 */
function seasonWater(parcel: Parcel) {
  const seasonStartOn = seasonStartOf(parcel);
  const water = db.workEntries.filter(
    (entry) =>
      entry.parcelId === parcel.id &&
      entry.status === 'COMPLETED' &&
      entry.water !== null &&
      seasonStartOn !== null &&
      entry.businessDate >= seasonStartOn,
  );
  const logs = db.irrigationLogs.filter(
    (log) =>
      log.parcelId === parcel.id &&
      log.cancelledAt === null &&
      seasonStartOn !== null &&
      log.irrigatedOn >= seasonStartOn,
  );
  return {
    seasonStartOn,
    count: water.length + logs.length,
    hoursMilli:
      water.reduce((sum, entry) => sum + (entry.water?.hoursMilli ?? 0), 0) +
      logs.reduce((sum, log) => sum + log.hoursMilli, 0),
  };
}

/**
 * What the backend adds to the single parcel read for the detail cells (S3 B15a): the bearing year (AN-44) and the lakes that water it (AN-180: its own lake and every lake listing it,
 * archived ones left out, each name once, P:10695-10697). «Bu sezon su» is its own read (`seasonWater`).
 */
function parcelDetail(parcel: Parcel) {
  const seasonStart = seasonStartOf(parcel);
  const lakes = LAKES.filter(
    (lake) => !lake.archived && (lake.id === parcel.lakeId || lake.parcelIds?.includes(parcel.id)),
  ).sort((a, b) => Number(b.id === parcel.lakeId) - Number(a.id === parcel.lakeId));
  const names = [...new Set(lakes.map((lake) => lake.name))];
  return {
    matureFrom: maturityOf(
      parcel.id,
      db.plantings,
      db.maturityOverrides,
      Number(seasonStart?.slice(0, 4) ?? new Date().getFullYear()),
    ).matureFrom,
    waterSources: names,
  };
}

/**
 * AN-17 (inferred): the records that keep a kvartal from a hard delete (P:13225-13229): its plantings, work entries,
 * priced field material (the wizard's own unpriced structure lines belong to the kvartal and go with it) and finance
 * records with a line on it.
 */
function parcelLinks(parcel: { id: string; farmId: string }) {
  return {
    plantings: db.plantings.filter((item) => item.parcelId === parcel.id).length,
    workEntries: db.workEntries.filter(
      (entry) => entry.parcelId === parcel.id && entry.farmId === parcel.farmId,
    ).length,
    materials: db.fieldMaterials.filter(
      (item) => item.parcelId === parcel.id && item.unitPrice != null,
    ).length,
    financeRecords: db.financeEvents.filter((event) =>
      (event.lines ?? []).some((line) => line.parcelId === parcel.id),
    ).length,
  };
}

function findParcel(id: unknown, farmId: string | null) {
  return db.parcels.find((parcel) => parcel.id === id && parcel.farmId === farmId);
}

/** `note`: the backend's change summary (AN-133). */
function addHistory(
  parcelId: string,
  action: string,
  request: Request,
  note: string | null = null,
) {
  const entry = {
    id: `h-${crypto.randomUUID()}`,
    action,
    at: new Date().toISOString(),
    actorName: userFromRequest(request)?.name ?? '—',
    note,
  };
  db.parcelHistory.set(parcelId, [entry, ...(db.parcelHistory.get(parcelId) ?? [])]);
}

/** BR-40: a group's length that cannot be derived is named (`rowGroups.{i}.lengthCm`, BE parcel.service.ts). */
const noLength = (groups: readonly GroupBody[]) =>
  apiError(422, 'VALIDATION', 'A row group needs a length or trees per row', {
    details: {
      field: `rowGroups.${String(groups.findIndex((group) => !group.lengthCm && !group.treesPerRow))}.lengthCm`,
    },
  });

const farmIdOf = askedFarmId;
const pageParams = (request: Request) => {
  const params = new URL(request.url).searchParams;
  return {
    page: Math.max(1, Number(params.get('page') ?? 1)),
    limit: Math.min(100, Math.max(1, Number(params.get('limit') ?? 20))),
  };
};

function paged(rows: unknown[], request: Request) {
  const { page: pageNumber, limit } = pageParams(request);
  const start = (pageNumber - 1) * limit;
  return page(rows.slice(start, start + limit), { page: pageNumber, limit, total: rows.length });
}

/**
 * `ParcelResponseDTO` of a stored parcel: the archive keys always there, no `rowLengthCm` / capacity flag (request R-2 of
 * slice B1); `treesPerRow` null when not recorded.
 */
function parcelDto<T extends Parcel>(parcel: T) {
  const {
    rowLengthCm: _length,
    isBelowCapacity: _flag,
    createdBy: _by,
    groupSectionCounts: _sections,
    ...row
  } = parcel;
  return {
    ...row,
    productName: parcel.productName ?? null,
    rowGroups: parcel.rowGroups.map((group) => ({
      ...group,
      treesPerRow: group.treesPerRow ?? null,
    })),
    archiveReason: parcel.archiveReason ?? null,
    archivedAt: parcel.archivedAt ?? null,
    archivedBy: parcel.archivedBy ?? null,
    archivedById: parcel.archivedBy
      ? (USERS.find((user) => user.name === parcel.archivedBy)?.id ?? null)
      : null,
  };
}

/** Live trees and the capacity flag of a parcel (AN-274). */
const treeFigures = (parcel: Parcel) => treeFiguresOf(parcel, db.plantings, db.losses);
const liveTreesOf = (parcels: Parcel[]) =>
  parcels.reduce((sum, parcel) => sum + treeFigures(parcel).liveTreeCount, 0);

/** Rollup figures over the active parcels of the given orchards (AN-158, AN-22, AN-274). */
function rollupOf(farmIds: string[]) {
  const active = db.parcels.filter((p) => farmIds.includes(p.farmId) && p.status === 'ACTIVE');
  const areaM2 = active.reduce((sum, parcel) => sum + parcel.areaM2, 0);
  const ownedM2 = active
    .filter((parcel) => tenureCard(parcel.id).tenure === 'OWNED')
    .reduce((sum, parcel) => sum + parcel.areaM2, 0);
  return {
    parcelCount: active.length,
    areaM2,
    treeCount: active.reduce((sum, parcel) => sum + parcel.treeCount, 0),
    liveTreeCount: liveTreesOf(active),
    ownedAreaM2: ownedM2,
    leasedAreaM2: areaM2 - ownedM2,
  };
}

/** `FarmResponseDTO` of a farm the create answers (BW8d5); the mock keeps no stamps of its own, so they are now. */
function farmView(
  farm: { id: string; name: string; status: 'ACTIVE' | 'ARCHIVED' },
  location: string | null,
) {
  const stamp = new Date().toISOString();
  const { parcelCount, areaM2, treeCount, liveTreeCount, ownedAreaM2, leasedAreaM2 } = rollupOf([
    farm.id,
  ]);
  const { id, name, status } = farm;
  return {
    id,
    createdAt: stamp,
    updatedAt: stamp,
    name,
    location,
    status,
    parcelCount,
    areaM2,
    treeCount,
    liveTreeCount,
    ownedAreaM2,
    leasedAreaM2,
  };
}

/** The parcel list order: the fruit groups in product order, then the position inside the group. */
const listOrder = (a: Parcel, b: Parcel) =>
  PRODUCTS.findIndex((product) => product.id === a.productId) -
    PRODUCTS.findIndex((product) => product.id === b.productId) ||
  (a.position ?? 0) - (b.position ?? 0);

const decimal = (value: number) => String(value).replace('.', ',');
/** A file-name word from any text the owner typed: lower case, plain Latin letters and digits, «-» between. */
const slug = (text: string) =>
  text
    .toLocaleLowerCase('az')
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * NOT IN BACKEND YET (AN-156): the kvartal list file (P:14254-14256). Every parcel of the scope, archived ones too
 * («arxiv»): per orchard the active ones in list order, then its archived ones (the screen's order). Irrigation and
 * tenure as the parcel detail reads them (owner Q133 a, not the prototype's kvartal fields), planted live trees and
 * capacity as the land reads give them, the sorts with live trees. The level 2 word (header, file name) is the
 * orchard's own term, under «Bütün bağlar» the base term like every «Bütün bağlar» screen (`useTerm`); each row names
 * its parcel in its own orchard's term (owner Q132 b). Without money «İcarə haqqı (₼/ha)» is dropped (P:14236).
 */
export function kvartalCsv(
  farms: readonly { id: string; name: string }[],
  isOneFarm: boolean,
  money: boolean,
) {
  const az = i18n.getFixedT('az');
  const base = az('farm.terms.level2');
  const termOf = (farmId: string) => FARM_SETTINGS[farmId]?.terminologyL2 ?? base;
  const term = isOneFarm && farms[0] ? termOf(farms[0].id) : base;
  const head = [
    'Bağ',
    term,
    'Məhsul',
    'Sahə (ha)',
    'Cərgə',
    'Ağac (əkilmiş)',
    'Tutum (ağac)',
    'Sortlar',
    'Suvarma',
    'İstifadə',
    'Torpaq sahibi',
    'Müqavilə sahəsi (ha)',
    'İcarə haqqı (₼/ha)',
    'Status',
  ];
  const body = farms.flatMap((farm) =>
    parcelStatusSchema.options.flatMap((status) =>
      db.parcels
        .filter((parcel) => parcel.farmId === farm.id && parcel.status === status)
        .sort(listOrder)
        .map((parcel) => {
          const own = termOf(farm.id);
          const tenure = tenureCard(parcel.id);
          const contractAreaM2 = tenure.contractAreaM2 ?? 0;
          const leaseFee = tenure.leaseFee ?? 0;
          return [
            farm.name,
            parcel.position === null
              ? own
              : az('land.parcelLabel', {
                  ordinal: formatOrdinalAz(parcel.position),
                  n: parcel.position,
                  term: own.toLocaleLowerCase('az'),
                }),
            PRODUCTS.find((product) => product.id === parcel.productId)?.name ?? '',
            decimal(Number((parcel.areaM2 / 10_000).toFixed(2))),
            // A kvartal with no row writes a blank cell (`kv.rows || ''`, P:14256; gate G-16).
            parcel.rowCount ? String(parcel.rowCount) : '',
            String(treeFigures(parcel).liveTreeCount),
            String(parcel.treeCount),
            (parcelVarietyOverlay(parcel, db.plantings, db.losses).liveVarieties ?? []).join(', '),
            parcel.irrigation ? az(`land.irrigation.${parcel.irrigation}`) : '',
            az(`land.tenure.types.${tenure.tenure}`),
            db.parties.find((party) => party.id === tenure.ownerPartyId)?.name ?? '',
            contractAreaM2 > 0 ? decimal(contractAreaM2 / 10_000) : '',
            leaseFee > 0 ? decimal(leaseFee / 100) : '',
            status === 'ARCHIVED' ? 'arxiv' : 'aktiv',
          ];
        }),
    ),
  );
  const drop = money ? -1 : head.indexOf('İcarə haqqı (₼/ha)');
  return {
    name: `${slug(term) || slug(base)}-siyahisi`,
    rows: [head, ...body].map((line) => line.filter((_, index) => index !== drop)),
  };
}

export const landHandlers = [
  http.get(`${v1}/farms/:id`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    // Every demo farm, also the empty Test Bağı (f3) of yeni@ that stays outside FARMS (seed S-1, B12a).
    const farm = USERS.flatMap((user) => user.farms).find(
      (candidate) => candidate.id === params.id,
    );
    if (!farm) return apiError(404, 'NOT_FOUND', 'Farm not found');
    return ok(farmView(farm, null));
  }),

  // «Yeni bağ» (3.03-land.md:39 S M, U3 a user who holds every orchard; AN-155), as BE farm.service.ts:66-115 (BW8d5):
  // a caller without every farm 403 `FORBIDDEN_SCOPE`; the same `clientUuid` again returns the farm it created, even
  // with the limit full by now; the organisation's farm limit a 422 `R-51` `details.farmLimit` (3.03:136; mock limits in
  // FARM_LIMITS). The backend has no used-name rule (request R-4 of slice B1).
  http.post(`${v1}/farms`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const creator = userFromRequest(request);
    if (!creator || creator.farmIds.length > 0)
      return apiError(403, 'FORBIDDEN_SCOPE', 'Creating a farm needs access to every farm');
    const body = farmCreateSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const name = body.data.name.trim();
    const org = orgUsers(creator.id);
    const orgFarms = [
      ...new Map(org.flatMap((user) => user.farms).map((farm) => [farm.id, farm])).values(),
    ];
    const earlier = orgFarms.find(
      (farm) => farm.id === db.createdByClient.get(body.data.clientUuid),
    );
    // A retry carries the same body, so the same location.
    if (earlier) return ok(farmView(earlier, body.data.location?.trim() || null), 201);
    const limit = FARM_LIMITS[ACCOUNTS[creator.id]?.orgId ?? ''] ?? 1;
    if (orgFarms.filter((farm) => farm.status === 'ACTIVE').length >= limit) {
      return apiError(422, 'VALIDATION', 'Farm limit reached', {
        rule: 'R-51',
        details: { farmLimit: limit },
      });
    }
    const farm = { id: `f-${crypto.randomUUID()}`, name, status: 'ACTIVE' as const };
    const holders = org.filter((user) => user.farmIds.length === 0);
    // The demo organisation's users share FARMS, which the finance, plantings and Tara mocks read too.
    if (holders.some((user) => user.farms === FARMS)) FARMS.push(farm);
    for (const user of holders) if (user.farms !== FARMS) user.farms = [...user.farms, farm];
    FARM_SETTINGS[farm.id] = { ...newFarmSettings(), updatedAt: new Date().toISOString() };
    const location = body.data.location?.trim() || null;
    db.createdByClient.set(body.data.clientUuid, farm.id);
    return ok(farmView(farm, location), 201);
  }),

  http.get(`${v1}/parcels`, async ({ request }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    // Both statuses, as the backend (no `status` filter, `parcel-list-query.dto.ts:5-10`; BW8e1); deleted ones gone.
    const rows = db.parcels.filter((parcel) => parcel.farmId === farmId).sort(listOrder);
    // The list item also carries its live sorts and variety band (AN-41, AN-19, AN-40); the card read does not.
    return paged(
      rows.map((parcel) => ({
        ...parcelDto(parcel),
        ...tenureKeys(parcel),
        ...parcelVarietyOverlay(parcel, db.plantings, db.losses),
        liveTreeCount: treeFigures(parcel).liveTreeCount,
      })),
      request,
    );
  }),

  // Before `/parcels/:id`, so «groups» is not read as a parcel id. Totals over every active parcel of each fruit group.
  http.get(`${v1}/parcels/groups`, async ({ request }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    if (!farmId) return apiError(422, 'VALIDATION', 'farmId is required');
    const active = db.parcels.filter((p) => p.farmId === farmId && p.status === 'ACTIVE');
    return ok(
      PRODUCTS.map((product) => ({
        productId: product.id,
        parcels: active.filter((parcel) => parcel.productId === product.id),
      }))
        .filter(({ parcels }) => parcels.length > 0)
        .map(({ productId, parcels }) => ({
          productId,
          productName: PRODUCTS.find((product) => product.id === productId)?.name ?? '',
          parcelCount: parcels.length,
          areaM2: parcels.reduce((sum, parcel) => sum + parcel.areaM2, 0),
          treeCount: parcels.reduce((sum, parcel) => sum + parcel.treeCount, 0),
          liveTreeCount: liveTreesOf(parcels),
        })),
    );
  }),

  // Before `/parcels/:id`. The land sort finder (AN-19, inferred): the orchard's live sorts and, with `variety`, the
  // parcels and rows that hold it; archived parcels included (P:10833, P:10840). RBAC as the parcel list. Without
  // `farmId`: every orchard of the requester, in its order («Bütün bağlar», AN-22, P:10598).
  http.get(`${v1}/parcels/variety-finder`, async ({ request }) => {
    const denied = await guard(request, ALL_ROLES);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    const farmIds = farmId
      ? [farmId]
      : (userFromRequest(request)?.farms.map((farm) => farm.id) ?? []);
    return ok(
      varietyFinder(
        // An orchard with no active parcel is out of the scope, its archived sorts too (`bagIdsL`, P:10596; gate G-1).
        farmIds.flatMap((id) => {
          const parcels = db.parcels.filter((parcel) => parcel.farmId === id);
          return parcels.some((parcel) => parcel.status === 'ACTIVE') ? parcels : [];
        }),
        db.plantings,
        db.losses,
        new URL(request.url).searchParams.get('variety'),
      ),
    );
  }),

  http.get(`${v1}/parcels/:id`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const farmId = farmIdOf(request);
    // Without `farmId`: the parcel of any orchard of the requester («Bütün bağlar» detail, AN-22).
    const own = userFromRequest(request)?.farms.map((farm) => farm.id) ?? [];
    const parcel =
      farmId === null
        ? db.parcels.find((item) => item.id === params.id && own.includes(item.farmId))
        : findParcel(params.id, farmId);
    return parcel
      ? ok({
          ...parcelDto(parcel),
          ...tenureKeys(parcel),
          ...parcelDetail(parcel),
          createdBy: parcel.createdBy ?? null,
          liveTreeCount: treeFigures(parcel).liveTreeCount,
        })
      : apiError(404, 'NOT_FOUND', 'Parcel not found');
  }),

  // «Bu sezon su» (openapi `GET /v1/irrigation/parcels/{parcelId}/season-water`): the land read is enough (BE
  // irrigation-journal.controller.ts:118-120, C 2.11).
  http.get(`${v1}/irrigation/parcels/:parcelId/season-water`, async ({ request, params }) => {
    const denied = await guard(request, READERS, { module: 'orchards' });
    if (denied) return denied;
    const parcel = findParcel(params.parcelId, farmIdOf(request));
    return parcel ? ok(seasonWater(parcel)) : apiError(404, 'NOT_FOUND', 'Parcel not found');
  }),

  http.get(`${v1}/parcels/:id/rows`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const parcel = findParcel(params.id, farmIdOf(request));
    return parcel ? ok(parcelRows(parcel)) : apiError(404, 'NOT_FOUND', 'Parcel not found');
  }),

  // AN-19 rows card, one line per row (S3 B16a, inferred).
  http.get(`${v1}/parcels/:id/row-list`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const parcel = findParcel(params.id, farmIdOf(request));
    return parcel
      ? ok(parcelRowList(parcel, db.plantings, db.losses))
      : apiError(404, 'NOT_FOUND', 'Parcel not found');
  }),

  // AN-188 row card «Cərgə N» (S3 B16b, inferred); a row the kvartal does not have is not found.
  http.get(`${v1}/parcels/:id/rows/:n`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const parcel = findParcel(params.id, farmIdOf(request));
    const row = Number(params.n);
    if (!parcel || !Number.isInteger(row) || row < 1 || row > parcel.rowCount)
      return apiError(404, 'NOT_FOUND', 'Row not found');
    return ok(parcelRowDetail(parcel, db.plantings, db.losses, row));
  }),

  // AN-183 merged timeline (every reader sees every kind, owner Q117 a).
  http.get(`${v1}/parcels/:id/timeline`, async ({ request, params }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const parcel = findParcel(params.id, farmIdOf(request));
    if (!parcel) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    const group = timelineGroupSchema.safeParse(new URL(request.url).searchParams.get('group'));
    if (!group.success) return apiError(422, 'VALIDATION', 'Unknown group');
    const { page: pageNumber, limit } = pageParams(request);
    return ok(parcelTimeline(parcel, group.data, pageNumber, limit));
  }),

  http.post(`${v1}/parcels/preview`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = previewBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    // A figure past 2^53 − 1 (an area of a 1e12 m row spacing) is none the backend can hold: refused, the wizard shows
    // «—» as for any failed read (gate FX5 G-9).
    const answer = (preview: ReturnType<typeof parcelPreview>) =>
      holdsFigures(preview)
        ? ok(preview)
        : apiError(422, 'VALIDATION', 'A figure passes what the register can hold');
    const edited = body.data.parcelId ? findParcel(body.data.parcelId, body.data.farmId) : null;
    if (edited)
      return answer(parcelPreview(body.data, { position: edited.position, positionCount: 0 }));
    const count = siblingsOf(body.data.farmId, body.data.productId).length + 1;
    const position = Math.min(Math.max(1, body.data.position ?? count), count);
    return answer(parcelPreview(body.data, { position, positionCount: count }));
  }),

  http.post(`${v1}/parcels`, async ({ request }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = createBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));

    const existing = db.parcels.find(
      (parcel) => parcel.id === db.createdByClient.get(body.data.clientUuid),
    );
    if (existing) return ok(parcelDto(existing), 201); // idempotent retry
    const product = PRODUCTS.find((p) => p.id === body.data.productId);
    if (product?.farmId !== body.data.farmId) {
      return apiError(422, 'VALIDATION', 'Unknown product', {
        rule: '3.10.5-fk',
        details: { field: 'productId' },
      });
    }
    // A lake is checked whenever the key is sent (BE parcel.service.ts:163-164).
    const lake =
      body.data.lakeId === undefined ? null : lakeRefusal(body.data.lakeId, body.data.farmId);
    if (lake) return lake;
    const rowGroups = withLengths(body.data.rowGroups, body.data.treeSpacingCm);
    if (!rowGroups) return noLength(body.data.rowGroups);
    const { clientUuid, tenure, position: asked, ...sent } = body.data;
    const fields = {
      ...sent,
      irrigation: sent.irrigation ?? null,
      lakeId: sent.lakeId ?? null,
      sectionLengthsCm: sent.sectionLengthsCm ?? null,
      materialNote: sent.materialNote ? sent.materialNote : null,
    };
    const violation = parcelRuleViolation({ ...fields, rowGroups });
    if (violation) return ruleError(violation, `Rule ${violation} violated`);

    // A tenure refusal writes no parcel (the backend rolls the create back, tenure.service.ts:105-110).
    const segment = tenure ? segmentOf(tenure) : null;
    if (
      segment &&
      (segment.leaseFee !== null || segment.leasePay !== null) &&
      !toggleOnRequest(request, 'finance.SEE_MONEY', [body.data.farmId])
    ) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Not allowed on this farm');
    }
    if (segment) {
      const tenureError = tenureViolation(segment, body.data.farmId);
      if (tenureError) return tenureError;
    }

    const siblings = siblingsOf(fields.farmId, fields.productId);
    const last = Math.max(0, ...siblings.map((parcel) => parcel.position ?? 0)) + 1;
    const position = asked === undefined ? last : Math.min(asked, last);
    const now = new Date().toISOString();
    const created = withFigures({
      ...fields,
      // The product's name of the moment of writing (R-25, AN-280); a later rename or delete leaves it.
      productName: product.name,
      rowGroups,
      id: `prc-${crypto.randomUUID()}`,
      position,
      status: 'ACTIVE',
      createdBy: { name: userFromRequest(request)?.name ?? '—', at: now },
      createdAt: now,
      updatedAt: now,
    });
    db.createdByClient.set(clientUuid, created.id);
    // Insert-between: the later parcels of the fruit group move one place down (L-20).
    const shifted = new Set(
      siblings.filter((parcel) => (parcel.position ?? 0) >= position).map((parcel) => parcel.id),
    );
    db.parcels = [
      ...db.parcels.map((parcel) =>
        shifted.has(parcel.id) ? { ...parcel, position: (parcel.position ?? 0) + 1 } : parcel,
      ),
      created,
    ];
    db.parcels
      .filter((parcel) => shifted.has(parcel.id))
      .forEach((parcel) => {
        const moved = parcel.position ?? 0;
        addHistory(parcel.id, 'UPDATED', request, renumberNote(moved - 1, moved));
      });
    if (segment && segment.tenure !== 'OWNED') {
      db.tenures.set(created.id, { ...segment, updatedAt: now });
    }
    addHistory(created.id, 'CREATED', request, createdNote(created));
    return ok(parcelDto(created), 201);
  }),

  // BR-41 (owner Q526 a, AN-128; frontend path): wizard step 4 of a created parcel, its trellis lines become stock
  // «sahədə» records of the parcel.
  http.post(`${v1}/parcels/:id/trellis`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const body = trellisWriteBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { clientUuid, farmId, ...trellis } = body.data;
    const parcel = findParcel(params.id, farmId);
    if (!parcel) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    // The same `clientUuid` answers the records its first call wrote (BR-41).
    const written = db.createdByClient.get(clientUuid);
    if (written !== undefined) {
      const ids = written.split(',');
      return ok({ records: ids.filter((id) => id !== '').length }, 201);
    }
    const groups = parcel.rowGroups.map((group) => ({
      ...group,
      treesPerRow: group.treesPerRow ?? null,
    }));
    const material = trellisPreview(
      trellis,
      validGroups(groups, parcel.treeSpacingCm),
      parcel.sectionLengthsCm,
    );
    if (!material.isValid) {
      return apiError(422, 'VALIDATION', 'Trellis intervals are invalid', {
        rule: 'AN-128-intervals',
      });
    }
    const records = material.records.map((record) => ({
      id: `fm-${crypto.randomUUID()}`,
      parcelId: parcel.id,
      ...record,
    }));
    db.fieldMaterials.push(...records);
    db.createdByClient.set(clientUuid, records.map((record) => record.id).join(','));
    return ok({ records: records.length }, 201);
  }),

  // AN-17 (inferred): the linked-record counts behind «Sil».
  http.get(`${v1}/parcels/:id/links`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    const parcel = findParcel(params.id, farmIdOf(request));
    if (!parcel) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    return ok(parcelLinks(parcel));
  }),

  // DELETE /v1/parcels/{id}: 200 with the row. The backend's only refusal is 422 3.3.5-fuel, a pending work row with
  // fuel issued (BE parcel.service.ts:314); it then cascades the plantings and their losses (BR-35). The mock keeps
  // §46 instead: 409 LOCKED with the linked counts (AN-17, the BR-35 extra), no cascade.
  http.delete(`${v1}/parcels/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    // Bağlar & Torpaq «Silə bilər» (owner Q580 a; BG1b G-31).
    const off = deleteRefusal(request, 'orchards.DELETE');
    if (off) return off;
    const parcel = findParcel(params.id, farmIdOf(request));
    if (!parcel) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    const pending = new Set(
      db.workEntries
        .filter((entry) => entry.parcelId === parcel.id && entry.status === 'PENDING')
        .map((entry) => entry.id),
    );
    const fuel = db.fuelMoves.filter(
      (move) => move.workEntryId !== null && pending.has(move.workEntryId),
    );
    if (fuel.length > 0) {
      return apiError(
        422,
        'VALIDATION',
        'Fuel was issued to a pending work row on this parcel: complete the row first',
        {
          rule: '3.3.5-fuel',
          details: {
            workEntryIds: [...new Set(fuel.map((issue) => issue.workEntryId))],
            fuelDocNos: fuel.map((issue) => issue.docNo),
          },
        },
      );
    }
    const links = parcelLinks(parcel);
    if (Object.values(links).some((count) => count > 0)) {
      // A state race: the proposed 409 `STALE_UPDATE` rule `3.3.5-linked` (FINAL BR-35; FF-c-4).
      return apiError(409, 'STALE_UPDATE', 'The parcel has linked records', {
        rule: '3.3.5-linked',
        details: links,
      });
    }
    db.parcels = db.parcels.filter((item) => item.id !== parcel.id);
    db.fieldMaterials = db.fieldMaterials.filter((item) => item.parcelId !== parcel.id);
    db.tenures.delete(parcel.id);
    return ok(parcelDto(parcel));
  }),

  http.patch(`${v1}/parcels/:id`, async ({ request, params }) => {
    const denied = await guard(request, WRITERS);
    if (denied) return denied;
    // The archive is the kvartal's delete: Bağlar & Torpaq «Silə bilər» (owner Q580 a; BG1b G-31).
    const asked = (await request
      .clone()
      .json()
      .catch(() => null)) as { status?: unknown } | null;
    const off = asked?.status === 'ARCHIVED' ? deleteRefusal(request, 'orchards.DELETE') : null;
    if (off) return off;
    const body = updateBody.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const current = findParcel(params.id, body.data.farmId);
    if (!current) return apiError(404, 'NOT_FOUND', 'Parcel not found');
    if (current.updatedAt !== body.data.updatedAt) {
      return apiError(409, 'STALE_UPDATE', 'Parcel was changed by someone else');
    }

    // The stale updatedAt in `changes` is replaced by the new stamp below.
    const {
      farmId,
      rowGroups: groups,
      applyImpact: isConfirmed,
      archiveReason,
      materialNote,
      ...changes
    } = body.data;
    // AN-17: an archive needs a reason of at least 3 characters (P:13239); a restore clears the stamps.
    const isArchiving = changes.status === 'ARCHIVED' && current.status !== 'ARCHIVED';
    const reason = (archiveReason ?? '').trim();
    if (isArchiving && reason.length < 3) {
      return apiError(422, 'VALIDATION', 'An archive needs a reason', {
        details: { field: 'archiveReason' },
      });
    }
    const stamps = isArchiving
      ? {
          archivedAt: new Date().toISOString(),
          archivedBy: userFromRequest(request)?.name ?? '—',
          archiveReason: reason,
        }
      : changes.status === 'ACTIVE'
        ? { archivedAt: null, archivedBy: null, archiveReason: null }
        : {};
    const rowGroups = groups
      ? withLengths(groups, changes.treeSpacingCm ?? current.treeSpacingCm)
      : current.rowGroups;
    if (!rowGroups) return noLength(groups ?? []);
    // A lake is checked only when it changes: a kept lake switched off since stays (BE parcel.service.ts:258-259).
    if (changes.lakeId && changes.lakeId !== current.lakeId) {
      const lake = lakeRefusal(changes.lakeId, farmId);
      if (lake) return lake;
    }
    const merged: Parcel = {
      ...current,
      ...changes,
      ...(materialNote !== undefined && {
        materialNote: materialNote === '' ? null : materialNote,
      }),
      rowGroups,
      farmId,
    };
    const violation = parcelRuleViolation(merged);
    if (violation) return ruleError(violation, `Rule ${violation} violated`);
    const amount = geometryAmountViolation(current.id, withFigures(merged).areaM2, body.data);
    if (amount) return amount;
    // R-19: an edit that reaches its plantings is refused with the impact until the clips are confirmed; a block never
    // is (BE parcel-impact.service.ts).
    const impact = parcelImpact(
      current,
      merged,
      changes.productId !== undefined && changes.productId !== current.productId,
    );
    if (impact) {
      if (impact.blocks.length > 0 || !isConfirmed) {
        return apiError(
          423,
          'LOCKED',
          impact.blocks.length > 0
            ? 'The edit reaches plantings it cannot change: change or delete them first'
            : 'The edit cuts rows off plantings: send applyImpact to confirm',
          { rule: 'R-19', details: impact },
        );
      }
      applyClips(impact.clips);
    }
    const next = withFigures({
      ...merged,
      ...stamps,
      updatedAt: new Date(Date.now() + 1).toISOString(),
    });
    db.parcels = db.parcels.map((parcel) => (parcel.id === next.id ? next : parcel));
    const action = changes.status && changes.status !== current.status ? changes.status : 'UPDATED';
    addHistory(
      next.id,
      action === 'ACTIVE' ? 'RESTORED' : action,
      request,
      action === 'UPDATED' ? editNote(current, next) : null,
    );
    return ok(parcelDto(next));
  }),

  // Lakes are managed in the irrigation module (LAND_SPEC L-52); the seed is the one the water fact uses. The answer is
  // `LakeResponseDTO` (BW8e4; the W12 card keys, backend `cdf4568`) and `sources` (AN-320); by name, as the
  // backend; `active` filters by the mock's `archived` (a switched-off lake), left out = every lake. The Operator reads
  // them for the water fact (`registry:lakes` READ, B §3.4).
  http.get(`${v1}/lakes`, async ({ request }) => {
    const denied = await guard(request, LAKE_READERS);
    if (denied) return denied;
    const active = new URL(request.url).searchParams.get('active');
    return paged(
      LAKES.filter(
        (lake) =>
          lake.farmId === farmIdOf(request) &&
          (active === null || String(!lake.archived) === active),
      )
        .toSorted((a, b) => a.name.localeCompare(b.name, 'az'))
        .map(lakeDto),
      request,
    );
  }),

  // IR3 «Göllər» writes (backend lake.service.ts): one live name per farm (3.10.5-unique, any case), a typed volume or
  // the dimensions (3.3.5-lake-volume), the lock on `updatedAt` (409), `active` false / true = archive with a reason /
  // restore, LAKES VOID (the VOID_LAKES toggle); the delete refuses a lake a parcel draws on (R-33 `parcelCount`) or with water facts
  // (R-33 `factCount`). `parcelIds` sent replaces the served set whole; left out, it is kept.
  http.post(`${v1}/lakes`, async ({ request }) => {
    const denied = await guard(request, LAKE_WRITERS);
    if (denied) return denied;
    const parsed = lakeCreateBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid lake');
    const body = parsed.data;
    const replayed = LAKES.find((lake) => lake.id === lakesByClient.get(body.clientUuid));
    if (replayed) return ok(lakeDto(replayed), 201);
    const refused = lakeWriteRefusal(
      body.farmId,
      null,
      body.name,
      body.volumeMilli,
      body.dimensions,
    );
    if (refused) return refused;
    const unserved = servedRefusal(body.farmId, body.parcelIds);
    if (unserved) return unserved;
    const lake: LakeSeed = {
      id: `lake-${crypto.randomUUID()}`,
      farmId: body.farmId,
      name: body.name,
      source: body.source ?? null,
      status: body.status,
      ...volumeOf(body.volumeMilli ?? null, body.dimensions ?? null),
      note: body.note || null,
      sources: body.sources ?? [],
      parcelIds: body.parcelIds ?? [],
      updatedAt: new Date().toISOString(),
    };
    LAKES.push(lake);
    lakesByClient.set(body.clientUuid, lake.id);
    return ok(lakeDto(lake), 201);
  }),

  http.patch(`${v1}/lakes/:id`, async ({ request, params }) => {
    const denied = await guard(request, LAKE_WRITERS);
    if (denied) return denied;
    const parsed = lakeUpdateBody.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid lake');
    const body = parsed.data;
    const lake = LAKES.find((item) => item.id === params.id && item.farmId === body.farmId);
    if (!lake) return apiError(404, 'NOT_FOUND', 'Lake not found');
    const archives = body.active === false && !lake.archived;
    const restores = body.active === true && lake.archived === true;
    if (archives || restores) {
      const voidDenied = deleteRefusal(request, 'irrigation.VOID_LAKES');
      if (voidDenied) return voidDenied;
    }
    if (archives && body.archiveReason === undefined) {
      return apiError(422, 'VALIDATION', 'A lake is archived with a reason', {
        rule: '3.3.5-lake-archive',
        details: { field: 'archiveReason' },
      });
    }
    if (new Date(lake.updatedAt ?? STAMP).getTime() !== new Date(body.updatedAt).getTime()) {
      return apiError(409, 'STALE_UPDATE', 'The lake was changed after you read it', {
        rule: '3.0.4',
      });
    }
    const refused = lakeWriteRefusal(
      lake.farmId,
      lake.id,
      body.name ?? lake.name,
      body.volumeMilli,
      body.dimensions,
    );
    if (refused) return refused;
    const unserved = servedRefusal(lake.farmId, body.parcelIds);
    if (unserved) return unserved;
    if (body.name !== undefined) lake.name = body.name;
    if (body.source !== undefined) lake.source = body.source || null;
    if (body.status !== undefined) lake.status = body.status;
    if (body.note !== undefined) lake.note = body.note || null;
    if (body.volumeMilli !== undefined) Object.assign(lake, volumeOf(body.volumeMilli, null));
    if (body.dimensions !== undefined && !body.volumeMilli)
      Object.assign(lake, volumeOf(null, body.dimensions));
    if (body.sources !== undefined) lake.sources = body.sources;
    if (body.parcelIds !== undefined) lake.parcelIds = body.parcelIds;
    if (archives) {
      Object.assign(lake, {
        archived: true,
        archiveReason: body.archiveReason,
        archivedAt: new Date().toISOString(),
        archivedById: userFromRequest(request)?.id ?? null,
      });
    }
    if (restores) {
      Object.assign(lake, {
        archived: false,
        archiveReason: null,
        archivedAt: null,
        archivedById: null,
      });
    }
    lake.updatedAt = new Date().toISOString();
    return ok(lakeDto(lake));
  }),

  http.delete(`${v1}/lakes/:id`, async ({ request, params }) => {
    // The lakes cell that updates and the toggle (farm-cells.ts:231).
    const denied =
      (await guard(request, LAKE_WRITERS)) ?? deleteRefusal(request, 'irrigation.VOID_LAKES');
    if (denied) return denied;
    const farmId = farmIdOf(request);
    const index = LAKES.findIndex((lake) => lake.id === params.id && lake.farmId === farmId);
    const lake = LAKES[index];
    if (!lake) return apiError(404, 'NOT_FOUND', 'Lake not found');
    const parcelCount = db.parcels.filter(
      (parcel) => parcel.farmId === farmId && parcel.lakeId === lake.id,
    ).length;
    if (parcelCount > 0) {
      return apiError(422, 'VALIDATION', 'Parcels still draw on this lake', {
        rule: 'R-33',
        details: { parcelCount },
      });
    }
    const factCount =
      db.irrigationLogs.filter((log) => log.lakeId === lake.id).length +
      db.workEntries.filter((entry) => entry.water?.lakeId === lake.id).length;
    if (factCount > 0) {
      return apiError(422, 'VALIDATION', 'Water facts draw on this lake: archive it instead', {
        rule: 'R-33',
        details: { factCount },
      });
    }
    LAKES.splice(index, 1);
    return ok(lakeDto(lake));
  }),
];
