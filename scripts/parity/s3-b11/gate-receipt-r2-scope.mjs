// Gate S3 B11d1 (round 2) on the app: G-1 re-check. «Yeni tara qəbzi» and the location detail «Qaytar» per demo role
// and farm scope (every farm of the role, then «Bütün bağlar»), plus the tara types read per scope.
// Usage: node scripts/parity/s3-b11/gate-receipt-r2-scope.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);

async function scopes(p) {
  // the header farm switcher: its button shows the current farm
  const btn = p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Test Bağı|Bütün bağlar/ }).first();
  if (!(await btn.count())) return [];
  await btn.click();
  await wait(p, 300);
  const names = await p.evaluate(() =>
    [...document.querySelectorAll('[role=menuitem], [role=option], [role=menuitemradio], [role=listbox] button, [role=menu] button')]
      .map((e) => e.innerText.split('\n')[0].trim())
      .filter((t) => /Bağı|Bütün bağlar/.test(t)),
  );
  await p.keyboard.press('Escape');
  await wait(p, 200);
  return [...new Set(names)];
}
async function pickScope(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Test Bağı|Bütün bağlar/ }).first().click();
  await wait(p, 300);
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1200);
}
async function probe(p, typeReads) {
  const header = await p.getByRole('button', { name: 'Yeni tara qəbzi' }).count();
  const block = p.locator('section', { has: p.getByRole('heading', { name: /Balans/ }) });
  const parties = block.getByRole('button').filter({ hasText: /tərəf/ });
  const partyCount = await parties.count();
  let qaytar = null;
  if (partyCount) {
    await parties.first().click();
    await wait(p);
    qaytar = await p.getByRole('dialog').getByRole('button', { name: 'Qaytar' }).count();
    await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).first().click().catch(() => p.keyboard.press('Escape'));
    await wait(p, 300);
  }
  return { header, partyRows: partyCount, qaytar, typeReads: typeReads.splice(0) };
}

try {
  for (const who of ['sahib', 'menecer', 'muhasib', 'operator', 'baxis', 'aqronom', 'yeni']) {
    const p = await openApp(browser, '/materials', width, 900, `${who}@shoomla.az`);
    const typeReads = [];
    p.on('request', (r) => { if (/tara\/types\?/.test(r.url())) typeReads.push(new URL(r.url()).searchParams.get('farmId')); });
    await wait(p, 900);
    const tara = p.getByRole('button', { name: 'Tara', exact: true });
    if (!(await tara.count())) { show(`R ${who}`, { url: p.url(), tara: false }); await p.context().close(); continue; }
    await tara.click();
    await wait(p, 1000);
    const list = await scopes(p);
    show(`R ${who} scopes`, list);
    if (!list.length) show(`R ${who} (single farm)`, await probe(p, typeReads));
    for (const name of list) {
      await pickScope(p, name);
      show(`R ${who} ${name}`, await probe(p, typeReads));
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
