import {
  platformAdminSchema,
  platformAlertsResponseSchema,
  platformAuditRowSchema,
  platformCreateOrgResponseSchema,
  platformInviteLinkSchema,
  platformLiveSessionEnvelopeSchema,
  platformLoginResponseSchema,
  platformNoteSchema,
  platformOrgAuditEntrySchema,
  platformOrgDetailSchema,
  platformOrgListMetaSchema,
  platformOrgSummarySchema,
  platformOrgUserSchema,
  platformSessionHistoryRowSchema,
  platformSessionStateSchema,
  platformStartSessionResponseSchema,
  platformStatisticsSchema,
  platformUpdateLicenceResponseSchema,
  platformUpdateOrgResponseSchema,
  platformUpdateStatusResponseSchema,
  type LicencePlan,
  type OrgStatus,
  type PlatformSessionMode,
} from '../schemas';
import {
  platformCommand,
  platformFile,
  platformPage,
  platformPageWith,
  platformRequest,
} from './platformClient';

export const platformKeys = {
  all: ['platform'] as const,
  me: ['platform', 'me'] as const,
  session: ['platform', 'session'] as const,
  statistics: ['platform', 'statistics'] as const,
  alerts: (limit?: number) => ['platform', 'alerts', limit ?? 8] as const,
  organizations: (query?: Record<string, unknown>) =>
    ['platform', 'organizations', query ?? {}] as const,
  organization: (orgId: string) => ['platform', 'organization', orgId] as const,
  orgUsers: (orgId: string) => ['platform', 'organization', orgId, 'users'] as const,
  orgAudit: (orgId: string) => ['platform', 'organization', orgId, 'audit'] as const,
  orgNotes: (orgId: string) => ['platform', 'organization', orgId, 'notes'] as const,
  sessions: (query?: Record<string, unknown>) => ['platform', 'sessions', query ?? {}] as const,
  audit: (query?: Record<string, unknown>) => ['platform', 'audit', query ?? {}] as const,
};

export const platformApi = {
  login: (body: { email: string; password: string }) =>
    platformRequest('/platform/auth/login', platformLoginResponseSchema, {
      method: 'POST',
      body,
      skipAuth: true,
      withCredentials: true,
    }),

  logout: () =>
    platformCommand('/platform/auth/logout', {
      method: 'POST',
      withCredentials: true,
    }),

  me: (signal?: AbortSignal) => platformRequest('/platform/me', platformAdminSchema, { signal }),

  liveSession: (signal?: AbortSignal) =>
    platformRequest('/platform/session', platformLiveSessionEnvelopeSchema, { signal }),

  startSession: (orgId: string, body: { mode: PlatformSessionMode; reason?: string }) =>
    platformRequest(
      `/platform/organizations/${orgId}/session`,
      platformStartSessionResponseSchema,
      {
        method: 'POST',
        body,
      },
    ),

  extendSession: (orgId: string, sessionId: string) =>
    platformRequest(
      `/platform/organizations/${orgId}/sessions/${sessionId}/extend`,
      platformSessionStateSchema,
      { method: 'POST' },
    ),

  endSession: (orgId: string, sessionId: string) =>
    platformRequest(
      `/platform/organizations/${orgId}/sessions/${sessionId}/end`,
      platformSessionStateSchema,
      { method: 'POST' },
    ),

  statistics: (signal?: AbortSignal) =>
    platformRequest('/platform/statistics', platformStatisticsSchema, { signal }),

  alerts: (limit = 8, signal?: AbortSignal) =>
    platformRequest('/platform/alerts', platformAlertsResponseSchema, {
      query: { limit },
      signal,
    }),

  organizations: (
    query: {
      q?: string;
      status?: OrgStatus;
      attention?: boolean;
      crop?: string;
      sort?: 'area' | 'sales' | 'lastLogin' | 'expiry' | 'name';
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal,
  ) =>
    platformPageWith(
      '/platform/organizations',
      platformOrgSummarySchema,
      platformOrgListMetaSchema,
      {
        query: {
          q: query.q,
          status: query.status,
          attention: query.attention ? 'true' : undefined,
          crop: query.crop,
          sort: query.sort,
          page: query.page,
          limit: query.limit,
        },
        signal,
      },
    ),

  createOrganization: (body: {
    clientUuid: string;
    name: string;
    owner: { name: string; email: string };
    phone?: string | null;
    region?: string | null;
  }) =>
    platformRequest('/platform/organizations', platformCreateOrgResponseSchema, {
      method: 'POST',
      body,
    }),

  exportCsv: (
    kind: 'organizations' | 'platform-audit',
    query: Record<string, string | number | boolean | undefined> = {},
  ) =>
    platformFile('/platform/exports', {
      query: { kind, ...query },
    }),

  organization: (orgId: string, signal?: AbortSignal) =>
    platformRequest(`/platform/organizations/${orgId}`, platformOrgDetailSchema, { signal }),

  updateOrganization: (
    orgId: string,
    body: { name?: string; phone?: string | null; region?: string | null },
  ) =>
    platformRequest(`/platform/organizations/${orgId}`, platformUpdateOrgResponseSchema, {
      method: 'PATCH',
      body,
    }),

  updateLicence: (
    orgId: string,
    body: {
      plan: LicencePlan;
      farmLimit: number;
      startsOn: string;
      expiresOn: string;
      reason: string;
    },
  ) =>
    platformRequest(
      `/platform/organizations/${orgId}/licence`,
      platformUpdateLicenceResponseSchema,
      { method: 'PUT', body },
    ),

  updateStatus: (orgId: string, body: { status: OrgStatus; reason: string }) =>
    platformRequest(`/platform/organizations/${orgId}/status`, platformUpdateStatusResponseSchema, {
      method: 'PATCH',
      body,
    }),

  orgUsers: (orgId: string, signal?: AbortSignal) =>
    platformPage(`/platform/organizations/${orgId}/users`, platformOrgUserSchema, {
      query: { page: 1, limit: 100 },
      signal,
    }),

  resendInvite: (orgId: string, userId: string) =>
    platformRequest(
      `/platform/organizations/${orgId}/users/${userId}/invite-link`,
      platformInviteLinkSchema,
      { method: 'POST' },
    ),

  orgAudit: (orgId: string, signal?: AbortSignal) =>
    platformPage(`/platform/organizations/${orgId}/audit-entries`, platformOrgAuditEntrySchema, {
      query: { page: 1, limit: 40 },
      signal,
    }),

  orgNotes: (orgId: string, signal?: AbortSignal) =>
    platformPage(`/platform/organizations/${orgId}/notes`, platformNoteSchema, {
      query: { page: 1, limit: 50 },
      signal,
    }),

  addNote: (orgId: string, body: { clientUuid: string; text: string }) =>
    platformRequest(`/platform/organizations/${orgId}/notes`, platformNoteSchema, {
      method: 'POST',
      body,
    }),

  audit: (
    query: {
      orgId?: string;
      q?: string;
      action?: string;
      mode?: PlatformSessionMode;
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal,
  ) =>
    platformPage('/platform/audit', platformAuditRowSchema, {
      query: {
        orgId: query.orgId,
        q: query.q,
        action: query.action,
        mode: query.mode,
        page: query.page,
        limit: query.limit,
      },
      signal,
    }),

  sessions: (query: { orgId?: string; page?: number; limit?: number } = {}, signal?: AbortSignal) =>
    platformPage('/platform/sessions', platformSessionHistoryRowSchema, {
      query: { orgId: query.orgId, page: query.page, limit: query.limit },
      signal,
    }),
};
