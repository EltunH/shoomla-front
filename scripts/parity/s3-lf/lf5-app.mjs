// S3 group LF slice LF5, app side (docs/inventory/drafts/materials-stock-leftovers-lf5.md B-1 .. B-15): Materiallar &
// Anbar › Anbar on http://localhost:5173 (MSW mock): the search chip and the group counts while searching (owner Q398
// a), a material at 0 in «Anbarda» (Q399 a; seed Şamaxı «Anker»), the bulk-price meta with the batch place (AN-277),
// the Operator and Baxış banner. Read only: the bulk-price dialog is opened and closed.
// Usage: node scripts/parity/s3-lf/lf5-app.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
async function farm(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(p, 1300);
}
const state = (p) => p.evaluate(() => {
  const chip = document.querySelector('[data-testid="stock-search-count"]');
  const c = chip && getComputedStyle(chip);
  const clear = [...document.querySelectorAll('main button')].some((b) => b.offsetParent && b.innerText.trim() === 'Təmizlə');
  const groups = [...document.querySelectorAll('main section')].filter((s) => s.querySelector('h2')).map((s) => {
    const count = [...s.querySelectorAll('span')].find((e) => /^\d+ qeyd$/.test(e.innerText.trim()));
    const rows = [...s.querySelectorAll('button[aria-expanded]')].map((b) => b.parentElement.innerText.replace(/\n+/g, ' | '));
    return `${s.querySelector('h2').innerText} · ${count?.innerText ?? 'no count'} · rows ${rows.length}: ${rows.slice(0, 6).join(' ; ')}`;
  });
  const other = (document.querySelector('main')?.innerText ?? '').includes('Axtarışa uyğun');
  return { chip: chip ? `${chip.innerText}|${c.backgroundColor}|${c.color}|${c.fontSize}|${c.fontWeight}|r ${c.borderRadius}|p ${c.padding}` : null, clear, groups, appText: other };
});

const p = await openApp(browser, '/materials', width);
try {
  const inp = p.getByRole('textbox', { name: 'Materiallarda axtar' });
  await step('B-1 no query', async () => { await wait(p, 900); show('B-1 Quba no query', await state(p)); });
  for (const q of ['parsinka', 'parsinka', 'PARSİNKA', 'anbarı', 'zzz', '0,5', '7', '   ']) {
    await step(`S «${q}»`, async () => { await inp.fill(q); await wait(p, 500); show(`S Quba «${q}»`, await state(p)); });
  }
  await step('B-8 clear', async () => {
    await inp.fill('parsinka'); await wait(p, 400);
    await p.getByRole('button', { name: 'Təmizlə' }).click(); await wait(p, 400);
    show('B-8 after «Təmizlə»', { value: await inp.inputValue(), ...(await state(p)) });
  });
  await step('B-13 bulk price Quba', async () => {
    await p.getByRole('button', { name: 'Toplu qiymət ver' }).click(); await wait(p, 900);
    show('B-13 bulk meta', await p.evaluate(() => {
      const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
      const r = d.getBoundingClientRect();
      return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, rows: [...d.querySelectorAll('li')].map((li) => li.innerText.replace(/\n+/g, ' | ')) };
    }));
    await p.keyboard.press('Escape'); await wait(p, 400);
  });
  await step('B-10 Şamaxı zero row', async () => {
    await farm(p, 'Şamaxı Bağı');
    show('B-10 Şamaxı groups', (await state(p)).groups);
    show('B-10 Anker row', await p.evaluate(() => {
      const b = [...document.querySelectorAll('main section button[aria-expanded]')].find((e) => e.parentElement.innerText.startsWith('Anker'));
      if (!b) return null;
      const row = b.parentElement;
      return { text: row.innerText.replace(/\n+/g, ' | '), buttons: [...row.querySelectorAll('button')].map((x) => x.innerText.trim()).filter(Boolean) };
    }));
  });
  await step('B-9 all farms', async () => {
    await farm(p, 'Bütün bağlar');
    await inp.fill('parsinka'); await wait(p, 600);
    show('B-9 «Bütün bağlar» «parsinka»', await state(p));
    await inp.fill(''); await wait(p, 300);
  });
} finally {
  await p.context().close();
}

for (const email of ['operator@shoomla.az', 'baxis@shoomla.az']) {
  const r = await openApp(browser, '/materials', width, 900, email);
  try {
    await step(`R ${email}`, async () => {
      await wait(r, 900);
      const l = await r.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
      show(`B-12 ${email} banner`, l.filter((t) => /yalnız baxışdır/.test(t)));
      show(`B-12 ${email} header buttons`, await r.locator('main button').evaluateAll((a) => a.filter((b) => b.offsetParent && /^(İmport|İxrac|Alış|Transfer|Sayım|Toplu qiymət ver)$/.test(b.innerText.trim())).map((b) => b.innerText.trim())));
    });
  } finally {
    await r.context().close();
  }
}
await browser.close();
