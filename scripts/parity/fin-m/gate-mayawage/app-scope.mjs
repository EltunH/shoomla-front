// Gate finance-maya-wage-records on the app: the attention list (Yığımsız kvartallar, the wage pool of Kvartal 4),
// «Bütün bağlar» (Şamaxı's wage record), and per role the Xərc-izahat count and wage rows.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-mayawage/app-scope.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const login = async (email) => {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const answers = [];
  p.on('response', async (res) => {
    if (/\/finance\/maya\/(explain|overview)/.test(res.url()) && res.ok()) answers.push([res.url(), await res.json().catch(() => null)]);
  });
  await p.goto('http://localhost:5173/finance?tab=cost-price');
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(2000);
  return { p, answers };
};
const summary = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('section')].find((e) => /Xərc-izahat — qeyd-qeyd/.test(e.innerText));
    return c?.innerText.split('\n').find((t) => /qeyd · .* bölgü sətri/.test(t)) ?? null;
  });
const wageRows = (p) =>
  p.evaluate(() => [...document.querySelectorAll('section button[title]')].filter((b) => /^Ətraflı bax — ümumi|^Bölgünü aç/.test(b.title) && /avto/.test(b.innerText)).map((b) => b.innerText.replace(/\n/g, ' | ')));
try {
  const { p, answers } = await login('sahib@shoomla.az');
  const attn = p.getByRole('button', { name: /Maya hesabında diqqət tələb edən/ });
  if (await attn.count()) {
    await attn.first().click();
    await p.waitForTimeout(500);
    show('S1 attention open', await p.evaluate(() => [...document.querySelectorAll('section')].find((e) => /diqqət tələb edən/.test(e.innerText))?.innerText.split('\n').filter((t) => /Yığımsız|yığım|ortaq xərc/.test(t)).slice(0, 6)));
  } else show('S1 attention', 'none');
  const ov = answers.find(([u]) => /overview/.test(u))?.[1]?.data;
  show('S1 overview noHarvest', ov?.attention?.noHarvest);
  show('S1 parcels', ov?.parcels?.map((x) => `${x.name} cost ${x.cost} pool ${x.pool} kg ${x.harvestGram}`));
  // All farms
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.waitForTimeout(2500);
  show('S2 all farms explain', await summary(p));
  show('S2 all farms wage rows', (await wageRows(p)).slice(0, 12));
  const ov2 = answers.filter(([u]) => /overview/.test(u)).at(-1)?.[1]?.data;
  show('S2 all-farm parcels', ov2?.parcels?.map((x) => `${x.name} cost ${x.cost} pool ${x.pool} kg ${x.harvestGram}`));
  await p.context().close();
  for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
    const r = await login(email);
    show(`R ${email} url / explain`, [r.p.url(), await summary(r.p)]);
    show(`R ${email} wage rows`, (await wageRows(r.p)).slice(0, 2));
    await r.p.context().close();
  }
} finally {
  await browser.close();
}
