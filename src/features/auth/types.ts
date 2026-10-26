import type { z } from 'zod';
import type {
  currentUserSchema,
  farmSummarySchema,
  forgotPasswordFormSchema,
  loginFormSchema,
  roleSchema,
  tokenPairSchema,
} from './schemas';

export type Role = z.infer<typeof roleSchema>;
export type FarmSummary = z.infer<typeof farmSummarySchema>;
export type CurrentUser = z.infer<typeof currentUserSchema>;
export type TokenPair = z.infer<typeof tokenPairSchema>;
export type LoginForm = z.infer<typeof loginFormSchema>;
export type ForgotPasswordForm = z.infer<typeof forgotPasswordFormSchema>;
