// Gate BG1b round 1, checker F: probe of the renderer crash seen in F-au2-app part 3 (double click «Əlavə et» on a new
// customer). Case argument: single | double | dblname. Prints requests, console errors, heap size over time.
// Usage: node scripts/parity/gates/bg1b/F-au2-crash.mjs [width] [case]
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'double';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await launchLocked();
try {
  const p = await openApp(browser, '/registry/customers', width);
  const log = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(`${m.type()} ${m.text().slice(0, 200)}`); });
  p.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/')) log.push(`${r.method()} ${u.pathname}${u.search}`); });
  p.on('crash', () => log.push('CRASH event'));
  await p.waitForTimeout(1000);
  await p.locator('main').getByRole('button', { name: 'Yeni müştəri' }).click();
  await p.waitForTimeout(600);
  const d = p.locator('[role=dialog]').last();
  await d.getByLabel(/^Ad/).fill(mode === 'dblname' ? 'AU Yoxlama F' : 'Crash Yoxlama');
  await p.waitForTimeout(800);
  const save = d.getByRole('button', { name: 'Əlavə et' });
  if (mode === 'single') await save.click();
  else await save.dblclick();
  for (let i = 0; i < 12; i += 1) {
    await p.waitForTimeout(500);
    const heap = await p.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6)).catch((e) => `ERR ${String(e).slice(0, 60)}`);
    show(`t+${(i + 1) * 500}ms heap MB`, heap);
    if (typeof heap === 'string') break;
  }
  show('log', log.slice(0, 80));
  show('log length', log.length);
} catch (e) {
  show('ERR', String(e).split('\n')[0]);
} finally {
  await browser.close();
}
