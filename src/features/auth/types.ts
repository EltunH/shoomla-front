import type { z } from 'zod';
import type {
  accessTokenSchema,
  currentUserSchema,
  farmSummarySchema,
  forgotPasswordFormSchema,
  loginFormSchema,
  meResponseSchema,
  roleSchema,
  setPasswordFormSchema,
} from './schemas';

export type Role = z.infer<typeof roleSchema>;
export type FarmSummary = z.infer<typeof farmSummarySchema>;
export type CurrentUser = z.infer<typeof currentUserSchema>;
export type MeResponse = z.infer<typeof meResponseSchema>;
export type AccessToken = z.infer<typeof accessTokenSchema>;
export type LoginForm = z.infer<typeof loginFormSchema>;
export type ForgotPasswordForm = z.infer<typeof forgotPasswordFormSchema>;
export type SetPasswordForm = z.infer<typeof setPasswordFormSchema>;
