import { z } from 'zod';

export const platformAdminSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
});

export type PlatformAdmin = z.infer<typeof platformAdminSchema>;

export const platformLoginResponseSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number().int(),
});

export const platformSessionModeSchema = z.enum(['A', 'B']);
export type PlatformSessionMode = z.infer<typeof platformSessionModeSchema>;

export const platformLiveSessionSchema = z.object({
  sessionId: z.string(),
  orgId: z.string(),
  orgName: z.string(),
  mode: platformSessionModeSchema,
  reason: z.string().nullable(),
  startedAt: z.string(),
  expiresAt: z.string(),
  maxExpiresAt: z.string(),
});

export type PlatformLiveSession = z.infer<typeof platformLiveSessionSchema>;

export const platformLiveSessionEnvelopeSchema = z.object({
  session: platformLiveSessionSchema.nullable(),
});

export const platformSessionStateSchema = z.object({
  sessionId: z.string(),
  orgId: z.string().optional(),
  mode: platformSessionModeSchema,
  startedAt: z.string().optional(),
  expiresAt: z.string(),
  maxExpiresAt: z.string().optional(),
  endedAt: z.string().nullable().optional(),
});

export const platformStartSessionResponseSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number().int(),
  sessionId: z.string(),
  mode: platformSessionModeSchema,
  expiresAt: z.string(),
  maxExpiresAt: z.string().optional(),
});

export type PlatformStartSessionResponse = z.infer<typeof platformStartSessionResponseSchema>;

export const orgStatusSchema = z.enum(['ACTIVE', 'TRIAL', 'SUSPENDED']);
export type OrgStatus = z.infer<typeof orgStatusSchema>;

export const licencePlanSchema = z.enum(['START', 'STANDARD', 'PRO']);
export type LicencePlan = z.infer<typeof licencePlanSchema>;

export const platformAlertKindSchema = z.enum([
  'SUSPENDED',
  'LICENCE_EXPIRED',
  'LICENCE_EXPIRING',
  'TRIAL_EXPIRED',
  'TRIAL_EXPIRING',
  'INACTIVE',
  'FARM_LIMIT_REACHED',
]);

export const platformAlertToneSchema = z.enum(['RED', 'AMBER', 'BLUE']);

export const platformAlertSchema = z.object({
  kind: platformAlertKindSchema,
  tone: platformAlertToneSchema,
  days: z.number().int().optional(),
  date: z.string().optional(),
  reason: z.string().nullable().optional(),
  activeFarms: z.number().int().optional(),
  farmLimit: z.number().int().optional(),
});

export type PlatformAlert = z.infer<typeof platformAlertSchema>;

export const platformLicenceSchema = z.object({
  plan: licencePlanSchema.nullable(),
  startsOn: z.string().nullable(),
  expiresOn: z.string().nullable(),
  /** BR-170: the latest `paidUntil` of the standing payment records (null without one); `daysLeft` counts to it. */
  paidUntil: z.string().nullable(),
  daysLeft: z.number().int().nullable(),
  lastPaidOn: z.string().nullable(),
});

export type PlatformLicence = z.infer<typeof platformLicenceSchema>;

const platformActorSchema = z.object({ id: z.string(), name: z.string() });

/** BR-170 «List»: one bank transfer; a voided row stays in the list, marked. `amount` in qəpik. */
export const platformPaymentSchema = z.object({
  id: z.string(),
  paidOn: z.string(),
  amount: z.number().int(),
  paidUntil: z.string(),
  reference: z.string().nullable(),
  createdAt: z.string(),
  createdBy: platformActorSchema,
  voidedAt: z.string().nullable(),
  voidedBy: platformActorSchema.nullable(),
  voidReason: z.string().nullable(),
});

export type PlatformPayment = z.infer<typeof platformPaymentSchema>;

export const platformFarmLimitResponseSchema = z.object({
  id: z.string(),
  farmLimit: z.number().int(),
});

