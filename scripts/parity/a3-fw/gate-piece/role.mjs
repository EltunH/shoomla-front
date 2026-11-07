// Gate FW-04: where a role lands on /field-work and which Sİ numbers it sees (after «Təmizlə»).
// Usage: node scripts/parity/a3-fw/gate-piece/role.mjs <email>
import { chromium } from '@playwright/test';
const APP = 'http://localhost:5173';
const b = await chromium.launch();
try {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await p.goto(`${APP}/field-work`);
  await p.getByLabel('E-poçt').fill(process.argv[2]);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(800);
  const t = await p.locator('main').innerText().catch(() => '');
  console.log(JSON.stringify({ url: p.url(), docs: [...new Set(t.match(/Sİ-\d{3}/g) ?? [])], head: t.slice(0, 300) }));
} finally {
  await b.close();
}
