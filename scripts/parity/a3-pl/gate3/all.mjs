// «Bütün bağlar»: group order (visual, DOM, Tab), search with no match, simulated second page, no parcels.
import { chromium, app, allFarms, go } from './lib.mjs';

const browser = await chromium.launch();
const listCard = (page) => page.locator('h2', { hasText: 'Kvartallar' }).first().locator('xpath=ancestor::*[contains(@class,"flex-[1_1_440px]")][1]');

async function groups(page) {
  return page.evaluate(() => {
    const h = [...document.querySelectorAll('section[aria-label] > h3')];
    return {
      dom: h.map((e) => e.textContent.trim()),
      visual: [...h].sort((a, b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y).map((e) => e.textContent.trim()),
      orders: h.map((e) => getComputedStyle(e.parentElement).order),
      skeletons: document.querySelectorAll('.animate-pulse').length,
    };
  });
}

async function tabOrder(page, n = 14) {
  await page.getByLabel('Kvartal və ya sort axtar').focus();
  const out = [];
  for (let i = 0; i < n; i++) {
    await page.keyboard.press('Tab');
    out.push(await page.evaluate(() => {
      const a = document.activeElement;
      const s = a.closest('section[aria-label]');
      return `${s ? s.getAttribute('aria-label') : '-'} :: ${a.textContent.trim().slice(0, 30)}`;
    }));
  }
  return out;
}

for (const width of [1280, 390]) {
  const page = await app(browser, { width, init: allFarms });
  await go(page, '/plantings');
  console.log(`== ${width} groups`, JSON.stringify(await groups(page), null, 1));
  if (width === 1280) console.log('tab', JSON.stringify(await tabOrder(page), null, 1));
  // search without a match
  await page.getByLabel('Kvartal və ya sort axtar').fill('zzzz');
  await page.waitForTimeout(400);
  const txt = await page.evaluate(() => {
    const h2 = [...document.querySelectorAll('h2')].find((e) => e.textContent.includes('Kvartallar'));
    return h2 ? h2.closest('div').parentElement.innerText : 'no card';
  });
  console.log(`search zzzz (${width}):`, JSON.stringify(txt));
  await page.context().close();
}

// Simulated paging: page 1 = first product of each orchard, page 2 = the rest (as a >100-parcel orchard would page).
const splitPages = () => {
  if (location.port !== '5173') return;
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 }));
  const orig = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (!url.pathname.endsWith('/parcels') || url.searchParams.get('status') !== 'ACTIVE') return orig(input, init);
    const page = Number(url.searchParams.get('page') ?? '1');
    url.searchParams.set('page', '1');
    const res = await orig(url.toString(), init);
    const body = await res.json();
    const items = body.data;
    const first = items[0]?.productId;
    const cut = items.filter((p) => p.productId === first).length;
    if (cut === items.length) return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    const data = page === 1 ? items.slice(0, cut) : items.slice(cut);
    return new Response(JSON.stringify({ data, meta: { page, limit: cut, total: items.length, totalCapped: false } }), {
      status: 200, headers: { 'Content-Type': 'application/json' },
    });
  };
};
{
  const page = await app(browser, { init: splitPages });
  await go(page, '/plantings');
  await page.waitForTimeout(1500);
  console.log('== split pages groups', JSON.stringify(await groups(page)));
  await page.context().close();
}

// No active parcel in any orchard (a new tenant: backend starts empty).
const noParcels = () => {
  if (location.port !== '5173') return;
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 }));
  const orig = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname.endsWith('/parcels') && url.searchParams.get('status') === 'ACTIVE')
      return new Response(JSON.stringify({ data: [], meta: { page: 1, limit: 100, total: 0, totalCapped: false } }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    return orig(input, init);
  };
};
{
  const page = await app(browser, { init: noParcels });
  await go(page, '/plantings');
  await page.waitForTimeout(4000);
  const g = await groups(page);
  const txt = await page.evaluate(() => {
    const h2 = [...document.querySelectorAll('h2')].find((e) => e.textContent.includes('Kvartallar'));
    return h2 ? h2.closest('div').parentElement.innerText : 'no card';
  });
  const sk = await page.evaluate(() => {
    const h2 = [...document.querySelectorAll('h2')].find((e) => e.textContent.includes('Kvartallar'));
    return h2 ? h2.closest('div').parentElement.querySelectorAll('.animate-pulse').length : -1;
  });
  console.log('== no parcels after 4s', JSON.stringify(g), 'card text', JSON.stringify(txt), 'skeletons in card', sk);
  await page.context().close();
}

// Parcels read fails for one orchard.
const failOne = () => {
  if (location.port !== '5173') return;
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 }));
  const orig = window.fetch.bind(window);
  let farm = null;
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname.endsWith('/parcels') && url.searchParams.get('status') === 'ACTIVE') {
      const f = url.searchParams.get('farmId');
      farm ??= f;
      if (f === farm)
        return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'x' } }), {
          status: 500, headers: { 'Content-Type': 'application/json' },
        });
    }
    return orig(input, init);
  };
};
{
  const page = await app(browser, { init: failOne });
  await go(page, '/plantings');
  await page.waitForTimeout(6000);
  const txt = await page.evaluate(() => {
    const h2 = [...document.querySelectorAll('h2')].find((e) => e.textContent.includes('Kvartallar'));
    return h2 ? h2.closest('div').parentElement.innerText : 'no card';
  });
  console.log('== one orchard parcels 500', JSON.stringify(await groups(page)), JSON.stringify(txt.slice(0, 400)));
  await page.context().close();
}
await browser.close();
