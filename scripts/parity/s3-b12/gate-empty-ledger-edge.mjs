// Gate F-B12-1 round 1: the bottom edge of the empty ledger box, prototype (owner data, «Test») or app (yeni@): a
// screenshot of the box, then the colour of every pixel row from 4 px above the header text bottom to the box bottom,
// sampled at x = box left + 400 (device scale 1). Shows whether the header's bottom line (#eef2f6) sits above the box
// border (#e2e8f0). Read-only.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-empty-ledger-edge.mjs proto|app [width]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText('Test', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, 'yeni@shoomla.az');
    await p.waitForTimeout(1500);
  }
  const box = await p.evaluate(() => {
    const leaf = [...document.querySelectorAll('main *')].find((e) => e.children.length === 0 && /^suvarma$/i.test(e.textContent.trim()) && e.offsetParent);
    let b = leaf.parentElement;
    while (b && getComputedStyle(b).borderTopLeftRadius !== '14px') b = b.parentElement;
    b.scrollIntoView({ block: 'center' });
    const r = b.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const png = await p.screenshot({ clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  // Decode the PNG in the page (canvas) to read pixel rows.
  const rows = await p.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const out = [];
    for (let y = 0; y < img.height; y++) {
      const [r, gg, bb] = g.getImageData(400, y, 1, 1).data;
      out.push(`${y}:${r},${gg},${bb}`);
    }
    return out;
  }, png.toString('base64'));
  console.log(`${side} ${width} box ${JSON.stringify(box)} rows ${rows.join(' ')}`);
} finally {
  await browser.close();
}
