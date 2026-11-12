// S3 B12a gate round 2 (G-1 follow-up), app only: the vertical order of the blocks of the land list in each ParcelList
// state, so the KPI row's place can be checked after it moved into ParcelList (fix 5a488cb). fetch is wrapped before
// the app loads (MSW answers inside the service worker, so page.route never sees it):
//   normal    - no change
//   listSlow  - GET /parcels?status=ACTIVE waits 6 s (list loading; the archived read is untouched)
//   listFail  - GET /parcels?status=ACTIVE answers 500 (list read failed; retry is not clicked)
// Blocks: callouts, terminology toggle, KPI grid / KPI skeleton, alerts (ErrorState), list skeleton, empty card,
// desktop table / phone group headings, archived section, lakes card. Each with its page top / bottom.
// Read-only: no write request is sent; no click besides login and the orchard switcher.
// Usage: node scripts/parity/s3-b12/gate2-order.mjs [width] [login] [farm ...] [--modes=normal,listSlow,listFail]
//   farm: «Quba Bağı», «Şamaxı Bağı», «Bütün bağlar», «Test Bağı» (yeni); none = the login's default orchard
import { chromium, APP_URL } from '../proto.mjs';

const args = process.argv.slice(2);
const modesArg = args.find((a) => a.startsWith('--modes='));
const rest = args.filter((a) => !a.startsWith('--modes='));
const width = Number(rest[0] ?? 1280);
const login = rest[1] ?? 'sahib';
const farms = rest.slice(2);
const modes = modesArg ? modesArg.slice(8).split(',') : ['normal', 'listSlow', 'listFail'];
const browser = await chromium.launch();

async function open(mode) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((m) => {
    window.__gate = m;
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const full = typeof input === 'string' ? input : input.url;
      const [path, query = ''] = full.split('?');
      const active = /\/parcels$/.test(path) && /status=ACTIVE/.test(query);
      if (active && window.__gate === 'listFail')
        return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate' } }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        });
      if (active && window.__gate === 'listSlow') await new Promise((r) => setTimeout(r, 6000));
      return real(input, init);
    };
  }, mode);
  const p = await context.newPage();
  await p.goto(`${APP_URL}/orchards`);
  await p.getByLabel('E-poçt').fill(`${login}@shoomla.az`);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

async function pick(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(name, { exact: true }).last().click();
}

const blocks = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main') ?? document.body;
    const vis = (e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return [Math.round(r.top + scrollY), Math.round(r.bottom + scrollY)];
    };
    const out = [];
    const add = (name, e) => e && vis(e) && out.push([name, ...box(e)]);
    const all = [...main.querySelectorAll('*')].filter(vis);
    const leaf = (re) => all.find((e) => e.children.length === 0 && re.test(e.textContent.trim()));
    add('readOnlyCallout', leaf(/^Bu modulda rolunuz yalnız baxışdır/));
    add('allFarmsNotice', leaf(/^Bütün bağlar seçilib/));
    add('termToggle', leaf(/^Terminologiya$/i));
    const grid = all.find((d) => d.tagName === 'DIV' && getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText));
    add('kpiGrid', grid);
    const kpiSkel = all.find((d) => d.classList.contains('animate-pulse') && !d.closest('[role="status"]'));
    add('kpiSkeleton', kpiSkel);
    all.filter((e) => e.getAttribute('role') === 'alert').forEach((e, i) => add(`alert${i}:${e.innerText.replace(/\s+/g, ' ').slice(0, 40)}`, e));
    all.filter((e) => e.getAttribute('role') === 'status' && e.querySelector('.animate-pulse')).forEach((e) => add('listSkeleton', e));
    const title = leaf(/hələ (kvartal|parsel) yoxdur/i);
    let card = title;
    while (card && card !== main && getComputedStyle(card).borderTopStyle !== 'dashed') card = card.parentElement;
    add('emptyCard', card !== main ? card : null);
    // Every visible table (the active ledger, and the archived one when that section is open).
    all.filter((e) => e.tagName === 'TABLE').forEach((e, i) => add(`table${i}`, e));
    add('phoneGroupHeading', all.find((e) => e.tagName === 'H3'));
    add('archived', leaf(/^Arxiv · \d+$/));
    const lakes = all.find((e) => e.tagName === 'H2' && /Göl/i.test(e.textContent));
    add('lakesTitle', lakes);
    out.sort((a, b) => a[1] - b[1]);
    return out.map(([n, t, b]) => `${n} ${t}-${b}`).join(' | ');
  });

try {
  for (const mode of modes) {
    for (const farm of farms.length ? farms : [null]) {
      const p = await open(mode);
      if (farm) await pick(p, farm);
      const tag = `${width} ${login} ${farm ?? 'default'} ${mode}`;
      if (mode === 'listSlow') {
        await p.waitForTimeout(1500);
        console.log(`${tag} @loading: ${await blocks(p)}`);
        await p.waitForTimeout(6500);
        console.log(`${tag} @loaded: ${await blocks(p)}`);
      } else if (mode === 'listFail') {
        await p.locator('main [role="alert"]').first().waitFor({ timeout: 20000 }).catch(() => {});
        await p.waitForTimeout(800);
        console.log(`${tag}: ${await blocks(p)}`);
      } else {
        await p.waitForTimeout(1800);
        console.log(`${tag}: ${await blocks(p)}`);
      }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
