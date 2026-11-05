// Gate D5 (round 2, G-3): the «Məhsuldar ömür» placeholder and the «Məhsul» value on a header open before any kvartal
// is picked (prototype pfCrop = pf.product || 'Alma', P:13281; placeholder P:16924), both sides; app also yeni@.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/lifeph0.mjs [proto|app] [width] [email]
import { chromium, drawerOf, openHeaderCreate, openPlantings, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side, width, email);
  await openHeaderCreate(p, side);
  await p.waitForTimeout(800);
  show(`H ${side} ${width} ${email}`, await drawerOf(p, side).evaluate((el) => {
    const life = [...el.querySelectorAll('input')].find((i) => (i.placeholder || '').startsWith('boşsa'));
    const labels = [...el.querySelectorAll('label, div, span')]
      .filter((e) => e.childElementCount === 0 && /^Məhsul/.test(e.innerText.trim()))
      .map((e) => e.innerText.trim());
    const kv = [...el.querySelectorAll('input, button')].find((i) => /kvartal axtar/.test(i.placeholder || i.innerText || ''));
    return { lifePh: life?.placeholder ?? null, labels, kvPicker: kv ? (kv.value || kv.innerText).slice(0, 60) : null, text: el.innerText.replace(/\s+/g, ' ').slice(0, 260) };
  }));
} finally {
  await browser.close();
}
