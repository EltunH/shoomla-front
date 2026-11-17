// S3 IM1a / IM2 inventory drafts: the app's Registry header İmport / İxrac today (ComingSoon) per tab, role and width.
// Usage: node scripts/parity/s3-im/reg-app-header.mjs [width] [email]   (app on http://localhost:5173, MSW mock)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  for (const tab of ['customers', 'suppliers', 'landowners']) {
    const p = await openApp(browser, `/registry/${tab}`, width, 900, email);
    await p.locator('main h1').first().waitFor();
    show(`H ${tab}`, await p.evaluate(() => {
      const head = document.querySelector('main h1')?.closest('header, div')?.parentElement;
      const btns = [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && b.getBoundingClientRect().y < 220).map((b) => {
        const r = b.getBoundingClientRect(); const c = getComputedStyle(b); const w = b.closest('[title]');
        return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${c.backgroundColor} ${c.color} ${c.fontSize}/${c.fontWeight} disabled=${b.disabled} wrapTitle=«${w?.title ?? ''}»`;
      });
      return { title: document.querySelector('main h1')?.innerText, sub: head?.innerText.split('\n').slice(0, 3), btns, banners: [...document.querySelectorAll('main [role="note"], main [role="status"]')].map((e) => e.innerText.trim()).slice(0, 3) };
    }));
    await p.context().close();
  }
} catch (e) {
  console.log('ERR', e.message.slice(0, 500));
}
await browser.close();
