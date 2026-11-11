// S3 B11d2 «Tara qəbzi» money toggles on the app (MSW mock): counterpart of scripts/parity/s3-b11/money-proto.mjs, same
// steps and probes. Usage: node scripts/parity/s3-b11/money-app.mjs [width] [write]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const flat = (s) => s.replace(/\s+/g, ' ').trim();

const state = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].find((d) => d.getAttribute('aria-labelledby') && d.innerText.includes('Qəbzi yaz'));
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    const save = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qəbzi yaz');
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      labels: [...c.querySelectorAll('label')].filter(vis).filter((l) => !l.querySelector('[role=switch]')).map((l) => l.innerText.trim().replace(/\s+/g, ' ')),
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type === 'text' || i.getAttribute('role') === 'combobox' ? 'text' : i.type}=${i.value}${i.placeholder ? ` ph «${i.placeholder}»` : ''}`),
      error: c.querySelector('[role=alert]')?.innerText.trim() ?? null,
      save: save ? `${getComputedStyle(save).backgroundColor} ${save.disabled ? 'disabled' : 'enabled'}` : null,
    };
  });
const texts = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].at(-1);
    return [...c.querySelectorAll('p, button, span')].filter((e) => e.offsetParent !== null && e.children.length === 0 && e.innerText.trim()).map((e) => e.innerText.trim().replace(/\s+/g, ' '));
  });
const toggleInfo = (p, re) =>
  p.evaluate((src) => {
    const re = new RegExp(src);
    const c = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const row = [...c.querySelectorAll('label')].find((x) => x.querySelector('[role=switch]') && re.test(x.innerText));
    if (!row) return null;
    const box = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${s.backgroundColor} bd ${s.borderTopColor} rad ${s.borderRadius} pad ${s.padding} ${s.fontSize}/${s.fontWeight} c ${s.color} lh ${s.lineHeight} gap ${s.gap} mb ${s.marginBottom} cur ${s.cursor}`; };
    const sw = row.querySelector('[role=switch]');
    const knob = sw.firstElementChild;
    return { checked: sw.getAttribute('aria-checked'), button: box(row), switch: box(sw), knob: `${box(knob)} left ${Math.round(knob.getBoundingClientRect().left - sw.getBoundingClientRect().left)}`, label: box(row.lastElementChild) };
  }, re.source);
