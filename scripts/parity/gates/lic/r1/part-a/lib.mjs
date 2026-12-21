// LIC2 group gate round 1, part A helpers (docs/inventory/gates/lic2-group.part-a.md). Mock app :5173 must be running.
// In-page fetch interception (MSW's service worker hides requests from page.route): rules delay or answer an error;
// every platform write / payments read is logged with its body.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

export { chromium };
export const APP = 'http://localhost:5173';
export const OUT = new URL('./out/', import.meta.url);
mkdirSync(OUT, { recursive: true });
export const save = (name, data) => writeFileSync(new URL(name, OUT), JSON.stringify(data, null, 2));
export const png = (name) => decodeURIComponent(new URL(name, OUT).pathname.slice(1));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export async function newPage(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(() => {
    const gate = { rules: [], calls: [] };
    window.__gate = gate;
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init.method || (typeof input === 'string' ? 'GET' : input.method) || 'GET').toUpperCase();
      if (/\/payments|\/farm-limit|\/void/.test(url)) gate.calls.push({ method, url: url.replace(/^.*\/platform/, ''), body: init.body || null });
      for (const rule of [...gate.rules]) {
        if (rule.method !== method || !new RegExp(rule.url).test(url)) continue;
        if (rule.once) gate.rules.splice(gate.rules.indexOf(rule), 1);
        if (rule.delay) await new Promise((resolve) => setTimeout(resolve, rule.delay));
        if (rule.status)
          return new Response(
            JSON.stringify({ error: { code: rule.code || 'INTERNAL', message: 'gate', requestId: 'gate', ...(rule.extra || {}) } }),
            { status: rule.status, headers: { 'content-type': 'application/json' } },
          );
      }
      return orig(input, init);
    };
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  return { context, page };
}

export async function signIn(page) {
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
}

/** Full navigation (resets the in-memory mock). */
export async function profileTab(page, orgId) {
  await page.goto(`${APP}/platform/customers/${orgId}`);
  await page.getByRole('tablist').waitFor();
  await wait(600);
  await page.getByRole('tab', { name: 'Lisenziya' }).click();
  await wait(900);
}

export const addRule = (page, rule) => page.evaluate((r) => window.__gate.rules.push(r), rule);
export const calls = (page) => page.evaluate(() => window.__gate.calls.map((c) => ({ ...c })));
export const clearCalls = (page) => page.evaluate(() => { window.__gate.calls.length = 0; });
export const writes = async (page) => (await calls(page)).filter((c) => c.method !== 'GET');

export const cells = (page) =>
  page.evaluate(() => {
    const grid = [...document.querySelectorAll('*')].find((d) => [...d.children].some((c) => c.textContent.startsWith('Ödənilib (tarixə qədər)') && c.children.length === 2));
    if (!grid) return null;
    return [...grid.children].map((c) => {
      const b = c.getBoundingClientRect();
      return { label: c.children[0]?.textContent, value: c.children[1]?.textContent, x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width) };
    });
  });

export const meta = (page) =>
  page.evaluate(() => [...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => /^Müştəri /.test(t ?? '')) ?? null);

export const dialogInfo = (page) =>
  page.evaluate(() => {
    const dlgs = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
    const dlg = dlgs[dlgs.length - 1];
    if (!dlg) return null;
    const box = (el) => {
      const b = el.getBoundingClientRect();
      return { x: Math.round(b.left), r: Math.round(window.innerWidth - b.right), w: Math.round(b.width), h: Math.round(b.height) };
    };
    return {
      count: dlgs.length,
      card: box(dlg),
      title: dlg.querySelector('h2')?.textContent,
      alert: [...dlg.querySelectorAll('[role="alert"]')].map((a) => a.textContent),
      fieldErrors: [...dlg.querySelectorAll('[id$="-error"], .text-danger')].map((a) => a.textContent).filter(Boolean),
      inputs: [...dlg.querySelectorAll('input,textarea')].map((i) => ({ label: i.labels?.[0]?.textContent, type: i.type, value: i.value, max: i.max || null, placeholder: i.placeholder || null, inputMode: i.inputMode || null, ...box(i) })),
      buttons: [...dlg.querySelectorAll('button')].map((b) => ({ text: b.textContent?.trim(), disabled: b.disabled, busy: b.getAttribute('aria-busy'), ...box(b) })),
      text: dlg.textContent,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

export const toasts = async (page, ms = 400) => {
  await wait(ms);
  return page.locator('[data-sonner-toast], [role="status"], [role="region"] li').allInnerTexts();
};
export const seen = async (page, text) => (await page.getByText(text).count()) > 0;

export const dialogCount = (page) => page.locator('[role="dialog"],[role="alertdialog"]').count();
export const asks = async (page) => (await page.getByText('Yazdıqlarınız yadda saxlanmayıb').count()) > 0;
