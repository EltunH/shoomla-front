// S3 group FC, slice FC2: the app's Gəlir drawer tara block on http://localhost:5173
// (docs/inventory/drafts/finance-income-tara-fc2.md behaviour table B-1 .. B-22 and its readers). MSW state lives per
// page load, so each part works inside one page and moves between modules by the side menu.
// Usage: node scripts/parity/s3-fc/fc2-app.mjs [width] [block|save]
//   block  B-1 .. B-15, B-19, B-22: box, switch, rows, messages, sizes and colours (any width)
//   save   B-16, B-17 and the readers: Gəlir row, Məsrəf auto row, Kassa, sale detail + load card, Tara balances,
//          journal and receipt detail, void of the auto expense, void of the sale (1280)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'block';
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
const drawer = (p) => p.getByRole('dialog', { name: 'Yeni gəlir' });
const lines = (p) =>
  drawer(p)
    .innerText()
    .then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const block = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const sw = d?.querySelector('button[role=switch]');
    if (!sw) return null;
    const box = sw.parentElement;
    const r = box.getBoundingClientRect();
    const knob = sw.querySelector('span');
    const kr = knob.getBoundingClientRect();
    const style = (el) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      const b = el.getBoundingClientRect();
      return { size: `${Math.round(b.width)}x${Math.round(b.height)}`, bg: s.backgroundColor, color: s.color, font: `${s.fontSize} / ${s.fontWeight}`, cursor: s.cursor };
    };
    const rows = [...box.querySelectorAll('select')].map((select) => {
      const row = select.parentElement;
      const [returns, noReturn] = [...row.querySelectorAll('button[aria-pressed]')];
      const notes = [...row.parentElement.querySelectorAll(':scope > p')].map((x) => ({ text: x.innerText, ...style(x) }));
      return {
        row: style(row).size,
        type: select.value ? select.options[select.selectedIndex].text : '',
        options: [...select.options].map((o) => o.text),
        select: style(select).size,
        count: { value: row.querySelector('input').value, placeholder: row.querySelector('input').placeholder, ...style(row.querySelector('input')) },
        returns: style(returns),
        noReturn: style(noReturn),
        balance: row.querySelector('span.tnum')?.innerText,
        notes,
      };
    });
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      boxBg: getComputedStyle(box).backgroundColor,
      switch: { checked: sw.getAttribute('aria-checked'), knobTrack: `${Math.round(kr.width)}x${Math.round(kr.height)}`, bg: getComputedStyle(knob).backgroundColor },
      amber: [...box.querySelectorAll(':scope > p')].map((x) => x.innerText),
      rows,
      add: style([...box.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Tara sətri')),
      save: style([...d.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Gəliri qeyd et')),
      saveDisabled: [...d.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Gəliri qeyd et')?.disabled,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });
const tara = (p) => drawer(p).getByRole('switch');
const counts = (p) => drawer(p).getByRole('spinbutton', { name: 'Say' });
const types = (p) => drawer(p).getByRole('combobox', { name: 'Tara növü' });
const pick = async (p, label, query, option) => {
  await drawer(p).getByRole('combobox', { name: label }).fill(query);
  await wait(p, 300);
  await p.getByRole('option', { name: option }).first().click();
  await wait(p, 300);
};
const openDrawer = async (p) => {
  await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await wait(p, 900);
};
const fillSale = async (p) => {
  await pick(p, /^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
  await drawer(p).getByRole('textbox', { name: /^Miqdar/ }).fill('10');
  await drawer(p).getByRole('textbox', { name: /^Qiymət/ }).fill('2');
  await pick(p, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(p, /^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await wait(p, 900);
};
const nav = async (p, name) => {
  await p.getByRole('link', { name }).first().click();
  await wait(p, 1200);
};

try {
  if (part === 'block') {
    const p = await openApp(browser, '/finance', width);
    await wait(p, 900);
    await openDrawer(p);
    await step('T-1 off', async () => show('T-1 off', await block(p)));
    await step('B-1 on', async () => {
      await tara(p).click();
      await wait(p, 1000);
      show('B-1 on', await block(p));
    });
    for (const [tag, value] of [
      ['B-2 count empty', ''],
      ['B-2 count 0', '0'],
      ['B-3 count 2.5', '2.5'],
      ['B-5 count 99999', '99999'],
    ]) {
      await step(tag, async () => {
        await counts(p).first().fill(value);
        await wait(p, 900);
        const b = await block(p);
        show(tag, { row: b.rows[0], saveDisabled: b.saveDisabled });
      });
    }
    await step('B-7 Qayıtmır, empty count', async () => {
      await counts(p).first().fill('');
      await drawer(p).getByRole('button', { name: 'Qayıtmır' }).first().click();
      await wait(p, 900);
      show('B-7 Qayıtmır empty', (await block(p)).rows[0]);
    });
    await step('B-6 Qayıtmır count 3', async () => {
      await counts(p).first().fill('3');
      await wait(p, 900);
      show('B-6 Qayıtmır 3', (await block(p)).rows[0]);
    });
    await step('B-12 type change', async () => {
      await types(p).first().selectOption({ label: 'Taxta palet' });
      await wait(p, 900);
      show('B-12 Taxta palet', (await block(p)).rows[0]);
    });
    await step('B-9 Tara sətri', async () => {
      await drawer(p).getByRole('button', { name: 'Tara sətri' }).click();
      await wait(p, 900);
      show('B-9 two rows', (await block(p)).rows.map((r) => [r.type, r.balance]));
    });
    await step('B-10 × on every row', async () => {
      while (await drawer(p).getByRole('button', { name: 'Sətri sil' }).count()) {
        await drawer(p).getByRole('button', { name: 'Sətri sil' }).first().click();
        await wait(p, 300);
      }
      const b = await block(p);
      show('B-10 no rows', { switch: b.switch, rows: b.rows.length, saveDisabled: b.saveDisabled });
    });
    await step('B-11 off then on', async () => {
      await tara(p).click();
      await wait(p, 300);
      show('B-11 off', (await block(p)).rows.length);
      await tara(p).click();
      await wait(p, 900);
      show('B-11 on again', (await block(p)).rows.map((r) => r.type));
    });
    await step('B-14 Şamaxı Bağı', async () => {
      await drawer(p).getByRole('combobox', { name: /^Bağ/ }).selectOption({ label: 'Şamaxı Bağı' });
      await wait(p, 1200);
      show('B-14 Şamaxı', (await block(p)).rows.map((r) => [r.type, r.options, r.balance]));
    });
    await step('B-22 phone row', async () => show('B-22 layout', { box: (await block(p)).box, row: (await block(p)).rows[0]?.row, scrollWidth: (await block(p)).scrollWidth }));
    await step('B-15 Xidmət', async () => {
      await drawer(p).getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
      await wait(p, 600);
      show('B-15 Xidmət switch', await drawer(p).getByRole('switch').count());
    });
    await step('B-19 Escape', async () => {
      await p.keyboard.press('Escape');
      await wait(p, 600);
      show('B-19 drawer after Escape', await drawer(p).count());
    });
  }

  if (part === 'save') {
    const p = await openApp(browser, '/finance', width);
    await wait(p, 900);
    await openDrawer(p);
    let docNo = '';
    await step('B-16 save', async () => {
      await fillSale(p);
      await tara(p).click();
      await wait(p, 600);
      await counts(p).first().fill('2');
      await drawer(p).getByRole('button', { name: 'Tara sətri' }).click();
      await types(p).nth(1).selectOption({ label: 'Taxta palet' });
      await counts(p).nth(1).fill('1');
      await drawer(p).getByRole('button', { name: 'Qayıtmır' }).nth(1).click();
      await wait(p, 1200);
      show('B-16 before save', (await block(p)).rows.map((r) => [r.type, r.count.value, r.balance, r.notes.map((n) => n.text)]));
      const posts = [];
      p.on('request', (r) => {
        if (r.method() === 'POST' && /\/v1\/finance\/sales$/.test(new URL(r.url()).pathname)) posts.push(r.url());
      });
      await drawer(p).getByRole('button', { name: 'Gəliri qeyd et' }).dblclick();
      await wait(p, 1500);
      show('B-17 POST count', posts.length);
      const shown = await toasts(p);
      show('B-16 toasts', shown);
      docNo = /GS-\d+/.exec(shown.join(' '))?.[0] ?? '';
      show('B-16 drawer open', await drawer(p).count());
      show('Gəlir first rows', await p.locator('main tbody tr').evaluateAll((r) => r.slice(0, 2).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 150))));
    });
    await step('Sale detail + load card', async () => {
      await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
      await wait(p, 1200);
      const text = await p.locator('[role=dialog]').last().innerText();
      show('Sale detail', text.split('\n').map((x) => x.trim()).filter(Boolean).filter((x) => /Göndərmə|xərc|Qablaşdırma|PARTİYA|tara|MS-/i.test(x)));
      await p.locator('[role=dialog]').last().getByRole('button', { name: 'Bağla' }).last().click();
      await wait(p, 500);
    });
    let expenseDoc = '';
    await step('Məsrəf auto row', async () => {
      await p.locator('nav[aria-label] button', { hasText: 'Məsrəf' }).first().click();
      await wait(p, 900);
      await p.locator('main input[placeholder^="axtar"]').first().fill('Export tarası');
      await wait(p, 1200);
      const rows = await p.locator('main tbody tr').evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 260)));
      show('Məsrəf rows «Export tarası»', rows);
      expenseDoc = rows.map((x) => /MS-\d+/.exec(x)?.[0]).find((x) => x && x !== 'MS-002') ?? '';
      show('Auto expense doc', expenseDoc);
      show('Ödə on the auto row', await p.locator('main tbody tr', { hasText: expenseDoc }).getByRole('button', { name: /^Ödə/ }).count());
    });
    await step('Kassa: no movement of the auto expense', async () => {
      await p.locator('nav[aria-label] button', { hasText: 'Kassa' }).first().click();
      await wait(p, 1000);
      show('Kassa rows of the auto expense', await p.locator('main tr', { hasText: expenseDoc }).count());
      show('Kassa rows of the sale', await p.locator('main tr', { hasText: docNo }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 140))));
    });
    await step('Tara balances and journal', async () => {
      await nav(p, /Materiallar/);
      await p.getByRole('button', { name: 'Tara', exact: true }).click();
      await wait(p, 1200);
      const card = p.locator('section', { has: p.getByRole('heading', { name: 'Balans — kimdə nə var' }) });
      show('Balance rows', await card.locator('li > button').evaluateAll((a) => a.map((b) => b.innerText.replace(/\n/g, ' | '))));
      const typesCard = p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) });
      show('Types card', await typesCard.innerText().then((t) => t.split('\n').filter((x) => /Plastik|Taxta|bağda|kənarda/.test(x)).slice(0, 12)));
      const journal = await p.locator('main tr', { hasText: docNo }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 200)));
      show('Journal rows of the sale', journal);
      const satis = p.locator('main tr', { hasText: 'qayıtmır' }).filter({ hasText: docNo }).first();
      await satis.click();
      await wait(p, 900);
      show('Receipt detail (satış)', await p.locator('[role=dialog]').last().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean)));
      await p.keyboard.press('Escape');
      await wait(p, 400);
      if (await p.locator('[role=dialog]').count()) await p.locator('[role=dialog]').last().getByRole('button', { name: 'Bağla' }).last().click();
    });
    await step('Void of the auto expense', async () => {
      await nav(p, /Maliyyə/);
      await p.locator('nav[aria-label] button', { hasText: 'Məsrəf' }).first().click();
      await wait(p, 900);
      await p.locator('main input[placeholder^="axtar"]').first().fill(expenseDoc);
      await wait(p, 1200);
      await p.locator('main tbody tr', { hasText: expenseDoc }).first().getByRole('button', { name: /ləğv et/ }).click();
      await wait(p, 700);
      const d = p.locator('[role=dialog]').last();
      await d.getByRole('textbox').fill('səhv tara');
      await d.getByRole('button', { name: /Ləğv et|Təsdiqlə/ }).last().click();
      await wait(p, 1200);
      show('Void auto expense toasts', await toasts(p));
      show('After void dialog', await p.locator('[role=dialog]').last().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean)).catch(() => null));
      // «Say balansı köhnə qaldı» keeps itself on Escape: its own «Aydındır».
      await p.locator('[role=dialog]').last().getByRole('button', { name: 'Aydındır' }).click({ timeout: 5000 });
      await wait(p, 500);
    });
    await step('Void of the sale', async () => {
      await p.locator('nav[aria-label] button', { hasText: 'Gəlir' }).first().click();
      await wait(p, 1000);
      await p.getByRole('button', { name: new RegExp(`^${docNo} — ləğv et`) }).first().click();
      await wait(p, 700);
      const d = p.locator('[role=dialog]').last();
      await d.getByRole('textbox').fill('səhv satış');
      await d.getByRole('button', { name: /Ləğv et|Təsdiqlə/ }).last().click();
      await wait(p, 1200);
      show('Void sale toasts', await toasts(p));
      await nav(p, /Materiallar/);
      await p.getByRole('button', { name: 'Tara', exact: true }).click();
      await wait(p, 1200);
      show('Journal rows after the sale void', await p.locator('main tr', { hasText: docNo }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 200))));
    });
  }
} finally {
  await browser.close();
}
