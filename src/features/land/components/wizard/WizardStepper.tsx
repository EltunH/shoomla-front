import { Fragment } from 'react';
import { cn } from '@/shared/lib/cn';

type WizardStepperProps = { steps: readonly string[]; current: number };

/**
 * Step dots of the kvartal wizard (P:5277-5285, measured): spread over the full width with 2px lines between them;
 * current dot green, done dots light green, labels 11px/600.
 */
export function WizardStepper({ steps, current }: WizardStepperProps) {
  return (
    <ol className="mb-4 flex items-center gap-2 min-[960px]:mb-5">
      {steps.map((name, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        return (
          <Fragment key={name}>
            {/* 2px rounded line, green after a done step (P:13065). */}
            {index > 0 && (
              <li
                aria-hidden
                className={cn(
                  'h-0.5 min-w-2 flex-1 rounded-[2px]',
                  index <= current ? 'bg-brand-300' : 'bg-divider',
                )}
              />
            )}
            <li
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'flex items-center gap-1.5 text-[11px] font-semibold',
                isCurrent ? 'text-brand-700' : 'text-subtle',
              )}
            >
              <span
                className={cn(
                  'flex size-[22px] items-center justify-center rounded-full text-[11px] font-bold',
                  isCurrent && 'bg-brand-600 text-white',
                  isDone && 'bg-brand-100 text-brand-700',
                  !isCurrent && !isDone && 'bg-divider text-subtle',
                )}
              >
                {index + 1}
              </span>
              {name}
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
