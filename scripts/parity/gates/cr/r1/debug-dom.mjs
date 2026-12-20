// Gate CR round 1 helper: dump the list structure of a route, to pick selectors. Usage: node debug-dom.mjs <path> <width>
import { chromium, openApp } from '../../../proto.mjs';

const [path, width] = [process.argv[2], Number(process.argv[3] || 1280)];
const browser = await chromium.launch();
const page = await openApp(browser, path, width, 900);
await page.waitForTimeout(2500);
const info = await page.evaluate(() => {
  const main = document.querySelector('main') ?? document.body;
  const lists = [...main.querySelectorAll('ul,ol,table,[role=table],[role=list]')].map((l) => ({
    tag: l.tagName.toLowerCase(),
    role: l.getAttribute('role'),
    cls: l.className.toString().slice(0, 60),
    kids: l.children.length,
    first: l.children[0]?.outerHTML.replace(/\s+/g, ' ').slice(0, 260),
  }));
  return { url: location.pathname + location.search, text: main.innerText.replace(/\s+/g, ' ').slice(0, 200), lists: lists.slice(0, 6) };
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
