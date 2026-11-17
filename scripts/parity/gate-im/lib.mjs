// Gate IM (round 1) helpers: app (MSW) and prototype pages, the import modal measured, outputs held in memory and
// written only after the browser closes (a write into the repo during a run can reload the dev server).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, openApp, APP_URL } from '../proto.mjs';

export { chromium, openApp, APP_URL };
// GATE_OUT: another folder for a re-run (the round 1 fixes write to out/fix, the round 1 evidence stays).
export const OUT = process.env.GATE_OUT ?? 'scripts/parity/gate-im/out';

const lines = [];
export const show = (tag, v) => {
  const line = `${tag}: ${JSON.stringify(v)}`;
  lines.push(line);
  console.log(line);
};
const files = [];
export const keepFile = (name, buffer) => files.push([name, buffer]);
export function flush(name) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${name}`, `${lines.join('\n')}\n`);
  for (const [file, buffer] of files) writeFileSync(`${OUT}/${file}`, buffer);
}

/** The open app dialog measured: card, overlay, rows, counts, buttons, focus. */
export const appModal = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    if (!card) return null;
    const box = (e) => {
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`;
    };
    const prevHead = [...card.querySelectorAll('span')].find((e) => e.innerText === 'ÖNİZLƏMƏ');
    const counts = prevHead?.nextElementSibling?.innerText ?? null;
    const list = card.querySelector('ul');
    const rows = list ? [...list.children].map((r) => r.innerText.replace(/\s+/g, ' ').trim()) : [];
    const err = prevHead?.parentElement?.nextElementSibling;
    const save = [...card.querySelectorAll('button')].find((b) => /^Yaz — /.test(b.innerText.trim()));
    const selects = [...card.querySelectorAll('select')].map((s) => `${s.labels?.[0]?.innerText}=${s.options[s.selectedIndex]?.text}`);
    const ae = document.activeElement;
    return {
      card: box(card),
      title: card.querySelector('h2')?.innerText ?? null,
      counts,
      n: rows.length,
      rows,
      error: err && err.tagName === 'P' ? err.innerText : null,
      save: save ? { text: save.innerText.trim(), disabled: save.disabled, bg: getComputedStyle(save).backgroundColor, cursor: getComputedStyle(save).cursor } : null,
      map: selects,
      empty: [...card.querySelectorAll('p')].some((e) => /^Hələ data yoxdur/.test(e.innerText)),
      focus: ae ? `${ae.tagName} ${ae.getAttribute('aria-label') || ae.innerText?.slice(0, 25) || ae.type || ''}` : null,
    };
  });

export const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-sonner-toast], [role="status"], [role="alert"]')]
      .map((e) => e.innerText.trim())
      .filter(Boolean),
  );

export async function farmSwitch(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Sezon Bağı|Böyük Bağ|Test Bağı/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(900);
}

/**
 * A runtime MSW override inside the app (Playwright routes do not see requests the service worker answers): `mode`
 * dry500 | write500 | writeError (network error) | writeDelay (1500 ms, then the real handler) | get500.
 */
export async function mswUse(p, method, path, mode) {
  return p.evaluate(
    async ({ method, path, mode }) => {
      const src = await (await fetch('/src/mocks/handlers/parties.ts')).text();
      const url = /from\s+["'](\/node_modules\/\.vite\/deps\/msw\.js[^"']*)["']/.exec(src)?.[1];
      const { http, HttpResponse } = await import(url);
      const main = await (await fetch('/src/main.tsx')).text();
      const browserUrl = /import\(["'](\/src\/mocks\/browser\.ts[^"']*)["']\)/.exec(main)?.[1];
      const { worker } = await import(browserUrl);
      worker.use(
        http[method](`*${path}`, async ({ request }) => {
          const body = method === 'post' ? await request.clone().json().catch(() => ({})) : {};
          const fail = () => HttpResponse.json({ error: { code: 'INTERNAL', message: 'gate boom' } }, { status: 500 });
          if (mode === 'get500') return fail();
          if (mode === 'dry500' && body.dryRun) return fail();
          if (mode === 'write500' && !body.dryRun) return fail();
          if (mode === 'writeError' && !body.dryRun) return HttpResponse.error();
          if (mode === 'writeDelay' && !body.dryRun) await new Promise((r) => setTimeout(r, 1500));
          return undefined;
        }),
      );
      return { url, browserUrl };
    },
    { method, path, mode },
  );
}
export const mswReset = (p) =>
  p.evaluate(async () => {
    const main = await (await fetch('/src/main.tsx')).text();
    const browserUrl = /import\(["'](\/src\/mocks\/browser\.ts[^"']*)["']\)/.exec(main)?.[1];
    const { worker } = await import(browserUrl);
    worker.resetHandlers();
  });

/** In-app navigation (a page load would reset the MSW data): the sidebar link of a module. */
export async function nav(p, name) {
  await p.getByRole('link', { name, exact: true }).first().click();
  await p.locator('main h1').first().waitFor();
  await p.waitForTimeout(1200);
}

/** Reads a Playwright download into memory. */
export async function readDownload(d) {
  const stream = await d.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}
