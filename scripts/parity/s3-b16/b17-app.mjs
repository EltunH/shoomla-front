// S3 B17 own live run (docs/inventory/drafts/land-delete-archive-b17.md): «Sil» on a linked kvartal (archive dialog,
// counts, reason states, a short-reason click, a trimmed archive), the archive section (head, sub-line, reason,
// restore after the confirm), a reader's note, and a hard delete of the unlinked f2k4 («Blok»). Writes go to the MSW
// memory of the page only. Usage: node scripts/parity/s3-b16/b17-app.mjs [width]
import { writeFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const log = [];
const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

const dialog = (p) =>
  p.getByRole('dialog').evaluate((d) => {
    const r = d.getBoundingClientRect();
    const btns = [...d.querySelectorAll('button')].map((b) => {
      const s = getComputedStyle(b);
      return `${b.innerText.trim()} bg ${s.backgroundColor} cursor ${s.cursor} h ${Math.round(b.getBoundingClientRect().height)} aria-disabled=${b.getAttribute('aria-disabled')}`;
    });
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.replace(/\n+/g, ' | '), btns };
  });
const section = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('details');
    if (!d) return null;
    const s = d.querySelector('summary');
    return {
      head: s.innerText.replace(/\n/g, ' | '),
      headStyle: `${getComputedStyle(s).backgroundColor} h ${Math.round(s.getBoundingClientRect().height)}`,
      rows: [...d.querySelectorAll('[data-testid="archived-row"]')].map((r) => r.innerText.replace(/\n/g, ' | ')),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
const sil = (p) => p.getByRole('button', { name: 'Sil', exact: true }).first();

try {
  const p = await openApp(browser, '/orchards/f1k1', width, 900);
  await sil(p).click();
  await p.getByRole('dialog').waitFor();
  await p.waitForTimeout(500);
  say('archive dialog (empty reason)', await dialog(p));
  const box = p.getByRole('dialog').getByRole('textbox');
  await box.fill(' ab ');
  await p.waitForTimeout(400);
  say('reason « ab »', (await dialog(p)).btns);
  // Playwright skips an aria-disabled button; a user's click reaches it (the toast tells why).
  await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click({ force: true });
  await p.waitForTimeout(400);
  say('short click toast', await p.locator('[data-toast]').allInnerTexts());
  await box.fill(' sınaq ');
  // The button colour has a 150 ms transition.
  await p.waitForTimeout(400);
  say('reason « sınaq »', (await dialog(p)).btns);
  await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
  await p.waitForURL((u) => !u.pathname.includes('f1k1'));
  await p.waitForTimeout(900);
  say('after archive url', p.url());
  say('toasts', await p.locator('[data-toast]').allInnerTexts());
  await p.locator('details summary').click();
  await p.waitForTimeout(300);
  say('section', await section(p));
  await p.getByRole('button', { name: 'Geri qaytar' }).first().click();
  await p.getByRole('dialog').waitFor();
  say('restore confirm', (await dialog(p)).text);
  await p.getByRole('dialog').getByRole('button', { name: 'Geri qaytar' }).click();
  await p.waitForTimeout(1200);
  say('after restore toasts', await p.locator('[data-toast]').allInnerTexts());
  say('section after restore', await section(p));

  // A reader: archive f1k2 as the owner first, then read the section as Baxış in the same page memory is not
  // possible (a new context is a new mock), so the reader runs on a fresh archive made by the owner there.
  await p.goto(p.url().replace(/\/orchards.*/, '/orchards/f2k4'));
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
  await p.waitForTimeout(1200);
  await sil(p).click();
  await p.getByRole('dialog').waitFor();
  await p.waitForTimeout(400);
  say('delete dialog f2k4', await dialog(p));
  await p.getByRole('dialog').getByRole('button', { name: 'Sil' }).click();
  await p.waitForURL((u) => !u.pathname.includes('f2k4'));
  await p.waitForTimeout(900);
  say('after delete url', p.url());
  say('after delete toasts', await p.locator('[data-toast]').allInnerTexts());
  say('f2k4 link left', await p.getByRole('link', { name: '4-cü blok' }).count());

  const v = await openApp(browser, '/orchards', width, 900, 'baxis@shoomla.az');
  await v.waitForTimeout(1200);
  say('reader section (no archive in a fresh mock)', await section(v));
} catch (error) {
  say('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  const out = new URL(`./out/b17-app-${width}.txt`, import.meta.url);
  writeFileSync(out, `${log.join('\n')}\n`);
  console.log(log.join('\n'));
}
