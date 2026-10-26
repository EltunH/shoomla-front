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

type ThProps = ComponentProps<'th'> & { align?: 'left' | 'right' };

export function Th({ className, align = 'left', ...props }: ThProps) {
  return (
    <th
      scope="col"
      className={cn(
        'px-3 py-[10px] text-badge font-semibold tracking-[0.04em] whitespace-nowrap text-subtle uppercase first:pl-5 last:pr-5',
        align === 'right' ? 'text-right' : 'text-left',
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

type TdProps = ComponentProps<'td'> & { align?: 'left' | 'right'; isNumeric?: boolean };

export function Td({ className, align = 'left', isNumeric = false, ...props }: TdProps) {
  return (
    <td
      className={cn(
        'px-3 py-[13px] text-body text-ink-3 first:pl-5 last:pr-5',
        (align === 'right' || isNumeric) && 'text-right whitespace-nowrap',
        isNumeric && 'tnum',
        className,
      )}
      {...props}
    />
  );
}
