// S3 group LF (land, field-work and materials leftovers) step 1: shared prototype helpers for the lf<n>-proto.mjs
// scripts. The prototype is opened with the owner's data (SHOOMLA_OWNER_DATA), seeded once per tab, so a write a
// script makes (a term toggle) stays in the throw-away browser context. Never resized: a new page per width.
// Prototype served at http://127.0.0.1:8090 from `sources/` (repo CLAUDE.md).
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

export { chromium };
export const PROTO_URL = 'http://127.0.0.1:8090/agri%20FMS.dc.html';
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
export const wait = (p, ms = 400) => p.waitForTimeout(ms);

/** Owner-data logins (QA users from the owner export; Sahib needs no password typed). */
export const LOGINS = {
  sahib: 'sahib@agroshefa.az',
  operator: 'kamran@agroshefa.az',
  muhasib: 'test@agroshefa.az',
  qaOperator: 'qa-operator@qa.az',
  qaAqronom: 'qa-aqronom@qa.az',
  qaBaxis: 'qa-baxis@qa.az',
  qaMuhasib: 'qa-muhasib@qa.az',
};

function ownerSeed() {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  return Object.fromEntries(
    Object.entries(data)
      .filter(([k]) => k !== '_export')
      .map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]),
  );
}

/** A new prototype page, logged in as `email`. Browser alert / confirm dialogs are dismissed and logged. */
export async function openAs(browser, width, email = LOGINS.sahib) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, ownerSeed());
  const p = await context.newPage();
  p.on('dialog', async (d) => { console.log(`BROWSER ${d.type()} dismissed: ${d.message()}`); await d.dismiss(); });
  await p.goto(PROTO_URL);
  await p.locator('input').first().fill(email);
  if (email !== LOGINS.sahib) await p.locator('input[type=password]').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

export const navs = (p) => p.locator('.agri-nav').allInnerTexts();

/** Sidebar item; below 820 the phone menu opens first (P:8519). */
export async function nav(p, width, label) {
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
  await p.locator('.agri-nav', { hasText: label }).click();
  await wait(p, 900);
}

/** Header orchard switcher. */
export async function farm(p, width, name) {
  await p.locator('header button, button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|QA-SEZON|Test/ }).first().click();
  await wait(p, 400);
  const row = p.locator('div.agri-row:visible').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) });
  if (await row.count()) await row.first().click();
  else await p.locator(`text="${name}" >> visible=true`).last().click();
  await wait(p, 900);
  if (width < 820) await p.keyboard.press('Escape');
}

/** Visible lines of the main area. */
export const mainLines = (p, n = 80) =>
  p.evaluate((n) => (document.querySelector('main') ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);

/** Toast stack texts (P:4014: the fixed column, z 130). */
export const toasts = (p) =>
  p.evaluate(() => {
    const stack = [...document.querySelectorAll('div')].find((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && c.zIndex === '130'; });
    return stack ? [...stack.children].map((e) => e.innerText.trim()).filter(Boolean) : [];
  });

/** The top `.agri-modal-card`: box, text lines, buttons. */
export const modal = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!card) return null;
    const r = card.getBoundingClientRect();
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      z: getComputedStyle(card.parentElement).zIndex,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      buttons: [...card.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim() || b.title),
    };
  });

/** The drawer panel (`.agri-drawer-head` + body): box, head, body lines, selects with disabled flag. */
export const drawer = (p) =>
  p.evaluate(() => {
    const head = document.querySelector('.agri-drawer-head');
    if (!head) return null;
    const panel = head.parentElement;
    const r = panel.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      head: head.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      text: panel.querySelector('.agri-drawer-body')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      selects: [...panel.querySelectorAll('select')].filter(vis).map((s) => `${s.disabled ? 'DISABLED ' : ''}${s.value} | ${[...s.options].map((o) => o.text).join(' / ')}`),
    };
  });

/** Elements whose own text matches `re`: tag, text, box and a few computed styles. */
export const styleOf = (p, re, props = ['fontSize', 'fontWeight', 'color', 'backgroundColor']) =>
  p.evaluate(({ src, props }) => {
    const re = new RegExp(src);
    return [...document.querySelectorAll('body *')]
      .filter((e) => e.offsetParent && re.test((e.innerText || '').trim()) && ![...e.children].some((c) => re.test((c.innerText || '').trim())))
      .slice(0, 6)
      .map((e) => {
        const c = getComputedStyle(e), r = e.getBoundingClientRect();
        return [e.tagName, (e.innerText || '').trim().slice(0, 120), `${Math.round(r.width)}x${Math.round(r.height)}`, e.title || '', ...props.map((k) => c[k])];
      });
  }, { src: re.source, props });
