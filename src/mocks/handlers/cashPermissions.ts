import { http } from 'msw';
import { z } from 'zod';
import { env } from '@/shared/config/env';
import { isLive } from '../db';
import { EMPLOYEES } from '../fieldWork';
import { apiError, ok } from '../respond';
import { guard, holdsFarm } from '../session';
import { setUserCash } from './users';

// Mock of the «Kassa icazəsi» write (S3 RS3a, AN-259; names inferred): R-53 (sources/wiki/Backend Handoff.md:302)
// permission = (person, orchard, direction out|in), default none, the Sahib role always; only the Sahib changes it,
// audited (AN-266). A staff person has one orchard, their own (P:9595); the flags are the `canPayOut` / `canReceive`
// every person picker reads (AN-91, AN-116). A system user has the orchards of the scope (P:9594, AN-260).
const bodySchema = z.object({
  personType: z.enum(['EMPLOYEE', 'USER']),
  personId: z.string(),
  farmId: z.string(),
  direction: z.enum(['OUT', 'IN']),
  allowed: z.boolean(),
});

export const cashPermissionsHandlers = [
  http.put(`${env.apiBaseUrl}/v1/cash-permissions`, async ({ request }) => {
    const denied = guard(request, ['OWNER']);
    if (denied) return denied;
    const body = bodySchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', z.prettifyError(body.error));
    const { personType, personId, farmId, direction, allowed } = body.data;
    // A system user: an orchard of the scope; the Sahib role has no rows (R-53).
    if (personType === 'USER') return setUserCash(request, personId, farmId, direction, allowed);
    const person = EMPLOYEES.find(
      (item) => item.id === personId && isLive(item) && holdsFarm(request, item.farmId),
    );
    if (!person) return apiError(404, 'NOT_FOUND', 'Person not found');
    if (person.farmId !== farmId) {
      return apiError(422, 'VALIDATION', 'A staff person has the own orchard only', {
        rule: 'R-53-farm',
        details: { field: 'farmId' },
      });
    }
    if (direction === 'OUT') person.canPayOut = allowed;
    else person.canReceive = allowed;
    return ok({
      personType: 'EMPLOYEE',
      personId,
      farmId,
      canPayOut: person.canPayOut === true,
      canReceive: person.canReceive === true,
    });
  }),
];
