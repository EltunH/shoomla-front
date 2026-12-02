// Gate BF round 1, checker B: the header bell's `GET /v1/alerts/summary` on every page: per route, idle polling,
// farm switch, «Bütün bağlar», a failed read, logout (no read after it, no count carried to the next user), the roles
// without a bell. Usage: node scripts/parity/gates/bf/B-bell.mjs <part a|b|c> [width] > <scratchpad>/B-bell-<part>.txt
import { go, open, pickFarm, show, tr, wait, toastAfter } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, logOf, clearLog, setStubs } from '../ff/wrap.mjs';

const part = process.argv[2] ?? 'a';
const width = Number(process.argv[3] ?? 1280);
const browser = await launch();
const bell = (p) => p.locator('header a[href="/alerts"]');
const bellText = async (p) => ((await bell(p).count()) ? (await bell(p).innerText()).trim() || '(no badge)' : 'no bell');
const sums = (p) => logOf(p, '/v1/alerts/summary');
const t0 = Date.now();
const at = () => `${Math.round((Date.now() - t0) / 1000)}s`;

try {
  if (part === 'a') {
    const { page } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    show('a dashboard bell', await bellText(page));
    show('a dashboard summary reads', await sums(page));
    for (const route of ['/finance', '/registry/staff', '/field-work', '/materials', '/orchards', '/alerts', '/']) {
      await clearLog(page);
      await go(page, route);
      await wait(page, 800);
      show(`a ${route} bell / summary reads`, { bell: await bellText(page), reads: await sums(page) });
    }
    await clearLog(page);
    show('a idle start', at());
    for (let i = 1; i <= 7; i += 1) {
      await wait(page, 10_000);
      show(`a idle +${i * 10}s summary reads`, (await sums(page)).length);
    }
    show('a idle reads list', await sums(page));
    await clearLog(page);
    await pickFarm(page, 'Şamaxı');
    await wait(page, 800);
    show('a switch Şamaxı', { bell: await bellText(page), reads: await sums(page) });
    await clearLog(page);
    await pickFarm(page, 'Quba');
    await wait(page, 800);
    show('a switch back Quba', { bell: await bellText(page), reads: await sums(page) });
    // A failed read: the next farm's summary answers 500.
    await setStubs(page, [{ method: 'GET', re: '/v1/alerts/summary', status: 500, body: { error: { code: 'INTERNAL', message: 'x' } } }]);
    await clearLog(page);
    await pickFarm(page, 'Şamaxı');
    await wait(page, 1500);
    show('a failed: bell', await bellText(page));
    show('a failed: toast', await toastAfter(page));
    await wait(page, 10_000);
    show('a failed: summary reads in 11 s', await sums(page));
    await setStubs(page, []);
    await page.context().close();
  }

  if (part === 'b') {
    // «Bütün bağlar» (teskilat@), then logout: no read after it, and the next user's first bell.
    const { page } = await open(browser, { email: 'teskilat@shoomla.az', width, init: WRAP });
    show('b teskilat bell', await bellText(page));
    show('b teskilat reads', await sums(page));
    await clearLog(page);
    await pickFarm(page, 'Sezon Bağı');
    await wait(page, 800);
    show('b teskilat Sezon Bağı', { bell: await bellText(page), reads: await sums(page) });
    await clearLog(page);
    await pickFarm(page, 'Bütün bağlar');
    await wait(page, 800);
    show('b teskilat Bütün bağlar', { bell: await bellText(page), reads: await sums(page) });
    await clearLog(page);
    await page.getByRole('button', { name: tr('auth.logout') }).first().click();
    await page.waitForURL(/login/, { timeout: 10_000 }).catch(() => {});
    show('b after logout path', page.url());
    for (let i = 1; i <= 7; i += 1) await wait(page, 10_000);
    show('b summary reads in 70 s after logout', await sums(page));
    await clearLog(page);
    await page.getByLabel('E-poçt').fill('yeni@shoomla.az');
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    const first = [];
    for (let i = 0; i < 12; i += 1) {
      first.push(await bellText(page));
      await wait(page, 100);
    }
    show('b yeni bell, first 1.2 s', first);
    await wait(page, 1500);
    show('b yeni bell settled', await bellText(page));
    show('b yeni reads', await sums(page));
    await page.context().close();
  }

  if (part === 'd') {
    // A failed read from the first load (stubs survive a reload), then the read heals: does the poll bring the badge back?
    const { page } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    await setStubs(page, [{ method: 'GET', re: '/v1/alerts/summary', status: 500, body: { error: { code: 'INTERNAL', message: 'x' } } }]);
    await page.reload();
    await page.waitForLoadState('networkidle');
    await wait(page, 1500);
    show('d failed: path', page.url());
    show('d failed: bell', await bellText(page));
    show('d failed: toast', await toastAfter(page));
    await wait(page, 13_000);
    show('d failed: summary reads in 15 s', await sums(page));
    await setStubs(page, []);
    for (let i = 1; i <= 6; i += 1) {
      await wait(page, 10_000);
      show(`d healed +${i * 10}s`, { bell: await bellText(page), reads: (await sums(page)).length });
    }
    await page.context().close();
  }

  if (part === 'c') {
    for (const email of ['operator@shoomla.az', 'aqronom@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az', 'menecer@shoomla.az', 'sezonbaxis@shoomla.az', 'bos@shoomla.az']) {
      const { page } = await open(browser, { email, width, init: WRAP });
      await wait(page, 600);
      show(`c ${email}`, { bell: await bellText(page), reads: await sums(page) });
      await page.context().close();
    }
  }
} finally {
  await browser.close();
}
