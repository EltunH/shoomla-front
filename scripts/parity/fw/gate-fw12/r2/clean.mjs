// Gate FW-12 round 2: where the «Məlumat yüklənmədi» alert after a plan save comes from. No seed (mode clean) or the
// round 1 seed (mode seed); logs failed / non-2xx responses and console errors after the save.
// Also logs every preview answer's dayOver (mode dialog-net: the G-2 flow of app.mjs dialog, network only).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw12/r2/clean.mjs [width] [clean|seed]
import { chromium, openApp, show } from '../../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'clean';
const browser = await chromium.launch();
const iso = (d) => {
  const t = new Date(Date.now() - d * 864e5);
  return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const TODAY = iso(0);
const dialog = (p) => p.getByRole('dialog', { name: 'Yeni əməliyyat' });
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  await p.waitForTimeout(1200);
  const log = [];
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') log.push(`console.${m.type()} ${m.text().slice(0, 300)}`);
  });
  p.on('response', async (r) => {
    if (!r.url().includes('/v1/')) return;
    if (r.status() >= 400) log.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^.*\/v1/, '/v1')}`);
    if (r.url().endsWith('/work-entries/preview')) {
      try {
        const b = await r.json();
        log.push(`preview ${r.request().postDataJSON()?.workers?.map((w) => w.headcount).join('+')} dayOver=${JSON.stringify((b.data ?? b).dayOver)}`);
      } catch {}
    }
  });
  if (mode !== 'clean') {
    const r = await p.evaluate(async (today) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db } = await import(url);
      db.attendanceDays = db.attendanceDays.filter((a) => !(a.farmId === 'f1' && a.day === today));
      db.attendanceDays.push({ id: 'att-gate', farmId: 'f1', day: today, staffIds: ['emp-f1-1'], crews: [{ categoryId: 'wc-f1-hemyeli', gender: 'MALE', count: 3 }], note: null, status: 'CONFIRMED', updatedByName: 'x', updatedAt: today + 'T07:00:00.000Z', approvedByName: null, approvedAt: null });
      return db.attendanceDays.length;
    }, TODAY);
    show('seed', r);
  }
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await dialog(p).waitFor();
  await p.waitForTimeout(800);
  await dialog(p).getByRole('combobox', { name: 'iş növü seçin' }).click();
  await p.getByRole('option', { name: 'Ot biçini' }).first().click();
  await dialog(p).getByLabel('Nəfər sayı').first().fill('1');
  await p.waitForTimeout(1200);
  log.length = 0;
  await dialog(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(2000);
  show('after save: log', log);
  show('alerts', await p.evaluate(() => [...document.querySelectorAll('[role="alert"]')].filter((e) => e.getClientRects().length).map((e) => {
    const r = e.getBoundingClientRect();
    let host = e;
    for (let i = 0; i < 4 && host.parentElement; i++) host = host.parentElement;
    return `${e.innerText.replace(/\n/g, ' ')} @${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} in «${host.innerText.replace(/\n/g, ' ').slice(0, 80)}»`;
  })));
} finally {
  await browser.close();
}
