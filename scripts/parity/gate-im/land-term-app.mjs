// Gate IM round 1: the landowner import on «Torpaq sahibləri» (Q165 b) and the journal import on Şamaxı Bağı with its
// own term «Parsel» (Q179 a), live with in-app navigation. Usage: node scripts/parity/gate-im/land-term-app.mjs [width]
import { appModal, chromium, farmSwitch, flush, nav, openApp, readDownload, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const p = await openApp(browser, '/registry/landowners', width, 900, 'sahib@shoomla.az');
await p.locator('main h1').first().waitFor();
await p.waitForTimeout(900);
const dlg = () => p.locator('[role="dialog"]').last();
const sub = () => p.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => /qeyd$/.test(t)).slice(0, 2));
try {
  show('T0 count', await sub());
  await p.getByRole('button', { name: 'İmport', exact: true }).click();
  await p.waitForTimeout(400);
  const dls = [];
  p.on('download', (d) => dls.push(d));
  await dlg().getByRole('button', { name: /Nümunə şablon/ }).click();
  await p.waitForTimeout(700);
  if (dls[0]) show('T1 template', { name: dls[0].suggestedFilename(), text: (await readDownload(dls[0])).toString('utf8') });
  await dlg().locator('textarea').fill('Ad;Telefon;Ünvan;VÖEN;Qeyd\nGate Torpaq Sahibi;050 777 88 99;Quba;;icarə\nAgroKimya MMC;;;;\nQuba Bələdiyyəsi;;;;');
  await p.waitForTimeout(1100);
  const m = await appModal(p);
  show('T2 preview', { title: m.title, map: m.map, rows: m.rows, counts: m.counts, save: m.save?.text });
  await dlg().locator('textarea').fill('Ad;Telefon;Ünvan;VÖEN;Qeyd\nGate Torpaq Sahibi;050 777 88 99;Quba;;icarə');
  await p.waitForTimeout(1100);
  await dlg().getByRole('button', { name: /^Yaz — / }).click();
  await p.waitForTimeout(1500);
  show('T3 after save', { toast: await toasts(p), count: await sub(), row: await p.evaluate(() => [...document.querySelectorAll('main tr, main li')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /Gate Torpaq/.test(t))) });
  // Şamaxı Bağı, journal import with the term «Parsel».
  await farmSwitch(p, 'Şamaxı Bağı');
  await nav(p, 'Sahə işləri');
  await p.getByRole('button', { name: 'İmport', exact: true }).click();
  await p.waitForTimeout(400);
  await dlg().locator('textarea').fill('Tarix;İş növü;Parsel;Briqada;Say;Fakt;Qeyd\n05.09.2026;Ot biçini;Üzüm bağı · 1-ci parsel;;;;\n06.09.2026;Ot biçini;Üzüm bağı · 1-ci kvartal;;;;\n07.09.2026;Ot biçini;1-ci parsel;;;;');
  await p.waitForTimeout(1200);
  const j = await appModal(p);
  show('S1 Şamaxı preview', { map: j.map, rows: j.rows, counts: j.counts });
  show('S2 info', await p.evaluate(() => [...document.querySelectorAll('[role="dialog"] p')].map((e) => e.innerText).filter((t) => /Hər sətir/.test(t))));
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`land-term-app-${width}.txt`);
}
