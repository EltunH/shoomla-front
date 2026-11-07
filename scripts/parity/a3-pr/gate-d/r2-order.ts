// Gate A3-PR D round 2 (G-4): the mock work entries that block each planting's delete, with their dates, in the order
// the delete check answers (newest first after the fix) and in db order. Usage: npx tsx scripts/parity/a3-pr/gate-d/r2-order.ts
import { db } from '../../../../src/mocks/db';

for (const planting of db.plantings) {
  const rows = db.workEntries.filter(
    (entry) =>
      entry.parcelId === planting.parcelId &&
      entry.status !== 'CANCELLED' &&
      entry.businessDate >= planting.plantDate &&
      (entry.varietyIds.length === 0 || entry.varietyIds.includes(planting.varietyId)),
  );
  if (!rows.length) continue;
  const fmt = (list: typeof rows) => list.map((entry) => `${entry.docNo} ${entry.businessDate}`).join(', ');
  console.log(`${planting.id} ${planting.parcelId} ${planting.varietyId}`);
  console.log(`  db:     ${fmt(rows)}`);
  console.log(`  newest: ${fmt(rows.toSorted((a, b) => b.businessDate.localeCompare(a.businessDate)))}`);
}
