// S3 F1a1 own live run (docs/inventory/drafts/land-term-wizard-f1a1.md): the create wizard on Şamaxı Bağı («Parsel» /
// «Blok») steps 1-4 and the edit title, text + box of each element that carries the term. Nothing is saved: the
// drawer is closed with «Ləğv et». Run before and after the change and diff the two outputs.
// Usage: node scripts/parity/s3-f1/term-wizard-app.mjs [width] > out/term-wizard-<tag>-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const p = await openApp(browser, '/orchards', width, 900);
const say = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

/** Text + box + font of the smallest visible element whose text starts with `start`. */
const el = (start) =>
  p.evaluate((start) => {
    const all = [...document.querySelectorAll('[role=dialog] *')].filter(
      (e) => e.offsetParent && e.textContent.replace(/\s+/g, ' ').trim().startsWith(start),
    );
    const e = all.at(-1);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return `${e.textContent.replace(/\s+/g, ' ').trim().slice(0, 140)} | ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.lineHeight}`;
  }, start);
const next = async () => {
  await p.waitForTimeout(500);
  await p.getByRole('dialog').getByRole('button', { name: 'Növbəti' }).click();
  await p.waitForTimeout(700);
};

await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
await p.waitForTimeout(1200);
await p.getByRole('button', { name: /əlavə et$/ }).first().click();
const d = p.getByRole('dialog');
await d.waitFor();
say('title', await el('Yeni'));
await d.getByLabel(/^Meyvə/).click();
await d.getByRole('option').filter({ visible: true }).first().click();
await p.waitForTimeout(800);
say('positionNote', await el('Araya salanda'));
say('defaultsNote', await el('Default-lar'));
await next();
await d.getByLabel(/^Cərgə sayı/).fill('20');
await d.getByLabel(/^Uzunluq/).fill('150');
await next();
say('chip 3', await el('3'));
say('hasSections', await el('Blok bölgüsü var').then((v) => v ?? el('Kvartal seksiyalara')));
say('sectionsHelp', await el('Blok —').then((v) => v ?? el('Seksiya —')));
say('noSectionsNote', await el('Blok bölgüsü yoxdur').then((v) => v ?? el('Seksiyasız')));
await d.getByRole('checkbox').first().check();
await p.waitForTimeout(800);
say('gap label', await el('Blok arası').then((v) => v ?? el('Seksiyalar arası')));
say('gapHelp', await el('Texnika dönüşü'));
await d.getByRole('button', { name: /Avtomatik böl/ }).click();
await p.waitForTimeout(900);
say('splitPieces', await p.evaluate(() => {
  const e = [...document.querySelectorAll('[role=dialog] span')].find((x) => x.offsetParent && / · \d/.test(x.textContent) && /(blok|seksiya)/i.test(x.textContent));
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return `${e.textContent} | ${Math.round(r.width)}x${Math.round(r.height)}`;
}));
await next();
say('materialIntro', await el('Normalar sahə'));
say('create button', await p.evaluate(() => {
  const b = [...document.querySelectorAll('[role=dialog] button')].filter((x) => x.offsetParent).at(-1);
  const r = b.getBoundingClientRect();
  return `${b.textContent.trim()} | ${Math.round(r.width)}x${Math.round(r.height)}`;
}));
say('overflowX', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
await d.getByRole('button', { name: 'Ləğv et' }).click();
await p.waitForTimeout(500);
await p.goto('http://localhost:5173/orchards/f2k1');
await p.waitForTimeout(1500);
await p.getByRole('button', { name: 'Redaktə' }).first().click();
await p.getByRole('dialog').waitFor();
await p.waitForTimeout(500);
say('edit title', await p.evaluate(() => {
  const h = document.querySelector('[role=dialog] h2');
  const r = h.getBoundingClientRect();
  return `${h.textContent} | ${Math.round(r.width)}x${Math.round(r.height)}`;
}));
await browser.close();
