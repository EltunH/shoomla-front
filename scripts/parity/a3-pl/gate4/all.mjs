// Round 4: «Bütün bağlar» list after the merged-groups change.
import { chromium, app, allFarms, go } from '../gate3/lib.mjs';

const browser = await chromium.launch();

async function card(page) {
  return page.evaluate(() => {
    const h2 = [...document.querySelectorAll('h2')].find((e) => e.textContent.includes('Kvartallar'));
    const c = h2 ? h2.closest('div').parentElement : null;
    const h = [...(c?.querySelectorAll('section[aria-label] > h3') ?? [])];
    const p = [...(c?.querySelectorAll(':scope > p') ?? [])].map((e) => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return { text: e.textContent, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), color: s.color, fs: s.fontSize, ta: s.textAlign, pad: s.padding };
    });
    const r = c?.getBoundingClientRect();
    return {
      card: r ? [Math.round(r.x), Math.round(r.width), Math.round(r.height)] : null,
      dom: h.map((e) => e.textContent.trim()),
      visual: [...h].sort((a, b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y).map((e) => e.textContent.trim()),
      rows: [...(c?.querySelectorAll('section[aria-label] li button') ?? [])].map((b) => b.textContent.trim()),
      emptySections: [...(c?.querySelectorAll('section[aria-label]') ?? [])].filter((s) => !s.querySelector('li')).length,
      skeletons: c?.querySelectorAll('.animate-pulse').length,
      p,
      retry: [...(c?.querySelectorAll('button') ?? [])].filter((b) => /yenidən|Yenidən/.test(b.textContent)).map((b) => b.textContent.trim()),
      text: c?.innerText.slice(0, 300),
    };
  });
}
const search = async (page, q) => {
  await page.getByLabel('Kvartal və ya sort axtar').fill(q);
  await page.waitForTimeout(400);
};

for (const width of process.env.SKIP_BASE ? [] : [1280, 390]) {
  const page = await app(browser, { width, init: allFarms });
  await go(page, '/plantings');
  console.log(`== ${width} base`, JSON.stringify(await card(page)));
  for (const q of ['zzzz', 'Şaftalı', 'Golden', '2-ci', '']) {
    await search(page, q);
    console.log(`== ${width} search «${q}»`, JSON.stringify(await card(page)));
  }
  if (width === 390) { await page.context().close(); continue; }
  await page.locator('section[aria-label] li button').first().click();
  await page.waitForTimeout(600);
  await search(page, 'zzzz');
  console.log(`== ${width} open + zzzz`, JSON.stringify(await card(page)), 'url', page.url());
  await page.context().close();
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// Pages split: page 1 = first product of the orchard, page 2 = the rest.
const splitPages = () => {
  if (location.port !== '5173') return;
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 }));
  const orig = window.fetch.bind(window);
  window.__parcelCalls = [];
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (!url.pathname.endsWith('/parcels') || url.searchParams.get('status') !== 'ACTIVE') return orig(input, init);
    const page = Number(url.searchParams.get('page') ?? '1');
    window.__parcelCalls.push(url.searchParams.get('farmId') + ':' + page);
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
for (const width of [1280, 390]) {
  const page = await app(browser, { width, init: splitPages });
  await go(page, '/plantings');
  await page.waitForTimeout(1500);
  console.log(`== ${width} split pages`, JSON.stringify(await card(page)), JSON.stringify(await page.evaluate(() => window.__parcelCalls)));
  await page.context().close();
}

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
for (const width of [1280, 390]) {
  const page = await app(browser, { width, init: noParcels });
  await go(page, '/plantings');
  await page.waitForTimeout(2500);
  console.log(`== ${width} no parcels`, JSON.stringify(await card(page)));
  await page.context().close();
}

// One orchard's parcel read fails while window.__fail is true; then retry with the read healthy.
const failOne = () => {
  if (location.port !== '5173') return;
  localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 }));
  const orig = window.fetch.bind(window);
  let farm = null;
  window.__fail = true;
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (window.__fail && url.pathname.endsWith('/parcels') && url.searchParams.get('status') === 'ACTIVE') {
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
for (const width of [1280, 390]) {
  const page = await app(browser, { width, init: failOne });
  await go(page, '/plantings');
  await page.waitForTimeout(9000);
  console.log(`== ${width} one orchard 500`, JSON.stringify(await card(page)));
  await page.evaluate(() => { window.__fail = false; });
  const retry = page.getByRole('button', { name: /Yenidən/ }).first();
  if (await retry.count()) {
    await retry.click();
    await page.waitForTimeout(2500);
    console.log(`== ${width} after retry`, JSON.stringify(await card(page)));
  }
  await page.context().close();
}
await browser.close();
