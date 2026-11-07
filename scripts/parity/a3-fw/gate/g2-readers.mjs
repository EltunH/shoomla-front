// Gate FW-07 round 2: the other readers of the batches read (`category` added by the mock) - Materiallar & Anbar render
// their batch lists with no error; console errors are listed.
// Usage: node scripts/parity/a3-fw/gate/g2-readers.mjs materials field-work (paths without the leading slash)
const { chromium, openApp } = await import('../../a3-sz/gate-s1/lib.mjs');
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const paths = process.argv.slice(2).map((x) => '/' + x);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, 1280, 'sahib@shoomla.az', paths[0]);
  const errors = [];
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  for (const path of paths) {
    await p.goto('http://localhost:5173' + path);
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1500);
    const info = await p.evaluate(() => ({
      h1: [...document.querySelectorAll('h1, h2')].map((e) => e.innerText.trim()).slice(0, 6),
      rows: document.querySelectorAll('tbody tr, [role="row"]').length,
      alerts: [...document.querySelectorAll('[role="alert"]')].map((e) => e.innerText.trim().slice(0, 120)),
      batchy: (document.body.innerText.match(/Bordo qarışığı|Topaz 100 EC|Karbamid|Parsinka/g) ?? []).length,
    }));
    show(path, info);
  }
  show('console errors', errors);
} finally {
  await browser.close();
}
