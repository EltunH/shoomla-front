import type { z } from 'zod';
import type {
  accessTokenSchema,
  currentUserSchema,
  farmSummarySchema,
  forgotPasswordFormSchema,
  loginFormSchema,
  roleSchema,
} from './schemas';

export type Role = z.infer<typeof roleSchema>;
export type FarmSummary = z.infer<typeof farmSummarySchema>;
export type CurrentUser = z.infer<typeof currentUserSchema>;
export type AccessToken = z.infer<typeof accessTokenSchema>;
export type LoginForm = z.infer<typeof loginFormSchema>;
export type ForgotPasswordForm = z.infer<typeof forgotPasswordFormSchema>;
