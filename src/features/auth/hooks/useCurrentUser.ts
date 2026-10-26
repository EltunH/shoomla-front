import { useMeQuery } from '../api/useMeQuery';
import type { CurrentUser } from '../types';

/** The signed-in user. Only valid below <RequireAuth>, which renders children once the user is loaded. */
export function useCurrentUser(): CurrentUser {
  const { data } = useMeQuery();
  if (!data) throw new Error('useCurrentUser() was called outside <RequireAuth>');
  return data;
}
