// Shared input / select / textarea styles (kept apart from the components for fast refresh).

export const controlClasses =
  'min-h-11 w-full rounded-input border border-border bg-surface px-[13px] py-[11px] text-control text-ink outline-none placeholder:text-subtle focus-visible:border-brand-400 disabled:bg-canvas disabled:text-muted aria-invalid:border-danger-input aria-invalid:bg-danger-tint pointer-coarse:text-[16px]';

/**
 * Size variants, set by `<Field size>` through the control props; a caller's className still merges on top.
 * large: login and land wizard (prototype L106, L5287) - 14px, 9px radius, 40px. compact: planting drawer
 * (P:4916) - 13.5px, 9px radius, 9px 11px padding, 36px. Both keep the 44px floor on touch screens only.
 */
export const controlSizeClasses = {
  large: 'min-h-0 rounded-control text-input pointer-coarse:min-h-11',
  compact: 'min-h-0 rounded-control px-[11px] py-[9px] pointer-coarse:min-h-11',
} as const;

export type ControlSize = { controlSize?: keyof typeof controlSizeClasses | undefined };
