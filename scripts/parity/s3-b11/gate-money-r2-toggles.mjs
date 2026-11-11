// Gate S3 B11d2 round 2 (G-8): geometry of the satış maya and the qaldı income toggle rows on both sides, relative to
// the row: switch, knob (on and off), text, and the «Qeyd» label / input under it.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-money-r2-toggles.mjs [proto|app] [width]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const isApp = side === 'app';

const geo = (p, re) =>
  p.evaluate(([isApp, src]) => {
    const re = new RegExp(src);
    const card = isApp
      ? [...document.querySelectorAll('[role=dialog]')].find((d) => d.innerText.includes('Qəbzi yaz'))
      : [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const toggle = isApp
      ? [...card.querySelectorAll('label')].find((l) => l.querySelector('[role=switch]') && re.test(l.innerText))
      : [...card.querySelectorAll('button')].find((b) => re.test(b.innerText));
    if (!toggle) return null;
    const o = toggle.getBoundingClientRect();
    const rel = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x - o.x)},${Math.round(r.y - o.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
    const sw = isApp ? toggle.querySelector('[role=switch]') : toggle.firstElementChild;
    const knob = sw.firstElementChild;
    const s = getComputedStyle(toggle);
    const after = [...card.querySelectorAll('label, input')].filter((e) => e.offsetParent !== null && e.getBoundingClientRect().top > o.bottom - 1 && !e.querySelector('[role=switch]'));
    return {
      row: `${Math.round(o.width)}x${Math.round(o.height)} bg ${s.backgroundColor} bd ${s.borderTopColor} rad ${s.borderRadius} pad ${s.padding} gap ${s.gap} mb ${s.marginBottom}`,
      switch: `${rel(sw)} bg ${getComputedStyle(sw).backgroundColor}`,
      knob: rel(knob),
      text: `${rel(toggle.lastElementChild)} ${getComputedStyle(toggle.lastElementChild).fontSize} ${getComputedStyle(toggle.lastElementChild).color}`,
      after: after.slice(0, 2).map((e) => `${e.tagName} ${(e.innerText || e.placeholder || '').trim().slice(0, 12)} @${rel(e)}`),
    };
  }, [isApp, re.source]);

async function protoPick(p, label, item) {
  await p.evaluate((label) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    document.querySelectorAll('[data-pwbox]').forEach((e) => e.removeAttribute('data-pwbox'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const l = [...c.querySelectorAll('label')].find((x) => { const t = x.innerText.trim().replace(/\s+/g, ' '); return t === label || t.startsWith(label + ' '); });
    let el = l.nextElementSibling;
    if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) el = l.parentElement.querySelector('input, select');
    el.setAttribute('data-pw', '1');
    l.parentElement.setAttribute('data-pwbox', '1');
  }, label);
  await p.locator('[data-pw="1"]').click();
  await wait(p, 250);
  await p.locator('[data-pwbox="1"] [data-selbox] > div div').filter({ hasText: new RegExp(`^${item}$`) }).first().click();
  await wait(p, 300);
}

try {
  if (!isApp) {
    const p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await wait(p, 700);
    const card = p.locator('div.agri-modal-card').last();
    const say = async (v) => { const i = card.locator('input[placeholder="ədəd"]'); await i.fill(v); await i.dispatchEvent('change'); await wait(p); };
    await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
    await wait(p);
    await card.locator('select').first().selectOption('satis');
    await wait(p);
    await say('1');
    await protoPick(p, 'Hara', 'Fermer dostu');
    show(`P ${width} satis on`, await geo(p, /MAYASINA/));
    await card.getByRole('button', { name: /MAYASINA/ }).click();
    await wait(p);
    show(`P ${width} satis off`, await geo(p, /MAYASINA/));
    await card.getByRole('button', { name: /^İmtina$/ }).click();
    await wait(p);
    await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
    await wait(p);
    await card.locator('select').first().selectOption('qaldi');
    await wait(p);
    await protoPick(p, 'Haradan', 'Fermer dostu');
    await say('1');
    show(`P ${width} qaldi on`, await geo(p, /SATILIB/));
    await card.getByRole('button', { name: /SATILIB/ }).click();
    await wait(p);
    show(`P ${width} qaldi off`, await geo(p, /SATILIB/));
  } else {
    const p = await openApp(browser, '/materials', width);
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 700);
    const d = p.getByRole('dialog', { name: 'Tara qəbzi' });
    const open = async () => { await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click(); await d.getByTestId('tara-balance').waitFor(); };
    const say = async (v) => { const i = d.getByLabel('Say', { exact: false }).first(); await i.fill(v); await i.blur(); await wait(p, 700); };
    const pick = async (label, item) => {
      const input = d.getByRole('combobox', { name: label });
      await input.click();
      await wait(p, 250);
      await input.locator('xpath=..').getByRole('option').filter({ hasText: new RegExp(`^${item}$`) }).first().click();
      await wait(p, 700);
    };
    await open();
    await d.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('satis');
    await wait(p);
    await say('1');
    await pick(/^Hara\b/, 'Bakı Marketləri ASC');
    show(`A ${width} satis on`, await geo(p, /MAYASINA/));
    await d.getByRole('switch', { name: /MAYASINA/ }).click();
    await wait(p);
    show(`A ${width} satis off`, await geo(p, /MAYASINA/));
    await d.getByRole('button', { name: 'İmtina' }).click();
    await wait(p);
    await open();
    await d.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('qaldi');
    await wait(p);
    await pick(/^Haradan/, 'Bakı Marketləri ASC');
    await say('1');
    show(`A ${width} qaldi on`, await geo(p, /SATILIB/));
    await d.getByRole('switch', { name: /SATILIB/ }).click();
    await wait(p);
    show(`A ${width} qaldi off`, await geo(p, /SATILIB/));
  }
} finally {
  await browser.close();
}
