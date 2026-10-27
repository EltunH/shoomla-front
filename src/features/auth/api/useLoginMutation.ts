import { useMutation, useQueryClient } from '@tanstack/react-query';
import { signedOutMarker } from '../sessionBridge';
import { useSessionStore } from '../store/useSessionStore';
import type { LoginForm } from '../types';
import { authApi, authKeys } from './authApi';

/** Signs in, then loads the user so the caller can redirect by role. */
export function useLoginMutation() {
  const queryClient = useQueryClient();
  const startSession = useSessionStore((state) => state.startSession);

  return useMutation({
    mutationFn: async (form: LoginForm) => {
      // Nothing cached for a previous user may survive into this session.
      queryClient.clear();
      const { accessToken } = await authApi.login(form);
      signedOutMarker.clear();
      startSession(accessToken);
      const user = await authApi.me();
      queryClient.setQueryData(authKeys.me(), user);
      return user;
    },
  });
}
