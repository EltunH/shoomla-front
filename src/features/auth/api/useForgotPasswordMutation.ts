import { useMutation } from '@tanstack/react-query';
import { authApi } from './authApi';

export function useForgotPasswordMutation() {
  return useMutation({ mutationFn: authApi.forgotPassword });
}
