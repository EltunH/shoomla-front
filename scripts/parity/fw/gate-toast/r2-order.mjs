// Gate fieldwork-plan-toast round 2: the journal order (P:11034-11036: pending first, work date newest first, equal
// date → higher id first) after a two-kvartal save, read on the default journal, the searched journal («Ot biçini») and
// «Bütün bağlar», on the prototype (owner data) or the app (MSW, attendance seeded as in app.mjs).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-toast/r2-order.mjs proto [width]
//        node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-toast/r2-order.mjs app [width]
import { openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { chromium, protoNav, protoFarm } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const iso = (d) => {
  const t = new Date(Date.now() - d * 864e5);
  return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const DAY = iso(10);

/** Every journal row as {date, doc, status} plus the order rule broken anywhere on the page. */
const journal = (p) =>
  p.evaluate(() => {
    const rows = [...document.querySelectorAll('tbody tr')]
      .map((r) => r.innerText.replace(/\s+/g, ' '))
      .map((t) => {
        const m = t.match(/(\d\d)\.(\d\d)\.(\d{4}) (Sİ-(\d+))/);
        const s = (t.match(/gözləyir|gözləmə|tamamlandı|ləğv/i) || ['?'])[0].toLowerCase();
        return m ? { key: `${m[3]}-${m[2]}-${m[1]}`, doc: m[4], n: Number(m[5]), pending: s.startsWith('gözlə'), s } : null;
      })
      .filter(Boolean);
    const bad = [];
    for (let i = 1; i < rows.length; i += 1) {
      const a = rows[i - 1];
      const b = rows[i];
      if (!a.pending && b.pending) bad.push(`pending after done: ${a.doc} > ${b.doc}`);
      else if (a.pending === b.pending && a.key < b.key) bad.push(`older date above: ${a.doc} ${a.key} > ${b.doc} ${b.key}`);
      else if (a.pending === b.pending && a.key === b.key && a.n < b.n) bad.push(`lower number above: ${a.doc} > ${b.doc} (${a.key})`);
    }
    return { n: rows.length, top: rows.slice(0, 5).map((r) => `${r.key} ${r.doc} ${r.s}`), firstDone: rows.findIndex((r) => !r.pending), bad };
  });

async function protoSide() {
  const p = await openProto(browser, width, { noNav: true });
  await protoNav(p, width, 'Sahə işləri');
  show('default before save', await journal(p));
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await p.waitForTimeout(800);
  const pick = async (ph, i, name) => {
    await p.getByPlaceholder(ph).nth(i).click();
    await p.waitForTimeout(300);
    const items = p.locator('[data-selbox] div[style*="absolute"] div');
    const texts = (await items.allInnerTexts()).map((t) => t.trim()).filter(Boolean);
    const target = typeof name === 'number' ? texts[name] : name;
    await items.filter({ hasText: new RegExp(`^${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
    await p.waitForTimeout(300);
  };
  await pick('iş növü axtar…', 0, 'Ot biçini');
  await p.getByRole('button', { name: /Kvartal əlavə et/ }).click();
  await p.waitForTimeout(300);
  await pick('kvartal axtar…', 1, 1);
  await pick('iş növü axtar…', 1, 'Ot biçini');
  await p.locator('.agri-drawer-body input[type="number"]').first().fill('2');
  await p.locator('.agri-drawer-body input[type="date"]').first().fill(DAY);
  await p.waitForTimeout(400);
  await p.locator('.agri-drawer-body + div button').last().click();
  await p.waitForTimeout(1200);
  show('default after save', await journal(p));
  const search = p.getByPlaceholder('axtar: sənəd №, iş, kvartal, briqada…').first();
  await search.fill('Ot biçini');
  await p.waitForTimeout(600);
  show('search «Ot biçini»', await journal(p));
  await search.fill('');
  await p.waitForTimeout(400);
  await protoFarm(p, 'Bütün bağlar');
  await p.waitForTimeout(800);
  show('Bütün bağlar', await journal(p));
}

async function appSide() {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await context.newPage();
  const mod = (part, body, arg) =>
    p.evaluate(
      async ({ part, body, arg }) => {
        const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(part));
        const m = await import(url);
        return new Function('m', 'arg', body)(m, arg);
      },
      { part, body, arg },
    );
  await p.goto('http://localhost:5173/field-work');
  await p.getByLabel('E-poçt').waitFor();
  await mod(
    '/src/mocks/db.ts',
    `const db = m.db;
     db.attendanceDays = db.attendanceDays.filter((a) => !(a.farmId === 'f1' && a.day === arg));
     db.attendanceDays.push({ id: 'att-' + arg, farmId: 'f1', day: arg, staffIds: [],
       crews: [{ categoryId: 'wc-f1-hemyeli', gender: 'MALE', count: 10 }], note: null, status: 'CONFIRMED',
       updatedByName: 'x', updatedAt: arg + 'T07:00:00.000Z', approvedByName: null, approvedAt: null });
     return 0;`,
    DAY,
  );
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  show('default before save', await journal(p));
  const dialog = p.getByRole('dialog').first();
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await dialog.waitFor();
  await p.waitForTimeout(1000);
  const task = async (i) => {
    await dialog.getByRole('combobox', { name: 'iş növü seçin' }).nth(i).click();
    await p.getByRole('option', { name: 'Ot biçini', exact: true }).first().click();
    await p.waitForTimeout(300);
  };
  await task(0);
  await dialog.getByRole('button', { name: /Kvartal əlavə et/ }).click();
  await p.waitForTimeout(300);
  await dialog.getByRole('combobox', { name: 'kvartal seçin' }).nth(1).click();
  await p.getByRole('listbox').last().getByRole('option').nth(1).click();
  await p.waitForTimeout(300);
  await task(1);
  await dialog.getByLabel('Nəfər sayı').first().fill('2');
  await dialog.getByLabel('Tarix').first().fill(DAY);
  await p.waitForTimeout(800);
  await dialog.getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(1500);
  show('default after save', await journal(p));
  const search = p.getByPlaceholder('axtar: sənəd №, iş, kvartal, briqada…').first();
  await search.fill('Ot biçini');
  await p.waitForTimeout(1200);
  show('search «Ot biçini»', await journal(p));
  await search.fill('');
  await p.waitForTimeout(800);
  await p.locator('button[aria-label^="Bağ seçimi:"]').first().click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
  await p.waitForTimeout(1500);
  show('Bütün bağlar', await journal(p));
}

const browser = await chromium.launch();
try {
  await (side === 'proto' ? protoSide() : appSide());
} finally {
  await browser.close();
}
