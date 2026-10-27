import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Custom theme font sizes must be registered, otherwise tailwind-merge reads `text-body` as a colour and
// drops it when a `text-ink` class follows. Custom radii likewise, or `rounded-input` and `rounded-control` both stay.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ['input', 'chip', 'control', 'callout', 'card-sm', 'card', 'modal'],
      text: [
        'caption',
        'badge',
        'label',
        'compact',
        'body',
        'control',
        'input',
        'card-title',
        'modal-title',
        'drawer-title',
        'page-title',
        'auth-title',
        'headline',
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
