import { isApiError } from '@/shared/api';

/** The row cap a refused file names (422 `EX-cap`, `details.cap`), null for any other failure. */
export const exportCapOf = (error: unknown) => {
  if (!isApiError(error)) return null;
  const { details } = error;
  return typeof details === 'object' &&
    details !== null &&
    'cap' in details &&
    typeof details.cap === 'number'
    ? details.cap
    : null;
};
