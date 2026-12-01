// Gate BG5 round 1, checker A: app side of LF5 (docs/inventory/drafts/materials-stock-leftovers-lf5.md) on
// http://localhost:5173 as sahib@: search chip / group counts / spaces / clear / Escape / farm switch, the 0 row
// (Şamaxı «Anker»), the bulk-price meta (open + close only), «Bütün bağlar», a failed stock read (page.route 500).
// Usage: node scripts/parity/gates/bg5/A/app-lf5.mjs [width] > <scratchpad>/app-lf5-<width>.txt
import { box, dialog, flush, open, overflow, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page?.keyboard.press('Escape').catch(() => {});
  }
};
const state = (p) =>
  p.evaluate(() => {
    const chip = document.querySelector('[data-testid="stock-search-count"]');
    const c = chip && getComputedStyle(chip);
    const inp = document.querySelector('input[aria-label="Materiallarda axtar"]');
    const barEl = inp?.parentElement;
    const kids = barEl
      ? [...barEl.children].map((e) => {
          const r = e.getBoundingClientRect();
          return `${e.tagName}:${(e.innerText || '').trim().slice(0, 20)}@${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
        })
      : [];
    const clear = [...(barEl?.querySelectorAll('button') ?? [])].map((b) => {
      const s = getComputedStyle(b);
      return `${b.innerText.trim()}|${s.backgroundColor}|${s.color}|${s.fontSize}/${s.fontWeight}|r ${s.borderRadius}|p ${s.padding}`;
    });
    const groups = [...document.querySelectorAll('main section, main div')]
      .filter((s) => s.querySelector(':scope > div > div > h2'))
      .map((s) => {
        const head = s.querySelector(':scope > div');
        const count = [...head.querySelectorAll('span')].find((e) => /^\d+ qeyd$/.test(e.innerText.trim()));
        const rows = [...s.querySelectorAll('button[aria-expanded]')].map((b) => b.parentElement.innerText.replace(/\n+/g, ' | '));
        return `${s.querySelector('h2').innerText} · ${count?.innerText ?? 'no count'} · rows ${rows.length}: ${rows.slice(0, 5).join(' ; ')}`;
      });
    const cards = [...document.querySelectorAll('main button[aria-pressed]')].map((b) => b.innerText.replace(/\n+/g, ' | ')).slice(0, 8);
    const r = barEl?.getBoundingClientRect();
    return {
      value: inp?.value,
      chip: chip ? `${chip.innerText}|${c.backgroundColor}|${c.color}|${c.fontSize}/${c.fontWeight}|r ${c.borderRadius}|p ${c.padding}|${c.fontVariantNumeric}` : null,
      bar: r ? `${Math.round(r.width)}x${Math.round(r.height)}` : null,
      kids,
      clear,
      groups,
      cards,
      other: (document.querySelector('main')?.innerText ?? '').includes('Axtarışa uyğun'),
    };
  });

const browser = await launch();
try {
  const o = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width });
  page = o.page;
  const { log } = o;
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 800);
  const inp = page.getByRole('textbox', { name: 'Materiallarda axtar' });
  await step('B-1', async () => show('B-1 Quba no query', await state(page)));
  for (const q of ['parsinka', 'parsinka', 'PARSİNKA', 'anbarı', 'zzz', '0,5', '0.8', '7', '   ', '  parsinka  ', 'Topaz', 'Sayım']) {
    await step(`S «${q}»`, async () => {
      await inp.fill(q);
      await wait(page, 400);
      show(`S «${q}»`, await state(page));
    });
  }
  await step('S Escape', async () => {
    await inp.fill('parsinka');
    await inp.press('Escape');
    await wait(page, 300);
    show('S after Escape value', await inp.inputValue());
  });
  await step('B-8 clear + double click', async () => {
    await inp.fill('parsinka');
    await wait(page, 300);
    await page.getByRole('button', { name: 'Təmizlə' }).dblclick().catch((e) => show('dblclick err', String(e).split('\n')[0]));
    await wait(page, 300);
    const s = await state(page);
    show('B-8 after «Təmizlə» dblclick', { value: s.value, chip: s.chip, clear: s.clear, groups: s.groups.length });
    show('B-8 focus', await page.evaluate(() => document.activeElement?.tagName + ' ' + (document.activeElement?.getAttribute('aria-label') ?? '')));
  });
  await step('S farm switch keeps query', async () => {
    await inp.fill('parsinka');
    await wait(page, 300);
    await pickFarm(page, 'Şamaxı Bağı');
    show('S after switch to Şamaxı', await state(page));
    await page.getByRole('textbox', { name: 'Materiallarda axtar' }).fill('');
    await wait(page, 300);
  });
  await step('B-10 Şamaxı 0 row', async () => {
    show('B-10 Şamaxı no query', await state(page));
    const row = page.locator('main button[aria-expanded]').filter({ has: page.locator('xpath=..') });
    void row;
    show('B-10 Anker row', await page.evaluate(() => {
      const b = [...document.querySelectorAll('main button[aria-expanded]')].find((e) => e.parentElement.innerText.startsWith('Anker'));
      if (!b) return null;
      b.click();
      return { text: b.parentElement.innerText.replace(/\n+/g, ' | '), buttons: [...b.parentElement.querySelectorAll('button')].map((x) => x.innerText.trim()).filter(Boolean) };
    }));
    await wait(page, 300);
    show('B-10 Anker opened lines', await page.evaluate(() => {
      const b = [...document.querySelectorAll('main button[aria-expanded]')].find((e) => e.parentElement.innerText.startsWith('Anker'));
      return b ? { expanded: b.getAttribute('aria-expanded'), lines: [...b.parentElement.parentElement.children].slice(1).map((l) => l.innerText.replace(/\n+/g, ' | ')) } : null;
    }));
    await page.getByRole('textbox', { name: 'Materiallarda axtar' }).fill('Anker');
    await wait(page, 300);
    show('B-10 Şamaxı «Anker» search', await state(page));
    await page.getByRole('textbox', { name: 'Materiallarda axtar' }).fill('');
    await wait(page, 300);
  });
  await step('B-13 bulk price Quba', async () => {
    await pickFarm(page, 'Quba Bağı');
    log.reqs.length = 0;
    await page.getByRole('button', { name: 'Toplu qiymət ver' }).click();
    await wait(page, 900);
    show('B-13 reqs', log.reqs.filter((r) => /batches|stock/.test(r)));
    show('B-13 box', await box(dialog(page)));
    show('B-13 rows', await dialog(page).locator('li').evaluateAll((a) => a.map((li) => li.innerText.replace(/\n+/g, ' | '))));
    show('B-13 meta style', await dialog(page).locator('li .tnum').first().evaluate((e) => { const c = getComputedStyle(e); return `${c.fontSize} ${c.color}`; }));
    await page.keyboard.press('Escape');
    await wait(page, 400);
    show('B-13 open after Escape', await page.getByRole('dialog').count());
  });
  await step('B-9 / K-5 all farms', async () => {
    await pickFarm(page, 'Bütün bağlar');
    show('K-5 all buttons', await page.locator('main button').evaluateAll((a) => [...new Set(a.filter((b) => b.offsetParent).map((b) => b.innerText.trim()))].filter((t) => /^(İmport|İxrac|Alış|Transfer|Sayım|Toplu qiymət ver)$/.test(t))));
    show('K-5 banner', await page.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').filter((t) => /qiymət(i)? yoxdur|Bütün bağlar/.test(t))));
    await page.getByRole('textbox', { name: 'Materiallarda axtar' }).fill('parsinka');
    await wait(page, 400);
    show('B-9 all «parsinka»', await state(page));
    await page.getByRole('textbox', { name: 'Materiallarda axtar' }).fill('');
    await wait(page, 300);
    show('all overflow', await overflow(page));
  });
  await step('B-15 failed stock read', async () => {
    await pickFarm(page, 'Quba Bağı');
    await page.route('**/v1/materials/stock?**', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"code":"INTERNAL","message":"x"}}' }));
    await pickFarm(page, 'Şamaxı Bağı');
    await wait(page, 2500);
    show('B-15 main', (await page.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 400));
    await page.unroute('**/v1/materials/stock?**');
    const retry = page.getByRole('button', { name: /Yenidən|Təkrar/ });
    show('B-15 retry buttons', await retry.count());
    if (await retry.count()) {
      await retry.first().click();
      await wait(page, 1500);
      show('B-15 after retry groups', (await state(page)).groups);
    }
  });
  show('overflow', await overflow(page));
  flush('end', log);
} finally {
  await browser.close();
}
