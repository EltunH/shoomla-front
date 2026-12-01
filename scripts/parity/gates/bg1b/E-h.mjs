// Gate BG1b checker E: shared app helpers for the E-* scripts (Registry «Tənzimləmələr», RS4a / RS4b).
// Launch through launchLocked only; MSW state lives in the page, so route moves use the sidebar links (client routing).
import { launchLocked } from './lock.mjs';
import { start, show, wait, toasts, clearToasts, toastAfter, navTo, registryTab, pickFarm, dlg } from '../../s3-rc/rcx-lib.mjs';

export { launchLocked, start, show, wait, toasts, clearToasts, toastAfter, navTo, registryTab, pickFarm, dlg };

export async function openCfg(browser, width, email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/config', width, email);
  await p.getByRole('heading', { name: 'Bağ & Torpaq defaultları' }).waitFor({ timeout: 8000 }).catch(() => undefined);
  await wait(p, 300);
  await trackRequests(p);
  return p;
}

/** Counts and keeps the bodies of PATCH / PUT requests sent by the page. */
export const trackRequests = (p) => p.evaluate(() => {
  window.__req = [];
  const orig = window.fetch;
  window.fetch = (input, init) => {
    const m = (init?.method ?? 'GET').toUpperCase();
    if (m === 'PATCH' || m === 'PUT') window.__req.push(`${m} ${String(input).replace(/^https?:\/\/[^/]+/, '')} ${init?.body ?? ''}`);
    const auth = init?.headers?.get?.('Authorization');
    if (auth) { window.__auth = auth; window.__base = String(input).replace(/\/v1\/.*$/, '/v1'); }
    return orig(input, init);
  };
});
/** A GET through the mock with the app's own token (captured by trackRequests after any app request). */
export const apiGet = (p, path) => p.evaluate(async (path) => {
  const r = await fetch(window.__base + path, { headers: { Authorization: window.__auth, Accept: 'application/json' } });
  return { status: r.status, json: await r.json().catch(() => null) };
}, path);
export const reqs = (p) => p.evaluate(() => window.__req ?? []);
export const resetReqs = (p) => p.evaluate(() => { window.__req = []; });

export const field = (p, label) => p.getByRole('textbox', { name: label, exact: true });
export const value = (p, label) => field(p, label).inputValue();
export const errorOf = (p, label) => field(p, label).evaluate((input) => {
  const id = input.getAttribute('aria-describedby');
  return id ? document.getElementById(id)?.innerText ?? null : null;
});
export const okBtn = (p, label) => p.getByRole('button', { name: `Yadda saxla: ${label}` });

export const style = (loc) => loc.evaluate((e) => {
  const c = getComputedStyle(e); const r = e.getBoundingClientRect();
  return `${(e.innerText ?? e.value ?? '').trim().slice(0, 70).replace(/\n+/g, ' / ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.padding}|${c.borderRadius}|${c.borderTopColor}|${c.cursor}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
});

/** Every row of the settings page: label | description | control text | inputs | groups. */
export const rows = (p) => p.locator('main section > div:not(:first-child)').evaluateAll((a) => a.map((r) => {
  const ps = r.querySelectorAll('p');
  const ctl = r.lastElementChild;
  const inputs = [...ctl.querySelectorAll('input')].map((i) => `${i.type}=«${i.value}»ph«${i.placeholder}»dis=${i.disabled}`);
  const groups = [...ctl.querySelectorAll('[role="group"]')].map((g) => [...g.querySelectorAll('button')].map((b) => `${b.innerText}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}${b.disabled ? '(dis)' : ''}`).join('/'));
  return `${ps[0]?.innerText} || ${ps[1]?.innerText} || ctl«${ctl.innerText.replace(/\n+/g, ' + ')}» ${inputs.join(' ')} ${groups.join(' ; ')} h${Math.round(r.getBoundingClientRect().height)}`;
}));

export const mainLines = (p, re) => p.evaluate(([src, flags]) => {
  const rx = new RegExp(src, flags);
  return (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => rx.test(t));
}, [re.source, re.flags]);

export async function runPart(name, part, fn) {
  if (part !== 'all' && part !== name) return;
  const t0 = Date.now();
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 400)); }
  show(`time ${name}`, `${Math.round((Date.now() - t0) / 1000)} s`);
}
