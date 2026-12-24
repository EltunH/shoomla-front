import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest, type ApiBody, type ApiSchemas } from '@/shared/api';

/** 201 `FarmResponseDTO` (api/openapi.json). */
const farmResponseSchema: z.ZodType<ApiSchemas['FarmResponseDTO']> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  name: z.string(),
  location: z.string().nullable(),
  status: z.enum(['ACTIVE', 'ARCHIVED']),
  parcelCount: z.number().int(),
  areaM2: z.number(),
  treeCount: z.number().int(),
  liveTreeCount: z.number().int(),
  ownedAreaM2: z.number().int(),
  leasedAreaM2: z.number().int(),
});

/**
 * POST /v1/farms (`CreateFarmRequestDTO`: `clientUuid*`, `name*`, `location?`; BW8d5). A caller without every farm is
 * refused with 403 `FORBIDDEN_SCOPE` (BE farm.service.ts:76-78), the full farm limit with 422 `VALIDATION` rule `R-51`
 * `details.farmLimit`; the same `clientUuid` again returns the farm it created. A used name is a 422 on `name` in the
 * mock only (NOT IN BACKEND: AN-155 addition, owner Q435 a).
 */
export function useCreateFarmMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ApiBody<'/v1/farms', 'post'>) =>
      apiRequest('/farms', farmResponseSchema, { method: 'POST', body }),
    // A new orchard changes the user's farm list (`/auth/me`) and every «Bütün bağlar» read: all is read again.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
