// Gate S3 B11d2: geometry of the alış money block and the maya / income toggle on both sides, relative to the card
// body: every label, input, hint, segment button, the switch and its knob (position, size, margin, shadow), with Nağd
// and with Nisyə. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-money-geo.mjs [proto|app] [width]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);

const geo = (p, isApp) =>
  p.evaluate((isApp) => {
    const card = isApp
      ? [...document.querySelectorAll('[role=dialog]')].find((d) => d.innerText.includes('Qəbzi yaz'))
      : [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const toggle = isApp
      ? [...card.querySelectorAll('label')].find((l) => l.querySelector('[role=switch]'))
      : [...card.querySelectorAll('button')].find((b) => /SƏRMAYƏ|MAYASINA|SATILIB/.test(b.innerText));
    if (!toggle) return null;
    const o = toggle.getBoundingClientRect();
    const rel = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x - o.x)},${Math.round(r.y - o.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
    const sw = isApp ? toggle.querySelector('[role=switch]') : toggle.firstElementChild;
    const knob = sw.firstElementChild;
    const cs = (e, props) => props.map((k) => getComputedStyle(e)[k]).join(' / ');
    const out = {
      toggle: `${rel(toggle)} ta ${getComputedStyle(toggle).textAlign} align ${getComputedStyle(toggle).alignItems}`,
      switch: `${rel(sw)} ${cs(sw, ['marginTop', 'transitionProperty', 'transitionDuration'])}`,
      knob: `${rel(knob)} ${cs(knob, ['boxShadow', 'top', 'transitionProperty', 'transitionDuration'])}`,
      text: `${rel(toggle.lastElementChild)}`,
    };
    const vis = (e) => e.offsetParent !== null && e.getBoundingClientRect().top >= o.top - 1;
    out.labels = [...card.querySelectorAll('label')].filter((l) => vis(l) && l !== toggle && !l.querySelector('[role=switch]')).map((l) => `${l.innerText.trim().replace(/\s+/g, ' ').slice(0, 30)} @${rel(l)} ${cs(l, ['fontSize', 'fontWeight', 'color', 'marginBottom'])}`);
    out.inputs = [...card.querySelectorAll('input')].filter(vis).map((i) => `${i.type} ${i.placeholder.slice(0, 14)} @${rel(i)} ${cs(i, ['paddingTop', 'paddingRight', 'paddingLeft', 'fontSize', 'borderTopColor', 'borderRadius', 'maxWidth'])}`);
    out.hints = [...card.querySelectorAll('div, p')].filter((e) => vis(e) && e.children.length === 0 && /avto:|kataloq qiyməti yoxdur/.test(e.innerText)).map((e) => `${e.innerText.slice(0, 20)} @${rel(e)} ${cs(e, ['fontSize', 'color', 'marginTop', 'lineHeight'])}`);
    out.seg = [...card.querySelectorAll('button')].filter((b) => vis(b) && /^(Nağd|Nisyə)/.test(b.innerText.trim())).map((b) => `${b.innerText.trim()} @${rel(b)} ${cs(b, ['lineHeight', 'cursor'])}`);
    if (out.seg.length) { const g = [...card.querySelectorAll('button')].find((b) => /^Nağd/.test(b.innerText.trim())).parentElement; out.segGroup = `${rel(g)} ${cs(g, ['borderTopColor', 'borderRadius', 'marginBottom', 'display'])}`; }
    const next = isApp ? null : null;
    return out;
  }, isApp);

try {
  if (side === 'proto') {
    const p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await wait(p, 700);
    await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
    await wait(p);
    const card = p.locator('div.agri-modal-card').last();
    await card.locator('select').first().selectOption('alis');
    await wait(p);
    const say = card.locator('input[placeholder="ədəd"]');
    await say.fill('2');
    await say.dispatchEvent('change');
    await wait(p);
    show(`P ${width} alis Nağd`, await geo(p, false));
    await card.getByRole('button', { name: /^Nisyə/ }).click();
    await wait(p);
    show(`P ${width} alis Nisyə`, await geo(p, false));
    await card.getByRole('button', { name: /SƏRMAYƏ/ }).click();
    await wait(p);
    show(`P ${width} alis off`, await geo(p, false));
  } else {
    const p = await openApp(browser, '/materials', width);
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 700);
    await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
    const d = p.getByRole('dialog', { name: 'Tara qəbzi' });
    await d.getByTestId('tara-balance').waitFor();
    await d.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
    await wait(p);
    const say = d.getByLabel('Say', { exact: false }).first();
    await say.fill('2');
    await say.blur();
    await wait(p, 700);
    show(`A ${width} alis Nağd`, await geo(p, true));
    await d.getByRole('button', { name: 'Nisyə (veriləcək)' }).click();
    await wait(p);
    show(`A ${width} alis Nisyə`, await geo(p, true));
    await d.getByRole('switch', { name: /SƏRMAYƏ/ }).click();
    await wait(p);
    show(`A ${width} alis off`, await geo(p, true));
  }
} finally {
  await browser.close();
}
