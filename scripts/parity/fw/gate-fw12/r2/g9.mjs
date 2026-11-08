// Gate FW-12 round 2, G-9 live through the app's own API client (MSW): record today on f1 «Həmyəlidən gələnlər» 3 +
// «Göylərdən» 1, pending entry today with 2 «Həmyəlidən»; plan «Göylərdən» 2 (over) + «Həmyəlidən» 2 (day-over).
// Prototype P:7528 returns the second (need ≤ came); the save answers the over one first (P:14176-14178).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw12/r2/g9.mjs
import { chromium, openApp, show } from '../../../a3-sz/gate-s1/lib.mjs';

const browser = await chromium.launch();
try {
  const p = await openApp(browser, 1280, 'sahib@shoomla.az', '/field-work');
  await p.waitForTimeout(1200);
  const out = await p.evaluate(async () => {
    const urls = performance.getEntriesByType('resource').map((e) => e.name);
    const { db } = await import(urls.find((n) => n.includes('/src/mocks/db.ts')));
    const { fieldWorkApi } = await import(urls.find((n) => n.includes('/field-work/api/fieldWorkApi.ts')));
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    db.attendanceDays = db.attendanceDays.filter((a) => !(a.farmId === 'f1' && a.day === today));
    db.attendanceDays.push({ id: 'att-g9', farmId: 'f1', day: today, staffIds: [], crews: [{ categoryId: 'wc-f1-hemyeli', gender: 'MALE', count: 3 }, { categoryId: 'wc-f1-goyler', gender: 'MALE', count: 1 }], note: null, status: 'CONFIRMED', updatedByName: 'x', updatedAt: today + 'T07:00:00.000Z', approvedByName: null, approvedAt: null });
    const base = db.workEntries.find((e) => e.farmId === 'f1' && e.crew.length > 0);
    db.workEntries.push({ ...base, id: 'we-g9', planId: 'wp-g9', docNo: 'Sİ-989', businessDate: today, status: 'PENDING', crew: [{ categoryId: 'wc-f1-hemyeli', headcount: 2, gender: 'MALE', rate: 2500, total: 5000 }], staffIds: [] });
    const body = {
      farmId: 'f1', businessDate: today, responsibleId: 'u-sahib',
      workers: [{ categoryId: 'wc-f1-goyler', headcount: 2, gender: 'MALE' }, { categoryId: 'wc-f1-hemyeli', headcount: 2, gender: 'MALE' }],
      staffIds: [],
      entries: [{ parcelId: base.parcelId, taskTypeId: 'tt-f1-mow', varietyIds: [], rowRanges: null, planText: '', fertigation: false }],
    };
    const preview = await fieldWorkApi.previewPlan(body).catch((e) => ({ error: String(e) }));
    const saved = await fieldWorkApi.createPlan?.({ ...body, clientUuid: crypto.randomUUID() }).catch((e) => ({ error: e?.message, rule: e?.rule, details: e?.details }));
    return { dayOver: preview.dayOver ?? preview, save: saved };
  });
  show('G9 preview dayOver / save', out);
} finally {
  await browser.close();
}
