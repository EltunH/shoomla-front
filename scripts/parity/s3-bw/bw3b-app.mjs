// Group BW slice BW3b (docs/inventory/drafts/bw3-tara.md T-19 .. T-23; owner Q460 a, Q467 defaults, BR-50): the tara
// deposit booked into the kassa, measured on http://localhost:5173 (dev server: npx vite). Per width, one page for the
// Sahib (the MSW database lives in the page): «Tara qəbzi» gonder with a deposit (hint, «Qəbul edən» list, geometry of
// the person field vs the deposit field, double click), the Kassa journal row and the kassa balance after it; qayıt with
// a deposit paid back («Ödəyən»), the row after it; T-21 over-return; T-22 the kassa drained to 5 ₼ through «Kassa
// əməliyyatı › Məxaric» and 10 ₼ paid back (R-01 under the field); then menecer@ (no deposit field) and muhasib@ (no
// receipt form).
// Usage: node scripts/parity/s3-bw/bw3b-app.mjs [width] > scripts/parity/s3-bw/out/bw3b-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const PARTY = 'Bakı Marketləri ASC';
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const overflow = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const scrollers = d
      ? [d, ...d.querySelectorAll('*')].filter(
          (e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible',
        )
      : [];
    return {
      page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      dialogScrollX: scrollers.map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`),
    };
  });
/** Client-side navigation (a reload would reseed the mock database; the phone has no side menu). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1300);
};
const form = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const openForm = async (p, kind) => {
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
  await wait(p, 900);
  await form(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
  await wait(p, 700);
  return form(p);
};
const pickIn = async (p, f, label, option) => {
  await f.getByRole('combobox', { name: label }).click();
  await wait(p, 300);
  await p.getByRole('option', { name: option, exact: true }).first().click();
  await wait(p, 700);
};
const optionsOf = async (p, f, label) => {
  const box = f.getByRole('combobox', { name: label });
  await box.click();
  await wait(p, 400);
  const list = await box.locator('..').getByRole('option').allInnerTexts();
  await p.keyboard.press('Escape');
  await wait(p, 200);
  return list;
};
/** The deposit block: labels, hint, alert, and the boxes of the deposit input and the person field. */
const depositBlock = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const box = (el) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)} ${s.fontSize}`;
    };
    const dep = [...d.querySelectorAll('input[type=number]')].find((i) =>
      (document.querySelector(`label[for="${i.id}"]`)?.innerText ?? '').startsWith('Depozit'),
    );
    const person = [...d.querySelectorAll('[role=combobox]')].find((i) =>
      /^(Qəbul edən|Ödəyən)/.test(document.querySelector(`label[for="${i.id}"]`)?.innerText ?? ''),
    );
    const label = (el) => (el ? document.querySelector(`label[for="${el.id}"]`)?.innerText.replace(/\s+/g, ' ') : null);
    const hint = dep ? document.getElementById((dep.getAttribute('aria-describedby') ?? '').split(' ').at(-1)) : null;
    return {
      depositLabel: label(dep),
      depositInput: box(dep),
      depositWrap: box(dep?.closest('.mb-3')),
      ariaInvalid: dep?.getAttribute('aria-invalid') ?? null,
      hint: hint?.innerText ?? null,
      hintBox: box(hint),
      personLabel: label(person),
      personInput: box(person),
      personWrap: box(person?.closest('.mb-3')),
      alerts: [...d.querySelectorAll('[role=alert]')].map((a) => a.innerText.replace(/\s+/g, ' ')),
      save: d.querySelector('button[aria-busy], footer button:last-child')?.disabled ?? null,
    };
  });
