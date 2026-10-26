import { http } from 'msw';
import { env } from '@/shared/config/env';
import { FARM_SETTINGS } from '../fixtures';
import { apiError, ok } from '../respond';
import { userFromRequest } from '../session';

export const farmSettingsHandlers = [
  http.get(`${env.apiBaseUrl}/v1/farm-settings`, ({ request }) => {
    if (!userFromRequest(request)) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const farmId = new URL(request.url).searchParams.get('farmId') ?? '';
    const settings = FARM_SETTINGS[farmId];
    return settings ? ok(settings) : apiError(404, 'NOT_FOUND', 'Farm not found');
  }),
];
