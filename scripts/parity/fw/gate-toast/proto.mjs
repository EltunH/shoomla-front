// Gate fieldwork-plan-toast round 1, prototype side: save a plan from «Yeni iş qeydi» with one or two kvartal lines and
// read the toast (text, role, edge colour, box) and its life on screen (P:14212 opSave, P:7538-7541 kind / 4 s).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-toast/proto.mjs [width] [sahib|operator|menecer] [1|2]  [dbl]
import { openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { chromium, protoNav } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const lines = Number(process.argv[4] ?? 1);
const EMAIL = { sahib: 'sahib@agroshefa.az', operator: 'resad@agroshefa.az', menecer: 'menecer@agroshefa.az', tural: 'tural@agroshefa.az', gunel: 'gunel@agroshefa.az' }[role];
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const iso = (d) => {
  const t = new Date(Date.now() - d * 864e5);
  return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};

const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="alert"], [role="status"]')]
      .filter((d) => getComputedStyle(d).borderLeftWidth === '4px')
      .map((d) => {
        const c = getComputedStyle(d);
        const r = d.getBoundingClientRect();
        return {
          role: d.getAttribute('role'),
          edge: c.borderLeftColor,
          bg: c.backgroundColor,
          text: d.innerText.replace(/\n/g, ' ').replace(/ ×$/, ''),
          box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        };
      }),
  );

async function pick(p, placeholder, i, name) {
  await p.getByPlaceholder(placeholder).nth(i).click();
  await p.waitForTimeout(300);
  const opts = await p.evaluate(() => [...document.querySelectorAll('[data-selbox] div[style*="absolute"] div')].map((d) => d.innerText.trim()).filter(Boolean));
  const target = typeof name === 'number' ? opts[name] : name;
  await p.locator('[data-selbox] div[style*="absolute"] div', { hasText: new RegExp(`^${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
  await p.waitForTimeout(300);
  return { opts: opts.slice(0, 6), picked: target };
}

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, { email: EMAIL, noNav: true });
  await protoNav(p, width, 'Sahə işləri');
  const docsBefore = await p.evaluate(() => [...new Set(document.body.innerText.match(/Sİ-\d+/g) || [])].slice(0, 3));
  show('role / lines', { role, lines, docsBefore, who: await p.evaluate(() => document.body.innerText.split('\n').filter((t) => /Sahib|Menecer|Operator|Aqronom|Mühasib|Baxış/.test(t)).slice(0, 3)) });
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await p.waitForTimeout(800);
  show('task line 0', await pick(p, 'iş növü axtar…', 0, 'Ot biçini'));
  if (lines === 2) {
    await p.getByRole('button', { name: /Kvartal əlavə et/ }).click();
    await p.waitForTimeout(300);
    show('kvartal line 1', await pick(p, 'kvartal axtar…', 1, 1));
    show('task line 1', await pick(p, 'iş növü axtar…', 1, 'Ot biçini'));
  }
  await p.locator('.agri-drawer-body input[type="number"]').first().fill('2');
  await p.locator('.agri-drawer-body input[type="date"]').first().fill(iso(10));
  await p.waitForTimeout(400);
  const t0 = Date.now();
  await p.locator('.agri-drawer-body + div button').last()[process.argv[5] === 'dbl' ? 'dblclick' : 'click']();
  let first = null;
  let gone = null;
  let seen = null;
  while (Date.now() - t0 < 9000) {
    const ts = await toasts(p);
    if (ts.length && first === null) first = Date.now() - t0;
    // The box after the slide-in (0.28 s).
    if (ts.length && seen === null && Date.now() - t0 > first + 700) seen = ts;
    if (!ts.length && first !== null) {
      gone = Date.now() - t0;
      break;
    }
    await p.waitForTimeout(100);
  }
  show('toast', seen);
  show('timing ms (appear, gone)', [first, gone]);
  show('drawer open after save', Boolean(await p.locator('.agri-drawer-body').count()));
  show('journal top docs', await p.evaluate(() => [...new Set(document.body.innerText.match(/Sİ-\d+/g) || [])].slice(0, 4)));
  show('journal top rows', await p.evaluate(() => [...document.querySelectorAll('tbody tr')].slice(0, 3).map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 90))));
} finally {
  await browser.close();
}