const saveDisabled = (p) => form(p).getByRole('button', { name: 'Qəbzi yaz' }).isDisabled();
/** The Kassa tab: the cashbook rows matching «Tara depoziti» and the kassa balance from the «Kassa əməliyyatı» drawer. */
const kassa = async (p, tag) => {
  await go(p, '/finance?tab=cash');
  const search = p.getByRole('textbox', { name: 'Kassa hərəkətlərində axtar' });
  await search.fill('Tara depoziti');
  await wait(p, 1200);
  const rows = await search.evaluate((input) => {
    let card = input;
    while (card && !card.querySelector('table')) card = card.parentElement;
    return card ? [...card.querySelectorAll('tbody tr')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()) : [];
  });
  show(`${tag} kassa rows «Tara depoziti»`, rows);
  await search.fill('');
  await p.getByRole('button', { name: 'Kassa əməliyyatı' }).first().click();
  await wait(p, 900);
  const drawer = p.getByRole('dialog', { name: 'Kassa əməliyyatı' });
  const text = await drawer.innerText();
  const line = text.split('\n').find((x) => /kassası · qalıq/.test(x)) ?? '';
  show(`${tag} kassa balance`, line.trim());
  return { drawer, line };
};
const qepikOf = (line) => {
  const m = /qalıq ([\d\s .,]+)/.exec(line);
  if (!m) return null;
  const [whole, frac = '0'] = m[1].replace(/[\s ]/g, '').split(',');
  return Number(whole.replace(/\./g, '')) * 100 + Number(frac.padEnd(2, '0'));
};

