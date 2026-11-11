import { LoaderCircle } from 'lucide-react';
import { Switch as RadixSwitch } from 'radix-ui';
import { cn } from '@/shared/lib/cn';

type SwitchProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  title?: string;
  disabled?: boolean;
  /** A request is running (owner rule 2026-11-09): disabled, `aria-busy`, a spinner in the knob. */
  loading?: boolean;
  /** `sm` = the form switch 34x20, knob 16 (sale lot block, P:5790-5838); `toggle` = 36x20, knob 16 (tara receipt
   * money toggles, P:6244-6281). */
  size?: 'md' | 'sm' | 'toggle';
};

/** 40x22 table switch (registry status, PATTERNS.md 2.6) with role="switch" for assistive tech. */
export function Switch({
  checked,
  onCheckedChange,
  label,
  title,
  disabled = false,
  loading = false,
  size = 'md',
}: SwitchProps) {
  const isSmall = size !== 'md';
  return (
    <RadixSwitch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={label}
      title={title}
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        size === 'md'
          ? 'h-[22px] w-10 rounded-[11px]'
          : cn('h-5 rounded-[10px]', size === 'sm' ? 'w-[34px]' : 'w-9'),
        'bg-disabled data-[state=checked]:bg-brand-600',
      )}
    >
      <RadixSwitch.Thumb
        className={cn(
          'absolute top-0.5 start-0.5 flex items-center justify-center rounded-full bg-white shadow-knob transition-transform',
          size === 'sm'
            ? 'size-4 data-[state=checked]:translate-x-[14px] rtl:data-[state=checked]:-translate-x-[14px]'
            : isSmall
              ? 'size-4 data-[state=checked]:translate-x-4 rtl:data-[state=checked]:-translate-x-4'
              : 'size-[18px] data-[state=checked]:translate-x-[18px] rtl:data-[state=checked]:-translate-x-[18px]',
        )}
      >
        {loading && (
          <LoaderCircle
            data-spinner
            aria-hidden
            className="size-3 animate-spin text-muted motion-reduce:animate-[spin_1.6s_linear_infinite]"
          />
        )}
      </RadixSwitch.Thumb>
    </RadixSwitch.Root>
  );
}
