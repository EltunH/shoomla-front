// Gate BG1b round 1, checker B: prototype «Günəmuzd kateqoriyaları» with the owner data: list, header sort, detail,
// add / edit modals (Escape on the edit), the attendance day-wage picker, phone cards.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg1b/B-proto.mjs [width]
import { openAs, show, wait, toasts } from '../../s3-rc/rc1-h.mjs';
import { regTab, topModal, clickBtn } from '../../s3-rs/rs-h.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await launchLocked();
try {
  const p = await openAs(browser, width);
  await regTab(p, width, 'workers');
  const rows = () => p.evaluate(() => { const t = [...document.querySelectorAll('main table')].at(-1); return t ? [...t.querySelectorAll('tbody tr')].map((tr) => tr.innerText.replace(/\t/g, ' | ').replace(/\n/g, ' ')) : []; });
  console.log(`== proto @${width}`);
  if (!phone) {
    show('rows', await rows());
    // Header click: sort?
    await p.evaluate(() => { const th = [...document.querySelectorAll('main th')].find((t) => /Kişi/i.test(t.innerText)); th?.click(); });
    await wait(p, 400);
    show('rows after «Kişi» header click', (await rows()).map((r) => r.split(' | ').slice(0, 3).join(' · ')));
    await p.evaluate(() => { const th = [...document.querySelectorAll('main th')].find((t) => /Kişi/i.test(t.innerText)); th?.click(); });
    await wait(p, 400);
    show('rows after second click', (await rows()).map((r) => r.split(' | ').slice(0, 3).join(' · ')));
    show('th texts', await p.evaluate(() => [...document.querySelectorAll('main th')].map((t) => t.innerText)));
    // Edit modal of Sefeviler: Escape and outside click.
    await p.evaluate(() => { const tr = [...document.querySelectorAll('main tbody tr')].find((r) => r.innerText.includes('Sefeviler')); tr?.querySelector('button[title="Redaktə et"]')?.click(); });
    await wait(p, 500);
    show('edit Sefeviler', await topModal(p));
    await p.keyboard.press('Escape'); await wait(p, 400);
    show('edit after Escape', (await topModal(p))?.text?.[0] ?? null);
    await p.mouse.click(5, 880); await wait(p, 400);
    show('edit after outside click', (await topModal(p))?.text?.[0] ?? null);
    await clickBtn(p, 'Ləğv et'); await wait(p, 300);
    // Add: rateF «0», «Hər N» start field type, weekdays.
    await clickBtn(p, 'Yeni kateqoriya'); await wait(p, 500);
    show('add', await topModal(p));
    await p.evaluate(() => { const ins = [...document.querySelectorAll('input')].filter((i) => i.getBoundingClientRect().width > 0 && i.closest('[style*="z-index"]')); });
    const ov = p.locator('input:visible');
    const n = await ov.count();
    show('visible inputs', n);
    await clickBtn(p, 'Ləğv et'); await wait(p, 300);
  } else {
    show('cards', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => /Redaktə/.test(d.innerText) && /₼\/gün/.test(d.innerText) && d.children.length >= 2 && d.innerText.length < 200).map((d) => { const r = d.getBoundingClientRect(); return `${d.innerText.replace(/\n/g, ' | ')} [${Math.round(r.width)}x${Math.round(r.height)}]`; }).slice(-12)));
  }
  show('toasts', await toasts(p));
} finally {
  await browser.close();
}
