// Gate S3 B11d1 (round 1) «Tara qəbzi» on the app (MSW mock): counterpart of gate-receipt-proto.mjs, same probes.
// Usage: node scripts/parity/s3-b11/gate-receipt-app.mjs [width] [write]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });

const state = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!c) return null;
    const vis = (e) => e.offsetParent !== null;
    const save = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qəbzi yaz');
    const sel = [...c.querySelectorAll('select')][1];
    return {
      h: Math.round(c.getBoundingClientRect().height),
      labels: [...c.querySelectorAll('label')].filter(vis).map((l) => l.innerText.trim().replace(/\s+/g, ' ')),
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type}=${i.value}`),
      types: sel ? [...sel.options].map((o) => o.text) : null,
      typeSel: sel ? `${sel.value} idx ${sel.selectedIndex}` : null,
      balance: c.querySelector('[data-testid=tara-balance]')?.innerText ?? null,
      value: c.querySelector('[data-testid=tara-value]')?.innerText ?? null,
      error: c.querySelector('[role=alert]')?.innerText.trim() ?? null,
      save: save ? `${getComputedStyle(save).backgroundColor} ${save.disabled ? 'disabled' : 'enabled'}` : null,
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const box = (p, label) => dialog(p).getByRole('combobox', { name: label });
async function field(p, label, value) {
  await dialog(p).getByLabel(label).fill(value);
  await wait(p);
}
async function pick(p, label, item) {
  const input = box(p, label);
  if (!(await input.count())) return `(no picker ${label})`;
  await input.click();
  await wait(p, 250);
  const list = input.locator('xpath=..').getByRole('option');
  const items = await list.allInnerTexts();
  const hit = list.filter({ hasText: new RegExp(`^${item}$`) });
  if (item && (await hit.count())) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p);
  return items;
}
const kind = (p, k) => dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption(k).then(() => wait(p));
const open = async (p) => { await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click(); await dialog(p).getByTestId('tara-balance').waitFor(); await wait(p, 300); };
const cancel = async (p) => { await dialog(p).getByRole('button', { name: 'İmtina' }).click(); await wait(p); };
const css = (e) => { if (!e) return null; const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} c ${s.color} bg ${s.backgroundColor} bd ${s.borderTopWidth} ${s.borderTopColor} pad ${s.padding} rad ${s.borderRadius} cur ${s.cursor} filter ${s.filter}`; };

