// A3-PD slice 1: what each drawer entry point puts in the place fields (row «+ Əkmə», panel «+ Əkmə bu kvartala»,
// card «Redaktə»), and what the header entry shows after them.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/entries.mjs [proto|app]
import { chromium, drawerOf, drawerState, openHeaderCreate, openPlantings, pick, show } from './h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const brief = (s) => ({
  title: s.title,
  sub: s.sub,
  farm: s.fields['Bağ'] && [s.fields['Bağ'].value, s.fields['Bağ'].disabled],
  kv: s.fields.Kvartal && [s.fields.Kvartal.value, s.fields.Kvartal.disabled],
  sec: s.fields['Hara əkilib']?.value,
  pr: s.fields['Məhsul']?.value,
  so: s.fields.Sort?.value,
  custom: s.custom?.value,
  date: s.fields['Əkim tarixi']?.value,
  age: s.fields['Ağac yaşı (alınarkən)']?.value,
  modeCards: s.modeCards,
  buttons: s.buttons,
});
const cancel = async (p) => {
  await drawerOf(p, side).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(400);
};
const panelRow = (p, label) =>
  side === 'app'
    ? p.getByRole('button', { name: new RegExp(label) }).first()
    : p.locator('[data-screen-label="Kvartallar"] .agri-row').filter({ hasText: label }).first();

try {
  const p = await openPlantings(browser, side);

  // A. Header entry, change the age and the variety, cancel, reopen: what is kept.
  await openHeaderCreate(p, side);
  await pick(p, side, 'sort axtar…', 'Fuji');
  await drawerOf(p, side).getByPlaceholder('məs. 1 (0 = qələmə/toxmacar)').fill('3');
  await cancel(p);
  await openHeaderCreate(p, side);
  show('A header reopen after cancel (sort Fuji, age 3 typed)', brief(await drawerState(p, side)));
  await cancel(p);

  // B. Panel «+ Əkmə bu kvartala» on the second Alma parcel.
  await panelRow(p, '2-ci kvartal').click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Əkmə bu kvartala/ }).first().click();
  await p.waitForTimeout(600);
  show('B panel add', brief(await drawerState(p, side)));
  await cancel(p);
  await openHeaderCreate(p, side);
  show('B2 header after panel add', brief(await drawerState(p, side)));
  await cancel(p);

  // C. «Redaktə» on the first planting card of that panel.
  const card = side === 'app' ? p.getByRole('region').getByRole('button', { name: /Golden/ }).first() : p.locator('[data-screen-label="Kvartal detalı"] .agri-row').first();
  await card.click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Redaktə' }).first().click();
  await p.waitForTimeout(700);
  show('C edit', brief(await drawerState(p, side)));
  await cancel(p);
  await openHeaderCreate(p, side);
  show('C2 header after cancelled edit', brief(await drawerState(p, side)));
  await cancel(p);
} finally {
  await browser.close();
}
