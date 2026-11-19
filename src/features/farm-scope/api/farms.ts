import { useMutation, useQueryClient } from '@tanstack/react-query';
import { farmSummarySchema } from '@/features/auth';
import { apiRequest } from '@/shared/api';

/**
 * POST /v1/farms (3.03-land.md:39, S M; AN-155): `name*`, `location?` (the form's «Bölgə», 3.03:26). Refused with 422
 * `VALIDATION` rule `R-51` when the organisation's farm limit is reached (3.03:136); a used name is a 422 on `name`
 * (NOT IN BACKEND YET, AN-155 addition). The answer is the new farm as `/auth/me` lists it.
 */
export function useCreateFarmMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; location: string | null }) =>
      apiRequest('/farms', farmSummarySchema, { method: 'POST', body }),
    // A new orchard changes the user's farm list (`/auth/me`) and every «Bütün bağlar» read: all is read again.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
