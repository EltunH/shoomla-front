// Gate F1 app: a role's path to the nisyə detail (Kassa › «Alacaq — kənar» › Aaf Meyvə MMC › GS-002), with the main
// text when a step fails. Usage: node scripts/parity/fin-m/gate-f1/app-role.mjs <email> [width]
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { card, layers, show } from './lib.mjs';

const email = process.argv[2] ?? 'muhasib@shoomla.az';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const wait = (p, ms = 700) => p.waitForTimeout(ms);
try {
  const p = await openApp(browser, width, email, '/finance?tab=cash');
  await wait(p, 1500);
  show('url', p.url());
  show('farm switch', await p.locator('header').first().innerText().then((t) => t.replace(/\s+/g, ' ').slice(0, 200)));
  const ar = p.getByRole('button', { name: /^Alacaq — kənar/ });
  show('Alacaq card', await ar.count());
  if (await ar.count()) {
    await ar.first().click();
    await wait(p);
  }
  const rows = p.getByRole('button', { name: /Aaf Meyvə MMC/ });
  show('party buttons', await rows.allInnerTexts().then((a) => a.map((x) => x.replace(/\s+/g, ' '))));
  if (await rows.count()) {
    await rows.first().click();
    await wait(p, 1000);
    show('layers', await layers(p));
    const it = p.locator('[role="dialog"] button[title="Sətrə klik — satışın tam detalı"]');
    if (await it.count()) {
      await it.first().click();
      await wait(p, 1000);
      show('nisyə', await card(p).then((c) => c && { title: c.title?.split(' | ')[0], buttons: c.buttons.map((b) => b.split(' | ')[0]) }));
    }
  } else {
    show('main', await p.locator('main').innerText().then((t) => t.split('\n').slice(0, 60)));
  }
} finally {
  await browser.close();
}
