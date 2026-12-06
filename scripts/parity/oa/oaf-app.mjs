// OAF own live run (gate docs/inventory/gates/oa-group.md G-1 / G-2), mock only (http://localhost:5173), read only.
// G-1: the audit count «{n} / {hamısı} qeyd» and `meta.totalAll` under Quba Bağı, Şamaxı Bağı and «Bütün bağlar».
// G-2: the «Bütün bağlar» Kassa «Verəcək — kənar» party-less lines still name their orchards (the «—» edge is not
// reachable with the seed: the summary scope is the user's orchards; covered by oa5 O5-6).
// Usage: node scripts/parity/oa/oaf-app.mjs > scripts/parity/oa/out/oaf-app.txt
import { go, open, pickFarm, show, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const count = (p) => p.evaluate(() => [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && /^[\d\s]+\+? \/ \S+ qeyd/.test(e.textContent ?? ''))?.textContent ?? null);

try {
  for (const width of [1280, 390]) {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width });
    const metas = [];
    p.on('response', async (r) => {
      const u = new URL(r.url());
      if (u.pathname !== '/v1/audit') return;
      const j = await r.json().catch(() => null);
      metas.push(`farmId=${u.searchParams.get('farmId') ?? '-'} total=${j?.meta?.total} totalAll=${j?.meta?.totalAll}`);
    });
    for (const farm of ['Quba Bağı', 'Şamaxı Bağı', 'Bütün bağlar']) {
      await step(`${width} audit ${farm}`, async () => {
        await pickFarm(p, farm);
        await go(p, '/audit');
        await wait(p, 1200);
        show(`${width} audit ${farm} count`, await count(p));
        show(`${width} audit ${farm} reads`, metas.splice(0));
      });
    }
    await step(`${width} kassa all`, async () => {
      await go(p, '/finance?tab=cash');
      await wait(p, 900);
      await p.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
      await wait(p, 1200);
      const lines = await p.evaluate(() =>
        [...document.querySelectorAll('[data-row]')]
          .filter((e) => e.textContent.includes('Təchizatçısız'))
          .map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
      );
      show(`${width} kassa all party-less lines`, lines);
    });
    show(`${width} overflow`, await overflow(p));
    show(`${width} mock /v1>=400`, log.bad);
    show(`${width} console errors`, log.errors);
    await p.context().close();
  }
} finally {
  await browser.close();
}
