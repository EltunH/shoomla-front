// Group BW slice BW6 (docs/inventory/drafts/bw6-password-set.md P-1 .. P-21, P-23; owner Q457 a, Q473 .. Q477 a): the
// password-set page `/parol-teyin-et?token=`. Measured on http://localhost:5173 (dev server: npx vite). The prototype
// has no such screen (draft «Prototype facts»), so the frame is compared with the app's own /forgot-password (form) and
// its «E-poçt göndərildi» tile (result tiles). Seeded mock links: demo-invite-aysel (72 h), demo-expired, unknown abc.
// A wrapper around window.fetch (init script) logs every reset-password call (body, Authorization, URL) and, when the
// script asks for it, holds one call (busy state), answers 429 / 500 or fails it as a network error (P-16 .. P-18).
// At 390 the context is a touch phone (coarse pointer, as the mobile rule's 44px).
// Usage: node scripts/parity/s3-bw/bw6-app.mjs [width] > scripts/parity/s3-bw/out/bw6-app-<width>.txt
import { APP_URL, chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 768;
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

const LINK = '/parol-teyin-et?token=demo-invite-aysel';

const fetchPatch = () => {
  window.__bw6 = { log: [], mode: null };
  const original = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    if (/\/auth\/(refresh|logout)$/.test(new URL(url, location.href).pathname)) {
      window.__bw6.log.push({ url, side: true });
    }
    if (url.includes('/auth/reset-password')) {
      const headers = new Headers(init.headers);
      window.__bw6.log.push({ url, body: init.body, auth: headers.get('Authorization') });
      const mode = window.__bw6.mode;
      window.__bw6.mode = null;
      if (mode === 'hold') await new Promise((resolve) => setTimeout(resolve, 1500));
      if (mode === 'network') throw new TypeError('Failed to fetch');
      if (mode === '429' || mode === '500') {
        const code = mode === '429' ? 'RATE_LIMITED' : 'INTERNAL';
        return new Response(JSON.stringify({ error: { code, message: 'live run', requestId: 'live' } }), {
          status: Number(mode),
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
    return original(input, init);
  };
};

const newPage = async () => {
  const context = await browser.newContext({
    viewport: { width, height: phone ? 844 : 900 },
    ...(phone ? { isMobile: true, hasTouch: true } : {}),
  });
  await context.addInitScript(fetchPatch);
  return context.newPage();
};
const open = async (p, path) => {
  await p.goto(APP_URL + path);
  await p.waitForLoadState('networkidle');
  await wait(p, 600);
};
/** Client-side navigation (keeps the page and its mock database). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 900);
};
const resets = (p) => p.evaluate(() => window.__bw6.log.filter((e) => !e.side));
const sideCalls = (p) => p.evaluate(() => window.__bw6.log.filter((e) => e.side).length);
const setMode = (p, mode) => p.evaluate((m) => (window.__bw6.mode = m), mode);
const NEW = 'Yeni parol';
const CONFIRM = 'Parolu təkrarla';
const SUBMIT = 'Parolu təyin et';
const fill = async (p, a, b = a) => {
  await p.getByLabel(NEW, { exact: true }).fill(a);
  await p.getByLabel(CONFIRM, { exact: true }).fill(b);
};

/** What the page shows: heading, texts, fields (value, type, autocomplete, description), alerts, button, links. */
const view = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main');
    const fields = [...main.querySelectorAll('input')].map((i) => ({
      label: main.querySelector(`label[for="${i.id}"]`)?.innerText.trim(),
      value: i.value,
      type: i.type,
      autocomplete: i.autocomplete,
      description: (i.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.innerText.trim())
        .join(' | '),
    }));
    const button = main.querySelector('button[type=submit]');
    return {
      url: location.pathname + location.search,
      h1: main.querySelector('h1')?.innerText.trim(),
      texts: [...main.querySelectorAll('p')].map((e) => e.innerText.trim()).filter(Boolean),
      fields,
      alerts: [...main.querySelectorAll('[role=alert]')].map((e) => e.innerText.trim()),
      callouts: [...main.querySelectorAll('.rounded-callout')].map((e) => e.innerText.trim()),
      button: button && {
        text: button.innerText.trim(),
        disabled: button.disabled,
        busy: button.getAttribute('aria-busy'),
      },
      links: [...main.querySelectorAll('a')].map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href')}`),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });

/** Rects of the frame parts and the vertical gaps between them; font sizes of title and text. */
const geometry = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main');
    const box = (e) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const column = main.querySelector('main > div');
    const parts = {
      column: column,
      back: main.querySelector('form a, .text-center a:not([class*=rounded])'),
      tile: main.querySelector('.text-center > span'),
      h1: main.querySelector('h1'),
      text: main.querySelector('h1 + p'),
      callout: main.querySelector('.rounded-callout'),
      input1: main.querySelectorAll('input')[0],
      input2: main.querySelectorAll('input')[1],
      button: main.querySelector('button[type=submit], .text-center a[class*=rounded]'),
      footer: column?.lastElementChild,
      aside: document.querySelector('aside'),
    };
    const out = {};
    for (const [key, e] of Object.entries(parts)) if (e) out[key] = box(e);
    const h1 = parts.h1 && getComputedStyle(parts.h1);
    const text = parts.text && getComputedStyle(parts.text);
    out.fonts = { h1: h1 && `${h1.fontSize}/${h1.fontWeight}`, text: text && `${text.fontSize}/${text.lineHeight}` };
    const tiled = Boolean(out.tile);
    const order = (tiled ? ['tile', 'h1', 'text', 'button', 'back', 'footer'] : ['back', 'h1', 'text', 'callout', 'input1', 'input2', 'button', 'footer']).filter((k) => out[k]);
    out.gaps = order.slice(1).map((k, i) => {
      const prev = out[order[i]];
      return `${order[i]}->${k} ${out[k].y - (prev.y + prev.h)}`;
    });
    out.overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    return out;
  });

show('width', width);

// Reference frame: the app's own /forgot-password form and its sent tile.
await step('REF forgot', async () => {
  const p = await newPage();
  await open(p, '/forgot-password');
  show('REF forgot form geometry', await geometry(p));
  await p.getByLabel('E-poçt').fill('qa@shoomla.az');
  await p.getByRole('button', { name: 'Bərpa linki göndər' }).click();
  await wait(p, 800);
  show('REF forgot sent-tile geometry', await geometry(p));
  await p.context().close();
});

// P-1 .. P-9, P-11, P-10 on one page (one mock database).
await step('P-1 .. P-11', async () => {
  const p = await newPage();
  await open(p, LINK);
  show('P-1 view', await view(p));
  show('P-1 requests on open', (await resets(p)).length);
  show('P-1 geometry', await geometry(p));

  await p.getByRole('button', { name: SUBMIT }).click();
  await wait(p);
  show('P-3 empty submit', { alerts: (await view(p)).alerts, fields: (await view(p)).fields, requests: (await resets(p)).length });

  await p.reload();
  await p.waitForLoadState('networkidle');
  await wait(p, 600);
  await p.getByLabel(NEW, { exact: true }).focus();
  await p.keyboard.press('Tab');
  await p.keyboard.press('Tab');
  await wait(p);
  show('P-4 focus Tab Tab', { alerts: (await view(p)).alerts, focused: await p.evaluate(() => document.activeElement?.innerText || document.activeElement?.tagName) });

  await fill(p, 'abc1234');
  await p.getByRole('button', { name: SUBMIT }).click();
  await wait(p);
  show('P-5 seven characters', { fields: (await view(p)).fields, requests: (await resets(p)).length });
  show('P-5 geometry', await geometry(p));

  await fill(p, 'bagbag2026', 'bagbag2025');
  await p.getByRole('button', { name: SUBMIT }).click();
  await wait(p);
  show('P-6 mismatch', { fields: (await view(p)).fields, requests: (await resets(p)).length });

  // P-15 on the real mock policy: 37 × «ə» = 74 bytes.
  await fill(p, 'ə'.repeat(37));
  await p.getByRole('button', { name: SUBMIT }).click();
  await wait(p, 800);
  const v15 = await view(p);
  show('P-15 74 bytes', { fields: v15.fields.map((f) => ({ ...f, value: `${f.value.length} chars` })), button: v15.button, callouts: v15.callouts, h1: v15.h1 });

  // P-7 / P-8: held answer, then a double click and Enter twice during it.
  await fill(p, 'bagbag2026');
  await setMode(p, 'hold');
  const before = (await resets(p)).length;
  await p.getByRole('button', { name: SUBMIT }).dblclick();
  await wait(p, 150);
  show('P-7 busy', (await view(p)).button);
  await p.getByLabel(CONFIRM, { exact: true }).press('Enter');
  await p.getByLabel(CONFIRM, { exact: true }).press('Enter');
  await wait(p, 1800);
  const sent = (await resets(p)).slice(before);
  show('P-7 / P-8 requests', sent.map((e) => ({ body: e.body, auth: e.auth })));

  const v9 = await view(p);
  show('P-9 view', v9);
  show('P-9 geometry', await geometry(p));
  show('P-9 session cookie', await p.evaluate(() => sessionStorage.getItem('shoomla.mock.refresh-cookie')));
  const lengthBefore = await p.evaluate(() => history.length);
  await p.getByRole('link', { name: 'Daxil ol' }).click();
  await wait(p, 800);
  show('P-9 after «Daxil ol»', { url: await p.evaluate(() => location.pathname), h1: (await view(p)).h1, historyLength: `${lengthBefore} -> ${await p.evaluate(() => history.length)}` });

  // P-11: the same (used) link again on this page.
  await go(p, LINK);
  const sideBefore11 = await sideCalls(p);
  await fill(p, 'bagbag2027');
  await p.getByRole('button', { name: SUBMIT }).click();
  await wait(p, 800);
  show('P-11 used link', await view(p));
  show('P-11 geometry', await geometry(p));
  show('P-14 refresh / logout calls after the submit', (await sideCalls(p)) - sideBefore11);

  // P-10: the invited user signs in with the new password.
  await go(p, '/login');
  await p.getByLabel('E-poçt').fill('aysel@shoomla.az');
  await p.getByLabel('Parol', { exact: true }).fill('bagbag2026');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
  show('P-10 aysel signed in', { url: await p.evaluate(() => location.pathname) });
  await p.context().close();
});

// P-2: no token, empty token.
for (const path of ['/parol-teyin-et', '/parol-teyin-et?token=']) {
  await step(`P-2 ${path}`, async () => {
    const p = await newPage();
    await open(p, path);
    show(`P-2 ${path}`, { ...(await view(p)), requests: (await resets(p)).length });
    await p.context().close();
  });
}

// P-12, P-13, P-14: expired and unknown links.
for (const token of ['demo-expired', 'abc']) {
  await step(`refused ${token}`, async () => {
    const p = await newPage();
    await open(p, `/parol-teyin-et?token=${token}`);
    const sideBefore = await sideCalls(p);
    await fill(p, 'bagbag2026');
    await p.getByRole('button', { name: SUBMIT }).click();
    await wait(p, 800);
    show(`P-12/13 ${token}`, await view(p));
    show(`P-14 ${token} refresh / logout calls after the submit`, (await sideCalls(p)) - sideBefore);
    await p.context().close();
  });
}

// P-16 .. P-18: 429, network failure, 500; each followed by a real submit.
for (const mode of ['429', 'network', '500']) {
  await step(`error ${mode}`, async () => {
    const p = await newPage();
    await open(p, LINK);
    await fill(p, 'bagbag2026');
    await setMode(p, mode);
    await p.getByRole('button', { name: SUBMIT }).click();
    await wait(p, 600);
    const v = await view(p);
    show(`P-16..18 ${mode}`, { callouts: v.callouts, fields: v.fields, button: v.button });
    if (mode === '429') show('P-16/18 callout geometry', await geometry(p));
    await p.getByRole('button', { name: SUBMIT }).click();
    await wait(p, 800);
    show(`P-16..18 ${mode} then submit`, { h1: (await view(p)).h1, requests: (await resets(p)).length });
    await p.context().close();
  });
}

// P-19: EN.
await step('P-19', async () => {
  const p = await newPage();
  await open(p, LINK);
  await fill(p, 'bagbag2026', 'bagbag20');
  await p.getByRole('button', { name: 'Dili dəyiş' }).click();
  await wait(p, 600);
  show('P-19 EN', await view(p));
  await p.context().close();
});

// P-20: signed in as sahib@, the page still shows; after success «Daxil ol» goes on to the dashboard.
await step('P-20', async () => {
  const p = await openApp(browser, '/login', width, phone ? 844 : 900);
  await wait(p, 800);
  const start = await p.evaluate(() => location.pathname);
  await go(p, LINK);
  const v = await view(p);
  show('P-20 signed in, open link', { from: start, url: v.url, h1: v.h1 });
  await fill(p, 'bagbag2026');
  await p.getByRole('button', { name: SUBMIT }).click();
  await wait(p, 800);
  await p.getByRole('link', { name: 'Daxil ol' }).click();
  await wait(p, 1200);
  show('P-20 after «Daxil ol»', { url: await p.evaluate(() => location.pathname) });
  await p.context().close();
});

// P-21: the token exactly as read from the URL.
await step('P-21', async () => {
  const p = await newPage();
  await open(p, `/parol-teyin-et?token=${encodeURIComponent(' Ab+c/=Z ')}`);
  show('P-21 inputs', (await view(p)).fields.map((f) => `${f.type} ${f.autocomplete}`));
  await fill(p, 'bagbag2026');
  await p.getByRole('button', { name: SUBMIT }).click();
  await wait(p, 800);
  show('P-21 sent', (await resets(p)).map((e) => e.body));
  show('P-21 then', (await view(p)).h1);
  await p.context().close();
});

await browser.close();
