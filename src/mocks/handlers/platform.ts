import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { env } from '@/shared/config/env';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { db } from '../db';
import {
  addPlatformAudit,
  computeOrgAlerts,
  cropNamesOf,
  daysUntil,
  expireLapsedSessions,
  extensionDiff,
  getLivePlatformSession,
  orgActiveFarmCount,
  orgFigures,
  orgHealth,
  orgLicence,
  PLATFORM_ADMIN,
  platformDb,
  sessionMinutes,
  todayYmd,
  type MockPayment,
  type MockPlatformAuditRow,
  type MockPlatformOrg,
  type MockPlatformOrgAudit,
  type MockPlatformOrgUser,
} from '../platform';
import { apiError, ok, paged } from '../respond';

const DETAIL_FIELDS: Record<string, string> = {
  farmLimit: 'limit',
  name: 'ad',
  phone: 'telefon',
  region: 'rayon',
};
const STATUS_WORDS: Record<string, string> = {
  ACTIVE: 'Aktiv',
  TRIAL: 'Sınaq',
  SUSPENDED: 'Dondurulub',
};
const EXPORT_KINDS: Record<string, string> = {
  organizations: 'Müştəri siyahısı',
  'platform-audit': 'Platforma auditi',
};

/**
 * A journal row's «Detal» as the backend writes it into the file and searches it (BR-164, BR-165; P:1039, P:1118;
 * AGV gate SA-A G-6 / G-17). The screen formats the same row itself from `diff` (`formatPlatformAuditDetail`).
 */
function auditDetailText(row: MockPlatformAuditRow): string {
  const text = (v: unknown) =>
    typeof v === 'number' || (typeof v === 'string' && v !== '') ? String(v) : '—';
  const value = (field: string) => text(row.diff.find((d) => d.field === field)?.new);
  const customerPanel = value('via') === 'CUSTOMER_PANEL'; // BR-162, FMS P:7567 / P:7570
  const day = (v: unknown) => (typeof v === 'string' && v !== '' ? formatDate(v) : '—');
  // C-12 / C-13 (LIC2c3): «ödənilib: old → new», «sınaq: old → new», as the screen words them.
  const datePart = (field: string, word: string) => {
    const d = row.diff.find((part) => part.field === field);
    return d ? `${word}: ${day(d.old)} → ${day(d.new)}` : null;
  };
  const voided = row.operation === 'organization_payment_voided';
  if (row.action === 'lic' && (voided || row.operation === 'organization_payment_recorded')) {
    const amount = row.diff.find((d) => d.field === 'amount')?.new;
    return [
      `Ödəniş${voided ? ' ləğv edildi' : ''} ${typeof amount === 'number' ? formatMoney(amount) : '—'}`,
      datePart('paidUntil', 'ödənilib'),
      value('reference') === '—' ? null : `qəbz: ${value('reference')}`,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  switch (row.action) {
    case 'imp_start':
      return row.mode === 'B'
        ? 'Səssiz giriş — müştəri auditinə yazılmır'
        : 'Auditli giriş — müştəri auditinə yazılır';
    case 'imp_extend':
      return `+${value('extendedMinutes')} dəq · cəmi ${value('totalMinutes')} dəq${customerPanel ? ' · müştəri panelindən' : ''}`;
    case 'imp_end':
      return `${value('durationMinutes')} dəq${customerPanel ? ' · müştəri panelindən bitirildi' : ''}`;
    case 'imp_expire':
      return `${value('durationMinutes')} dəq · vaxt doldu`;
    case 'imp_change':
      return [row.sourceModule, row.operation].filter(Boolean).join(' · ');
    case 'export':
      return `${EXPORT_KINDS[value('kind')] ?? value('kind')} · ${value('rowCount')} sətir`;
    case 'note':
      return value('text');
    default:
      return row.diff
        .filter((d) => d.field === 'status' || d.field === 'trialUntil' || d.field in DETAIL_FIELDS)
        .map((d) =>
          d.field === 'status'
            ? `${STATUS_WORDS[text(d.old)] ?? text(d.old)} → ${STATUS_WORDS[text(d.new)] ?? text(d.new)}`
            : d.field === 'trialUntil'
              ? datePart('trialUntil', 'sınaq')
              : `${DETAIL_FIELDS[d.field] ?? d.field} ${text(d.old)} → ${text(d.new)}`,
        )
        .join(' · ');
  }
}

/** P:1039: the journal search matches customer, detail, reason and admin (BR-164 amended, AGV gate SA-A G-6). */
function auditRowMatches(row: MockPlatformAuditRow, needle: string): boolean {
  return [row.orgName, auditDetailText(row), row.reason, row.platformAdminName].some((cell) =>
    (cell ?? '').toLowerCase().includes(needle),
  );
}

/** A journal row as `GET /platform/audit` answers it: no `diff` when nothing changed, no operation of its own but these. */
function auditAnswer({ at, operation, sourceModule, diff, ...row }: MockPlatformAuditRow) {
  const named = operation !== row.action;
  return {
    ...row,
    occurredAt: at,
    sessionId: row.action.startsWith('imp_') ? row.sourceEntityId : null,
    sourceModule: named ? sourceModule : null,
    operation: named ? operation : null,
    farmId: null,
    diff: diff.length > 0 ? diff : null,
    docNo: null,
    errorCode: null,
    rule: null,
  };
}

/** A customer's journal row as `GET .../audit-entries` answers it: the vendor's name goes by `platformAdminName`. */
function orgAuditAnswer({ at, actorName, actorType, ...row }: MockPlatformOrgAudit) {
  const vendor = actorType === 'PLATFORM';
  return {
    ...row,
    occurredAt: at,
    actorKind: actorType,
    actorId: vendor ? null : 'u-owner',
    actorName: vendor ? null : actorName,
    actorRole: vendor ? null : 'OWNER',
    platformAdminId: vendor ? PLATFORM_ADMIN.id : null,
    platformAdminName: vendor ? PLATFORM_ADMIN.name : null,
    farmId: null,
    sourceEntityId: null,
    docNo: null,
    errorCode: null,
    rule: null,
  };
}

/** A user as the tenant's `UserResponseDTO`: `status` in place of the mock's flag, `farmIds` only without `allFarms`. */
function userAnswer(
  { invitePending, farmIds, ...user }: MockPlatformOrgUser,
  org: MockPlatformOrg,
) {
  return {
    ...user,
    createdAt: org.createdAt,
    updatedAt: org.createdAt,
    periodLockDelegate: false,
    customRoleId: null,
    status: !user.active ? 'INACTIVE' : invitePending ? 'INVITE_PENDING' : 'ACTIVE',
    ...(user.allFarms ? {} : { farmIds }),
    note: null,
    employee: null,
  };
}

/** A one-time link, a week long. */
const inviteAnswer = (userId: string) => ({
  url: `https://app.shoomla.az/parol-teyin-et?token=mock-inv-${userId}-${crypto.randomUUID().slice(0, 6)}`,
  expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
});

/** The counts and the trial's days every customer answer carries. */
const orgCounts = (org: MockPlatformOrg) => ({
  userCount: org.users.length,
  deactivatedUserCount: org.users.filter((u) => !u.active).length,
  pendingInviteCount: org.users.filter((u) => u.active && u.invitePending).length,
  trialDaysLeft: org.status === 'TRIAL' ? daysUntil(org.trialUntil) : null,
});

const base = `${env.apiBaseUrl}/v1/platform`;
/** BR-165: an export file never holds more rows; over it a 422 names the cap (gate SA-A G-4, SA-27). */
const EXPORT_CAP = 10_000;

const loginSchema = z.object({ email: z.string(), password: z.string() });
const startSessionSchema = z.object({
  mode: z.enum(['A', 'B']),
  reason: z.string().optional(),
});
const createOrgSchema = z.object({
  clientUuid: z.string().min(1),
  name: z.string().min(1),
  owner: z.object({ name: z.string().min(1), email: z.string().min(3) }),
  phone: z.string().nullable().optional(),
  region: z.string().nullable().optional(),
});

/** The customers list order (BR-171); the CSV writes the same order (BR-165, gate B-3). */
function sortOrgRows(rows: ReturnType<typeof summarizeOrg>[], sort: string) {
  rows.sort((a, b) => {
    switch (sort) {
      case 'sales':
        return b.salesAmount - a.salesAmount;
      case 'lastLogin':
        return (b.lastLoginAt ?? '').localeCompare(a.lastLoginAt ?? '');
      case 'paidUntil': {
        // BR-171: ascending, a missing paidUntil first (P:904 `''`), a TRIAL row by its trialUntil (P:1000).
        const end = (r: typeof a) =>
          (r.status === 'TRIAL' ? r.trialUntil : r.licence.paidUntil) ?? '';
        return end(a).localeCompare(end(b));
      }
      case 'name':
        return a.name.localeCompare(b.name, 'az');
      case 'area':
      default:
        return b.areaM2 - a.areaM2;
    }
  });
}

/** BR-165: the CSV's status words. */
const CSV_STATUS = { ACTIVE: 'Aktiv', TRIAL: 'Sınaq', SUSPENDED: 'Dondurulub' } as const;

/** BR-165 `Əməliyyat`: the journal's action words (as the screen, az.json `platform.audit` row labels). */
const CSV_ACTION: Record<string, string> = {
  login: 'Panelə giriş',
  imp_start: 'Sessiya başladı',
  imp_extend: 'Sessiya uzadıldı',
  imp_end: 'Sessiya bitdi',
  imp_expire: 'Sessiya vaxtı bitdi',
  imp_change: 'Səssiz dəyişiklik',
  org_create: 'Müştəri yaradıldı',
  org_update: 'Müştəri məlumatı dəyişdi',
  invite: 'Dəvət linki',
  status: 'Status',
  lic: 'Lisenziya',
  note: 'Daxili qeyd',
  export: 'İxrac',
};

/** BR-165 «Time zone», BR-170 (L-7, L-8): file times in Asia/Baku, `DD.MM.YYYY` or `DD.MM.YYYY HH:mm`. */
function bakuTime(iso: string, withTime: boolean) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Baku',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map((part) => [part.type, part.value]),
  );
  const day = `${p.day}.${p.month}.${p.year}`;
  return withTime ? `${day} ${p.hour}:${p.minute}` : day;
}

