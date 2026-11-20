import { useMutation } from '@tanstack/react-query';
import { authApi } from './authApi';

export function useSetPasswordMutation() {
  return useMutation({ mutationFn: authApi.setPassword });
}
