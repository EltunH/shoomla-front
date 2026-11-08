// Gate FW check order round 1, prototype side: clicking the lock toast (`_toastClose`, P:7542) and the drawer under it.
// Owner data + cfgLockByFarm.f1 = 2026-10-31; date 2026-10-25, «Budama», save, click the toast.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-order/proto-toast-click.mjs [width]
import { openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { chromium, protoNav } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, {
    noNav: true,
    mutate: (u) => {
      u.cfgLockByFarm = { ...(u.cfgLockByFarm || {}), f1: '2026-10-31' };
    },
  });
  await protoNav(p, width, 'Sahə işləri');
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await p.waitForTimeout(800);
  await p.locator('.agri-drawer-body input[type="date"]').first().fill('2026-10-25');
  await p.getByPlaceholder('iş növü axtar…').first().click();
  await p.waitForTimeout(300);
  await p.locator('[data-selbox] div[style*="absolute"] div', { hasText: /^Budama$/ }).first().click();
  await p.waitForTimeout(300);
  await p.locator('.agri-drawer-body + div button').last().click();
  await p.waitForTimeout(500);
  const t = p.locator('[role="alert"]', { hasText: 'Dövr bağlıdır' }).first();
  const box = await t.boundingBox();
  show('toast box', box);
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await p.waitForTimeout(800);
  show('after a click on the toast', {
    drawerOpen: await p.locator('.agri-drawer-body').count(),
    toasts: await p.locator('[role="alert"]', { hasText: 'Dövr bağlıdır' }).count(),
    date: await p.locator('.agri-drawer-body input[type="date"]').first().inputValue().catch(() => null),
  });
} finally {
  await browser.close();
}
