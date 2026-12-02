import type { CompletePreviewDto } from '@/features/field-work';
import type { WorkEntryRecord as WorkEntry } from './fieldWork';

// «İşə görə» piece pay as the backend would compute it (prototype N4, P:14777-14800, AN-53), for the mock only.

type PieceBody = {
  mode: 'CREW' | 'EACH';
  rows?: { name: string; quantityMilli: number }[] | undefined;
  rowRanges?: { fromRow: number; toRow: number }[] | undefined;
  treesOverride?: number | undefined;
};

/** Rows -> trees from the parcel's average trees per row (the backend counts each row exactly). */
function treesOf(
  factMilli: number,
  parcel: { rowCount: number; treeCount: number },
  rowRanges: PieceBody['rowRanges'],
) {
  const { rowCount, treeCount } = parcel;
  const rows = new Set<number>();
  let rowsOutside = false;
  for (const range of rowRanges ?? []) {
    if (range.fromRow < 1 || range.toRow > rowCount) rowsOutside = true;
    for (let row = Math.max(1, range.fromRow); row <= Math.min(range.toRow, rowCount); row += 1) {
      rows.add(row);
    }
  }
  const exact = rows.size > 0 && !rowsOutside;
  const perRow = (count: number) => (rowCount > 0 ? Math.round((count * treeCount) / rowCount) : 0);
  return {
    count: exact ? perRow(rows.size) : perRow(factMilli / 1000),
    exact,
    rowCount: rows.size,
    factRows: Math.round(factMilli / 1000),
    avgPerRowMilli: rowCount > 0 ? Math.round((treeCount * 1000) / rowCount) : 0,
    parcelRows: rowCount,
    rowsOutside,
  };
}

export function piecePay(
  entry: WorkEntry,
  factMilli: number,
  parcel: { rowCount: number; treeCount: number } | undefined,
  body: PieceBody | undefined,
): NonNullable<CompletePreviewDto['piece']> {
  const unit = entry.pieceUnit ?? 'WORK';
  const rate = entry.pieceRate ?? 0;
  const trees = unit === 'TREE' && parcel ? treesOf(factMilli, parcel, body?.rowRanges) : null;
  const factPay = trees ? (body?.treesOverride ?? trees.count) * 1000 : factMilli;
  const isEach = body?.mode === 'EACH';
  const rows = isEach ? (body.rows ?? []) : [];
  const rowAmounts = rows.map((row) => Math.round((row.quantityMilli * rate) / 1000));
  const payQuantityMilli = isEach ? rows.reduce((sum, row) => sum + row.quantityMilli, 0) : factPay;
  const amount = isEach
    ? rowAmounts.reduce((sum, value) => sum + value, 0)
    : Math.round((payQuantityMilli * rate) / 1000);
  const headcount =
    entry.crew.reduce((sum, line) => sum + line.headcount, 0) + entry.staffIds.length;
  return {
    // The backend's words: TASK / TREE and the rate × 100 as `rateE4` (FF-d-1, FF-d-2).
    unit: unit === 'TREE' ? 'TREE' : 'TASK',
    rateE4: Math.round(rate * 100),
    payQuantityMilli,
    factQuantityMilli: factPay,
    amount,
    headcount,
    perHead: !isEach && headcount > 1 ? Math.round(amount / headcount) : null,
    trees,
    rowAmounts,
    mismatch: isEach && factPay > 0 && payQuantityMilli !== factPay,
    zeroPay: factMilli > 0 && amount <= 0,
  };
}
