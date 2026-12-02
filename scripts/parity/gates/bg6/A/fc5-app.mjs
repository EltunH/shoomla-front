// Gate BG6 checker A: app FC5 nits (docs/inventory/drafts/finance-nits-fc5.md N-1 .. N-11, B-1 .. B-16) as Sahib.
// Usage: node scripts/parity/gates/bg6/A/fc5-app.mjs <part> > <scratch>/A-fc5-app-<part>.txt
//   wide: 1280 margin (before / after a loss sale), salary texts, movement void line, Ziyan header + note, status lists,
//         empty search texts, Baxış Ziyan header; Maya line detail at 1280, 960, 959
//   phone: 390 margin card, salary early box, Maya line detail, Ziyan header, movement line, overflow
import { box, dialog, flush, go, open, overflow, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const part = process.argv[2] ?? 'wide';
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const lines = async (p) => (await dialog(p).innerText()).replace(/ | /g, ' ').split('\n').map((x) => x.trim()).filter(Boolean);
const margin = (p) =>
  p.evaluate(() => {
    const label = [...document.querySelectorAll('div')].find((d) => d.children.length === 0 && d.textContent === 'Xalis marja');
    const card = label?.parentElement;
    if (!card) return null;
    const s = (el) => getComputedStyle(el);
    const r = card.getBoundingClientRect();
    return {
      text: card.innerText.replace(/ | /g, ' ').replace(/\n/g, ' | '),
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      card: `${s(card).backgroundColor} border ${s(card).borderTopColor} r ${s(card).borderTopLeftRadius} pad ${s(card).padding} ms ${s(card).marginInlineStart}`,
      label: `${s(label).fontSize}/${s(label).fontWeight} ${s(label).color}`,
      figure: `${s(label.nextElementSibling).fontSize}/${s(label.nextElementSibling).fontWeight} ${s(label.nextElementSibling).color} mt ${s(label.nextElementSibling).marginTop}`,
    };
  });
const pick = async (p, d, label, query, option) => {
  await d.getByRole('combobox', { name: label }).fill(query);
  await wait(p, 300);
  await p.getByRole('option', { name: option }).first().click();
  await wait(p, 300);
};
const mayaLine = async (p, tag) => {
  await go(p, '/finance?tab=cost-price');
  await p.getByTitle('Ətraflı bax — ümumi məbləğ, pay, bölgü qaydası').first().click();
  await wait(p, 900);
  show(`${tag} Maya line detail`, { title: (await lines(p))[0], box: await box(dialog(p)) });
  await p.keyboard.press('Escape');
  await wait(p, 400);
};
const salary = async (p, tag) => {
  await go(p, '/finance?tab=opex');
  await p.getByRole('button', { name: 'Maaş hesabla' }).first().click();
  await wait(p, 1200);
  const d = dialog(p);
  show(`${tag} salary title`, (await lines(p))[0]);
  await d.getByRole('button', { name: /necə işləyir/ }).click();
  await wait(p, 400);
  show(`${tag} B-5 info`, (await lines(p)).find((x) => x.startsWith('Maaş işçinin')) ?? null);
  const boxes = await d.locator('input[type=checkbox]').evaluateAll((c) => c.map((x) => x.checked));
  show(`${tag} ticked rows`, boxes);
  show(`${tag} B-6 early (this month)`, (await lines(p)).find((x) => x.includes('hələ bitməyib')) ?? null);
  const month = d.getByLabel('Ay');
  await month.fill('2026-12');
  await wait(p, 1200);
  show(`${tag} B-8 early (2026-12)`, (await lines(p)).find((x) => x.includes('hələ bitməyib')) ?? null);
  await month.fill('2026-10');
  await wait(p, 1200);
  show(`${tag} B-7 early (2026-10)`, (await lines(p)).find((x) => x.includes('hələ bitməyib')) ?? null);
  show(`${tag} salary dialog`, await box(d));
  await p.keyboard.press('Escape');
  await wait(p, 400);
};
const movement = async (p, tag) => {
  await go(p, '/finance?tab=cash');
  await p.locator('main tr', { hasText: 'ÖD-004' }).first().click();
  await wait(p, 900);
  show(`${tag} B-9 ÖD-004 status`, (await lines(p)).filter((x, i, all) => x === 'Status' || all[i - 1] === 'Status'));
  show(`${tag} ÖD-004 dialog`, await box(dialog(p)));
  await p.keyboard.press('Escape');
  await wait(p, 400);
};

const browser = await launch();
try {
  if (part === 'wide') {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=income' });
    await wait(p, 1200);
    await step('B-3 margin before', async () => show('B-3 margin before', await margin(p)));
    await step('B-1 loss sale', async () => {
      await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
      await wait(p, 900);
      const d = p.getByRole('dialog', { name: 'Yeni gəlir' });
      await pick(p, d, /^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
      await d.getByRole('textbox', { name: /^Miqdar/ }).fill('100000');
      await d.getByRole('textbox', { name: /^Qiymət/ }).fill('0,01');
      await pick(p, d, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
      await pick(p, d, /^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
      await wait(p, 900);
      const phi = d.getByRole('textbox', { name: /PHI|səbəb/i });
      if (await phi.count()) await phi.first().fill('Yalnız şirəyə gedir');
      await d.getByRole('button', { name: 'Gəliri qeyd et' }).click();
      await wait(p, 2000);
      if (await p.locator('[role=dialog]').count()) {
        show('sale dialog left', (await lines(p)).slice(-12));
        await p.keyboard.press('Escape');
      }
      show('B-1 margin after a loss sale', await margin(p));
    });
    await step('salary', () => salary(p, '1280'));
    await step('movement', () => movement(p, '1280'));
    await step('Ziyan', async () => {
      await go(p, '/finance?tab=write-offs');
      show('B-14 header buttons', await p.evaluate(() => [...document.querySelectorAll('header button, main button')].map((b) => b.innerText.trim()).filter(Boolean).slice(0, 6)));
      show('B-14 empty text', (await p.locator('main').innerText()).match(/Hələ ziyan qeydi yoxdur[^\n]*/)?.[0] ?? null);
      await p.getByRole('button', { name: 'Yeni', exact: true }).first().click();
      await wait(p, 900);
      const category = dialog(p).getByRole('combobox', { name: 'Kateqoriya' });
      for (const value of ['PRODUCE', 'OTHER', 'MATERIAL', 'MACHINERY', 'INFRASTRUCTURE']) {
        await category.selectOption(value);
        await wait(p, 400);
        const note = await dialog(p).evaluate((d) => {
          const e = [...d.querySelectorAll('p,div')].find((x) => x.children.length === 0 && /yalnız jurnala düşür/.test(x.textContent));
          return e ? `${getComputedStyle(e).fontSize} ${getComputedStyle(e).color} «${e.textContent.trim()}»` : null;
        });
        show(`B-12/13 ${value} note`, note);
      }
      await p.keyboard.press('Escape');
      await wait(p, 400);
    });
    await step('status lists + empty', async () => {
      await go(p, '/finance?tab=opex');
      show('B-16 Məsrəf status', await p.locator('main select').evaluateAll((s) => s.map((x) => [...x.options].map((o) => o.text)).find((o) => o.some((t) => /ləğv/.test(t)))));
      await p.locator('main input[placeholder^="axtar"]').first().fill('zzzzqq');
      await wait(p, 900);
      show('B-16 Məsrəf empty', (await p.locator('main').innerText()).match(/[^\n]*uyğun[^\n]*/)?.[0] ?? null);
      await go(p, '/finance?tab=capex');
      show('B-16 Sərmayə status', await p.locator('main select').evaluateAll((s) => s.map((x) => [...x.options].map((o) => o.text)).find((o) => o.some((t) => /ləğv/.test(t)))));
      await p.locator('main input[placeholder^="axtar"]').first().fill('zzzzqq');
      await wait(p, 900);
      show('B-16 Sərmayə empty', (await p.locator('main').innerText()).match(/[^\n]*uyğun[^\n]*/)?.[0] ?? null);
    });
    await step('maya 1280', () => mayaLine(p, '1280'));
    flush('wide', log);
    await p.context().close();
    for (const w of [960, 959]) {
      const { page: q, log: l } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=cost-price', width: w });
      await wait(q, 900);
      await step(`maya ${w}`, () => mayaLine(q, String(w)));
      flush(String(w), l);
      await q.context().close();
    }
    const { page: v, log: lv } = await open(browser, { email: 'baxis@shoomla.az', path: '/finance?tab=write-offs' });
    await wait(v, 1200);
    show('B-15 Baxış header buttons', await v.evaluate(() => [...document.querySelectorAll('header button, main button')].map((b) => b.innerText.trim()).filter(Boolean).slice(0, 6)));
    show('B-15 Baxış «Yeni»', await v.getByRole('button', { name: 'Yeni', exact: true }).count());
    flush('baxis', lv);
    // FC1 D-16 / B-21 re-check with the dialog title: Sahib under «Bütün bağlar».
    const { page: a, log: la } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex' });
    await wait(a, 900);
    await step('B-21 all farms', async () => {
      await pickFarm(a, 'Bütün bağlar');
      await go(a, '/finance?tab=opex');
      await a.locator('main input[placeholder^="axtar"]').first().fill('MS-002');
      await wait(a, 900);
      await a.getByRole('button', { name: 'MS-002 — ətraflı bax' }).first().click();
      await wait(a, 1200);
      const t = await lines(a);
      show('B-21 «Bütün bağlar» MS-002', { title: t[0], hasDateTitle: t.includes('TARİXİ DÜZƏLT'), dateInputs: await dialog(a).locator('input[type=date]').count(), noEdit: t.some((x) => x.startsWith('Bu qeyd redaktə olunmur')) });
    });
    flush('allfarms', la);
  }
  if (part === 'fix') {
    // Re-run of the three «wide» steps that failed on the script (the category values, the empty-text wait, Maya).
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=cost-price' });
    await wait(p, 1200);
    await step('maya 1280', () => mayaLine(p, '1280'));
    await step('Ziyan', async () => {
      await go(p, '/finance?tab=write-offs');
      await p.getByRole('button', { name: 'Yeni', exact: true }).first().click();
      await wait(p, 900);
      const category = dialog(p).getByRole('combobox', { name: 'Kateqoriya' });
      const values = await category.evaluate((s) => [...s.options].map((o) => [o.value, o.text]));
      show('Ziyan categories', values);
      for (const [value] of values) {
        await category.selectOption(value);
        await wait(p, 400);
        const note = await dialog(p).evaluate((d) => {
          const e = [...d.querySelectorAll('p,div')].find((x) => x.children.length === 0 && /yalnız jurnala düşür/.test(x.textContent));
          return e ? `${getComputedStyle(e).fontSize} ${getComputedStyle(e).color} «${e.textContent.trim()}»` : null;
        });
        show(`B-12/13 ${value} note`, note);
      }
      await p.keyboard.press('Escape');
      await wait(p, 400);
    });
    for (const tab of ['opex', 'capex', 'income']) {
      await step(`empty ${tab}`, async () => {
        await go(p, `/finance?tab=${tab}`);
        await p.locator('main input[placeholder^="axtar"]').first().fill('zzzzqq');
        await wait(p, 2500);
        const text = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
        show(`B-16 ${tab} empty`, text.filter((x) => /yoxdur/.test(x)).slice(0, 3));
      });
    }
    flush('fix', log);
  }
  if (part === 'phone') {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=income', width: 390 });
    await wait(p, 1200);
    await step('margin 390', async () => {
      show('390 margin', await margin(p));
      show('390 overflow income', String(await overflow(p)));
    });
    await step('salary 390', () => salary(p, '390'));
    await step('movement 390', () => movement(p, '390'));
    await step('maya 390', () => mayaLine(p, '390'));
    await step('ziyan 390', async () => {
      await go(p, '/finance?tab=write-offs');
      show('390 Ziyan buttons', await p.evaluate(() => [...document.querySelectorAll('header button, main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim() || b.getAttribute('aria-label')).filter(Boolean).slice(0, 8)));
      show('390 overflow ziyan', String(await overflow(p)));
    });
    flush('phone', log);
  }
} finally {
  await browser.close();
}
