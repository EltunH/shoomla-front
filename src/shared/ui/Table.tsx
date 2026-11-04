import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

// Compound table parts (PATTERNS.md section 3). One file on purpose: the parts are only meaningful together.

export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full border-collapse', className)} {...props} />
    </div>
  );
}

export function TableHead(props: ComponentProps<'thead'>) {
  return <thead className="bg-canvas" {...props} />;
}

type ThProps = Omit<ComponentProps<'th'>, 'align'> & { align?: 'start' | 'end' };

export function Th({ className, align = 'start', ...props }: ThProps) {
  return (
    <th
      scope="col"
      className={cn(
        'px-5 py-3 text-badge font-semibold tracking-[0.04em] whitespace-nowrap text-subtle uppercase',
        align === 'end' ? 'text-end' : 'text-start',
        className,
      )}
      {...props}
    />
  );
}

type TrProps = ComponentProps<'tr'> & { isDimmed?: boolean };

export function Tr({ className, isDimmed = false, ...props }: TrProps) {
  return (
    <tr
      className={cn('border-t border-divider hover:bg-canvas', isDimmed && 'opacity-50', className)}
      {...props}
    />
  );
}

type TdProps = Omit<ComponentProps<'td'>, 'align'> & {
  align?: 'start' | 'end';
  isNumeric?: boolean;
};

export function Td({ className, align = 'start', isNumeric = false, ...props }: TdProps) {
  return (
    <td
      className={cn(
        'px-5 py-[13px] text-body text-ink-3',
        (align === 'end' || isNumeric) && 'text-end whitespace-nowrap',
        isNumeric && 'tnum',
        className,
      )}
      {...props}
    />
  );
}
