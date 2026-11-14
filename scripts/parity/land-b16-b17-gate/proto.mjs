// Group gate land-b16-b17 round 1: prototype states the builder's runs did not reach (390 phone list and row card,
// breadcrumb label click, the tile prompt drawer, the dialogs' widths at 390), owner data.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/land-b16-b17-gate/proto.mjs [width]
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium, openProto } from '../proto.mjs';

const width = Number(process.argv[2] ?? 390);
const browser = await chromium.launch();
const log = [];
const say = (t, v) => {
  const line = `${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`;
  log.push(line);
  console.log(line);
};
const step = async (name, fn) => {
  try {
    await fn();
  } catch (error) {
    say(`ERROR ${name}`, String(error).slice(0, 300));
  }
};
const box = (r) => `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;

const p = await openProto(browser, width);
if (width < 820) {
  await p.locator('button:visible').first().click();
  await p.waitForTimeout(500);
}
await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
await p.waitForTimeout(900);

/** Click the kvartal card whose own text starts with the label, inside the orchard block of `bag`. */
const openKv = async (bag, product, label) => {
  const h = await p.evaluateHandle(([bag, product, label]) => {
    const cands = [...document.querySelectorAll('main *')].filter((e) => e.offsetParent && getComputedStyle(e).cursor === 'pointer' && (e.innerText || '').trim().startsWith(label));
    return cands.find((e) => { let a = e; for (let i = 0; i < 8 && a; i++) { a = a.parentElement; if (a && a.innerText.includes(bag) && a.innerText.includes(product)) return true; } return false; }) ?? cands[0];
  }, [bag, product, label]);
  await h.asElement().click();
  await p.waitForTimeout(900);
};
const openRow = async (n) => {
  const h = await p.evaluateHandle((n) => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && ((d.children[1] || {}).innerText || '') === 'Cərgə ' + n), n);
  await h.asElement().scrollIntoViewIfNeeded();
  await h.asElement().click();
  await p.waitForTimeout(600);
};
const cards = () => p.evaluate(() => {
  const bx = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y + scrollY)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const rows = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /^Cərgələr → sort/.test(d.innerText.trim()) && getComputedStyle(d).borderTopLeftRadius === '14px');
  const head = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /^Sort hər seksiya üzrə · material bütöv cərgəyə$/.test(d.innerText.trim()));
  const scroll = rows ? [...rows.querySelectorAll('div')].find((d) => getComputedStyle(d).overflowY === 'auto') : null;
  const grid = head ? [...head.parentElement.querySelectorAll('div')].find((d) => getComputedStyle(d).display === 'grid') : null;
  return {
    rowsCard: rows ? `${bx(rows)} pad ${getComputedStyle(rows).padding}` : null,
    scroll: scroll ? `${bx(scroll)} maxH ${getComputedStyle(scroll).maxHeight} scrollH ${scroll.scrollHeight}` : null,
    rowCard: head ? bx(head.parentElement) : null,
    seksCols: grid ? getComputedStyle(grid).gridTemplateColumns : null,
    overflowX: document.documentElement.scrollWidth > innerWidth,
  };
});
const crumb = () => p.evaluate(() => { const c = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /›/.test(d.innerText) && d.children.length >= 5 && d.innerText.length < 140); return c ? c.innerText.replace(/\n/g, ' ') : null; });

await step('list 390', async () => {
  await openKv('Quba Bağı', 'Alma', '1-ci kvartal');
  say('P f1k1 crumb', await crumb());
  say('P f1k1 cards', await cards());
  await openRow(64);
  say('P f1k1 r64 cards', await cards());
  say('P f1k1 r64 crumb', await crumb());
  // B-21: the label item of the breadcrumb closes the row card.
  const lab = await p.evaluateHandle(() => { const c = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /›/.test(d.innerText) && d.children.length >= 5 && d.innerText.length < 140); return [...c.querySelectorAll('span')].find((s) => s.innerText.trim() === '1-ci kvartal'); });
  await lab.asElement().click();
  await p.waitForTimeout(600);
  say('P crumb label click', `${await crumb()} rowCard=${(await cards()).rowCard}`);
});

await step('tile drawer', async () => {
  await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click().catch(async () => {
    await p.locator('button:visible').first().click();
    await p.waitForTimeout(400);
    await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
  });
  await p.waitForTimeout(800);
  await openKv('Quba Bağı', 'Şaftalı', '2-ci kvartal');
  say('P saft2 cards', await cards());
  say('P saft2 banner', await p.evaluate(() => { const t = [...document.querySelectorAll('main span')].find((e) => /cərgə sortsuz/.test(e.innerText) && !e.children.length); if (!t) return null; const b = t.parentElement; const c = getComputedStyle(b); const btn = b.querySelector('button'); const bc = getComputedStyle(btn); return `box ${c.backgroundColor} ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding} mb ${c.marginBottom} | ${t.innerText} ${getComputedStyle(t).fontSize} ${getComputedStyle(t).color} | btn ${btn.innerText} ${bc.fontSize}/${bc.fontWeight} ${bc.color} pad ${bc.padding} r ${bc.borderRadius} h ${Math.round(btn.getBoundingClientRect().height)}`; }));
  say('P saft2 chips', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => /boşdur/.test(b.innerText)).map((b) => { const c = getComputedStyle(b); return `${b.innerText} ${c.fontSize}/${c.fontWeight} h ${Math.round(b.getBoundingClientRect().height)} wrap mt ${getComputedStyle(b.parentElement).marginTop}`; })));
  await openRow(1);
  say('P saft2 r1 cards', await cards());
  const tile = p.locator('main button', { hasText: 'boş — əkmə qeyd et' }).first();
  say('P tile button', await tile.evaluate((b) => { const c = getComputedStyle(b); return `${c.fontSize}/${c.fontWeight} ${c.color} pad ${c.padding} h ${Math.round(b.getBoundingClientRect().height)}`; }));
});

await step('dialogs 390', async () => {
  // «Sil» on Şaftalı 2-ci (linked): archive dialog width.
  await p.locator('main button', { hasText: /^Sil$/ }).first().click();
  await p.waitForTimeout(600);
  say('P archive dialog', await p.evaluate(() => { const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1); if (!c) return null; const r = c.getBoundingClientRect(); const ta = c.querySelector('textarea'); return `${Math.round(r.width)}x${Math.round(r.height)} | ${c.innerText.replace(/\n+/g, ' | ').slice(0, 200)} | ta ${ta ? Math.round(ta.getBoundingClientRect().width) : '-'}`; }));
  await p.locator('.agri-modal-card button', { hasText: 'İmtina' }).last().click();
  await p.waitForTimeout(400);
});

await browser.close();
mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
writeFileSync(new URL(`./out/proto-${width}.txt`, import.meta.url), `${log.join('\n')}\n`);