const dmy = (ymd: string) => ymd.split('-').reverse().join('.');

function summarizeOrg(org: MockPlatformOrg) {
  const figs = orgFigures(org);
  const alerts = computeOrgAlerts(org);
  const crops = [...new Set(org.byCrop.map((c) => c.crop))];
  return {
    id: org.id,
    name: org.name,
    status: org.status,
    statusReason: org.statusReason,
    statusChangedAt: org.statusChangedAt,
    createdAt: org.createdAt,
    ownerName: org.owner?.name ?? null,
    ownerEmail: org.owner?.email ?? null,
    ...orgCounts(org),
    region: org.region,
    crops,
    areaM2: figs.areaM2,
    salesAmount: figs.salesAmount,
    activeFarmCount: orgActiveFarmCount(org),
    farmLimit: org.farmLimit,
    licence: orgLicence(org),
    trialUntil: org.trialUntil,
    lastLoginAt: org.lastLoginAt,
    health: orgHealth(alerts),
    alerts,
  };
}

const organizationAnswer = ({ id, name, createdAt, phone, region }: MockPlatformOrg) => ({
  id,
  name,
  createdAt,
  phone,
  region,
});

const isYmd = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

const fieldError = (field: string, message: string, rule?: string) =>
  apiError(422, 'VALIDATION', message, { ...(rule ? { rule } : {}), details: { field } });

/** BR-168: a platform reason, trimmed 5 .. 500; null when it breaks the rule. */
const platformReason = (value: unknown) => {
  const reason = typeof value === 'string' ? value.trim() : '';
  return reason.length >= 5 && reason.length <= 500 ? reason : null;
};

const reasonError = () =>
  fieldError('reason', 'Reason must be 5 to 500 characters', 'platform-reason');

type DiffPart = { field: string; old: unknown; new: unknown };

/**
 * BR-170 «Journal», BR-168 «Audit»: the organisation's own journal row of a platform write (source `platform`, actor
 * PLATFORM, `farmId` null, entity = `entityId`).
 */
