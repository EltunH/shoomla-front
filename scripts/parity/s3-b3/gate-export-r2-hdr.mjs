// S3 B3 part 2 gate round 2: the Maliyyə header «İxrac» box when it is the only header action (Maya tab; a view role
// on every tab), prototype and app side by side. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b3/gate-export-r2-hdr.mjs [width]
import { chromium, openFin, finTab, show, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 390);
const browser = await chromium.launch();
const boxes = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter((b) => b.offsetParent && /^(İxrac|\+?\s*Yeni.*|Xərc yaz.*|Gəlir yaz.*)$/.test(b.innerText.trim()) && b.getBoundingClientRect().y < 260)
      .map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} x${Math.round(r.x)} ${Math.round(r.width)}x${Math.round(r.height)}`; }),
  );

for (const [who, email] of [['sahib', LOGINS.sahib], ['baxis', LOGINS.baxis]]) {
  const p = await openFin(browser, width, { email });
  for (const tab of ['Gəlir', 'Maya', 'Ziyan']) {
    await finTab(p, tab);
    show(`P ${who} ${tab}`, await boxes(p));
  }
  await p.context().close();
}

for (const who of ['sahib', 'baxis']) {
  const c = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await c.newPage();
  await p.goto('http://localhost:5173/finance');
  await p.getByLabel('E-poçt').fill(`${who}@shoomla.az`);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  for (const [tab, id] of [['Gəlir', ''], ['Maya', '?tab=cost-price'], ['Ziyan', '?tab=write-offs']]) {
    await p.goto(`http://localhost:5173/finance${id}`);
    await p.waitForTimeout(1500);
    show(`A ${who} ${tab}`, await boxes(p));
  }
  await c.close();
}
await browser.close();