/**
 * The backend's product name of each crop code that is not a system product key (BR-181), so an unknown code never
 * shows raw; absent until the backend sends it.
 */
const cropNamesSchema = z.record(z.string(), z.string()).optional();

export const platformCropStatSchema = z.object({
  crop: z.string(),
  organizationCount: z.number().int().optional(),
  areaM2: z.number().int(),
  plantedM2: z.number().int(),
  harvestGram: z.number().int(),
  soldGram: z.number().int(),
  salesAmount: z.number().int(),
  avgPricePerKgE4: z.number().int().nullable(),
});

export type PlatformCropStat = z.infer<typeof platformCropStatSchema>;

export const platformStatisticsSchema = z.object({
  organizations: z.object({
    total: z.number().int(),
    active: z.number().int(),
    trial: z.number().int(),
    suspended: z.number().int(),
  }),
  activeFarmCount: z.number().int(),
  farmLimitTotal: z.number().int(),
  /** Active farms over the farm limits, in basis points (BR-183; «N% dolu», P:996). */
  farmUseBp: z.number().int(),
  atLimitCount: z.number().int(),
  /** Licences and trials ending in 0..30 days (BR-183; «30 gündə bitən», P:997). */
  expiringSoonCount: z.number().int(),
  areaM2: z.number().int(),
  plantedM2: z.number().int(),
  plantedBp: z.number().int(),
  harvestGram: z.number().int(),
  soldGram: z.number().int(),
  salesAmount: z.number().int(),
  avgPricePerKgE4: z.number().int().nullable(),
  byCrop: z.array(platformCropStatSchema),
  cropNames: cropNamesSchema,
});

export type PlatformStatistics = z.infer<typeof platformStatisticsSchema>;

export const platformAlertItemSchema = platformAlertSchema.extend({
  orgId: z.string(),
  orgName: z.string(),
});

export type PlatformAlertItem = z.infer<typeof platformAlertItemSchema>;

export const platformAlertsResponseSchema = z.object({
  items: z.array(platformAlertItemSchema),
  total: z.number().int(),
});

export type PlatformAlertsResponse = z.infer<typeof platformAlertsResponseSchema>;

export const platformOrgHealthSchema = z.enum(['OK', 'ATTENTION', 'RISK']);

export const platformOrgSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: orgStatusSchema,
  statusReason: z.string().nullable(),
  statusChangedAt: z.string().nullable(),
  createdAt: z.string(),
  ownerName: z.string(),
  ownerEmail: z.string(),
  region: z.string().nullable(),
  crops: z.array(z.string()),
  areaM2: z.number().int(),
  salesAmount: z.number().int(),
  activeFarmCount: z.number().int(),
  farmLimit: z.number().int(),
  licence: platformLicenceSchema,
  /** BR-171, Q737 a: the trial's end, null unless TRIAL. */
  trialUntil: z.string().nullable(),
  lastLoginAt: z.string().nullable(),
  health: platformOrgHealthSchema,
  alerts: z.array(platformAlertSchema),
});

export type PlatformOrgSummary = z.infer<typeof platformOrgSummarySchema>;

export const platformOrgStatusCountsSchema = z.object({
  all: z.number().int(),
  active: z.number().int(),
  trial: z.number().int(),
  suspended: z.number().int(),
  attention: z.number().int(),
});

export const platformOrgListMetaSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalCapped: z.boolean(),
  statusCounts: platformOrgStatusCountsSchema,
  cropNames: cropNamesSchema,
});

export type PlatformOrgListMeta = z.infer<typeof platformOrgListMetaSchema>;

export const platformCreateOrgResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string().nullable().optional(),
  region: z.string().nullable().optional(),
  owner: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
  }),
  inviteLink: z.string(),
});

export type PlatformCreateOrgResponse = z.infer<typeof platformCreateOrgResponseSchema>;

