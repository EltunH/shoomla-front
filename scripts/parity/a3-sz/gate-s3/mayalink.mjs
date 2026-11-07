// Gate A3-SZ S3 (round 1): «Maya izahatına bax ›» of the Fuji sort modal, on the prototype or the app: where it lands,
// scroll, and the Xərc-izahat card (filters and first lines). Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s3/mayalink.mjs [proto|app] [width]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width);
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  await p.locator(side === 'app' ? '[data-season-sort-row]' : '.agri-row').filter({ hasText: 'Fuji' }).first().click();
  await p.waitForTimeout(500);
  await p.getByRole('button', { name: /Maya izahatına bax/ }).click();
  await p.waitForTimeout(1500);
  const out = await p.evaluate(() => {
    const head = [...document.querySelectorAll('*')].find((e) => /^Xərc-izahat/.test(e.innerText?.trim() ?? '') && e.children.length <= 2 && e.getClientRects().length);
    let card = head;
    for (let i = 0; i < 6 && card && card.innerText.length < 400; i++) card = card.parentElement;
    const scroller = document.scrollingElement;
    const mains = [...document.querySelectorAll('main, [data-scroll], div')].filter((e) => e.scrollTop > 0).map((e) => `${e.tagName}.${e.scrollTop}`).slice(0, 3);
    return {
      scrollY: scroller.scrollTop,
      scrolled: mains,
      headY: head ? Math.round(head.getBoundingClientRect().y) : null,
      selects: card ? [...card.querySelectorAll('select, input')].map((e) => `${e.tagName}=${e.value}`) : null,
      text: card ? card.innerText.replace(/\s+/g, ' ').slice(0, 700) : null,
    };
  });
  show('M1 after link', out);
} finally {
  await browser.close();
}
