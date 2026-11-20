// Group BW8e sub-slice BW8e4 (docs/inventory/drafts/bw8e-land-tenure.md E4-1 .. E4-11): the lakes on the backend
// contract, measured on http://localhost:5173 (dev server: npx vite). Session A: «Göl №2» switched off (the mock's
// `LAKES[].archived`, set through the dev server's own module before any lake read) - the lakes card, the create wizard
// «Su mənbəyi» (`active=true`), the edit of f1k1 (every lake). Session B: «Göl №1» switched off - the edit of f1k1 still
// names it, the create offers none. Then the readers: the Aqronom's lakes card and tenure cell (no /parties read), the
// f1k1 detail's field records and a row card's materials, the irrigation completion's lake options, the Əkinlər list.
// Prints every /v1/lakes* read (query), the lake answer's row keys, the select options, every /v1 answer >= 400, every
// console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8e4-app.mjs [width] > scripts/parity/s3-bw/out/bw8e4-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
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
      dialogScrollX: scrollers.map(
        (e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`,
      ),
    };
  });
/** Client-side navigation (a reload would reseed the mock database and the lake flags). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};
/** Switches seed lakes off inside the running app (the same module instance the mock handlers read). */
const switchOff = (p, ids) =>
  p.evaluate(async (list) => {
    // The URL the app loaded (with its `?t=` stamp): another URL is another module instance.
    const url = performance
      .getEntriesByType('resource')
      .map((entry) => entry.name)
      .find((name) => name.includes('/src/mocks/fixtures.ts'));
    const { LAKES } = await import(url);
    for (const lake of LAKES) if (list.includes(lake.id)) lake.archived = true;
    return LAKES.map((lake) => `${lake.id}:${lake.archived ? 'off' : 'on'}`);
  }, ids);

function watch(p) {
  const log = { bad: [], seen: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    const watched =
      /^\/v1\/lakes(\/options)?$/.test(url.pathname) ||
      /^\/v1\/parties$/.test(url.pathname) ||
      /^\/v1\/parcels\/[^/]+\/(field-records|field-materials|rows\/[^/]+\/materials|lease-schedule|tenure)$/.test(
        url.pathname,
      );
    if (!watched) return;
    log.seen.push(`${r.method()} ${url.pathname}${url.search}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    const path = new URL(url).pathname;
    if (path === '/v1/lakes' && r.status() === 200) {
      try {
        const json = await r.json();
        log.seen.push(
          `answer /v1/lakes rows=${json.data.length} keys=${Object.keys(json.data[0] ?? {}).toSorted().join(',')} active=${json.data.map((row) => row.active).join(',')}`,
        );
      } catch {}
    }
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 200);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}
const flush = (log, tag) => {
  show(`${tag} requests`, [...new Set(log.seen)]);
  show(`${tag} bad`, log.bad);
  log.seen.length = 0;
  log.bad.length = 0;
};
const dialog = () => page.getByRole('dialog').last();
const lakeSelect = () => dialog().getByLabel('Su mənbəyi', { exact: false }).first();
const selectState = (locator) =>
  locator.evaluate((select) => ({
    value: select.value,
    selected: select.selectedOptions[0]?.textContent ?? null,
    options: [...select.options].map((option) => option.textContent),
  }));