function journalOrgRow(
  org: MockPlatformOrg,
  operation: string,
  entityId: string,
  reason: string | null,
  diff: DiffPart[],
) {
  const at = new Date().toISOString();
  // The customer's own journal (`/audit`) gets the row too (a payment never comes here, Q741 b); platform org-1 is the
  // tenant org-main (as handlers/auth.ts:49-51).
  db.auditLog.push({
    id: crypto.randomUUID(),
    occurredAt: at,
    actorKind: 'PLATFORM',
    actorId: null,
    actorName: `Shoomla dəstək (${PLATFORM_ADMIN.name})`,
    actorRole: null,
    farmId: null,
    sourceModule: 'platform',
    sourceEntityId: entityId,
    operation,
    diff,
    reason,
    docNo: null,
    errorCode: null,
    rule: null,
    names: {},
    namesApproximate: false,
    orgId: org.id === 'org-1' ? 'org-main' : org.id,
  });
  org.auditEntries.unshift({
    id: `oa-${crypto.randomUUID()}`,
    at,
    actorName: `Shoomla dəstək (${PLATFORM_ADMIN.name})`,
    actorType: 'PLATFORM',
    sourceModule: 'platform',
    operation,
    reason,
    diff,
  });
}

/**
 * BR-170 «Journal», BR-166: the platform row `lic` of a licence write; a payment and its void write only this row
 * (Q741 b, owner 2026-12-11: no organisation row, the customer's own journal does not show them).
 */
function journalPlatformLic(
  org: MockPlatformOrg,
  operation: string,
  entityId: string,
  reason: string | null,
  diff: DiffPart[],
) {
  addPlatformAudit({
    action: 'lic',
    orgId: org.id,
    orgName: org.name,
    mode: null,
    sourceModule: 'platform',
    operation,
    sourceEntityId: entityId,
    reason,
    diff,
  });
}

/**
 * BR-169, BR-166: the farm limit journals one organisation row and the platform row `lic`, same diff, reason and
 * entity (the organisation id).
 */
function journalLicence(
  org: MockPlatformOrg,
  operation: string,
  entityId: string,
  reason: string | null,
  diff: DiffPart[],
) {
  journalOrgRow(org, operation, entityId, reason, diff);
  journalPlatformLic(org, operation, entityId, reason, diff);
}

function requirePlatformAdmin(request: Request) {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.replace(/^Bearer /, '');
  if (!token || !platformDb.tokens.has(token)) return null;
  return PLATFORM_ADMIN;
}

function issuePlatformToken() {
  const accessToken = `mock-platform-${crypto.randomUUID()}`;
  platformDb.tokens.add(accessToken);
  return { accessToken, expiresIn: 3600 };
}

