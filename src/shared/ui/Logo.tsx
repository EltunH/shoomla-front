import logoColor from '@/shared/assets/brand/shoomla-loqo.svg';
import logoWhite from '@/shared/assets/brand/shoomla-loqo-ag.svg';
import mark from '@/shared/assets/brand/shoomla-isare.svg';
import { cn } from '@/shared/lib/cn';

type LogoProps = {
  /** `white` for dark/green backgrounds, `mark` for the square symbol only. */
  variant?: 'color' | 'white' | 'mark';
  className?: string;
};

const SOURCES = { color: logoColor, white: logoWhite, mark } as const;

// Brand set from the design export (brend/shoomla); the prototype still shows the old "agri" placeholder.
export function Logo({ variant = 'color', className }: LogoProps) {
  return <img src={SOURCES[variant]} alt="Shoomla" className={cn('h-8 w-auto', className)} />;
}
