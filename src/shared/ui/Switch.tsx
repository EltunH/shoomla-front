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
};

/** 40x22 table switch (registry status, PATTERNS.md 2.6) with role="switch" for assistive tech. */
export function Switch({
  checked,
  onCheckedChange,
  label,
  title,
  disabled = false,
  loading = false,
}: SwitchProps) {
  return (
    <RadixSwitch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={label}
      title={title}
      className={cn(
        'relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer rounded-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        'bg-disabled data-[state=checked]:bg-brand-600',
      )}
    >
      <RadixSwitch.Thumb className="absolute top-0.5 start-0.5 flex size-[18px] items-center justify-center rounded-full bg-white shadow-knob transition-transform data-[state=checked]:translate-x-[18px] rtl:data-[state=checked]:-translate-x-[18px]">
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