export const platformHandlers = [
  http.post(`${base}/auth/login`, async ({ request }) => {
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'email and password are required');
    const email = parsed.data.email.trim().toLowerCase();
    if (email !== PLATFORM_ADMIN.email || parsed.data.password !== PLATFORM_ADMIN.password) {
      return apiError(401, 'UNAUTHORIZED', 'Invalid platform credentials');
    }
    addPlatformAudit({
      action: 'login',
      orgId: null,
      orgName: null,
      mode: null,
      sourceModule: 'platform',
      operation: 'login',
      sourceEntityId: null,
      reason: null,
      diff: [],
    });
    return ok(issuePlatformToken());
  }),

  http.post(`${base}/auth/logout`, ({ request }) => {
    const header = request.headers.get('Authorization') ?? '';
    const token = header.replace(/^Bearer /, '');
    if (token) platformDb.tokens.delete(token);
    const live = getLivePlatformSession();
    if (live) {
      live.endedAt = new Date().toISOString();
      addPlatformAudit({
        action: 'imp_end',
        orgId: live.orgId,
        orgName: live.orgName,
        mode: live.mode,
        sourceModule: 'platform',
        operation: 'imp_end',
        sourceEntityId: live.sessionId,
        reason: null,
        diff: [{ field: 'durationMinutes', old: null, new: sessionMinutes(live) }],
      });
    }
    return ok({ loggedOut: true });
  }),

  http.get(`${base}/me`, ({ request }) => {
    const admin = requirePlatformAdmin(request);
    if (!admin) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    return ok({ id: admin.id, name: admin.name, email: admin.email });
  }),

  http.get(`${base}/session`, ({ request }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const live = getLivePlatformSession();
    return ok({
      session: live
        ? {
            sessionId: live.sessionId,
            orgId: live.orgId,
            orgName: live.orgName,
            mode: live.mode,
            reason: live.reason,
            startedAt: live.startedAt,
            expiresAt: live.expiresAt,
            maxExpiresAt: live.maxExpiresAt,
          }
        : null,
    });
  }),

  http.post(`${base}/organizations/:orgId/session`, async ({ request, params }) => {
    const admin = requirePlatformAdmin(request);
    if (!admin) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');

    const body = startSessionSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'Invalid session payload');

    const reason = body.data.reason?.trim() ?? '';
    if (body.data.mode === 'A' && reason.length < 10) {
      return apiError(422, 'VALIDATION', 'Reason must be at least 10 characters for audited mode', {
        rule: 'platform-session-reason',
        details: { field: 'reason' },
      });
    }

    const existing = getLivePlatformSession();
    if (existing) {
      return apiError(409, 'OVERLAP_CONFLICT', 'A live platform session is already active', {
        rule: 'platform-session-active',
        details: { sessionId: existing.sessionId, orgId: existing.orgId },
      });
    }

    const now = Date.now();
    const sessionId = `ps-${crypto.randomUUID()}`;
    const startedAt = new Date(now).toISOString();
    const expiresAt = new Date(now + 30 * 60_000).toISOString();
    const maxExpiresAt = new Date(now + 120 * 60_000).toISOString();
    const entryToken = `mock-entry-${crypto.randomUUID()}`;

    platformDb.sessions.unshift({
      sessionId,
      orgId: org.id,
      orgName: org.name,
      platformAdminId: admin.id,
      platformAdminName: admin.name,
      mode: body.data.mode,
      reason: body.data.mode === 'A' ? reason : null,
      startedAt,
      expiresAt,
      maxExpiresAt,
      endedAt: null,
      extensionCount: 0,
    });
    platformDb.entryTokens.set(entryToken, sessionId);

    addPlatformAudit({
      action: 'imp_start',
      orgId: org.id,
      orgName: org.name,
      mode: body.data.mode,
      sourceModule: 'platform',
      operation: 'imp_start',
      sourceEntityId: sessionId,
      reason: body.data.mode === 'A' ? reason : null,
      diff: [],
    });

    if (body.data.mode === 'A') {
      org.auditEntries.unshift({
        id: `oa-${crypto.randomUUID()}`,
        at: startedAt,
        actorName: `Shoomla dəstək (${admin.name})`,
        actorType: 'PLATFORM',
        sourceModule: 'platform',
        operation: 'platform_session_started',
        reason,
        diff: [],
      });
    }

    return ok({
      accessToken: entryToken,
      expiresIn: 7200,
      sessionId,
      mode: body.data.mode,
      expiresAt,
      maxExpiresAt,
    });
  }),

  http.post(`${base}/organizations/:orgId/sessions/:sessionId/extend`, ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const live = getLivePlatformSession();
    if (!live || live.orgId !== params.orgId || live.sessionId !== params.sessionId) {
      return apiError(404, 'NOT_FOUND', 'Live session not found');
    }
    const currentExp = Date.parse(live.expiresAt);
    const maxExp = Date.parse(live.maxExpiresAt);
    if (currentExp >= maxExp) {
      return apiError(422, 'VALIDATION', 'Session reached the 120-minute cap', {
        rule: 'platform-session-cap',
      });
    }
    const nextExp = Math.min(maxExp, currentExp + 15 * 60_000);
    live.expiresAt = new Date(nextExp).toISOString();
    live.extensionCount += 1;

    addPlatformAudit({
      action: 'imp_extend',
      orgId: live.orgId,
      orgName: live.orgName,
      mode: live.mode,
      sourceModule: 'platform',
      operation: 'imp_extend',
      sourceEntityId: live.sessionId,
      reason: null,
      diff: extensionDiff(live.startedAt, currentExp, nextExp),
    });

    return ok({
      sessionId: live.sessionId,
      orgId: live.orgId,
      mode: live.mode,
      startedAt: live.startedAt,
      expiresAt: live.expiresAt,
      maxExpiresAt: live.maxExpiresAt,
      endedAt: null,
    });
  }),

  http.post(`${base}/organizations/:orgId/sessions/:sessionId/end`, ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const live = getLivePlatformSession();
    if (!live || live.orgId !== params.orgId || live.sessionId !== params.sessionId) {
      return apiError(404, 'NOT_FOUND', 'Live session not found');
    }
    live.endedAt = new Date().toISOString();
    addPlatformAudit({
      action: 'imp_end',
      orgId: live.orgId,
      orgName: live.orgName,
      mode: live.mode,
      sourceModule: 'platform',
      operation: 'imp_end',
      sourceEntityId: live.sessionId,
      reason: null,
      diff: [{ field: 'durationMinutes', old: null, new: sessionMinutes(live) }],
    });
    return ok({
      sessionId: live.sessionId,
      orgId: live.orgId,
      mode: live.mode,
      startedAt: live.startedAt,
      expiresAt: live.expiresAt,
      maxExpiresAt: live.maxExpiresAt,
      endedAt: live.endedAt,
    });
  }),

  http.get(`${base}/statistics`, ({ request }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    let active = 0;
    let trial = 0;
    let suspended = 0;
    let activeFarmCount = 0;
    let farmLimitTotal = 0;
    let atLimitCount = 0;
    let areaM2 = 0;
    let plantedM2 = 0;
    let harvestGram = 0;
    let soldGram = 0;
    let salesAmount = 0;

    const cropMap = new Map<
      string,
      {
        crop: string;
        orgIds: Set<string>;
        areaM2: number;
        plantedM2: number;
        harvestGram: number;
        soldGram: number;
        salesAmount: number;
      }
    >();

    for (const org of platformDb.orgs) {
      if (org.status === 'ACTIVE') active += 1;
      else if (org.status === 'TRIAL') trial += 1;
      else suspended += 1;

      const farms = orgActiveFarmCount(org);
      activeFarmCount += farms;
      farmLimitTotal += org.farmLimit;
      if (farms >= org.farmLimit) atLimitCount += 1;

      const figs = orgFigures(org);
      areaM2 += figs.areaM2;
      plantedM2 += figs.plantedM2;
      harvestGram += figs.harvestGram;
      soldGram += figs.soldGram;
      salesAmount += figs.salesAmount;

      for (const c of org.byCrop) {
        const entry = cropMap.get(c.crop) ?? {
          crop: c.crop,
          orgIds: new Set<string>(),
          areaM2: 0,
          plantedM2: 0,
          harvestGram: 0,
          soldGram: 0,
          salesAmount: 0,
        };
        entry.orgIds.add(org.id);
        entry.areaM2 += c.areaM2;
        entry.plantedM2 += c.plantedM2;
        entry.harvestGram += c.harvestGram;
        entry.soldGram += c.soldGram;
        entry.salesAmount += c.salesAmount;
        cropMap.set(c.crop, entry);
      }
    }

    const byCrop = [...cropMap.values()]
      .map((entry) => ({
        crop: entry.crop,
        organizationCount: entry.orgIds.size,
        areaM2: entry.areaM2,
        plantedM2: entry.plantedM2,
        harvestGram: entry.harvestGram,
        soldGram: entry.soldGram,
        salesAmount: entry.salesAmount,
        avgPricePerKgE4:
          entry.soldGram > 0 ? Math.round((entry.salesAmount * 100_000) / entry.soldGram) : null,
      }))
      .sort((a, b) => b.areaM2 - a.areaM2);

    // BR-183: customers counted by their BR-172 alert kinds, so the KPIs agree with the alerts.
    const alertKinds = platformDb.orgs.map((org) => computeOrgAlerts(org).map((a) => a.kind));
    const countWith = (a: string, b: string) =>
      alertKinds.filter((ks) => ks.some((k) => k === a || k === b)).length;
    const dueSoonCount = countWith('PAYMENT_DUE', 'TRIAL_EXPIRING');
    const overdueCount = countWith('PAYMENT_OVERDUE', 'TRIAL_EXPIRED');
    const month = todayYmd().slice(0, 7);
    const receivedThisMonthAmount = platformDb.orgs
      .flatMap((org) => org.payments)
      .filter((p) => p.voidedAt === null && p.paidOn.startsWith(month))
      .reduce((sum, p) => sum + p.amount, 0);

    return ok({
      organizations: { total: platformDb.orgs.length, active, trial, suspended },
      activeFarmCount,
      farmLimitTotal,
      farmUseBp: farmLimitTotal > 0 ? Math.round((activeFarmCount * 10_000) / farmLimitTotal) : 0,
      atLimitCount,
      dueSoonCount,
      overdueCount,
      receivedThisMonthAmount,
      cropNames: cropNamesOf([...cropMap.keys()]),
      areaM2,
      plantedM2,
      plantedBp: areaM2 > 0 ? Math.round((plantedM2 * 10_000) / areaM2) : 0,
      harvestGram,
      soldGram,
      salesAmount,
      avgPricePerKgE4: soldGram > 0 ? Math.round((salesAmount * 100_000) / soldGram) : null,
      byCrop,
    });
  }),

  http.get(`${base}/alerts`, ({ request }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const params = new URL(request.url).searchParams;
    const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 8)));
    const toneOrder = { RED: 0, AMBER: 1, BLUE: 2 };
    const all = platformDb.orgs
      .flatMap((org) =>
        computeOrgAlerts(org).map((alert) => ({
          ...alert,
          orgId: org.id,
          orgName: org.name,
        })),
      )
      .sort((a, b) => {
        if (toneOrder[a.tone] !== toneOrder[b.tone]) return toneOrder[a.tone] - toneOrder[b.tone];
        const da = a.date ?? '9999-99-99';
        const dbDate = b.date ?? '9999-99-99';
        if (da !== dbDate) return da.localeCompare(dbDate);
        if ((b.days ?? -1) !== (a.days ?? -1)) return (b.days ?? -1) - (a.days ?? -1);
        return a.orgName.localeCompare(b.orgName);
      });
    return ok({ items: all.slice(0, limit), total: all.length });
  }),

  http.get(`${base}/organizations`, ({ request }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const params = new URL(request.url).searchParams;
    // BR-171 (amended): `q` from one character, as P:897.
    const rawQ = params.get('q')?.trim() ?? '';
    const crop = params.get('crop') ?? '';
    const status = params.get('status') ?? '';
    const attention = params.get('attention') === 'true';
    const sort = params.get('sort') ?? 'area';
    const pageNum = Math.max(1, Number(params.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(params.get('limit') ?? 10)));

    let rows = platformDb.orgs.map(summarizeOrg);
    if (rawQ) {
      const needle = rawQ.toLowerCase();
      rows = rows.filter(
        (r) =>
          r.name.toLowerCase().includes(needle) ||
          (r.ownerName ?? '').toLowerCase().includes(needle) ||
          (r.ownerEmail ?? '').toLowerCase().includes(needle) ||
          (r.region ?? '').toLowerCase().includes(needle),
      );
    }
    if (crop) {
      rows = rows.filter((r) => r.crops.includes(crop));
    }

    const statusCounts = {
      all: rows.length,
      active: rows.filter((r) => r.status === 'ACTIVE').length,
      trial: rows.filter((r) => r.status === 'TRIAL').length,
      suspended: rows.filter((r) => r.status === 'SUSPENDED').length,
      attention: rows.filter((r) => r.health === 'RISK' || r.health === 'ATTENTION').length,
    };

    if (status) {
      rows = rows.filter((r) => r.status === status);
    }
    if (attention) {
      rows = rows.filter((r) => r.health === 'RISK' || r.health === 'ATTENTION');
    }

    sortOrgRows(rows, sort);

    const start = (pageNum - 1) * limit;
    return HttpResponse.json({
      data: rows.slice(start, start + limit),
      meta: {
        page: pageNum,
        limit,
        total: rows.length,
        totalCapped: false,
        statusCounts,
        cropNames: cropNamesOf(rows.flatMap((r) => r.crops)),
      },
    });
  }),

  http.post(`${base}/organizations`, async ({ request }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const parsed = createOrgSchema.safeParse(await request.json());
    if (!parsed.success) return apiError(422, 'VALIDATION', 'Invalid organization payload');
    const { clientUuid, name, owner, phone, region } = parsed.data;

    const existingId = platformDb.createdClientUuids.get(clientUuid);
    if (existingId) {
      const existing = platformDb.orgs.find((o) => o.id === existingId);
      if (existing) {
        return ok(
          { organization: organizationAnswer(existing), owner: existing.owner, inviteLink: null },
          201,
        );
      }
    }

    const ownerMail = owner.email.trim().toLowerCase();
    if (platformDb.orgs.some((o) => o.users.some((u) => u.email === ownerMail))) {
      return fieldError('owner.email', 'The address is taken', 'platform-owner-email');
    }

    const id = `org-${crypto.randomUUID().slice(0, 8)}`;
    const ownerId = `u-${crypto.randomUUID().slice(0, 8)}`;
    const trimmedName = name.trim();
    const trimmedPhone = phone?.trim() || null;
    const trimmedRegion = region?.trim() || null;
    const nowIso = new Date().toISOString();

    const newOrg: MockPlatformOrg = {
      id,
      name: trimmedName,
      status: 'ACTIVE',
      statusReason: null,
      statusChangedAt: null,
      createdAt: nowIso,
      owner: { id: ownerId, name: owner.name.trim(), email: ownerMail },
      phone: trimmedPhone,
      region: trimmedRegion,
      payments: [],
      trialUntil: null,
      farmLimit: 1,
      lastLoginAt: null,
      unplantedAreaM2: 0,
      farms: [],
      byCrop: [],
      users: [
        {
          id: ownerId,
          name: owner.name.trim(),
          email: ownerMail,
          role: 'OWNER',
          active: true,
          invitePending: true,
          allFarms: true,
          farmIds: [],
          lastLoginAt: null,
        },
      ],
      notes: [],
      auditEntries: [],
    };
    platformDb.orgs.unshift(newOrg);
    platformDb.createdClientUuids.set(clientUuid, id);

    addPlatformAudit({
      action: 'org_create',
      orgId: id,
      orgName: trimmedName,
      mode: null,
      sourceModule: 'platform',
      operation: 'org_create',
      sourceEntityId: id,
      reason: null,
      diff: [{ field: 'name', old: null, new: trimmedName }],
    });

    return ok(
      {
        organization: organizationAnswer(newOrg),
        owner: newOrg.owner,
        inviteLink: inviteAnswer(ownerId),
      },
      201,
    );
  }),

  http.get(`${base}/exports`, ({ request }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const params = new URL(request.url).searchParams;
    const kind = params.get('kind') ?? 'organizations';
    expireLapsedSessions();
    const bom = '\uFEFF';
    let csv = '';
    let rowCount = 0;
    // BR-165 `fileName`: the prototype's names (P:1100, P:1118), no date suffix.
    let fileName = 'shoomla-musteriler.csv';

    if (kind === 'platform-audit') {
      fileName = 'shoomla-platforma-auditi.csv';
      const rawQ = params.get('q')?.trim().toLowerCase() ?? '';
      const mode = params.get('mode') ?? '';
      const actionParam = params.get('action') ?? '';
      const actions = actionParam
        ? actionParam
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      let rows = [...platformDb.audit];
      if (mode) rows = rows.filter((r) => r.mode === mode);
      if (actions.length > 0) rows = rows.filter((r) => actions.includes(r.action));
      if (rawQ) rows = rows.filter((r) => auditRowMatches(r, rawQ));
      rowCount = rows.length;
      // P:1118 order without «Rol» (Z-30.1 a); BR-165.
      const lines = ['"Tarix";"Admin";"Əməliyyat";"Müştəri";"Rejim";"Detal";"Səbəb"'];
      for (const row of rows) {
        lines.push(
          [
            bakuTime(row.at, true),
            row.platformAdminName,
            CSV_ACTION[row.action] ?? row.action,
            row.orgName ?? '—',
            row.mode ?? '—',
            auditDetailText(row),
            row.reason ?? '—',
          ]
            .map((cell) => `"${cell.replaceAll('"', '""')}"`)
            .join(';'),
        );
      }
      csv = bom + lines.join('\r\n');
    } else {
      const rawQ = params.get('q')?.trim().toLowerCase() ?? '';
      const crop = params.get('crop') ?? '';
      const status = params.get('status') ?? '';
      const attention = params.get('attention') === 'true';
      let rows = platformDb.orgs.map(summarizeOrg);
      if (rawQ) {
        rows = rows.filter(
          (r) =>
            r.name.toLowerCase().includes(rawQ) ||
            (r.ownerName ?? '').toLowerCase().includes(rawQ) ||
            (r.ownerEmail ?? '').toLowerCase().includes(rawQ) ||
            (r.region ?? '').toLowerCase().includes(rawQ),
        );
      }
      if (crop) rows = rows.filter((r) => r.crops.includes(crop));
      if (status) rows = rows.filter((r) => r.status === status);
      if (attention) rows = rows.filter((r) => r.health === 'RISK' || r.health === 'ATTENTION');
      sortOrgRows(rows, params.get('sort') ?? 'area');
      rowCount = rows.length;
      const lines = [
        '"Ad";"Status";"Sahib";"E-poçt";"Rayon";"Məhsullar";"Sahə ha";"Əkilmiş ha";"Yığım t";"Satış AZN";"Ödənilib (tarixə qədər)";"Bağ";"Limit";"Son aktivlik"',
      ];
      const figsById = new Map(platformDb.orgs.map((o) => [o.id, orgFigures(o)]));
      for (const r of rows) {
        const figs = figsById.get(r.id) ?? { plantedM2: 0, harvestGram: 0 };
        const cropNames = cropNamesOf(r.crops);
        lines.push(
          [
            r.name,
            CSV_STATUS[r.status],
            r.ownerName ?? '—',
            r.ownerEmail ?? '—',
            r.region ?? '—',
            r.crops.map((c) => cropNames[c] ?? 'Digər').join(', ') || '—',
            (r.areaM2 / 10_000).toFixed(1).replace('.', ','),
            (figs.plantedM2 / 10_000).toFixed(1).replace('.', ','),
            (figs.harvestGram / 1_000_000).toFixed(1).replace('.', ','),
            Math.round(r.salesAmount / 100),
            // L-9: a TRIAL row writes the screen's value, the date `sort=paidUntil` orders it by.
            r.status === 'TRIAL' && r.trialUntil
              ? `Sınaq: ${dmy(r.trialUntil)}`
              : r.licence.paidUntil
                ? dmy(r.licence.paidUntil)
                : '—',
            r.activeFarmCount,
            r.farmLimit,
            r.lastLoginAt ? bakuTime(r.lastLoginAt, false) : '—',
          ]
            .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
            .join(';'),
        );
      }
      csv = bom + lines.join('\r\n');
    }
    if (rowCount > EXPORT_CAP) {
      return apiError(
        422,
        'VALIDATION',
        `The file would hold more than ${String(EXPORT_CAP)} rows`,
        {
          rule: 'EX-cap',
          details: { cap: EXPORT_CAP },
        },
      );
    }

    addPlatformAudit({
      action: 'export',
      orgId: null,
      orgName: null,
      mode: null,
      sourceModule: 'platform',
      operation: 'export',
      sourceEntityId: null,
      reason: null,
      diff: [
        { field: 'kind', old: null, new: kind },
        { field: 'rowCount', old: null, new: rowCount },
      ],
    });

    return ok({ fileName, content: csv, rowCount });
  }),

  http.get(`${base}/organizations/:orgId`, ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    return ok({
      id: org.id,
      name: org.name,
      status: org.status,
      statusReason: org.statusReason,
      statusChangedAt: org.statusChangedAt,
      createdAt: org.createdAt,
      owner: org.owner,
      phone: org.phone,
      region: org.region,
      licence: orgLicence(org),
      trialUntil: org.trialUntil,
      activeFarmCount: orgActiveFarmCount(org),
      farmLimit: org.farmLimit,
      ...orgCounts(org),
      lastLoginAt: org.lastLoginAt,
      health: orgHealth(computeOrgAlerts(org)),
      alerts: computeOrgAlerts(org),
      figures: orgFigures(org),
      byCrop: org.byCrop,
      farms: org.farms,
      cropNames: cropNamesOf([
        ...org.byCrop.map((c) => c.crop),
        ...org.farms.flatMap((farm) => farm.crops),
      ]),
    });
  }),

  http.patch(`${base}/organizations/:orgId`, async ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    const body = (await request.json()) as {
      name?: string;
      phone?: string | null;
      region?: string | null;
    };
    const diff: Array<{ field: string; old: unknown; new: unknown }> = [];
    if (typeof body.name === 'string') {
      const next = body.name.trim();
      if (!next) return apiError(422, 'VALIDATION', 'name is required');
      if (next !== org.name) {
        diff.push({ field: 'name', old: org.name, new: next });
        org.name = next;
      }
    }
    if ('phone' in body) {
      const next = body.phone?.trim() || null;
      if (next !== org.phone) {
        diff.push({ field: 'phone', old: org.phone, new: next });
        org.phone = next;
      }
    }
    if ('region' in body) {
      const next = body.region?.trim() || null;
      if (next !== org.region) {
        diff.push({ field: 'region', old: org.region, new: next });
        org.region = next;
      }
    }
    if (diff.length > 0) {
      addPlatformAudit({
        action: 'org_update',
        orgId: org.id,
        orgName: org.name,
        mode: null,
        sourceModule: 'platform',
        operation: 'org_update',
        sourceEntityId: org.id,
        reason: null,
        diff,
      });
    }
    return ok({ id: org.id, name: org.name, phone: org.phone, region: org.region });
  }),

  // BR-170 «List»: newest paidOn first, then newest createdAt; voided rows included.
  http.get(`${base}/organizations/:orgId/payments`, ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    const rows = [...org.payments].sort(
      (a, b) => b.paidOn.localeCompare(a.paidOn) || b.createdAt.localeCompare(a.createdAt),
    );
    return paged(rows, request);
  }),

  // BR-170 «Record a payment» (Q734 a): 422 per field, a repeated clientUuid returns the first row (BR-175).
  http.post(`${base}/organizations/:orgId/payments`, async ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    const { clientUuid, amount, paidOn, paidUntil, reference } = (await request.json()) as Record<
      string,
      unknown
    >;
    if (typeof clientUuid !== 'string' || !clientUuid) {
      return fieldError('clientUuid', 'clientUuid is required');
    }
    if (typeof amount !== 'number' || !Number.isInteger(amount) || amount < 1) {
      return fieldError(
        'amount',
        'Amount must be a whole number of qəpik, at least 1',
        'platform-payment-amount',
      );
    }
    if (!isYmd(paidOn) || paidOn > todayYmd()) {
      return fieldError(
        'paidOn',
        'The transfer date cannot be after today',
        'platform-payment-paid-on',
      );
    }
    if (!isYmd(paidUntil) || paidUntil < paidOn) {
      return fieldError(
        'paidUntil',
        'Paid-until cannot be before the transfer date',
        'platform-payment-paid-until',
      );
    }
    const ref = typeof reference === 'string' ? reference.trim() || null : null;
    if (ref !== null && ref.length > 100) {
      return fieldError(
        'reference',
        'The reference is at most 100 characters',
        'platform-payment-reference',
      );
    }
    const existing = platformDb.createdPaymentUuids.get(clientUuid);
    if (existing) return ok(existing, 201);
    const before = orgLicence(org).paidUntil;
    const payment: MockPayment = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      paidOn,
      amount,
      paidUntil,
      reference: ref,
      createdAt: new Date().toISOString(),
      createdBy: { id: PLATFORM_ADMIN.id, name: PLATFORM_ADMIN.name },
      voidedAt: null,
      voidedBy: null,
      voidReason: null,
    };
    org.payments.push(payment);
    platformDb.createdPaymentUuids.set(clientUuid, payment);
    journalPlatformLic(org, 'organization_payment_recorded', payment.id, null, [
      { field: 'paidUntil', old: before, new: orgLicence(org).paidUntil },
      { field: 'amount', old: null, new: amount },
      { field: 'reference', old: null, new: ref },
    ]);
    return ok(payment, 201);
  }),

  // BR-170 «Void a payment» (Q735 a): the row stays, marked; a second void is 409.
  http.post(
    `${base}/organizations/:orgId/payments/:paymentId/void`,
    async ({ request, params }) => {
      if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
      const org = platformDb.orgs.find((o) => o.id === params.orgId);
      const payment = org?.payments.find((p) => p.id === params.paymentId);
      if (!org || !payment) return apiError(404, 'NOT_FOUND', 'Payment not found');
      const reason = platformReason(((await request.json()) as { reason?: unknown }).reason);
      if (reason === null) return reasonError();
      if (payment.voidedAt !== null) {
        return apiError(409, 'STALE_UPDATE', 'The payment is already voided', {
          rule: 'platform-payment-voided',
        });
      }
      const before = orgLicence(org).paidUntil;
      payment.voidedAt = new Date().toISOString();
      payment.voidedBy = { id: PLATFORM_ADMIN.id, name: PLATFORM_ADMIN.name };
      payment.voidReason = reason;
      journalPlatformLic(org, 'organization_payment_voided', payment.id, reason, [
        { field: 'paidUntil', old: before, new: orgLicence(org).paidUntil },
        { field: 'amount', old: null, new: payment.amount },
        { field: 'reference', old: null, new: payment.reference },
      ]);
      return ok(payment);
    },
  ),

  // BR-169: the farm limit on its own, reason required, R-51 below the active farms.
  http.patch(`${base}/organizations/:orgId/farm-limit`, async ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    const body = (await request.json()) as { farmLimit?: unknown; reason?: unknown };
    const reason = platformReason(body.reason);
    if (reason === null) return reasonError();
    const { farmLimit } = body;
    if (typeof farmLimit !== 'number' || !Number.isInteger(farmLimit) || farmLimit < 1) {
      return fieldError('farmLimit', 'The farm limit must be a whole number, at least 1');
    }
    const activeFarms = orgActiveFarmCount(org);
    if (farmLimit < activeFarms) {
      return apiError(422, 'VALIDATION', 'Farm limit cannot be below active farms', {
        rule: 'R-51',
        details: { activeFarms },
      });
    }
    if (farmLimit !== org.farmLimit) {
      const old = org.farmLimit;
      org.farmLimit = farmLimit;
      journalLicence(org, 'organization_farm_limit_changed', org.id, reason, [
        { field: 'farmLimit', old, new: farmLimit },
      ]);
    }
    return ok({ id: org.id, farmLimit: org.farmLimit });
  }),

  http.patch(`${base}/organizations/:orgId/status`, async ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    const body = (await request.json()) as {
      status: 'ACTIVE' | 'TRIAL' | 'SUSPENDED';
      reason?: string;
      trialUntil?: unknown;
    };
    const reason = platformReason(body.reason);
    if (reason === null) return reasonError();
    // BR-168 (Q737 a, LIC2c2 C-16): a trial end date only with TRIAL, required there, not before today.
    const trial = body.status === 'TRIAL';
    if (!trial && body.trialUntil !== undefined) {
      return fieldError(
        'trialUntil',
        'trialUntil is sent only with TRIAL',
        'platform-trial-until-status',
      );
    }
    if (trial && !isYmd(body.trialUntil)) {
      return fieldError('trialUntil', 'trialUntil is required with TRIAL', 'platform-trial-until');
    }
    if (trial && (body.trialUntil as string) < todayYmd()) {
      return fieldError(
        'trialUntil',
        'trialUntil cannot be before today',
        'platform-trial-until-past',
      );
    }
    const nextTrialUntil = trial ? (body.trialUntil as string) : null;
    const diff = [
      ...(org.status !== body.status
        ? [{ field: 'status', old: org.status, new: body.status }]
        : []),
      ...(org.trialUntil !== nextTrialUntil
        ? [{ field: 'trialUntil', old: org.trialUntil, new: nextTrialUntil }]
        : []),
    ];
    // A same-status write of ACTIVE / SUSPENDED changes nothing; TRIAL -> TRIAL with a new date extends the trial.
    if (diff.length > 0) {
      org.status = body.status;
      org.trialUntil = nextTrialUntil;
      org.statusReason = reason;
      org.statusChangedAt = new Date().toISOString();
      journalOrgRow(org, 'organization_status_changed', org.id, reason, diff);
      addPlatformAudit({
        action: 'status',
        orgId: org.id,
        orgName: org.name,
        mode: null,
        sourceModule: 'platform',
        operation: 'status',
        sourceEntityId: org.id,
        reason,
        diff,
      });
    }
    return ok({
      id: org.id,
      status: org.status,
      statusReason: org.statusReason,
      statusChangedAt: org.statusChangedAt,
      trialUntil: org.trialUntil,
    });
  }),

  http.get(`${base}/organizations/:orgId/users`, ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    return paged(
      org.users.map((user) => userAnswer(user, org)),
      request,
    );
  }),

  http.post(`${base}/organizations/:orgId/users/:userId/invite-link`, ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    const user = org.users.find((u) => u.id === params.userId);
    if (!user) return apiError(404, 'NOT_FOUND', 'User not found');
    if (!user.active) return apiError(422, 'VALIDATION', 'Deactivated', { rule: '3.2.5-inactive' });
    if (!user.invitePending) {
      return apiError(422, 'VALIDATION', 'Already accepted', { rule: '3.2.4-9' });
    }
    addPlatformAudit({
      action: 'invite',
      orgId: org.id,
      orgName: org.name,
      mode: null,
      sourceModule: 'platform',
      operation: 'invite',
      sourceEntityId: user.id,
      reason: null,
      diff: [],
    });
    return ok(inviteAnswer(user.id));
  }),

  http.get(`${base}/organizations/:orgId/audit-entries`, ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    return paged(org.auditEntries.map(orgAuditAnswer), request);
  }),

  http.get(`${base}/organizations/:orgId/notes`, ({ request, params }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    return paged(org.notes, request);
  }),

  http.post(`${base}/organizations/:orgId/notes`, async ({ request, params }) => {
    const admin = requirePlatformAdmin(request);
    if (!admin) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const org = platformDb.orgs.find((o) => o.id === params.orgId);
    if (!org) return apiError(404, 'NOT_FOUND', 'Organisation not found');
    const body = (await request.json()) as { clientUuid: string; text: string };
    const text = body.text.trim();
    if (text.length < 3 || text.length > 2000) {
      return apiError(422, 'VALIDATION', 'Note must be 3 to 2000 characters', {
        details: { field: 'text' },
      });
    }
    const existing = platformDb.createdNoteUuids.get(body.clientUuid);
    if (existing) return ok(existing, 201);
    const note = {
      id: `pn-${crypto.randomUUID().slice(0, 8)}`,
      text,
      createdAt: new Date().toISOString(),
      platformAdminName: admin.name,
    };
    org.notes.unshift(note);
    platformDb.createdNoteUuids.set(body.clientUuid, note);
    addPlatformAudit({
      action: 'note',
      orgId: org.id,
      orgName: org.name,
      mode: null,
      sourceModule: 'platform',
      operation: 'note',
      sourceEntityId: note.id,
      reason: null,
      diff: [{ field: 'text', old: null, new: text.slice(0, 80) }],
    });
    return ok(note, 201);
  }),

  http.get(`${base}/audit`, ({ request }) => {
    if (!requirePlatformAdmin(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const params = new URL(request.url).searchParams;
    const orgId = params.get('orgId') ?? '';
    const mode = params.get('mode') ?? '';
    const actionParam = params.get('action') ?? '';
    // BR-164 (amended): `q` from one character, as P:1039.
    const rawQ = params.get('q')?.trim() ?? '';
    expireLapsedSessions();
    const actions = actionParam
      ? actionParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    let rows = [...platformDb.audit];
    if (orgId) rows = rows.filter((r) => r.orgId === orgId);
    if (mode) rows = rows.filter((r) => r.mode === mode);
    if (actions.length > 0) rows = rows.filter((r) => actions.includes(r.action));
    if (rawQ) {
      const needle = rawQ.toLowerCase();
      rows = rows.filter((r) => auditRowMatches(r, needle));
    }
    return paged(rows.map(auditAnswer), request);
  }),
];
