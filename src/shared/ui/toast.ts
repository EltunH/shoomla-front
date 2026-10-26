import { toast as sonnerToast } from 'sonner';

// Sonner is wrapped once here; features import `toast` from shared/ui only.
// Durations follow the prototype toast (PATTERNS.md section 13): 4 s, errors 6 s.
const SUCCESS_MS = 4000;
const ERROR_MS = 6000;

export const toast = {
  success: (message: string) => sonnerToast.success(message, { duration: SUCCESS_MS }),
  error: (message: string) => sonnerToast.error(message, { duration: ERROR_MS }),
  warning: (message: string) => sonnerToast.warning(message, { duration: SUCCESS_MS }),
};