export const platformFarmSchema = z.object({
  id: z.string(),
  name: z.string(),
  location: z.string(),
  status: z.enum(['ACTIVE', 'ARCHIVED']),
  crops: z.array(z.string()),
  parcelCount: z.number().int(),
  areaM2: z.number().int(),
});

export const platformOrgFiguresSchema = z.object({
  areaM2: z.number().int(),
  plantedM2: z.number().int(),
  plantedBp: z.number().int(),
  harvestGram: z.number().int(),
  soldGram: z.number().int(),
  salesAmount: z.number().int(),
  avgPricePerKgE4: z.number().int().nullable(),
});

export const platformOrgDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: orgStatusSchema,
  statusReason: z.string().nullable(),
  statusChangedAt: z.string().nullable(),
  createdAt: z.string(),
  owner: z.object({ id: z.string(), name: z.string(), email: z.string() }),
  phone: z.string().nullable(),
  region: z.string().nullable(),
  licence: platformLicenceSchema,
  /** BR-174, Q737 a: the trial's end, null unless TRIAL. */
  trialUntil: z.string().nullable(),
  activeFarmCount: z.number().int(),
  farmLimit: z.number().int(),
  userCount: z.number().int(),
  lastLoginAt: z.string().nullable(),
  alerts: z.array(platformAlertSchema),
  figures: platformOrgFiguresSchema,
  byCrop: z.array(platformCropStatSchema),
  farms: z.array(platformFarmSchema),
});

export type PlatformOrgDetail = z.infer<typeof platformOrgDetailSchema>;

export const platformOrgUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string(),
  active: z.boolean(),
  invitePending: z.boolean(),
  allFarms: z.boolean(),
  farmIds: z.array(z.string()),
  lastLoginAt: z.string().nullable(),
});

export type PlatformOrgUser = z.infer<typeof platformOrgUserSchema>;

export const platformInviteLinkSchema = z.object({
  inviteLink: z.string(),
});

export const platformOrgAuditEntrySchema = z.object({
  id: z.string(),
  at: z.string(),
  actorName: z.string(),
  actorType: z.enum(['USER', 'PLATFORM']),
  sourceModule: z.string(),
  operation: z.string(),
  reason: z.string().nullable(),
  diff: z.array(z.object({ field: z.string(), old: z.unknown(), new: z.unknown() })),
});

export type PlatformOrgAuditEntry = z.infer<typeof platformOrgAuditEntrySchema>;

export const platformNoteSchema = z.object({
  id: z.string(),
  text: z.string(),
  createdAt: z.string(),
  platformAdminName: z.string(),
});

export type PlatformNote = z.infer<typeof platformNoteSchema>;

export const platformAuditRowSchema = z.object({
  id: z.string(),
  at: z.string(),
  platformAdminId: z.string(),
  platformAdminName: z.string(),
  action: z.string(),
  orgId: z.string().nullable(),
  orgName: z.string().nullable(),
  mode: platformSessionModeSchema.nullable(),
  sourceModule: z.string().nullable(),
  operation: z.string().nullable(),
  sourceEntityId: z.string().nullable(),
  reason: z.string().nullable(),
  diff: z.array(z.object({ field: z.string(), old: z.unknown(), new: z.unknown() })),
});

export type PlatformAuditRow = z.infer<typeof platformAuditRowSchema>;

export const platformUpdateOrgResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  region: z.string().nullable(),
});

export const platformUpdateLicenceResponseSchema = z.object({
  id: z.string(),
  plan: licencePlanSchema.nullable(),
  farmLimit: z.number().int(),
  startsOn: z.string().nullable(),
  expiresOn: z.string().nullable(),
  daysLeft: z.number().int().nullable(),
});

export const platformUpdateStatusResponseSchema = z.object({
  id: z.string(),
  status: orgStatusSchema,
  statusReason: z.string().nullable(),
  statusChangedAt: z.string().nullable(),
});
