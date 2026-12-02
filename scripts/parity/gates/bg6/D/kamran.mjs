// Gate BG6 checker D: the seeded open balance «the orchard owes Kamran Əliyev 1 600 ₼» (commit e55ed71a, party emp-f1-4
// on Quba) on every screen that shows it: Kassa › Bu gün, Verəcək / Alacaq, the party detail, Reyestr › İşçilər (row
// and delete block) and Tərəflər; on Quba and under «Bütün bağlar». Each shown figure is compared with the /v1 answer
// that carried it (no frontend math). Usage: node …/D/kamran.mjs <width> > <scratch>/D-kamran-<width>.txt
import { launch } from '../lock.mjs';
import { closeAll, flush, go, open, pickFarm, show, step, switcher, text, wait } from './dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const t0 = Date.now();
const browser = await launch();
/** Lines of `main` (or the last dialog) around each line naming Kamran Əliyev. */
const around = (p, scope = 'main') =>
  p.evaluate((scope) => {
    const dialogs = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter((e) => e.getClientRects().length);
    const root = scope === 'dialog' ? dialogs.at(-1) : document.querySelector('main');
    const lines = (root?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean);
    return lines.flatMap((l, i) => (/Kamran Əliyev|Əliyev Kamran/.test(l) ? [lines.slice(Math.max(0, i - 1), i + 4).join(' ¦ ')] : []));
  }, scope);
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  const answers = [];
  p.on('response', async (r) => {
    const u = new URL(r.url());
    if (!/^\/v1\/(balances|employees|parties|finance\/salaries)/.test(u.pathname) || r.request().method() !== 'GET') return;
    const body = await r.text().catch(() => '');
    for (const m of body.matchAll(/\{[^{}]*(emp-f1-4|Kamran)[^{}]*\}/g)) answers.push(`${u.pathname}${u.search} :: ${m[0].slice(0, 300)}`);
  });
  show('switcher', (await switcher(p).innerText()).replace(/\s+/g, ' '));
  const places = async (tag) => {
    await step(`${tag} today`, async () => {
      await go(p, '/finance?tab=income');
      await go(p, '/finance?tab=cash');
      show(`${tag} Bu gün`, await around(p));
    });
    for (const [section, card] of [['payable', /^Verəcək — kənar/], ['receivable', /^Alacaq — kənar/]]) {
      await step(`${tag} ${section}`, async () => {
        await p.locator('main button[aria-pressed]').filter({ hasText: card }).first().click();
        await wait(p, 1200);
        show(`${tag} ${section}`, await around(p));
        const row = p.locator('main button').filter({ hasText: /Kamran Əliyev/ }).first();
        if (!(await row.count())) return show(`${tag} ${section} row`, 'none');
        await row.click();
        await wait(p, 1200);
        show(`${tag} ${section} detail`, await text(p, 'dialog', 700));
        await closeAll(p);
      });
    }
  };
  await places('Quba');
  await step('staff', async () => {
    await go(p, '/registry/staff');
    show('Quba staff', await around(p));
    const row = p.locator('main').getByRole('button', { name: 'Kamran Əliyev', exact: true }).first();
    if (await row.count()) {
      await row.click();
      await wait(p, 1000);
      show('Quba staff detail', await text(p, 'dialog', 700));
      const del = p.locator('[role=dialog]').last().getByRole('button', { name: 'Sil', exact: true });
      if (await del.count()) {
        await del.click();
        await wait(p, 1000);
        show('Quba staff delete', await text(p, 'dialog', 500));
      }
      await closeAll(p);
    } else show('Quba staff row', 'none');
  });
  await step('parties', async () => {
    await go(p, '/registry/parties');
    show('Quba parties', await around(p));
    const search = p.locator('main input[type=search], main input[placeholder*="xtar"]').first();
    if (await search.count()) {
      await search.fill('Kamran');
      await wait(p, 1200);
      show('Quba parties search Kamran', await text(p, 'main', 400));
    }
  });
  await step('pick all', async () => {
    await go(p, '/finance?tab=income');
    await pickFarm(p, 'Bütün bağlar');
  });
  await places('All');
  show('answers', [...new Set(answers)]);
  flush('kamran', log);
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
