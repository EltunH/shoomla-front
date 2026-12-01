// Gate BG5 checker A shared helpers: the Anbar groups / opened lines / state cards of the app page, and an init
// script that picks a farm, a language and edits /v1 answers in the page (a fetch wrapper; MSW answers inside the page).
export const groups = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main section')]
      .filter((s) => s.querySelector('h2'))
      .map((s) => {
        const head = s.querySelector(':scope > div');
        const count = [...(head?.querySelectorAll('span') ?? [])].find((e) => /^\d+ (qeyd|records?)$/.test(e.innerText.trim()));
        const rows = [...s.querySelectorAll('button[aria-expanded]')].map((b) => b.parentElement.innerText.replace(/\s+/g, ' ').trim());
        return `${s.querySelector('h2').innerText} · ${count?.innerText ?? 'no count'} · ${rows.length}: ${rows.slice(0, 8).join(' ; ')}`;
      }),
  );

export const cards = (page) =>
  page.evaluate(() => [...document.querySelectorAll('main button[aria-pressed]')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()));

/** Opens every row of a group (by heading), reads its lines, closes it again. */
export const openLines = (page, heading, max = 8) =>
  page.evaluate(
    async ({ heading, max }) => {
      const h = [...document.querySelectorAll('main h2')].find((e) => e.innerText.trim() === heading);
      const s = h?.closest('section');
      if (!s) return null;
      const out = [];
      const buttons = [...s.querySelectorAll('button[aria-expanded]')].slice(0, max);
      for (const b of buttons) {
        b.click();
        await new Promise((r) => setTimeout(r, 120));
        const row = b.parentElement.parentElement;
        const lines = [...row.children].slice(1).map((l) => l.innerText.replace(/\s+/g, ' ').trim());
        out.push(`${b.parentElement.innerText.replace(/\s+/g, ' ').trim()} => ${lines.join(' ; ')}`);
        b.click();
        await new Promise((r) => setTimeout(r, 60));
      }
      return out;
    },
    { heading, max },
  );

/**
 * `{ content }` for `open(…, { init })`: farm scope, language, and the answer edits by mode:
 * sum404, field404, orphan404 (first field place an orphan; its return / write-off 404), noPlace (batches without
 * `place`), stockFail (stock 500), noCategory, topazInventory, unknown.
 */
export const initFor = ({ farm = '', lang = '', mode = '' } = {}) => ({
  content: `
    ${farm ? `localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: ${JSON.stringify(farm)} }, version: 1 }));` : ''}
    ${lang ? `localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: ${JSON.stringify(lang)} }, version: 1 }));` : ''}
    const MODE = ${JSON.stringify(mode)};
    if (MODE) {
      const orig = window.fetch.bind(window);
      const fail = (status) => new Response(JSON.stringify({ error: { code: status === 404 ? 'NOT_FOUND' : 'INTERNAL', message: 'gate' } }), { status, headers: { 'content-type': 'application/json' } });
      const edit = async (input, init, fn) => {
        const res = await orig(input, init);
        if (!res.ok) return res;
        const json = await res.clone().json();
        fn(json);
        return new Response(JSON.stringify(json), { status: res.status, headers: { 'content-type': 'application/json' } });
      };
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
        if (MODE === 'sum404' && /\\/v1\\/materials\\/stock-summary/.test(url)) return fail(404);
        if (MODE === 'field404' && /\\/v1\\/materials\\/field\\?/.test(url)) return fail(404);
        if (MODE === 'stockFail' && /\\/v1\\/materials\\/stock\\?/.test(url)) return fail(500);
        if (MODE === 'orphan404' && method === 'POST' && /\\/v1\\/materials\\/field\\/[^/]+\\/(return|write-off)/.test(url)) return fail(404);
        if (MODE === 'orphan404' && /\\/v1\\/materials\\/field\\?/.test(url)) return edit(input, init, (json) => {
          const row = json.data?.[0];
          if (row) { row.isOrphan = true; if (row.places?.[0]) row.places[0].isOrphan = true; }
        });
        if (MODE === 'noPlace' && /\\/v1\\/materials\\/batches\\?/.test(url)) return edit(input, init, (json) => { for (const b of json.data ?? []) delete b.place; });
        if (/\\/v1\\/materials\\/stock\\?/.test(url) && ['noCategory', 'topazInventory', 'unknown'].includes(MODE)) return edit(input, init, (json) => {
          for (const row of json.data ?? []) {
            if (MODE === 'noCategory') delete row.category;
            if (MODE === 'topazInventory' && /Topaz/.test(row.name)) row.category = 'INVENTORY';
            if (MODE === 'unknown' && /Topaz/.test(row.name)) row.category = 'FOO';
          }
        });
        return orig(input, init);
      };
    }`,
});

/** /v1 stock-tab calls, query keys shown (farmId with its value). */
export const stockCalls = (log) =>
  [...new Set(log.reqs.filter((r) => /materials\/(stock|batches|field|stock-summary|catalog)|stock-disposals|\/units/.test(r)))];
