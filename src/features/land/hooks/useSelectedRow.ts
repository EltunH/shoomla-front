import { useSearchParams } from 'react-router';

/** The row picked in the rows card: `?row=n` (D-3); a value that is not a row of this kvartal is no row. */
export function useSelectedRow(rowCount: number) {
  const [params, setParams] = useSearchParams();
  const value = Number(params.get('row'));
  const row = Number.isInteger(value) && value >= 1 && value <= rowCount ? value : null;
  // A push, so Back closes the row card and keeps the kvartal.
  const select = (n: number) => {
    if (n !== row) setParams({ row: String(n) });
  };
  return { row, select };
}
