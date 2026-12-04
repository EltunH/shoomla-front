// Gate AG round 2 (checker): what the G-2 folded text writes for a dose the form accepts. RecommendationForm.tsx:202-205
// folds `formatUpTo(dose, 2)`; `doseOf` takes any decimals (`isDecimal`, field-work/schemas.ts:921).
// Usage: npx vitest run scripts/parity/gates/ag/r2-dose.test.mjs > scripts/parity/gates/ag/out/r2-dose.txt
import { expect, test } from 'vitest';
import { isDecimal } from '@/features/field-work';
import { formatUpTo } from '@/shared/lib/format';

test('folded dose text for typed doses', () => {
  const typed = ['1,5', '0,125', '1,255', '0,004', '0,0049', '2,005'];
  const rows = typed.map((dose) => {
    const value = Number(dose.replace(',', '.'));
    return `${dose} accepted ${isDecimal(dose) && value > 0} -> folded «${formatUpTo(value, 2)}»`;
  });
  console.log(rows.join('\n'));
  expect(rows).toHaveLength(typed.length);
});