const segInfo = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const btns = [...c.querySelectorAll('button')].filter((b) => /^(Nağd|Nisyə)/.test(b.innerText.trim()));
    const s0 = btns[0] && getComputedStyle(btns[0].parentElement);
    return [s0 ? `group bd ${s0.borderTopColor} rad ${s0.borderRadius} bg ${s0.backgroundColor} mb ${s0.marginBottom}` : null, ...btns.map((b) => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)} bg ${s.backgroundColor} c ${s.color} ${s.fontSize}/${s.fontWeight} pad ${s.padding}`; })];
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], li[role=status], [role=status]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
async function field(p, label, value) {
  const el = dialog(p).getByLabel(label, { exact: false }).first();
  await el.fill(value);
  await el.blur();
  await wait(p);
}
async function pick(p, label, item, root = dialog(p)) {
  const input = root.getByRole('combobox', { name: label });
  if (!(await input.count())) return `(no picker ${label})`;
  await input.click();
  await wait(p, 250);
  const scope = input.locator('xpath=..');
  const items = [...(await scope.getByRole('option').allInnerTexts()), ...(await scope.getByRole('button').allInnerTexts())].map(flat);
  const hit = scope.getByRole('option').filter({ hasText: new RegExp(`^${item}$`) });
  if (item && (await hit.count())) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p);
  return items;
}
const kind = (p, k) => dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption(k).then(() => wait(p));
const open = async (p) => { await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click(); await dialog(p).getByTestId('tara-balance').waitFor(); };
const cancel = async (p) => { await dialog(p).getByRole('button', { name: 'İmtina' }).click(); await wait(p); };
const saveBtn = async (p) => { await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click(); await wait(p, 900); };
const sw = (p, re) => dialog(p).getByRole('switch', { name: re });
const drawer = (p, name) =>
  p.evaluate((name) => {
    const d = [...document.querySelectorAll('[role=dialog]')].find((x) => x.innerText.startsWith(name) || x.querySelector('h2')?.innerText === name);
    if (!d) return null;
    const vis = (e) => e.offsetParent !== null;
    const fields = [...d.querySelectorAll('label')].filter(vis).map((l) => {
      const el = l.htmlFor ? document.getElementById(l.htmlFor) : l.parentElement.querySelector('input, select, textarea');
      const v = !el ? '' : el.tagName === 'SELECT' ? el.options[el.selectedIndex]?.text : el.value;
      return `${l.innerText.trim().replace(/\s+/g, ' ')} = ${v}`;
    });
    const pressed = [...d.querySelectorAll('button[aria-pressed=true]')].map((b) => b.innerText.trim());
    return { fields, pressed };
  }, name);
const toTara = async (p) => {
  await p.goto(p.url().replace(/\/finance.*$/, '/materials'));
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);
};

try {
  const p = await openApp(browser, '/materials', width);
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);

  // A. alış money block
  await open(p);
  await kind(p, 'alis');
  show('A1 alis qty empty', await state(p));
  show('A1 toggle', await toggleInfo(p, /SƏRMAYƏ/));
  show('A1 hint', (await texts(p)).filter((x) => /avto|kataloq/.test(x)));
  show('A1 seg', await segInfo(p));
  await field(p, 'Say', '2');
  show('A2 qty 2', await state(p));
  show('A2 hint', (await texts(p)).filter((x) => /avto|kataloq/.test(x)));
  show('A3 supplier list', await pick(p, /^Təchizatçı/, ''));
  show('A3 assigned list', await pick(p, /^Tapşırıq verən/, ''));
  show('A3 payer list', await pick(p, /^Ödəyən/, ''));
  await field(p, 'Cəm məbləğ (₼)', '0');
  show('A4 amount 0', await state(p));
  await field(p, 'Cəm məbləğ (₼)', '');
  show('A4 amount empty', await state(p));
  await field(p, 'Cəm məbləğ (₼)', '-5');
  show('A4 amount -5', await state(p));
  await field(p, 'Cəm məbləğ (₼)', '7.5');
  show('A4 amount 7.5', await state(p));
  await dialog(p).getByRole('button', { name: 'Nisyə (veriləcək)' }).click();
  await wait(p);
  show('A5 nisye', await state(p));
  show('A5 seg', await segInfo(p));
  await dialog(p).getByRole('button', { name: 'Nağd' }).click();
  await wait(p);
  await pick(p, /^Tapşırıq verən/, 'Elşən Quliyev');
  show('A6 assigned picked', await state(p));
  await sw(p, /SƏRMAYƏ/).click();
  await wait(p);
  show('A7 toggle off', await state(p));
  show('A7 toggle off info', await toggleInfo(p, /SƏRMAYƏ/));
  await sw(p, /SƏRMAYƏ/).click();
  await wait(p);
  show('A8 toggle on again', await state(p));
  if (write) {
    await field(p, 'Cəm məbləğ (₼)', '');
    await pick(p, /^Ödəyən/, 'Rauf Hüseynov');
    show('A10 before save', await state(p));
    await saveBtn(p);
    show('A10 saved toasts', await toasts(p));
    show('A10 card after', await state(p));
  } else await cancel(p);

  // B. satış maya toggle
  await open(p);
  await kind(p, 'satis');
  show('B1 satis no qty toggle', await toggleInfo(p, /MAYASINA/));
  await field(p, 'Say', '1');
  await pick(p, /^Hara\b/, 'Bakı Marketləri ASC');
  show('B2 satis toggle', await toggleInfo(p, /MAYASINA/));
  show('B2 state', await state(p));
  await sw(p, /MAYASINA/).click();
  await wait(p);
  show('B3 toggle off', await toggleInfo(p, /MAYASINA/));
  await sw(p, /MAYASINA/).click();
  await wait(p);
  if (write) {
    await saveBtn(p);
    show('B4 saved toasts', await toasts(p));
    show('B4 url', p.url());
    show('B4 drawer', await drawer(p, 'Yeni məsrəf'));
    await p.getByRole('dialog', { name: 'Yeni məsrəf' }).getByRole('button', { name: 'Ləğv et' }).click().catch(async () => p.keyboard.press('Escape'));
    await wait(p, 600);
    show('B4 after close', { toasts: await toasts(p), drawer: !!(await drawer(p, 'Yeni məsrəf')) });
    await toTara(p);
  } else await cancel(p);

  // C. qaldı income toggle
  await open(p);
  await kind(p, 'qaldi');
  show('C1 qaldi from list', await pick(p, /^Haradan/, 'Bakı Marketləri ASC'));
  await field(p, 'Say', '1');
  show('C2 toggle', await toggleInfo(p, /SATILIB/));
  show('C2 state', await state(p));
  if (write) {
    await saveBtn(p);
    show('C3 saved toasts', await toasts(p));
    show('C3 url', p.url());
    show('C3 drawer', await drawer(p, 'Yeni gəlir'));
    await p.keyboard.press('Escape');
    await wait(p, 700);
    show('C4 closed', { toasts: await toasts(p), drawer: !!(await drawer(p, 'Yeni gəlir')) });
    await toTara(p);
    await open(p);
    await kind(p, 'qaldi');
    await pick(p, /^Haradan/, 'Bakı Marketləri ASC');
    await field(p, 'Say', '1');
    await saveBtn(p);
    const d = p.getByRole('dialog', { name: 'Yeni gəlir' });
    await d.getByLabel(/^Tarix/).fill(new Date().toISOString().slice(0, 10));
    await d.getByRole('combobox', { name: /^Kateqoriya/ }).selectOption({ label: 'Xidmət / Digər gəlir' });
    show('C5 received list', await pick(p, /^Qəbul edən/, 'Elşən Quliyev', d));
    show('C5 drawer filled', await drawer(p, 'Yeni gəlir'));
    await wait(p, 600);
    await p.locator('button[form=finance-income]').click();
    await wait(p, 1200);
    show('C6 saved toasts', await toasts(p));
    show('C6 drawer after', !!(await drawer(p, 'Yeni gəlir')));
    await toTara(p);
  } else {
    await sw(p, /SATILIB/).click();
    await wait(p);
    show('C7 toggle off', await toggleInfo(p, /SATILIB/));
    await cancel(p);
  }

  // D. Q91: qayıt from a party into another farm
  await open(p);
  await kind(p, 'qayit');
  show('D1 qayit from list', await pick(p, /^Haradan/, 'Bakı Marketləri ASC'));
  show('D1 hara list', await pick(p, /^Hara\b/, 'Şamaxı Bağı'));
  show('D2 qayit Şamaxı', await state(p));
  await cancel(p);
} finally {
  await browser.close();
}
