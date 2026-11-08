// Gate FW-01b (round 1), app side: «Davamiyyət tabeli» under «Bütün bağlar» (MSW seed).
// In-memory probes through the dev server's own mock module (no repo file written): a pending past day on Şamaxı (in
// the window), and a completed Şamaxı line this month with Vasif Məmmədov as attendee, so the staff modal has an entry
// of the second orchard. Checks mirror proto.mjs: today line, badge, sheet of this month and 2026-10, staff modal +
// entry click into the detail, dialog farm select, note across a farm change, pending banner on Şamaxı, reopen farm,
// save on Şamaxı, today line after it.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01b/app.mjs [width] [email]
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const pause = (p, ms = 400) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const lines = (p, sel = 'main') => p.locator(sel).first().evaluate((e) => e.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const dialogInfo = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
  if (!d) return null;
  const r = d.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    selects: [...d.querySelectorAll('select')].map((s) => ({ aria: s.getAttribute('aria-label'), value: s.value, label: s.options[s.selectedIndex]?.text, options: [...s.options].map((o) => o.text), w: Math.round(s.getBoundingClientRect().width), fs: getComputedStyle(s).fontSize, pad: getComputedStyle(s).padding, br: getComputedStyle(s).borderRadius })),
    inputs: [...d.querySelectorAll('input')].map((i) => `${i.type}=${i.value}|${i.placeholder}`),
    scrollW: document.documentElement.scrollWidth,
  };
});

try {
  const p = await openApp(browser, width, email, '/field-work');
  if (process.argv[4] !== 'noprobe') {
    const out = await p.evaluate(async () => {
      // The app's own instance: Vite serves it with a ?t= stamp after edits (a bare URL is a second instance).
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
      const { db } = await import(url);
      const now = new Date();
      const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const ago = (n) => { const d = new Date(now); d.setDate(d.getDate() - n); return iso(d); };
      const f2 = db.attendanceDays.find((a) => a.farmId === 'f2');
      db.attendanceDays.push({ ...f2, id: 'gate-f2-pending', day: ago(2), staffIds: ['emp-f2-1'], crews: [], status: 'PENDING', updatedByName: 'Rəşad Hüseynov', approvedByName: null, approvedAt: null });
      const src = db.workEntries.find((w) => w.farmId === 'f2' && w.status === 'COMPLETED');
      db.workEntries.push({ ...src, id: 'gate-f2-entry', docNo: 'Sİ-997', businessDate: ago(1), planId: 'gate-f2-plan', attendeeIds: ['emp-f2-1'] });
      return { pend: db.attendanceDays.filter((a) => a.status === 'PENDING').map((a) => `${a.farmId} ${a.day}`), src: src && `${src.docNo} ${src.businessDate}` };
    });
    show('A0 probes', out);
  }
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await pause(p, 300);
  await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
  await pause(p, 1200);
  await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await pause(p, 1500);
  const all = await lines(p);
  const at = all.findIndex((t) => /^Günlük davamiyyət/.test(t));
  show('A1 today card lines', all.slice(at, at + 4));
  const s = all.findIndex((t) => t.startsWith('Daimi işçilər — adbaad'));
  show('A2 sheet this month', all.slice(s, s + 140));
  show('A2b scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  await p.locator('#attendance-month').fill('2026-10');
  await pause(p, 1200);
  const oct = await lines(p);
  const s2 = oct.findIndex((t) => t.startsWith('Daimi işçilər — adbaad'));
  show('A3 sheet 2026-10', oct.slice(s2, s2 + 160));
  await p.locator('#attendance-month').fill(new Date().toISOString().slice(0, 7));
  await pause(p, 1000);

  // staff modal of Vasif (Şamaxı) and its entry click
  for (const name of ['Vasif Məmmədov', 'Elşən Quliyev']) {
    const row = p.locator('section button', { hasText: name }).first();
    if (!(await row.count())) { show(`A4 ${name}`, 'no row'); continue; }
    await row.click();
    await pause(p, 600);
    const m = await dialogInfo(p);
    show(`A4 staff modal ${name}`, { box: m?.box, text: m?.text.filter((t) => !/^\d{1,2}$/.test(t)) });
    show(`A4 cells ${name}`, await p.evaluate(() => [...document.querySelectorAll('[role="dialog"] [role="img"]')].filter((e) => !/: —$|qeyd yox/.test(e.getAttribute('aria-label'))).map((e) => e.getAttribute('aria-label'))));
    const entry = p.getByRole('dialog').locator('button', { hasText: /Sİ-/ }).first();
    if (await entry.count()) {
      await entry.click();
      await pause(p, 1200);
      const det = await dialogInfo(p);
      show(`A5 detail after entry click (${name})`, det?.text.slice(0, 14));
      await p.keyboard.press('Escape');
      await pause(p, 500);
    } else {
      await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).last().click();
      await pause(p, 400);
    }
  }

  // dialog
  const write = p.getByRole('button', { name: 'Davamiyyət yaz' });
  if (!(await write.count())) {
    show('A6 dialog', 'no «Davamiyyət yaz» button');
  } else {
    await write.click();
    await pause(p, 600);
    let m = await dialogInfo(p);
    show('A6 dialog', { box: m.box, selects: m.selects, inputs: m.inputs, text: m.text.slice(0, 12), scrollW: m.scrollW });
    const d = p.getByRole('dialog');
    await d.getByPlaceholder('qeyd (istəyə bağlı)').fill('səhər');
    const farm = d.getByRole('combobox', { name: 'Bağ' });
    await farm.selectOption('f2');
    await pause(p, 600);
    m = await dialogInfo(p);
    show('A7 after Şamaxı', { select: m.selects[0]?.label, inputs: m.inputs, text: m.text.slice(0, 14) });
    const now = new Date();
    const ago2 = new Date(now); ago2.setDate(now.getDate() - 2);
    const isoOf = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    await d.locator('input[type=date]').fill(isoOf(ago2));
    await pause(p, 800);
    m = await dialogInfo(p);
    show('A8 Şamaxı pending day', { select: m.selects[0]?.label, text: m.text.slice(4, 14) });
    await farm.selectOption('f1');
    await pause(p, 800);
    m = await dialogInfo(p);
    show('A8b Quba same day', { select: m.selects[0]?.label, text: m.text.slice(4, 14) });
    await d.getByRole('button', { name: 'Ləğv et' }).click();
    await pause(p, 400);
    await write.click();
    await pause(p, 600);
    m = await dialogInfo(p);
    show('A9 reopen', { select: m.selects[0]?.label, inputs: m.inputs });
    const d2 = p.getByRole('dialog');
    await d2.locator('input[type=date]').fill(isoOf(now));
    await pause(p, 300);
    await d2.getByRole('combobox', { name: 'Bağ' }).selectOption('f2');
    await pause(p, 400);
    await d2.getByRole('button', { name: 'Hamısını seç' }).click();
    await d2.getByRole('button', { name: 'Saxla' }).click();
    await pause(p, 1200);
    show('A10 toast', await p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], [role="status"], li')].map((e) => e.innerText.trim()).filter((t) => /saxlandı|yazıldı|gözləyir \(|təsdiqləndi|Dəyişiklik/.test(t))));
    show('A10b dialog open?', Boolean(await dialogInfo(p)));
    const after = await lines(p);
    const a2 = after.findIndex((t) => /^Günlük davamiyyət/.test(t));
    show('A11 today card after save', after.slice(a2, a2 + 4));
  }
  await p.screenshot({ path: `scripts/parity/fw/gate-fw01b/app-${String(width)}.png`, fullPage: true });
} finally {
  await browser.close();
}
