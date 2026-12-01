// Gate BG1b round 1, checker B: «Günəmuzd kateqoriyaları» at 390 (RS2a WL-19, RS2b BF-33): card click → detail, the
// add form, its «Həftə günləri» height, a card «Redaktə», no sideways scroll. Usage: node .../B-phone-app.mjs [width]
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 390);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await launchLocked();
try {
  const page = await openApp(browser, '/registry/workers', width, 900, 'sahib@shoomla.az');
  const wait = (ms = 600) => page.waitForTimeout(ms);
  const info = () => page.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).at(-1); if (!d) return null; const r = d.getBoundingClientRect(); return { box: [r.x, r.y, r.width, r.height].map(Math.round).join(','), pad: getComputedStyle(d).padding, text: d.innerText.split('\n').filter(Boolean).slice(0, 18), overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth }; });
  await wait(1200);
  console.log(`== sahib @${width}`);
  const card = page.locator('[aria-label="Siyahının qeydləri"] li').filter({ hasText: 'Göylərdən' }).first();
  show('card html buttons', await card.evaluate((li) => [...li.querySelectorAll('button, [role=switch]')].map((b) => `${b.tagName}|${b.getAttribute('role') ?? ''}|${b.getAttribute('aria-label') || b.innerText.trim()}`)));
  await card.getByText('Göylərdən', { exact: true }).click(); await wait();
  show('detail', await info());
  await page.keyboard.press('Escape'); await wait(400);
  await page.getByRole('button', { name: 'Yeni kateqoriya' }).first().click(); await wait();
  show('add', await info());
  await page.getByRole('dialog').last().getByLabel(/^Ödəniş qrafiki/).selectOption({ label: 'Həftə günləri' }); await wait(300);
  show('add weekdays', await info());
  await page.getByRole('dialog').last().getByRole('button', { name: 'Ləğv et' }).click(); await wait(400);
  await card.getByRole('button', { name: /Redaktə/ }).click(); await wait();
  show('edit', await info());
  show('sideways', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
} finally {
  await browser.close();
}
