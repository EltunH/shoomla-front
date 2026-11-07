// A3-PR V: the loss void dialog on the app (Əkmələr › Alma «1-ci kvartal» › Tarixçə). The prototype side is
// scripts/parity/m1-plantings/loss-replant-delete.mjs part C.
// Usage: node scripts/parity/a3-pr/void.mjs [width]
import { chromium } from '@playwright/test';
import { open, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const TRASH = 'Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır';

const dialog = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card = document.querySelector('[role="dialog"]');
    if (!vis(card)) return null;
    const r = card.getBoundingClientRect();
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)} overlay ${getComputedStyle(card.parentElement).backgroundColor}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...card.querySelectorAll('input')].filter(vis).map((i) => `${i.value}|${i.placeholder}`),
      buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => {
        const s = getComputedStyle(b);
        return `${b.innerText.trim()} ${s.backgroundColor} ${s.cursor} h${Math.round(b.getBoundingClientRect().height)}`;
      }),
    };
  });
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('li, div, span, p')]
      .filter((e) => e.getClientRects().length && !e.closest('[role="dialog"]') && /(Ləğv səbəbini yazın|Yadda saxlanıldı)/.test(e.innerText) && ![...e.children].some((c) => /(Ləğv səbəbini yazın|Yadda saxlanıldı)/.test(c.innerText)))
      .map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
  );

try {
  const p = await open(browser, 'app', width, {});
  await p.goto('http://localhost:5173/plantings?parcel=f1k1&tab=history');
  await p.waitForTimeout(1200);
  const trash = () => p.getByRole('button', { name: TRASH });
  show('V0 trash icons', await trash().count());
  await trash().first().click();
  await p.waitForTimeout(500);
  show('V1 open', await dialog(p));
  const reason = p.locator('[role="dialog"] input');
  for (const v of ['', 'abcd', '   abcd   ']) {
    await reason.fill(v);
    await p.getByRole('button', { name: /^Ləğv et$/ }).click();
    await p.waitForTimeout(300);
    show(`V2 reason «${v}»`, { toasts: await toasts(p), open: Boolean(await dialog(p)) });
    await p.waitForTimeout(1200);
  }
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('V3 after Escape open', Boolean(await dialog(p)));
  await trash().first().click();
  await p.waitForTimeout(400);
  show('V4 reopen reason', (await dialog(p)).inputs);
  await p.locator('[role="dialog"] input').fill('  abcde  ');
  await p.getByRole('button', { name: /^Ləğv et$/ }).dblclick();
  await p.waitForTimeout(600);
  show('V5 toasts after void', await toasts(p));
  show('V5 open after void', Boolean(await dialog(p)));
  show('V6 trash icons after', await trash().count());
} finally {
  await browser.close();
}
