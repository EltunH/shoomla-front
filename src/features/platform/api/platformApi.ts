import type { QueryClient } from '@tanstack/react-query';
import {
  platformAdminSchema,
  platformAlertsResponseSchema,
  platformAuditRowSchema,
  platformCreateOrgResponseSchema,
  platformFarmLimitResponseSchema,
  platformPaymentSchema,
  platformInviteLinkSchema,
  platformLiveSessionEnvelopeSchema,
  platformLoginResponseSchema,
  platformNoteSchema,
  platformOrgAuditEntrySchema,
  platformOrgDetailSchema,
  platformOrgListMetaSchema,
  platformOrgSummarySchema,
  platformOrgUserSchema,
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
  /** Without `page`: the prefix of every payments page of the organisation. */
  payments: (orgId: string, page?: number) =>
    page === undefined
      ? (['platform', 'organization', orgId, 'payments'] as const)
      : (['platform', 'organization', orgId, 'payments', page] as const),
  audit: (query?: Record<string, unknown>) => ['platform', 'audit', query ?? {}] as const,
};

/** A-5 (BR-170 «Journal», BR-172, BR-183): a payment, a void or a farm limit change moves these reads. */
export async function invalidateLicenceReads(queryClient: QueryClient, orgId: string) {
  await Promise.all(
    [
      platformKeys.organization(orgId),
      ['platform', 'organizations'],
      platformKeys.statistics,
      ['platform', 'alerts'],
      ['platform', 'audit'],
      platformKeys.orgAudit(orgId),
      platformKeys.payments(orgId),
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}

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

  payments: (orgId: string, query: { page: number; limit: number }, signal?: AbortSignal) =>
    platformPage(`/platform/organizations/${orgId}/payments`, platformPaymentSchema, {
      query,
      signal,
    }),

  recordPayment: (
    orgId: string,
    body: {
      clientUuid: string;
      paidOn: string;
      amount: number;
      paidUntil: string;
      reference: string | null;
    },
  ) =>
    platformRequest(`/platform/organizations/${orgId}/payments`, platformPaymentSchema, {
      method: 'POST',
      body,
    }),

  voidPayment: (orgId: string, paymentId: string, body: { reason: string }) =>
    platformRequest(
      `/platform/organizations/${orgId}/payments/${paymentId}/void`,
      platformPaymentSchema,
      { method: 'POST', body },
    ),

  updateFarmLimit: (orgId: string, body: { farmLimit: number; reason: string }) =>
    platformRequest(
      `/platform/organizations/${orgId}/farm-limit`,
      platformFarmLimitResponseSchema,
      { method: 'PATCH', body },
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
};
