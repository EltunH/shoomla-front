// A3-PR R: the replant dialog on the app (Əkmələr › Alma «1-ci kvartal» › Tarixçə). The prototype side is
// scripts/parity/m1-plantings/loss-replant-delete.mjs parts A (blocked) and B (open form).
// Usage: node scripts/parity/a3-pr/replant.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { open, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

const dialog = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card = document.querySelector('[role="dialog"]');
    if (!vis(card)) return null;
    const r = card.getBoundingClientRect();
    const c = getComputedStyle(card.parentElement);
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)} overlay ${c.backgroundColor}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...card.querySelectorAll('input')].filter(vis).map((i) => `${i.type}=${i.value}`),
      buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => {
        const s = getComputedStyle(b);
        return `${b.innerText.trim()} ${s.backgroundColor} ${s.cursor} h${Math.round(b.getBoundingClientRect().height)}${b.disabled ? ' disabled' : ''}`;
      }),
    };
  });
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('li, div')]
      .filter((e) => e.getClientRects().length && !e.closest('[role="dialog"]') && /^(✓|!)?\s*(Yenidən əkin yazıldı|Yadda saxlanıldı)/.test(e.innerText.trim()) && e.children.length < 4)
      .map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
  );
const set = async (loc, v) => {
  await loc.fill(v);
  await loc.page().waitForTimeout(200);
};

try {
  const p = await open(browser, 'app', width, {});
  await p.goto('http://localhost:5173/plantings?parcel=f1k1&tab=history');
  await p.waitForTimeout(1200);
  const replant = () => p.getByRole('button', { name: /^Yenidən əkin$/ });
  await replant().first().click();
  await p.waitForTimeout(700);
  show('R1 open Fuji', await dialog(p));
  // YPOS=<file>: an expression returning the element offsets from the card top.
  if (process.env.YPOS) show('R1 ypos', await p.evaluate(readFileSync(process.env.YPOS, 'utf8')));
  const qty = p.locator('[role="dialog"] input[type="number"]');
  const date = p.locator('[role="dialog"] input[type="date"]');
  for (const v of ['', '0', '-1', '1.5', '141', '140']) {
    await set(qty, v);
    const d = await dialog(p);
    show(`R2 qty «${v}»`, { err: d.text.filter((t) => /Maksimum|gələcəkdə/.test(t)), save: d.buttons.at(-1) });
  }
  for (const v of ['2099-01-01', '']) {
    await set(date, v);
    const d = await dialog(p);
    show(`R3 date «${v}»`, { err: d.text.filter((t) => /Maksimum|gələcəkdə/.test(t)), save: d.buttons.at(-1) });
  }
  await p.getByRole('button', { name: /^İmtina$/ }).click();
  await p.waitForTimeout(300);
  await replant().first().click();
  await p.waitForTimeout(600);
  show('R4 reopen inputs', (await dialog(p)).inputs);
  await set(p.locator('[role="dialog"] input[type="number"]'), '25');
  await p.getByRole('button', { name: /^Əkildi qeyd et$/ }).dblclick();
  await p.waitForTimeout(500);
  show('R5 toasts after save (dblclick)', await toasts(p));
  show('R5 open after save', Boolean(await dialog(p)));
  await replant().first().click();
  await p.waitForTimeout(700);
  show('R6 open Rozblov (blocked)', await dialog(p));
  await p.getByRole('button', { name: /^Yeri doldurulub — işarələ$/ }).click();
  await p.waitForTimeout(500);
  show('R7 toasts after mark', await toasts(p));
  show('R7 stamps', await p.getByText(/→ yeri doldurulub/).count());
} finally {
  await browser.close();
}
