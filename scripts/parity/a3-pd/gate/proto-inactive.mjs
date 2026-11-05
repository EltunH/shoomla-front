// A3-PD D1 gate round 2, prototype only (G-6): the planting drawer with a switched-off sort. A copy of the owner export
// (in the OS temp folder, the export itself is not touched) gets `userRegOff['varieties|Golden']` (P:7634, P:7967);
// then: the create sort list on Alma (P:7973 `_sortsOf`), «Redaktə» on a Golden planting of Alma 2 (P:13548), the
// panel entry «+ Əkmə bu kvartala» on Alma 2 (P:16678 base list).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate/proto-inactive.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, drawerOf, drawerState, openHeaderCreate, openPlantings, pickerOpen, show } from '../h.mjs';

const source = process.env.SHOOMLA_OWNER_DATA;
if (!source) throw new Error('set SHOOMLA_OWNER_DATA to the owner export');
const data = JSON.parse(readFileSync(source, 'utf8'));
const raw = data['agriUserData.v1'];
const user = typeof raw === 'string' ? JSON.parse(raw) : raw;
user.userRegOff = { ...(user.userRegOff ?? {}), 'varieties|Golden': true };
data['agriUserData.v1'] = typeof raw === 'string' ? JSON.stringify(user) : user;
const copy = join(tmpdir(), 'a3-pd-proto-inactive.json');
writeFileSync(copy, JSON.stringify(data));
process.env.SHOOMLA_OWNER_DATA = copy;

const brief = (s) => ({ kv: s.fields.Kvartal?.value, pr: s.fields['Məhsul']?.value, so: s.fields.Sort?.value, custom: s.custom?.value });
const cancel = async (p) => {
  await drawerOf(p, 'proto').getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(400);
};
const browser = await chromium.launch();
try {
  const p = await openPlantings(browser, 'proto');
  await openHeaderCreate(p, 'proto');
  show('P1 header create', brief(await drawerState(p, 'proto')));
  show('P1 sort list (Golden off)', await pickerOpen(p, 'proto', 'sort axtar…'));
  await cancel(p);
  await p.locator('[data-screen-label="Kvartallar"] .agri-row').filter({ hasText: '2-ci kvartal' }).first().click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Əkmə bu kvartala/ }).first().click();
  await p.waitForTimeout(600);
  show('P2 panel entry Alma 2', brief(await drawerState(p, 'proto')));
  await cancel(p);
  const card = p.locator('[data-screen-label="Kvartal detalı"] .agri-row').first();
  show('P3 card', (await card.innerText()).replace(/\s+/g, ' ').slice(0, 80));
  await card.click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Redaktə' }).first().click();
  await p.waitForTimeout(700);
  const e = await drawerState(p, 'proto');
  show('P3 edit of a Golden planting', { title: e.title, ...brief(e) });
  show('P3 edit sort list', await pickerOpen(p, 'proto', 'sort axtar…'));
} finally {
  await browser.close();
}
