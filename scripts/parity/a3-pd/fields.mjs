// A3-PD slice 1 behaviour table, live: header entry, place pickers, farm switch, reopen. Both sides, same steps.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/fields.mjs [proto|app]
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
} from './h.mjs';

const side = process.argv[2] ?? 'proto';
// The mock seed has fewer parcels than the owner data: one sectioned parcel of another product per side.
const OTHER = side === 'app' ? 'Şaftalı bağı · 1-ci kvartal' : 'Şaftalı bağı · 2-ci kvartal';
const KV = 'kvartal axtar…';
const PR = 'məhsul axtar…';
const SO = 'sort axtar…';
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, side);
  await openHeaderCreate(p, side);
  show('1 header open', await drawerState(p, side));

  show('2a kvartal focus', await pickerOpen(p, side, KV));
  for (const q of ['2', 'ALMA BAĞI', 'bagi', 'zzz']) {
    await drawerOf(p, side).getByPlaceholder(KV).fill(q);
    await p.waitForTimeout(250);
    show(`2b kvartal "${q}"`, await pickerItems(p, side));
  }
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('3 Escape in picker -> drawer open', await drawerOf(p, side).count());
  if (!(await drawerOf(p, side).count())) await openHeaderCreate(p, side);
  show('3b after Escape', (await drawerState(p, side)).fields.Kvartal);

  await drawerOf(p, side).getByPlaceholder(KV).fill('Şaft');
  await neutralClick(p, side);
  show('4 typed then outside click', (await drawerState(p, side)).fields.Kvartal);
  show('4b list still open', (await pickerItems(p, side)).items.length);

  await drawerOf(p, side).getByPlaceholder(KV).focus();
  await p.keyboard.press('Tab');
  await p.waitForTimeout(250);
  show('5 focus + Tab -> list rows', (await pickerItems(p, side)).items.length);
  await neutralClick(p, side);

  await pick(p, side, KV, OTHER);
  const s6 = await drawerState(p, side);
  show('6 pick Şaftalı 2', { kv: s6.fields.Kvartal, pr: s6.fields['Məhsul'], so: s6.fields.Sort, sec: s6.fields['Hara əkilib'], hint: s6.hint });
  show('6b sort list', await pickerOpen(p, side, SO));
  await neutralClick(p, side);

  const so = (await pickerOpen(p, side, SO)).items.map((x) => x.replace(/^\*/, ''));
  await neutralClick(p, side);
  if (so.length > 2) {
    await pick(p, side, SO, so[1]);
    show('7 sort second', (await drawerState(p, side)).fields.Sort);
    await pick(p, side, KV, OTHER);
    show('7b re-pick same kvartal -> sort', (await drawerState(p, side)).fields.Sort);
  }

  show('8 product list', await pickerOpen(p, side, PR));
  await neutralClick(p, side);
  // The mock orchard has no Üzüm (products are per farm in the backend); Fındıq has no variety.
  for (const prod of side === 'app' ? ['Armud', 'Fındıq', 'Alma'] : ['Armud', 'QA-Fındıq', 'Alma']) {
    await pick(p, side, PR, prod);
    const s = await drawerState(p, side);
    show(`8b product ${prod}`, { kv: s.fields.Kvartal, pr: s.fields['Məhsul'], so: s.fields.Sort, custom: s.custom });
  }
  show('8c sort list for Alma', await pickerOpen(p, side, SO));
  await neutralClick(p, side);

  await pick(p, side, SO, 'Digər sort…');
  show('9 Digər sort…', { so: (await drawerState(p, side)).fields.Sort, custom: (await drawerState(p, side)).custom });
  const custom = drawerOf(p, side).getByPlaceholder(/Sortun adını yazın/);
  if (await custom.count()) {
    await custom.fill('  Qırmızı Gala  ');
    show('9b custom typed', (await drawerState(p, side)).custom);
  }

  const farm = drawerOf(p, side).locator('select').first();
  show('10 farm select', (await drawerState(p, side)).fields['Bağ']);
  if (!(await farm.isDisabled())) {
    await farm.selectOption({ label: 'Şamaxı Bağı' });
    await p.waitForTimeout(400);
    const s = await drawerState(p, side);
    show('10b farm Şamaxı', { kv: s.fields.Kvartal, pr: s.fields['Məhsul'], so: s.fields.Sort, custom: s.custom, sec: s.fields['Hara əkilib'] });
    show('10c kvartal list', await pickerOpen(p, side, KV));
    await neutralClick(p, side);
  }

  await drawerOf(p, side).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(400);
  await openHeaderCreate(p, side);
  const s11 = await drawerState(p, side);
  show('11 reopen after cancel', { farm: s11.fields['Bağ']?.value, kv: s11.fields.Kvartal, pr: s11.fields['Məhsul'], so: s11.fields.Sort, custom: s11.custom });
} finally {
  await browser.close();
}
