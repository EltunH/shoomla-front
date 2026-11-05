// A3-PD D4 gate round 1: banners with a section chosen (same / needCnt / add / overCap in a section, clip, whole row
// on a sectioned kvartal with section plantings). Prototype: owner «Şaftalı bağı · 2-ci kvartal» (Cresthaven in
// section 1 rows 1-50, rows 1-50 reach 4 of 6 sections). App: mock f2k3 «Alma bağı · 1-ci parsel» (Golden in both
// sections) and f2k4 «Alma bağı · 2-ci parsel» (rows 11-20 miss section 2).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/sections.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick, pickerOpen } from '../h.mjs';
import { banners, d, fill, scope, short, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const P = side === 'proto';
const cfg = P
  ? { farm: 'Quba Bağı', kv: 'Şaftalı bağı · 2-ci kvartal', same: 'Cresthaven', other: 'Redhaven', clipKv: null, clipSec: 5, clipRows: ['48', '52'], over: '200', sameRow: ['1', '5'] }
  : { farm: 'Şamaxı Bağı', kv: 'Alma bağı · 1-ci parsel', same: 'Golden', other: null, clipKv: 'Alma bağı · 2-ci parsel', clipSec: 2, clipRows: ['9', '13'], over: '40', sameRow: ['1', '5'] };
const browser = await chromium.launch();
const b = async (p, tag, full = false) => show(tag, full ? await banners(p, side, true) : short(await banners(p, side)));
try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  await d(p, side).locator('select').filter({ hasText: cfg.farm }).first().selectOption({ label: cfg.farm });
  await p.waitForTimeout(800);
  await pick(p, side, 'kvartal axtar…', cfg.kv);
  const sorts = await pickerOpen(p, side, 'sort axtar…');
  show('sorts', sorts.items);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  // The mock Şamaxı «Alma» lists Golden only: the other sort is a typed «Digər sort…» name there.
  const other = cfg.other ?? 'Fuji';
  const pickSort = async (name) => {
    if (P || name === cfg.same) return pick(p, side, 'sort axtar…', name);
    await pick(p, side, 'sort axtar…', 'Digər sort…');
    await d(p, side).getByPlaceholder(/Sortun adını yazın/).first().fill(name);
    await p.waitForTimeout(800);
  };
  show('sections', await d(p, side).locator('select').filter({ hasText: 'Bütün cərgə boyu' }).locator('option').allInnerTexts());
  await scope(p, side, 1);
  await pickSort(cfg.same);
  await fill(p, side, 0, ...cfg.sameRow, '');
  await b(p, 'S1 section 1, same sort 1-5');
  await pickSort(other);
  await fill(p, side, 0, '1', '5', '');
  await b(p, `S2 section 1, ${other} 1-5 (needCnt)`);
  await fill(p, side, 0, '1', '5', cfg.over);
  await b(p, `S3 section 1, ${other} 1-5 with ${cfg.over} (add + overCap)`, true);
  await fill(p, side, 0, '1', '5', '');
  await scope(p, side, 2);
  await b(p, `S4 section 2, ${other} 1-5`);
  await scope(p, side, 0);
  await b(p, `S5 whole row, ${other} 1-5 (needCnt)`);
  await fill(p, side, 0, '1', '5', '5');
  await b(p, `S6 whole row, ${other} 1-5 with 5 (add + sections sentence)`);
  await pickSort(cfg.same);
  await fill(p, side, 0, '1', '5', '');
  await b(p, 'S7 whole row, same sort 1-5');
  if (cfg.clipKv) await pick(p, side, 'kvartal axtar…', cfg.clipKv);
  await pickSort(other);
  await scope(p, side, cfg.clipSec);
  await fill(p, side, 0, ...cfg.clipRows, '');
  await b(p, `S8 section ${cfg.clipSec}, rows ${cfg.clipRows.join('-')} (clip)`, true);
} finally {
  await browser.close();
}
