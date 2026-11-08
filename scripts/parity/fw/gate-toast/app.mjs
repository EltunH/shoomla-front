// Gate fieldwork-plan-toast round 1, app side: the same saves as proto.mjs (one or two kvartal lines, «Ot biçini», 2
// heads, 10 days ago) and the toast: text, role, edge colour, box, life on screen. Attendance for that day is seeded in
// the page's own MSW db (10 «Həmyəlidən gələnlər») so the N2 gate does not stop the save.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-toast/app.mjs [width] [email] [1|2] [lang] [dbl]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const lines = Number(process.argv[4] ?? 1);
const lang = process.argv[5] ?? 'az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const iso = (d) => {
  const t = new Date(Date.now() - d * 864e5);
  return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const DAY = iso(10);

const mod = (p, part, body, arg) =>
  p.evaluate(
    async ({ part, body, arg }) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(part));
      const m = await import(url);
      return new Function('m', 'arg', body)(m, arg);
    },
    { part, body, arg },
  );

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  if (lang !== 'az') await context.addInitScript((l) => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: l }, version: 1 })), lang);
  const p = await context.newPage();
  const posts = [];
  p.on('response', async (r) => {
    if (r.request().method() === 'POST' && /\/work-entries$/.test(r.url())) {
      let docs = null;
      try {
        const j = await r.json();
        docs = (Array.isArray(j) ? j : (j.items ?? j.data ?? [j])).map((e) => e.docNo);
      } catch {
        /* not json */
      }
      posts.push({ status: r.status(), docs });
    }
  });
  await p.goto('http://localhost:5173/field-work');
  await p.getByLabel(/E-poçt|E-mail/).waitFor();
  show(
    'attendance seeded',
    await mod(
      p,
      '/src/mocks/db.ts',
      `const db = m.db;
       db.attendanceDays = db.attendanceDays.filter((a) => !(a.farmId === 'f1' && a.day === arg));
       db.attendanceDays.push({ id: 'att-' + arg, farmId: 'f1', day: arg, staffIds: [],
         crews: [{ categoryId: 'wc-f1-hemyeli', gender: 'MALE', count: 10 }], note: null, status: 'CONFIRMED',
         updatedByName: 'x', updatedAt: arg + 'T07:00:00.000Z', approvedByName: null, approvedAt: null });
       return db.docSequence;`,
      DAY,
    ),
  );
  await p.getByLabel(/E-poçt|E-mail/).fill(email);
  await p.getByLabel(/Parol|Password/).fill('demo1234');
  await p.getByRole('button', { name: /Daxil ol|Sign in|Log in/ }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);

  const dialog = p.getByRole('dialog').first();
  await p.getByRole('button', { name: /Yeni iş qeydi|New work entry/ }).first().click();
  await dialog.waitFor();
  await p.waitForTimeout(1000);
  const pickTask = async (i) => {
    await dialog.getByRole('combobox', { name: /iş növü seçin|task/i }).nth(i).click();
    await p.getByRole('option', { name: /^(Ot biçini|Mowing.*)$/ }).first().click();
    await p.waitForTimeout(300);
  };
  await pickTask(0);
  if (lines === 2) {
    await dialog.getByRole('button', { name: /Kvartal əlavə et|Add parcel|Add block/i }).click();
    await p.waitForTimeout(300);
    const kv = dialog.getByRole('combobox', { name: /kvartal seçin|parcel|block/i }).nth(1);
    await kv.click();
    const list = p.getByRole('listbox').last().getByRole('option');
    const opts = await list.allInnerTexts();
    await list.nth(1).click();
    await p.waitForTimeout(300);
    show('kvartal line 1', { opts: opts.slice(0, 5), picked: opts[1] });
    await pickTask(1);
  }
  await dialog.getByLabel(/Nəfər sayı|Head count/).first().fill('2');
  await dialog.getByLabel(/Tarix|Date/).first().fill(DAY);
  await p.waitForTimeout(800);
  const reason = dialog.getByPlaceholder(/səbəb \(ən azı 5 hərf\)/);
  if (await reason.count()) await reason.fill('günorta keçdi');
  await mod(p, '/src/shared/ui/toast.ts', 'm.toastStore.clear(); return 0;');
  const read = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('[data-toaster] [data-toast]')].map((d) => {
        const c = getComputedStyle(d);
        const r = d.getBoundingClientRect();
        return {
          role: d.getAttribute('role'),
          edge: c.borderInlineStartColor,
          edgeW: c.borderInlineStartWidth,
          bg: c.backgroundColor,
          text: d.innerText.replace(/\n/g, ' ').replace(/ ×$/, ''),
          box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        };
      }),
    );
  const t0 = Date.now();
  await dialog.getByRole('button', { name: /^(Yadda saxla|Save)$/ })[process.argv[6] === 'dbl' ? 'dblclick' : 'click']();
  let first = null;
  let gone = null;
  let seen = null;
  while (Date.now() - t0 < 9000) {
    const ts = await read();
    if (ts.length && first === null) first = Date.now() - t0;
    if (ts.length && seen === null && Date.now() - t0 > first + 700) seen = ts;
    if (!ts.length && first !== null) {
      gone = Date.now() - t0;
      break;
    }
    await p.waitForTimeout(100);
  }
  show('posts', posts);
  show('toast', seen);
  show('timing ms (appear, gone)', [first, gone]);
  show('drawer open after save', (await p.getByRole('dialog').count()) > 0);
  show('journal top docs', await p.evaluate(() => [...new Set(document.body.innerText.match(/Sİ-\d+/g) || [])].slice(0, 4)));
  show('journal top rows', await p.evaluate(() => [...document.querySelectorAll('tbody tr')].slice(0, 3).map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 90))));
} finally {
  await browser.close();
}
