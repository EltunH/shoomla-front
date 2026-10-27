import { Check } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

type WizardStepperProps = { steps: readonly string[]; current: number };

/** Step dots of the kvartal wizard (P:5277-5285): current green, done light green with a tick. */
export function WizardStepper({ steps, current }: WizardStepperProps) {
  return (
    <ol className="mb-5 flex items-center gap-2">
      {steps.map((name, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        return (
          <li
            key={name}
            aria-current={isCurrent ? 'step' : undefined}
            className="flex items-center gap-2 text-label font-semibold text-muted"
          >
            <span
              className={cn(
                'flex size-6 items-center justify-center rounded-full text-badge font-bold',
                isCurrent && 'bg-brand-600 text-white',
                isDone && 'bg-brand-100 text-brand-700',
                !isCurrent && !isDone && 'bg-divider text-subtle',
              )}
            >
              {isDone ? <Check aria-hidden className="size-3.5" /> : index + 1}
            </span>
            <span className={cn(isCurrent && 'text-ink')}>{name}</span>
            {index < steps.length - 1 && <span aria-hidden className="h-px w-5 bg-border" />}
          </li>
        );
      })}
    </ol>
  );
}
