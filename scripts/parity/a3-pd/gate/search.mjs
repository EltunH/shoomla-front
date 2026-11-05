// A3-PD D1 gate round 1: picker filters on both sides (does typing match the hidden option value?), the typed sort name
// after a listed sort pick and back (I-39), a re-pick of «Digər sort…», section kept across a reopen.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate/search.mjs [proto|app]
import {
  chromium,
  drawerOf,
  drawerState,
  neutralClick,
  openHeaderCreate,
  openPlantings,
  pick,
  pickerItems,
  pickerOpen,
  show,
} from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const KV = 'kvartal axtar…';
const PR = 'məhsul axtar…';
const SO = 'sort axtar…';
const browser = await chromium.launch();
const typeIn = async (p, ph, q) => {
  await pickerOpen(p, side, ph);
  await drawerOf(p, side).getByPlaceholder(ph).fill(q);
  await p.waitForTimeout(250);
  const r = await pickerItems(p, side);
  await neutralClick(p, side);
  return r;
};
try {
  const p = await openPlantings(browser, side);
  await openHeaderCreate(p, side);
  await pick(p, side, KV, 'Alma bağı · 1-ci kvartal');
  await pick(p, side, PR, 'Alma');
  // S1: filters. Letters that are in the internal ids of the app (prd-, var-f1-) but not in the visible names.
  for (const q of ['a', 'r', 'var', 'f1', 'custom']) show(`S1 sort "${q}"`, await typeIn(p, SO, q));
  for (const q of ['r', 'prd', 'f1']) show(`S1 product "${q}"`, await typeIn(p, PR, q));
  for (const q of ['k', 'f1k2']) show(`S1 kvartal "${q}"`, await typeIn(p, KV, q));

  // S2: «Digər sort…», type a name, pick Fuji, back to «Digər sort…»: is the name still there?
  await pick(p, side, SO, 'Digər sort…');
  await drawerOf(p, side).getByPlaceholder(/Sortun adını yazın/).fill('Qırmızı Gala');
  await neutralClick(p, side);
  await pick(p, side, SO, 'Fuji');
  show('S2a after Fuji', { so: (await drawerState(p, side)).fields.Sort?.value, custom: (await drawerState(p, side)).custom });
  await pick(p, side, SO, 'Digər sort…');
  show('S2b back to Digər sort…', (await drawerState(p, side)).custom);

  // S3: re-pick «Digər sort…» while it is chosen, with a typed name.
  await drawerOf(p, side).getByPlaceholder(/Sortun adını yazın/).fill('Ağ Gala');
  await neutralClick(p, side);
  await pick(p, side, SO, 'Digər sort…');
  show('S3 re-pick Digər sort…', (await drawerState(p, side)).custom);

  // S4: section 1, cancel, header again: section kept? Then a product pick: section kept?
  await drawerOf(p, side).locator('select').nth(1).selectOption({ index: 1 });
  await p.waitForTimeout(300);
  await drawerOf(p, side).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(400);
  await openHeaderCreate(p, side);
  let s = await drawerState(p, side);
  show('S4a reopen', { kv: s.fields.Kvartal?.value, sec: s.fields['Hara əkilib']?.value, so: s.fields.Sort?.value, custom: s.custom });
  await pick(p, side, PR, 'Armud');
  s = await drawerState(p, side);
  show('S4b product Armud', { kv: s.fields.Kvartal?.value, sec: s.fields['Hara əkilib']?.value, so: s.fields.Sort?.value });
  // S5: product re-pick of the chosen product: the sort goes back to the first.
  await pick(p, side, SO, (await pickerOpen(p, side, SO)).items.map((x) => x.replace(/^\*/, '')).at(-1));
  show('S5a sort last', (await drawerState(p, side)).fields.Sort?.value);
  await pick(p, side, PR, 'Armud');
  s = await drawerState(p, side);
  show('S5b re-pick Armud', { so: s.fields.Sort?.value, custom: s.custom });
} finally {
  await browser.close();
}
