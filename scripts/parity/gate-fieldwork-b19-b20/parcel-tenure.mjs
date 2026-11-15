// Group gate B19 + B20: the parcel detail text around «İstifadə» / «Torpaq sahibi» / «Suvarma» (B20c Q133 a source).
// Usage: node scripts/parity/gate-fieldwork-b19-b20/parcel-tenure.mjs <email> <parcelId,...>
import { chromium } from '@playwright/test';
import { openApp } from '../proto.mjs';
const [email, ids] = process.argv.slice(2);
const browser = await chromium.launch();
const p = await openApp(browser, '/orchards', 1280, 900, email);
for (const id of ids.split(',')) {
  await p.goto('http://localhost:5173/orchards/' + id);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  const t = await p.locator('main').innerText();
  const lines = t.split('\n').map((x) => x.trim()).filter(Boolean);
  const pick = lines.filter((l, i) => /İcarə|Mülkiyyət|Torpaq sahibi|sahibi|Suvarma|ha\/il|₼\/ha|Müqavilə|pai|Subicarə/.test(l) || /İcarə|Mülkiyyət|Suvarma/.test(lines[i - 1] ?? ''));
  console.log(id + ':', JSON.stringify(pick.slice(0, 20)));
}
await browser.close();