try {
  const p = await openApp(browser, '/materials', width);
  const posts = [];
  p.on('request', (r) => { if (r.method() === 'POST' && /tara\/receipts$/.test(r.url())) posts.push(r.url()); });
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);
  await open(p);

  show('M overlay', await p.evaluate(() => { const c = [...document.querySelectorAll('[role=dialog]')].at(-1); const o = [...document.querySelectorAll('[data-state=open]')].find((e) => e !== c && getComputedStyle(e).position === 'fixed' && !e.contains(c)); const s = o ? getComputedStyle(o) : null; const cs = getComputedStyle(c); const r = c.getBoundingClientRect(); return { overlay: s ? `${s.backgroundColor} z ${s.zIndex}` : null, card: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} rad ${cs.borderRadius} maxH ${cs.maxHeight} pad ${cs.padding} shadow ${cs.boxShadow}` }; }));
  show('M head', await p.evaluate(() => { const c = [...document.querySelectorAll('[role=dialog]')].at(-1); const s = (e) => { if (!e) return null; const x = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${x.fontSize}/${x.fontWeight} c ${x.color} bg ${x.backgroundColor} rad ${x.borderRadius}`; }; const svg = c.querySelector('svg.lucide-receipt'); const h2 = c.querySelector('h2'); const sub = c.querySelector('h2 + p, h2 ~ p, p'); return { icon: s(svg?.parentElement), svg: s(svg), title: s(h2), sub: s([...c.querySelectorAll('span, p')].find((e) => e.innerText === 'hərəkət yalnız qəbzlə — balansı sistem törədir')), headBorder: getComputedStyle(c.firstElementChild).borderBottom }; }));
  show('M labels', await p.evaluate(() => { const c = [...document.querySelectorAll('[role=dialog]')].at(-1); return [...c.querySelectorAll('label')].filter((l) => l.offsetParent).map((l) => { const s = getComputedStyle(l); const star = [...l.querySelectorAll('span')].find((x) => x.innerText.trim() === '*'); const r = l.getBoundingClientRect(); return `${l.innerText.trim()} @${Math.round(r.x)},${Math.round(r.y)} ${s.fontSize}/${s.fontWeight} ${s.color} mb ${s.marginBottom}${star ? ` star ${getComputedStyle(star).color}` : ''}`; }); }));
  show('M controls', await p.evaluate(() => { const c = [...document.querySelectorAll('[role=dialog]')].at(-1); return [...c.querySelectorAll('input, select')].filter((e) => e.offsetParent).map((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${e.tagName}/${e.type} @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize} c ${s.color} pad ${s.padding} bd ${s.borderTopColor} rad ${s.borderRadius} ph «${e.placeholder ?? ''}»`; }); }));
  const btnCss = (name) => dialog(p).getByRole('button', { name }).evaluate(css);
  show('M İmtina', await btnCss(/^İmtina$/));
  show('M save off', await btnCss('Qəbzi yaz'));
  await dialog(p).getByRole('button', { name: /^İmtina$/ }).hover();
  await wait(p, 250);
  show('M İmtina hover', await btnCss(/^İmtina$/));
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).hover({ force: true });
  await wait(p, 250);
  show('M save off hover', await btnCss('Qəbzi yaz'));
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click({ force: true });
  await wait(p);
  show('E disabled click', { open: !!(await state(p)), toasts: await toasts(p), posts: posts.length });

  for (const v of ['', '0', '-3', '0.0001', '1e2', '2.5']) {
    await field(p, /^Say/, v);
    const s = await state(p);
    show(`E1 Say «${v}»`, { balance: s.balance, error: s.error, value: s.value, input: s.inputs[0] });
  }
  await field(p, /^Say/, '1');
  await pick(p, /^Hara\b/, 'Bakı Marketləri ASC');
  show('E1 ok', await state(p));
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).hover();
  await wait(p, 250);
  show('M save on hover', await btnCss('Qəbzi yaz'));
  await p.mouse.move(2, 2);
  await wait(p, 250);
  show('M save on', await btnCss('Qəbzi yaz'));

  const hara = box(p, /^Hara\b/);
  await hara.click();
  await wait(p, 250);
  show('E5 focus list', await p.evaluate(() => { const lb = document.querySelector('[role=listbox]'); if (!lb) return null; const b = lb.parentElement; const s = getComputedStyle(b); const r = b.getBoundingClientRect(); const it = [...lb.querySelectorAll('[role=option]')]; const cur = it.find((d) => d.getAttribute('aria-selected') === 'true'); const other = it.find((d) => d !== cur); const st = (d) => d ? `${d.innerText} ${getComputedStyle(d).backgroundColor} ${getComputedStyle(d).color} ${getComputedStyle(d).fontWeight} pad ${getComputedStyle(d).padding} ${getComputedStyle(d).fontSize} bdT ${getComputedStyle(d).borderTopColor}` : null; return { box: `${Math.round(r.width)}x${Math.round(r.height)} top ${Math.round(r.y)} bd ${s.borderTopColor} rad ${s.borderRadius} shadow ${s.boxShadow} maxH ${s.maxHeight}`, n: it.length, items: it.map((d) => d.innerText), cur: st(cur), other: st(other), inputValue: document.activeElement.value }; }));
  await hara.fill('xyz');
  await wait(p, 250);
  show('E5 no match', await p.evaluate(() => { const lb = document.querySelector('[role=listbox]'); const e = lb?.nextElementSibling; if (!e) return lb?.parentElement.innerText ?? null; const s = getComputedStyle(e); return `${e.innerText.trim()} | ${s.fontSize} ${s.color} pad ${s.padding}`; }));
  await hara.fill('baki');
  await wait(p, 250);
  show('E5 fold «baki»', await p.evaluate(() => [...document.querySelectorAll('[role=option]')].map((o) => o.innerText)));
  await p.keyboard.press('Escape');
  await wait(p, 250);
  show('E5 after Escape in list', { modal: !!(await state(p)), listOpen: await p.evaluate(() => !!document.querySelector('[role=listbox]')), haraValue: await hara.inputValue() });
  await dialog(p).locator('label').first().click();
  await wait(p, 250);
  show('E5 after click elsewhere in card', { listOpen: await p.evaluate(() => !!document.querySelector('[role=listbox]')), state: await state(p) });
  const clear = hara.locator('xpath=..').getByRole('button', { name: 'Təmizlə' });
  show('E5 clear button', await clear.evaluate(css).catch(() => null));
  await clear.click().catch(() => show('E5 clear click failed', null));
  await wait(p);
  show('E5 after clear', await state(p));
  await box(p, /^Haradan/).focus();
  await wait(p, 200);
  await p.keyboard.press('Tab');
  await wait(p, 250);
  show('E12 Haradan focus+Tab', { state: await state(p), openLists: await p.evaluate(() => document.querySelectorAll('[role=listbox]').length) });

  await pick(p, /^Haradan/, 'Şamaxı Bağı');
  show('E8 gonder from Şamaxı', await state(p));
  await pick(p, /^Haradan/, 'Quba Bağı');

  await field(p, /^Depozit/, '5');
  await kind(p, 'qayit');
  const holders = await pick(p, /^Haradan/, '');
  show('E4 qayit holders', holders);
  for (const party of holders) {
    await pick(p, /^Haradan/, party);
    show(`E4 qayit from ${party} (deposit 5 typed on gonder)`, await state(p));
  }
  const withDeposit = dialog(p).getByLabel(/^Depozit/);
  if (await withDeposit.count()) {
    for (const v of ['-5', '0', '90.004', '90.01']) { await field(p, /^Depozit/, v); show(`E4 deposit ${v}`, await state(p)); }
    await field(p, /^Depozit/, '');
  }

  await kind(p, 'itki');
  await pick(p, /^Haradan/, 'Quba Bağı');
  for (const v of ['ab', '  ab  ', 'abc']) { await field(p, /^İtki səbəbi/, v); show(`E3 note «${v}»`, (await state(p)).error); }
  show('E3 itki label', await p.evaluate(() => { const c = [...document.querySelectorAll('[role=dialog]')].at(-1); const l = [...c.querySelectorAll('label')].find((x) => /İtki/.test(x.innerText)); return l ? l.outerHTML : null; }));

  await kind(p, 'kocur');
  await pick(p, /^Hara\b/, 'Quba Bağı');
  show('E6 kocur Quba → Quba', await state(p));
  await kind(p, 'alis');
  show('E7 alis default', await state(p));
  await box(p, /^Hara\b/).locator('xpath=..').getByRole('button', { name: 'Təmizlə' }).click();
  await wait(p);
  show('E7 alis Hara cleared', await state(p));
  await pick(p, /^Hara\b/, 'Şamaxı Bağı');
  show('E7 alis Hara Şamaxı', await state(p));
  await p.keyboard.press('Escape');
  await wait(p);
  await p.mouse.click(4, 450);
  await wait(p);
  show('E Escape + outside', !!(await state(p)));
  await cancel(p);

  if (write) {
    await open(p);
    await field(p, /^Say/, '1');
    await pick(p, /^Hara\b/, 'Bakı Marketləri ASC');
    await field(p, /^Depozit/, '-5');
    const n = posts.length;
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).dblclick();
    await wait(p, 900);
    show('W dblclick', { posts: posts.length - n, toasts: await toasts(p), open: !!(await state(p)) });
    const top = () => p.evaluate(() => { const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Qəbz jurnalı'); return s ? [...s.querySelectorAll('tbody tr')].slice(0, 1).map((tr) => [...tr.cells].map((c) => c.innerText).join(' | ')) : null; });
    show('W top row', await top());
    // a failed save (422 from the backend: the type no longer active is not reachable here; a lock is) keeps the form
  }

  // «Bütün bağlar»: header button, a save, the location detail «Qaytar»
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await wait(p, 900);
  show('B header buttons', await p.evaluate(() => [...document.querySelectorAll('main button, header button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter((t) => t && t.length < 30).slice(0, 12)));
  await open(p);
  show('B open', await state(p));
  if (write) {
    await field(p, /^Say/, '1');
    await pick(p, /^Hara\b/, 'Bakı Marketləri ASC');
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 900);
    show('B save in Bütün bağlar', { toasts: await toasts(p), open: !!(await state(p)) });
  } else await cancel(p);
  const balance = p.locator('section', { has: p.getByRole('heading', { name: /Balans/ }) });
  await balance.getByRole('button', { name: /^Bakı Marketləri ASC/ }).first().click();
  await wait(p);
  show('B location detail Qaytar', await p.getByRole('dialog').getByRole('button', { name: 'Qaytar' }).count());
} finally {
  await browser.close();
}
