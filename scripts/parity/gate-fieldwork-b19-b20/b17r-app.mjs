// Group gate B19 + B20 (copy of s3-b19/b17r-app.mjs, output in this folder). S3 B17r live run (docs/inventory/drafts/land-term-texts-b17r.md, owner Q128): the delete / archive dialogs and
// the archive section with the orchard's own term, and their geometry against the B17 run
// (scripts/parity/s3-b16/out/b17-app-<width>.txt: archive 880x339 / 350x394, delete 430x232 / 350x233, head h 46 / 56)
// and the prototype cards (docs/inventory/land-delete-archive-b17.md: archive 880x335, delete 440x235 at 1280).
// Nothing is written: every dialog is closed with «İmtina» / Escape. Usage: node scripts/parity/s3-b19/b17r-app.mjs [width]
import { writeFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const log = [];
const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const FARMS = /(Quba Bağı|Şamaxı Bağı|Sezon Bağı|Böyük Bağ|Bütün bağlar)/;

const dialog = (p) =>
  p.getByRole('dialog').evaluate((d) => {
    const r = d.getBoundingClientRect();
    const title = d.querySelector('h2, [id$="title"], [data-slot="title"]');
    const tr = title?.getBoundingClientRect();
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      title: title ? `${title.innerText} h ${Math.round(tr.height)}` : null,
      // Each paragraph's width x height and font size / line height: a longer text wraps to one more line.
      paras: [...d.querySelectorAll('p')].map((el) => {
        const b = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return `${Math.round(b.width)}x${Math.round(b.height)} ${s.fontSize}/${s.lineHeight}`;
      }),
      text: d.innerText.replace(/\n+/g, ' | '),
    };
  });
const section = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('details');
    if (!d) return null;
    const s = d.querySelector('summary');
    return {
      head: s.innerText.replace(/\n/g, ' | '),
      headBox: `${Math.round(s.getBoundingClientRect().width)}x${Math.round(s.getBoundingClientRect().height)}`,
      rows: [...d.querySelectorAll('[data-testid="archived-row"]')].map((r) => r.innerText.replace(/\n/g, ' | ')),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
async function pick(p, name) {
  await p.getByRole('button', { name: FARMS }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(1200);
}
async function silDialog(p, label) {
  await p.getByRole('button', { name: 'Sil', exact: true }).first().click();
  await p.getByRole('dialog').waitFor();
  await p.waitForTimeout(500);
  say(label, await dialog(p));
  await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click();
  await p.waitForTimeout(400);
}

try {
  // Quba (base term «Kvartal»): f1k1 has plantings, so the archive form.
  const p = await openApp(browser, '/orchards/f1k1', width, 900);
  await silDialog(p, 'Quba archive f1k1');
  // Şamaxı («Parsel»): f2k1 linked (archive), f2k4 unlinked (delete).
  await pick(p, 'Şamaxı Bağı');
  await p.goto(p.url().replace(/\/orchards.*/, '/orchards/f2k1'));
  await p.waitForTimeout(1200);
  await silDialog(p, 'Şamaxı archive f2k1');
  await p.goto(p.url().replace(/\/orchards.*/, '/orchards/f2k4'));
  await p.waitForTimeout(1200);
  await silDialog(p, 'Şamaxı delete f2k4');

  // sezon@ on Böyük Bağ («Parsel», seeded archived f5k44): the section head and the restore confirm.
  const s = await openApp(browser, '/orchards', width, 900, 'sezon@shoomla.az');
  await pick(s, 'Böyük Bağ');
  await s.locator('details summary').click();
  await s.waitForTimeout(400);
  say('Böyük Bağ section', await section(s));
  await s.getByRole('button', { name: 'Geri qaytar' }).first().click();
  await s.getByRole('dialog').waitFor();
  await s.waitForTimeout(400);
  say('Böyük Bağ restore confirm', await dialog(s));
  await s.keyboard.press('Escape');

  // teskilat@ «Bütün bağlar»: the base term.
  const o = await openApp(browser, '/orchards', width, 900, 'teskilat@shoomla.az');
  await pick(o, 'Bütün bağlar');
  await o.locator('details summary').click();
  await o.waitForTimeout(400);
  say('teskilat Bütün bağlar section', await section(o));
} catch (error) {
  say('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  const out = new URL(`./out/b17r-app-${width}.txt`, import.meta.url);
  writeFileSync(out, `${log.join('\n')}\n`);
  console.log(log.join('\n'));
}
