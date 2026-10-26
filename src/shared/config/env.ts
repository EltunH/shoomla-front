import { z } from 'zod';

// Environment is read once, here, and validated: a bad value fails at startup instead of at the first request.
const envSchema = z.object({
  VITE_API_BASE_URL: z.url(),
  VITE_API_MOCKING: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

const parsed = envSchema.safeParse(import.meta.env);
if (!parsed.success) {
  throw new Error(`Invalid environment variables: ${z.prettifyError(parsed.error)}`);
}

export const env = {
  apiBaseUrl: parsed.data.VITE_API_BASE_URL.replace(/\/$/, ''),
  isApiMocking: parsed.data.VITE_API_MOCKING,
} as const;
