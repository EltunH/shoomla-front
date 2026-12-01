// Gate BG3 round 1, checker A: the prototype's kvartal detail cells, field-material head and timeline (owner data,
// desktop only: kvartals are opened through the header search). Selectors from scripts/parity/s3-b15/cells-proto.mjs.
// P:545-564, P:584-600, P:611-634, P:10680-10746.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg3/A/A-cells-proto.mjs [width]
import { openAs, nav, show, wait, LOGINS } from '../../../s3-lf/lf-lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
async function openKv(p, name, farm) {
  await p.locator('header input').first().fill(name);
  await wait(p, 500);
  await p.locator('header .agri-row').filter({ hasText: name }).filter({ hasText: `${farm} · kvartal` }).first().click();
  await wait(p, 1000);
}
const cells = (p) => p.evaluate(() => {
  const g = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).gridTemplateColumns.split(' ').length === 2 && /^Sortlar/.test(d.innerText.trim()));
  if (!g) return null;
  const r = g.getBoundingClientRect();
  return { grid: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)} cols ${getComputedStyle(g).gridTemplateColumns}`,
    cells: [...g.children].map((c) => `${c.children[0]?.innerText} = ${[...c.children].slice(1).map((x) => x.innerText.replace(/\n/g, ' | ')).join(' [+] ')}${c.querySelector('button') ? ` (button title ${c.querySelector('button').title})` : ''}`) };
});
const blockHeads = (p) => p.evaluate(() => {
  const mats = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Sahədəki materiallar/.test(e.innerText.trim()));
  const tl = [...document.querySelectorAll('main span')].filter((s) => s.offsetParent && s.innerText.trim() === 'Tarixçə').at(-1);
  return { mats: mats?.innerText.replace(/\n/g, ' | ') ?? null, tl: tl?.closest('div').innerText.replace(/\n/g, ' | ') ?? null };
});
const chips = (p) => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Hamısı|Sahə işləri|Əkmə & itki|Struktur) · \d+$/.test(b.innerText.trim())).map((b) => `${b.innerText} ${Math.round(b.getBoundingClientRect().height)} bg ${getComputedStyle(b).backgroundColor}`));
const tlRows = (p) => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && d.firstElementChild?.tagName === 'SPAN' && getComputedStyle(d.firstElementChild).borderRadius === '50%' && getComputedStyle(d.firstElementChild).width === '9px').map((d) => d.innerText.replace(/\n/g, ' | ')));

const browser = await launch();
try {
  const p = await openAs(browser, width);
  await nav(p, width, 'Bağlar & Torpaq');
  for (const [name, farm] of [['Alma bağı · 1-ci kvartal', 'Quba Bağı'], ['Alma bağı · 2-ci kvartal', 'Quba Bağı'], ['Alma bağı · 4-cü kvartal', 'Quba Bağı'], ['Alma bağı · 2-ci kvartal', 'QA-SEZON']]) {
    await step(`C ${farm} ${name}`, async () => {
      await openKv(p, name, farm);
      show(`C ${farm} ${name} cells`, await cells(p));
      show(`C ${farm} ${name} heads`, await blockHeads(p));
    });
  }
  await step('T', async () => {
    await openKv(p, 'Alma bağı · 1-ci kvartal', 'Quba Bağı');
    await p.locator('main span', { hasText: /^Tarixçə$/ }).last().click(); await wait(p, 500);
    show('T open chips', await chips(p));
    const r = await tlRows(p);
    show(`T rows (${r.length})`, r.slice(0, 4));
    show('T more', await p.evaluate(() => [...document.querySelectorAll('main button')].find((b) => b.offsetParent && /^Daha çox/.test(b.innerText.trim()))?.innerText ?? null));
  });
  await p.context().close();
  await step('R qa-baxis', async () => {
    const r = await openAs(browser, width, LOGINS.qaBaxis);
    await nav(r, width, 'Bağlar & Torpaq');
    await openKv(r, 'Alma bağı · 2-ci kvartal', 'QA-SEZON');
    show('R qa-baxis cells', (await cells(r))?.cells);
    show('R qa-baxis heads', await blockHeads(r));
    await r.context().close();
  });
} finally {
  await browser.close();
}
