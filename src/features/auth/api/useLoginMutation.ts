import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSessionStore } from '../store/useSessionStore';
import type { LoginForm } from '../types';
import { authApi, authKeys } from './authApi';

/** Signs in, then loads the user so the caller can redirect by role. */
export function useLoginMutation() {
  const queryClient = useQueryClient();
  const startSession = useSessionStore((state) => state.startSession);

  return useMutation({
    mutationFn: async (form: LoginForm) => {
      const tokens = await authApi.login(form);
      startSession(tokens);
      return queryClient.query({ queryKey: authKeys.me(), queryFn: () => authApi.me() });
    },
  });
}