const lakeChips = () =>
  page.evaluate(() => {
    const title = [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Göllər & Suvarma');
    const card = title?.closest('div')?.parentElement;
    return [...(card?.querySelectorAll('li') ?? [])].map((li) => li.textContent);
  });
const openCreate = async () => {
  await go(page, '/orchards');
  await page.getByRole('button', { name: 'Kvartal əlavə et' }).first().click();
  await wait(page, 1500);
};
const openEdit = async (path) => {
  await go(page, path);
  await page.getByRole('button', { name: 'Redaktə' }).first().click();
  await wait(page, 1500);
};
const close = async () => {
  await page.keyboard.press('Escape');
  await wait(page, 600);
};

console.log(`== width ${width} ==`);

// ---- Session A: «Göl №2» off ----
page = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
let log = watch(page);
await wait(page, 800);
show('A lakes', await switchOff(page, ['lake-f1-2']));
await step('E4-3 lakes card (every lake)', async () => {
  await go(page, '/orchards');
  await pickFarm(page, 'Quba Bağı');
  show('A card chips', await lakeChips());
  show('overflow list', await overflow(page));
});
flush(log, 'A card');
await step('E4-1 create: active lakes only', async () => {
  await openCreate();
  show('A create lake select', await selectState(lakeSelect()));
  show('overflow create', await overflow(page));
  await close();
});
flush(log, 'A create');
await step('E4-2 edit f1k1: its lake on, Göl №2 off', async () => {
  await openEdit('/orchards/f1k1');
  show('A edit f1k1 lake select', await selectState(lakeSelect()));
  await close();
});
flush(log, 'A edit');
await page.context().close();

// ---- Session B: «Göl №1» off ----
page = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
log = watch(page);
await wait(page, 800);
show('B lakes', await switchOff(page, ['lake-f1-1']));
await step('E4-2 edit f1k1: its own lake off', async () => {
  await go(page, '/orchards');
  await pickFarm(page, 'Quba Bağı');
  await openEdit('/orchards/f1k1');
  show('B edit f1k1 lake select', await selectState(lakeSelect()));
  show('overflow edit', await overflow(page));
  await close();
});
flush(log, 'B edit');
await step('E4-1 create: Göl №1 off', async () => {
  await openCreate();
  show('B create lake select', await selectState(lakeSelect()));
  await close();
});
flush(log, 'B create');
await step('E4-7 f1k1 detail field records, row 61 materials', async () => {
  await go(page, '/orchards/f1k1');
  await wait(page, 800);
  show('detail field block', await page.getByText(/Sahədəki materiallar/).first().textContent());
  await go(page, '/orchards/f1k1?row=61');
  await wait(page, 1000);
  show('row card materials', await page.getByTestId('row-material').count());
  show('overflow row card', await overflow(page));
});
flush(log, 'B materials');
await step('E4-5 irrigation completion lake options', async () => {
  await go(page, '/field-work');
  await wait(page, 1200);
  const clear = page.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) await clear.first().click();
  await wait(page, 800);
  const row = page.locator('tr', { hasText: 'Sİ-016' });
  await row.getByRole('button', { name: 'Tamamla' }).click();
  await wait(page, 1500);
  show('completion lake select', await selectState(dialog().getByLabel('Göl', { exact: true })));
  show('overflow completion', await overflow(page));
  await close();
});
flush(log, 'B completion');
await step('readers: Əkinlər', async () => {
  await go(page, '/plantings');
  await wait(page, 1200);
  show('plantings heading', await page.locator('main h1').first().textContent());
  show('overflow plantings', await overflow(page));
});
flush(log, 'B readers');
await page.context().close();

// ---- Aqronom ----
page = await openApp(browser, '/orchards', width, 900, 'aqronom@shoomla.az');
log = watch(page);
await step('E4-4 Aqronom: lakes card, f1k2 tenure', async () => {
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1000);
  show('aqronom card chips', await lakeChips());
  await go(page, '/orchards/f1k2');
  await wait(page, 1500);
  const term = page.locator('dt', { hasText: /^Mülkiyyət$/ }).first();
  show('aqronom tenure cell', await term.locator('xpath=following-sibling::dd[1]').textContent());
  const lease = page.locator('dt', { hasText: /^İcarə şərtləri$/ }).first();
  show('aqronom lease cell', await lease.locator('xpath=following-sibling::dd[1]').textContent());
  show('aqronom edit buttons', await page.getByRole('button', { name: 'Redaktə' }).count());
  show('overflow aqronom detail', await overflow(page));
});
flush(log, 'aqronom');
await page.context().close();
await browser.close();
