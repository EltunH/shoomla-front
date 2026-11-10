// S3 B7 gate round 2, app side: the Əkmələr › Sezonlar block while a Maya archive view is on (G-1 / I-26): block
// head, sort rows, the sort modal, the other product's block, then «Cari sezona qayıt» brings the figures back; the
// Maya attention list and fruit rows in both states (G-4 / I-18); the chip gap (G-6 / I-14); scroll at the width.
// Usage: node scripts/parity/s3-b7/gate-r2-sezon.mjs [width] [email]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();

const blockHeads = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('button[aria-expanded]')]
      .filter((b) => b.offsetParent && / · /.test(b.innerText) && b.closest('.overflow-hidden'))
      .map((b) => {
        const box = b.closest('.overflow-hidden');
        const head = [...box.querySelectorAll('span')].find((s) => /mayaya:|Maya tabında/.test(s.innerText) && s.children.length === 0);
        const cs = head ? getComputedStyle(head) : null;
        return {
          title: b.innerText.replace(/\s+/g, ' ').slice(0, 40),
          head: head?.innerText ?? null,
          style: cs ? `${cs.fontSize} ${cs.fontWeight} ${cs.color}` : null,
        };
      }),
  );
const sortRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-season-sort-row]')]
      .filter((d) => d.offsetParent)
      .map((d) => {
        const box = d.closest('.overflow-hidden');
        return `${box?.innerText.slice(0, 22).replace(/\s+/g, ' ')} :: ${[...d.children].map((c) => c.innerText.trim()).join(' | ')}`;
      }),
  );
async function sortModal(p, name) {
  const row = p.locator('[data-season-sort-row]', { hasText: name }).first();
  if (!(await row.count())) return null;
  await row.click();
  await p.waitForTimeout(500);
  const text = await p.evaluate(() => document.querySelector('[role="dialog"]')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 8));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  return text;
}
const chips = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="group"]')]
      .filter((e) => /ARXİV/.test(e.innerText))
      .map((e) => {
        const r = e.getBoundingClientRect();
        return `${e.innerText.replace(/\s+/g, ' ')} [${Math.round(r.width)}x${Math.round(r.height)} gap ${getComputedStyle(e).columnGap}]`;
      }),
  );
const attention = async (p) => {
  const h = p.getByRole('button', { name: /Maya hesabında diqqət tələb edən/ });
  if (!(await h.count())) return null;
  if ((await h.first().getAttribute('aria-expanded')) === 'false') { await h.first().click(); await p.waitForTimeout(300); }
  return h.first().evaluate((b) => b.parentElement.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
};
const fruits = (p) =>
  p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /sort/.test(b.innerText) && /kq/.test(b.innerText) && /₼/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' ')));
const scroll = (p) => p.evaluate(() => `${document.documentElement.scrollWidth}/${innerWidth}`);

async function toSeasons(p) {
  await p.getByRole('link', { name: 'Sezonları idarə et' }).click();
  await p.waitForTimeout(900);
  const idare = p.getByRole('button', { name: 'İdarə et ›' });
  if (await idare.count()) { await idare.first().click(); await p.waitForTimeout(700); }
}
const toMaya = async (p) => {
  await p.goBack();
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(900);
};

try {
  const p = await login(browser, { width, email, path: '/finance?tab=cost-price' });
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(800);
  show('S0 attention', await attention(p));
  show('S0 fruits', await fruits(p));
  await toSeasons(p);
  show('S1 heads', await blockHeads(p));
  show('S1 rows', await sortRows(p));
  show('S1 Golden modal', await sortModal(p, 'Golden'));
  const arch = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ });
  await arch.first().click();
  await p.waitForTimeout(300);
  await p.getByRole('link', { name: 'Mayaya bax' }).first().click();
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(1200);
  show('S2 chips', await chips(p));
  show('S2 attention', await attention(p));
  show('S2 fruits', await fruits(p));
  show('S2 scroll', await scroll(p));
  await toSeasons(p);
  show('S3 heads (view on)', await blockHeads(p));
  show('S3 rows (view on)', await sortRows(p));
  show('S3 Golden modal (view on)', await sortModal(p, 'Golden'));
  show('S3 Şaftalı modal (view on)', await sortModal(p, /^(?!Golden|Fuji)/));
  show('S3 scroll', await scroll(p));
  await toMaya(p);
  await p.getByRole('button', { name: 'Cari sezona qayıt' }).first().click();
  await p.waitForTimeout(900);
  show('S4 chips after back', await chips(p));
  await toSeasons(p);
  show('S5 heads after back', await blockHeads(p));
  show('S5 rows after back', await sortRows(p));
  await p.context().close();
} finally {
  await browser.close();
}