try {
  const p = await openApp(browser, '/materials', width);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const posts = [];
  p.on('request', (r) => {
    if (r.method() === 'POST' && /\/v1\/tara\/receipts$/.test(new URL(r.url()).pathname)) posts.push(r.postData());
  });
  await wait(p, 900);
  await step('kassa before', async () => {
    const { drawer } = await kassa(p, 'before');
    void drawer;
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });

  // ---- T-19: gonder with a deposit ----
  await step('T-19 gonder', async () => {
    await go(p, '/materials');
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 1200);
    const f = await openForm(p, 'gonder');
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pickIn(p, f, /^Hara\b/, PARTY);
    show('T-19 no deposit typed', await depositBlock(p));
    await f.getByRole('spinbutton', { name: /^Depozit/ }).fill('0');
    await wait(p, 700);
    show('T-19 deposit 0: person field', (await depositBlock(p)).personLabel);
    await f.getByRole('spinbutton', { name: /^Depozit/ }).fill('20');
    await wait(p, 900);
    show('T-19 deposit 20, no person', await depositBlock(p));
    show('T-19 save disabled without person', await saveDisabled(p));
    show('T-19 «Qəbul edən» options', await optionsOf(p, f, /^Qəbul edən/));
    await pickIn(p, f, /^Qəbul edən/, 'Elşən Quliyev');
    show('T-19 with person', await depositBlock(p));
    show('T-19 overflow', await overflow(p));
    posts.length = 0;
    await f.getByRole('button', { name: 'Qəbzi yaz' }).dblclick();
    await wait(p, 1500);
    show('T-19 POST count (double click)', posts.length);
    show('T-19 POST body keys', posts.map((b) => JSON.parse(b ?? '{}')).map((b) => ({ depositQepik: b.depositQepik, depositPersonId: b.depositPersonId })));
    show('T-19 toasts', await toasts(p));
    show('T-19 dialogs after', await p.locator('[role=dialog]').count());
  });
  await step('T-19 kassa after ship', async () => {
    const { drawer } = await kassa(p, 'T-19 after ship');
    void drawer;
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });

  // ---- T-20, T-21: qayıt with a deposit paid back ----
  await step('T-20 qayıt', async () => {
    await go(p, '/materials');
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 1200);
    const f = await openForm(p, 'qayit');
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pickIn(p, f, /^Haradan/, PARTY);
    await wait(p, 600);
    await f.getByRole('spinbutton', { name: /^Depozit/ }).fill('500');
    await wait(p, 1200);
    show('T-21 over-return 500', await depositBlock(p));
    await f.getByRole('spinbutton', { name: /^Depozit/ }).fill('10');
    await wait(p, 1200);
    show('T-20 deposit 10, no person', await depositBlock(p));
    show('T-20 «Ödəyən» options', await optionsOf(p, f, /^Ödəyən/));
    await pickIn(p, f, /^Ödəyən/, 'Rauf Hüseynov');
    show('T-20 with person', await depositBlock(p));
    show('T-20 overflow', await overflow(p));
    await f.getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 1500);
    show('T-20 toasts', await toasts(p));
  });
  await step('T-20 open deposit', async () => {
    const f = await openForm(p, 'qayit');
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pickIn(p, f, /^Haradan/, PARTY);
    await wait(p, 800);
    show('T-20 open deposit label after', (await depositBlock(p)).depositLabel);
    await f.getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 400);
  });
  let balance = null;
  await step('T-20 kassa after return', async () => {
    const { drawer, line } = await kassa(p, 'T-20 after return');
    balance = qepikOf(line);
    show('T-20 kassa qepik (parsed)', balance);
    // ---- T-22 set-up: «Məxaric (digər)» leaves 5 ₼ in the kassa ----
    await drawer.getByRole('combobox', { name: 'Əməliyyat növü' }).selectOption('CASH_OUT');
    await wait(p, 500);
    await drawer.getByRole('textbox', { name: /^Məbləğ/ }).or(drawer.getByRole('spinbutton', { name: /^Məbləğ/ })).first().fill(String((balance - 500) / 100));
    await drawer.getByRole('textbox', { name: /^Qeyd/ }).fill('BW3b live run: kassa 5 ₼');
    for (const label of [/^Tapşırıq verən/, /^Ödəyən/]) {
      await drawer.getByRole('combobox', { name: label }).click();
      await wait(p, 300);
      await p.getByRole('option', { name: 'Elşən Quliyev', exact: true }).first().click();
      await wait(p, 300);
    }
    await drawer.getByRole('button', { name: 'Əməliyyatı qeyd et' }).click();
    await wait(p, 1500);
    show('T-22 set-up toasts', await toasts(p));
  });
  await step('T-22 kassa 5 ₼', async () => {
    const { drawer } = await kassa(p, 'T-22 set-up');
    void drawer;
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });
  await step('T-22 R-01', async () => {
    await go(p, '/materials');
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 1200);
    const f = await openForm(p, 'qayit');
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pickIn(p, f, /^Haradan/, PARTY);
    await wait(p, 600);
    await f.getByRole('spinbutton', { name: /^Depozit/ }).fill('10');
    await wait(p, 900);
    await pickIn(p, f, /^Ödəyən/, 'Elşən Quliyev');
    await f.getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 1500);
    show('T-22 after save (R-01)', await depositBlock(p));
    show('T-22 save disabled', await saveDisabled(p));
    show('T-22 toasts', await toasts(p));
    show('T-22 overflow', await overflow(p));
    await f.getByRole('spinbutton', { name: /^Depozit/ }).fill('5');
    await wait(p, 1200);
    show('T-22 deposit 5: alerts, save disabled', [(await depositBlock(p)).alerts, await saveDisabled(p)]);
    await f.getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 400);
  });
  await step('T-22 kassa unchanged', async () => {
    const { drawer } = await kassa(p, 'T-22 after refusal');
    void drawer;
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });
  show('console errors (sahib)', errors);
  await p.context().close();

  // ---- T-23: menecer@ ----
  await step('T-23 menecer', async () => {
    const q = await openApp(browser, '/materials', width, 900, 'menecer@shoomla.az');
    await q.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(q, 1200);
    let f = await openForm(q, 'gonder');
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pickIn(q, f, /^Hara\b/, PARTY);
    show('T-23 menecer gonder deposit block', await depositBlock(q));
    show('T-23 menecer overflow', await overflow(q));
    await f.getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(q, 1400);
    show('T-23 menecer toasts', await toasts(q));
    f = await openForm(q, 'qayit');
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await pickIn(q, f, /^Haradan/, PARTY);
    await wait(q, 800);
    show('T-23 menecer qayıt deposit block', await depositBlock(q));
    await q.context().close();
  });
  await step('muhasib', async () => {
    const q = await openApp(browser, '/materials', width, 900, 'muhasib@shoomla.az');
    await q.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(q, 1200);
    show('muhasib «Yeni tara qəbzi» buttons', await q.getByRole('button', { name: 'Yeni tara qəbzi' }).count());
    await q.context().close();
  });
} finally {
  await browser.close();
}
