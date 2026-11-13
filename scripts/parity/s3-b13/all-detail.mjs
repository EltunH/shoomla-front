// S3 B13b: the kvartal detail under «Bütün bağlar», prototype or app, one width. Read-only besides the orchard
// switcher, a row click and the breadcrumb. Steps: (A) «Bütün bağlar», open the kvartal, dump the page; (B) click the
// orchard item of the breadcrumb, dump what shows; (C) reopen, switch to the kvartal's own orchard, dump the page and
// print every line / block that differs from A; (D) back to «Bütün bağlar», dump the head.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b13/all-detail.mjs proto|app [width] [login] [orchard] [row text] [nth]
//   defaults: 1280, sahib@shoomla.az, «Quba Bağı», «1-ci kvartal», 0 (the nth visible match of the row text in the list)
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const login = process.argv[4] ?? 'sahib@shoomla.az';
const orchard = process.argv[5] ?? 'Quba Bağı';
const rowText = process.argv[6] ?? '1-ci kvartal';
const nth = Number(process.argv[7] ?? 0);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v, null, 1)}`);
const browser = await chromium.launch();

const pick = async (p, name) => {
  if (side === 'proto') {
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
    await p.waitForTimeout(900);
    return;
  }
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) {
    await p.locator('header button[aria-label*=":"]').first().click();
    await p.waitForTimeout(600);
  }
  await item.click();
  await p.waitForTimeout(1500);
};

const openRow = async (p) => {
  const exact = new RegExp(`^${rowText}$`);
  // The row name (desktop link) or the name line of a phone card.
  const hit = p.locator('main').getByText(exact).locator('visible=true').nth(nth);
  await hit.click();
  await p.waitForTimeout(1500);
};

const dump = (p) => p.evaluate(() => {
  const vis = (e) => e.offsetParent !== null;
  const main = document.querySelector('main');
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const lines = main.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
  // Breadcrumb: the smallest visible element holding «›» at least twice.
  const crumb = [...main.querySelectorAll('div, ol, nav')]
    .filter((e) => vis(e) && (e.innerText.match(/›/g) ?? []).length >= 2 && e.innerText.length < 160)
    .sort((a, b) => a.innerText.length - b.innerText.length)[0];
  const crumbItems = crumb
    ? [...crumb.querySelectorAll('*')].filter((e) => vis(e) && !e.children.length && e.innerText.trim()).map((e) => {
        const s = getComputedStyle(e);
        return `«${e.innerText.trim()}» ${s.fontSize}/${s.fontWeight} ${s.color} ${s.cursor} ${e.tagName}`;
      })
    : null;
  const buttons = [...main.querySelectorAll('button, a')].filter(vis).map((e) => {
    const s = getComputedStyle(e);
    return `${e.tagName} «${(e.innerText || e.title || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 50)}» ${box(e)} ${s.color} ${s.backgroundColor} disabled=${e.disabled === true}`;
  });
  // Cards: bordered boxes with radius >= 12 and height > 60.
  const cards = [...main.querySelectorAll('div, section, article')].filter((e) => vis(e) && parseFloat(getComputedStyle(e).borderTopWidth) >= 1 && parseFloat(getComputedStyle(e).borderRadius) >= 12 && e.getBoundingClientRect().height > 60).map((e) => `${box(e)} | ${e.innerText.trim().split('\n')[0].slice(0, 50)}`);
  const notes = [...main.querySelectorAll('div, p')].filter((e) => vis(e) && /^(Bütün bağlar seçilib|Bu modulda rolunuz)/.test(e.innerText.trim()) && ![...e.children].some((c) => /^(Bütün bağlar seçilib|Bu modulda rolunuz)/.test((c.innerText ?? '').trim()))).map((e) => `«${e.innerText.trim()}» ${box(e)}`);
  return { path: location.pathname + location.hash, crumb: crumb ? `${box(crumb)} mb ${getComputedStyle(crumb).marginBottom}` : null, crumbItems, notes, cards, buttons, lines: lines.slice(0, 140), scrollW: `${document.documentElement.scrollWidth} / ${innerWidth}` };
});
const scope = (p) => p.evaluate(() => (document.querySelector('header')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6).join(' | '));
const diff = (tag, a, b) => {
  const out = [];
  for (const key of ['crumbItems', 'notes', 'cards', 'buttons', 'lines']) {
    const x = a[key] ?? [], y = b[key] ?? [];
    for (let i = 0; i < Math.max(x.length, y.length); i += 1) if (x[i] !== y[i]) out.push(`${key}[${i}] all: ${x[i] ?? '-'} || one: ${y[i] ?? '-'}`);
  }
  show(tag, out.length ? out : 'no difference');
};

try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
  } else {
    p = await openApp(browser, '/orchards', width, 900, login);
    await p.waitForTimeout(1200);
  }
  await pick(p, 'Bütün bağlar');
  await openRow(p);
  show('A header', await scope(p));
  const a = await dump(p);
  show('A detail under «Bütün bağlar»', a);

  // B: the orchard item of the breadcrumb.
  const crumbOrchard = side === 'proto'
    ? p.locator('main span', { hasText: new RegExp(`^${orchard}$`) }).first()
    : p.locator('main nav a', { hasText: new RegExp(`^${orchard}$`) }).first();
  if (await crumbOrchard.count()) {
    await crumbOrchard.click();
    await p.waitForTimeout(1200);
    show('B header after the breadcrumb orchard click', await scope(p));
    const b = await dump(p);
    show('B page', { path: b.path, crumbItems: b.crumbItems, notes: b.notes, lines: b.lines.slice(0, 14) });
    await openRow(p);
  } else {
    show('B', `no breadcrumb item «${orchard}»`);
  }

  // C: the same kvartal with its own orchard chosen.
  await pick(p, orchard);
  show('C header', await scope(p));
  const c = await dump(p);
  show('C detail under its own orchard: head', { path: c.path, crumbItems: c.crumbItems, notes: c.notes, lines: c.lines.slice(0, 8) });
  diff('C against A', a, c);

  // D: back to «Bütün bağlar».
  await pick(p, 'Bütün bağlar');
  const d = await dump(p);
  show('D back under «Bütün bağlar»', { path: d.path, crumbItems: d.crumbItems, notes: d.notes, lines: d.lines.slice(0, 8) });
} finally {
  await browser.close();
}
