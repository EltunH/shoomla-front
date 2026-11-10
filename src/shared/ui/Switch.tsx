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
  /** `sm` = the form switch 34x20, knob 16 (sale lot block, P:5790-5838). */
  size?: 'md' | 'sm';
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
  const isSmall = size === 'sm';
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
        isSmall ? 'h-5 w-[34px] rounded-[10px]' : 'h-[22px] w-10 rounded-[11px]',
        'bg-disabled data-[state=checked]:bg-brand-600',
      )}
    >
      <RadixSwitch.Thumb
        className={cn(
          'absolute top-0.5 start-0.5 flex items-center justify-center rounded-full bg-white shadow-knob transition-transform',
          isSmall
            ? 'size-4 data-[state=checked]:translate-x-[14px] rtl:data-[state=checked]:-translate-x-[14px]'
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
