// Gate BG1a round 1, checker C: the prototype's «Reyestr › Məhsullar» and «Əməliyyatlar» with the owner data, Sahib,
// default orchard: header, rows, chip strip, the add modal and the category modal boxes (1280), phone cards (390).
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg1a/C-proto.mjs [width]
import { chromium, openProto } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  const wait = (ms = 600) => p.waitForTimeout(ms);
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(500); }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await wait(900);
  if (width < 820 && (await p.evaluate(() => document.querySelector('aside')?.getBoundingClientRect().x >= 0))) { await p.mouse.click(380, 450); await wait(400); }
  const tab = async (label, value) => {
    if (width < 960) await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption(value);
    else await p.locator('aside div').filter({ hasText: new RegExp(`^${label}$`) }).last().click();
    await wait(800);
  };
  const box = (sel) => p.evaluate((s) => {
    const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.5)' && e.getClientRects().length > 0).at(-1);
    if (!ov) return null;
    const b = ov.firstElementChild.getBoundingClientRect();
    return { box: [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)], text: ov.innerText.split('\n').filter(Boolean).slice(0, 14) };
  }, sel);
  const view = () => p.evaluate(() => {
    const main = document.querySelector('main');
    const table = [...main.querySelectorAll('table')].at(-1);
    return {
      head: main.innerText.split('\n').slice(0, 3),
      th: table ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
      rows: table ? [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => {
        const i = td.querySelector('input'); if (i) return `input[${i.value}|${i.placeholder}]`;
        const b = td.querySelector('button'); if (b && !td.innerText.trim()) return `btn(${b.title})`;
        return td.innerText.trim().replace(/\n/g, ' ');
      }).join(' | ')) : [],
      cards: [...main.querySelectorAll('div')].filter((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px').map((c) => c.innerText.replace(/\n+/g, ' | ')),
    };
  });
  const closeModal = async () => {
    const cancel = p.locator('button', { hasText: /^Ləğv et$/ }).last();
    if (await cancel.count()) await cancel.click(); else await p.keyboard.press('Escape');
    await wait(400);
  };

  await tab('Məhsullar', 'products');
  show('products view', await view());
  const primary = p.locator('main button.agri-btn').last();
  show('products primary', await primary.innerText());
  await primary.click(); await wait(700);
  show('product add modal', await box());
  // The new category option and the unit field.
  show('product add selects', await p.evaluate(() => [...document.querySelectorAll('select')].map((s) => [...s.options].map((o) => o.text))));
  await closeModal();
  if (width >= 960) {
    await p.locator('main button', { hasText: 'Yeni kateqoriya' }).click(); await wait(700);
    show('category modal', await box());
    await closeModal();
  }
  await tab('Əməliyyatlar', 'tasks');
  show('tasks view', await view());
  await p.locator('main button.agri-btn').last().click(); await wait(700);
  show('task add modal', await box());
  await closeModal();
} finally {
  await browser.close();
}
