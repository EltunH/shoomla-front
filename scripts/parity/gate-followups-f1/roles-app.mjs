// Gate followups-f1 (F1a2 roles + F1c): the empty orchard (yeni@), the «Bütün bağlar» land banner (teskilat@), the
// plantings season card on the season orchards (sezon@), and the Ziyan journal / materials stock rows per user.
// Usage: node scripts/parity/gate-followups-f1/roles-app.mjs <width> > out/roles-<width>.txt
import { chromium, openApp, APP_URL, dump, log, pickFarm, overflow } from './sweep-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const rowsOf = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main tbody tr, main li')]
      .filter((e) => e.offsetParent)
      .map((e) => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 150))
      .slice(0, 30),
  );
const mainText = (p) => p.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 900));

// yeni@: empty orchard.
{
  const p = await openApp(browser, '/orchards', width, 900, 'yeni@shoomla.az');
  await p.waitForTimeout(1500);
  await dump(p, 'yeni@ empty orchard', 'main');
  await p.context().close();
}

// teskilat@: «Bütün bağlar» land list + detail banner.
{
  const p = await openApp(browser, '/orchards', width, 900, 'teskilat@shoomla.az');
  await pickFarm(p, 'Bütün bağlar');
  await dump(p, 'teskilat@ Bütün bağlar land list', 'main');
  await p.context().close();
}

// sezon@: plantings season panel on each season orchard.
{
  const p = await openApp(browser, '/plantings', width, 900, 'sezon@shoomla.az');
  for (const farm of ['Böyük Bağ', 'Sezon Bağı']) {
    await pickFarm(p, farm);
    await p.goto(`${APP_URL}/plantings`);
    await p.waitForTimeout(1500);
    const manage = p.getByRole('button', { name: /^İdarə et/ }).first();
    if (!(await manage.count())) {
      log(`${farm} season`, 'no «İdarə et» button');
      continue;
    }
    await manage.click();
    await p.waitForTimeout(1200);
    await dump(p, `sezon@ ${farm} season panel`, 'body');
    const young = p.locator('button[aria-expanded="false"]').filter({ hasText: /cavan/ }).first();
    if (await young.count()) {
      await young.click();
      await p.waitForTimeout(900);
      await dump(p, `sezon@ ${farm} season panel, young card open`, 'body');
    }
    log('overflow', await overflow(p));
    await p.keyboard.press('Escape');
  }
  await p.context().close();
}

// F1c scope: Ziyan journal + materials stock.
const cases = [
  ['sezon@shoomla.az', 'Sezon Bağı'],
  ['sezon@shoomla.az', 'Böyük Bağ'],
  ['sezon@shoomla.az', 'Bütün bağlar'],
  ['teskilat@shoomla.az', 'Bütün bağlar'],
  ['sezonbaxis@shoomla.az', 'Sezon Bağı'],
  ['sahib@shoomla.az', 'Quba Bağı'],
  ['sahib@shoomla.az', 'Bütün bağlar'],
];
for (const [email, farm] of cases) {
  const p = await openApp(browser, '/finance?tab=write-offs', width, 900, email);
  try {
    await pickFarm(p, farm);
  } catch {
    log(`${email} ${farm}`, 'farm not offered');
    await p.context().close();
    continue;
  }
  await p.goto(`${APP_URL}/finance?tab=write-offs`);
  await p.waitForTimeout(2000);
  log(`== ${email} ${farm} Ziyan (overflow ${await overflow(p)})`, await mainText(p));
  await p.goto(`${APP_URL}/materials`);
  await p.waitForTimeout(2000);
  log(`== ${email} ${farm} stock (overflow ${await overflow(p)})`, await mainText(p));
  await p.context().close();
}
await browser.close();
