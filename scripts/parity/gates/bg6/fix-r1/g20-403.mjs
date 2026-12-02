// BG6 fix round 1, G-20: which request answers 403 for an organisation Owner (bos@ / teskilat@) and when. Logs every
// /v1 answer >= 400 with its full query and the page URL at that moment, through sign-in, «Bütün bağlar» and each
// Maliyyə tab. Usage: node scripts/parity/gates/bg6/fix-r1/g20-403.mjs <width> <email> > <scratch>/g20-<who>-<w>.txt
import { launch } from '../lock.mjs';
import { go, pickFarm, show, wait } from '../lib.mjs';
import { APP_URL } from '../../bg2/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'bos@shoomla.az';
const TABS = ['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs'];
const t0 = Date.now();
const browser = await launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await context.newPage();
  const bad = [];
  const all = [];
  p.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    all.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search}`);
    if (r.status() < 400 || u.pathname.includes('/auth/')) return;
    const j = await r.json().catch(() => null);
    bad.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search} ${j?.error?.code ?? ''} @ ${new URL(p.url()).pathname}${new URL(p.url()).search}`);
  });
  await p.goto(`${APP_URL}/finance`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
  show('after sign-in 4xx', bad.splice(0));
  show('after sign-in registry reads', all.filter((l) => /fin-categories|employees|cash-persons/.test(l)));
  await pickFarm(p, 'Bütün bağlar');
  await wait(p, 1200);
  show('after «Bütün bağlar» 4xx', bad.splice(0));
  for (const tab of TABS) {
    await go(p, `/finance?tab=${tab}`);
    await wait(p, 900);
    show(`all ${tab} 4xx`, bad.splice(0));
  }
  show('registry reads (all)', all.filter((l) => /fin-categories|employees|cash-persons/.test(l)));
  await context.close();
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
