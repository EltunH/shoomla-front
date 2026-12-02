// Group BF, slices BF2a .. BF2d: the builder's own live run of «Xəbərdarlıqlar» on the app (http://localhost:5173, MSW
// mock), element by element against the prototype run `bf0*-alerts-proto*.txt`. Each step in a fresh context; nothing
// here edits a repo file. Usage: node scripts/parity/bf/bf2-alerts-app.mjs [width] [step regex] > <scratchpad>/x.txt
import { go, open, overflow, pickFarm, show, toastAfter, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { WRAP, logOf } from '../gates/ff/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
/** `farm`: a farm name for the switcher (default: the first farm of the login). */
const page = async (email, farm) => {
  const { page: p } = await open(browser, { email, width, init: WRAP });
  if (farm) await pickFarm(p, farm);
  await go(p, '/alerts');
  await wait(p, 900);
  return p;
};
const bell = (p) => p.locator('header a[href="/alerts"]');
const bellText = async (p) => ((await bell(p).count()) ? clean(await bell(p).innerText()) : 'no bell');
const chips = (p) =>
  p.locator('main [role="group"] button').evaluateAll((list) =>
    list.map((b) => `${b.innerText.trim()}${b.getAttribute('aria-pressed') === 'true' ? ' [on]' : ''}`),
  );
const head = (p) =>
  p.evaluate(() => [...document.querySelectorAll('main span')].map((s) => s.innerText.trim()).find((s) => /siqnal$/.test(s)) ?? null);
const rows = (p) =>
  p.locator('main ul[aria-label="Siqnallar"] > li').evaluateAll((list) =>
    list.map((li) => {
      const [title, sub] = [...li.querySelectorAll('button span')].map((s) => s.innerText.trim());
      const box = li.getBoundingClientRect();
      const icon = li.firstElementChild ? getComputedStyle(li.firstElementChild).backgroundColor : '';
      return { title, sub, cat: li.children[2]?.textContent.trim(), icon, box: `${Math.round(box.width)}x${Math.round(box.height)}` };
    }),
  );

try {
  await step('S Sahib Quba Bağı', async () => {
    const p = await page('sahib@shoomla.az');
    show('S head', await head(p));
    show('S subtitle', clean(await p.locator('main header, main h1').first().locator('..').innerText()).slice(0, 140));
    show('S bell', await bellText(p));
    show('S bell box', await bell(p).evaluate((b) => { const r = b.getBoundingClientRect(); const badge = b.querySelector('span'); return { w: r.width, h: r.height, badge: badge ? getComputedStyle(badge).backgroundColor : null }; }));
    show('S chips', await chips(p));
    const list = await rows(p);
    show('S rows', list.length);
    list.forEach((r, i) => show(`S row ${i + 1}`, r));
    show('S more', await p.getByRole('button', { name: 'Daha çox göstər' }).count());
    show('S reads', await logOf(p, '/v1/alerts'));
    show('S overflow', await overflow(p));
    await p.context().close();
  });

  await step('C chips and period', async () => {
    const p = await page('sahib@shoomla.az');
    await p.getByRole('button', { name: /^Texnika · / }).click();
    await wait(p, 600);
    show('C Texnika rows', (await rows(p)).map((r) => r.title));
    await p.getByRole('button', { name: /^Texnika · / }).click();
    await wait(p, 400);
    show('C second click', await chips(p));
    await p.getByRole('button', { name: /^Sahə · / }).click();
    await wait(p, 600);
    show('C period row', clean(await p.locator('main > div, main div').filter({ hasText: 'Norma-altı siqnalların dövrü' }).last().innerText()));
    await p.getByRole('button', { name: 'Hamısı', exact: true }).click();
    show('C period toast', await toastAfter(p));
    await wait(p, 600);
    show('C chips after Hamısı', await chips(p));
    await p.getByRole('button', { name: 'Son 7 gün', exact: true }).click();
    await wait(p, 600);
    show('C chips after 7', await chips(p));
    show('C reads', (await logOf(p, '/v1/(alerts|farm-settings)')).slice(-8));
    await p.context().close();
  });

  await step('G seen', async () => {
    const p = await page('sahib@shoomla.az');
    const first = p.locator('main ul[aria-label="Siqnallar"] > li').first();
    show('G first', clean(await first.innerText()));
    await first.getByRole('button', { name: 'Görüldü' }).click();
    await wait(p, 900);
    show('G after', { head: await head(p), bell: await bellText(p), path: new URL(p.url()).pathname });
    await p.getByRole('button', { name: /olanlar: 1 — göstər/ }).click();
    await wait(p, 700);
    show('G seen view', { head: await head(p), chips: await chips(p), rows: (await rows(p)).map((r) => r.title) });
    show('G seen opacity', await p.locator('main ul[aria-label="Siqnallar"] > li').first().evaluate((li) => getComputedStyle(li).opacity));
    await p.getByRole('button', { name: 'Geri qaytar' }).click();
    await wait(p, 700);
    show('G after restore', clean(await p.locator('main').innerText()).slice(0, 260));
    await p.context().close();
  });

  await step('A all farms', async () => {
    const p = await page('sahib@shoomla.az', 'Bütün bağlar');
    show('A head', await head(p));
    show('A bell', await bellText(p));
    show('A chips', await chips(p));
    (await rows(p)).forEach((r, i) => show(`A row ${i + 1}`, r));
    await p.context().close();
  });

  await step('E empty farm', async () => {
    const p = await page('yeni@shoomla.az');
    show('E main', clean(await p.locator('main').innerText()).slice(0, 300));
    show('E bell', await bellText(p));
    await p.context().close();
  });

  for (const [who, email] of [
    ['Q aqronom', 'aqronom@shoomla.az'],
    ['M muhasib', 'muhasib@shoomla.az'],
    ['B baxis', 'baxis@shoomla.az'],
    ['R operator', 'operator@shoomla.az'],
  ]) {
    await step(who, async () => {
      const p = await page(email);
      show(`${who} path`, new URL(p.url()).pathname);
      show(`${who} bell`, await bellText(p));
      show(`${who} nav`, await p.locator('nav a[href="/alerts"]').count());
      if (new URL(p.url()).pathname === '/alerts') {
        show(`${who} head`, await head(p));
        show(`${who} chips`, await chips(p));
        show(`${who} cats`, [...new Set((await rows(p)).map((r) => r.cat))]);
      }
      await p.context().close();
    });
  }

  // Every row of every category chip once (a fresh mount of the screen before each click).
  for (const cat of ['Maliyyə', 'Sahə', 'Torpaq', 'Anbar', 'Texnika', 'Suvarma']) {
    await step(`K ${cat}`, async () => {
      const p = await page('sahib@shoomla.az');
      const pick = async () => {
        await go(p, '/');
        await go(p, '/alerts');
        await p.getByRole('button', { name: new RegExp(`^${cat} · `) }).click();
        await wait(p, 700);
      };
      await pick();
      const count = (await rows(p)).length;
      for (let i = 0; i < count; i += 1) {
        if (i > 0) await pick();
        const li = p.locator('main ul[aria-label="Siqnallar"] > li').nth(i);
        const title = clean(await li.locator('button span').first().innerText());
        await li.locator('button').first().click();
        await wait(p, 1000);
        const dialog = p.locator('[role="dialog"]').last();
        show(`K ${cat} ${i + 1} «${title}»`, {
          path: new URL(p.url()).pathname + new URL(p.url()).search,
          dialog: (await dialog.count()) ? clean(await dialog.innerText()).slice(0, 60) : null,
          h1: clean(await p.locator('main h1').first().innerText().catch(() => '')),
        });
      }
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
