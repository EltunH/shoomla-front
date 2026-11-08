// Gate FW-08 (attendance dialog save rules) helpers: open «Günlük davamiyyət» on the prototype (owner data, optional
// seed change) or the app, and read the dialog, its banner, «Saxla» and the toasts with computed styles.
// Used by the other gate-att scripts. Env: SHOOMLA_OWNER_DATA.
import { chromium } from '@playwright/test';
import { openProto, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../a3-pl/gate/h.mjs';

export { chromium, show };

export const iso = (offset = 0) => {
  const d = new Date(Date.now() + offset * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Field work › Davamiyyət tabeli on either side, logged in as `email` (prototype: owner data, `mutate` first). */
export async function openTab(browser, side, width, { email, mutate } = {}) {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width, { email, mutate, noNav: true });
    await protoNav(p, width, 'Sahə işləri');
  } else {
    p = await openApp(browser, width, email ?? 'sahib@shoomla.az', '/field-work');
  }
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: /Davamiyyət tabeli/ }).first().click();
  await p.waitForTimeout(600);
  return p;
}

export async function openDialog(p) {
  await p.getByRole('button', { name: /Davamiyyət yaz/ }).first().click();
  await p.waitForTimeout(600);
}

/** The open dialog: banner (text + style), summary, «Saxla» style, date input, note, staff label; null when closed. */
export const card = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const c =
      document.querySelector('[role="dialog"]') ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!vis(c)) return null;
    const css = (e, props) => {
      if (!e) return null;
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const o = { w: Math.round(r.width), h: Math.round(r.height) };
      for (const k of props) o[k] = s[k];
      return o;
    };
    const leaf = (re) =>
      [...c.querySelectorAll('*')].find(
        (e) => vis(e) && re.test(e.innerText?.trim() ?? '') && ![...e.children].some((ch) => re.test(ch.innerText?.trim() ?? '')),
      );
    const bannerRe = /Bu tarixin qeydi|DÜZƏLİŞ|pəncərəsindən kənardır|TƏSDİQİ GÖZLƏYİR/;
    let banner = leaf(bannerRe);
    // The pending banner text sits in a span inside the box: measure the box.
    if (banner && banner.tagName === 'SPAN' && banner.parentElement) banner = banner.parentElement;
    const save = [...c.querySelectorAll('button')].filter(vis).find((b) => b.innerText.trim() === 'Saxla');
    const approve = [...c.querySelectorAll('button')].filter(vis).find((b) => b.innerText.trim() === 'Təsdiqlə');
    const date = c.querySelector('input[type="date"]');
    const note = [...c.querySelectorAll('input')].find((i) => i.placeholder === 'qeyd (istəyə bağlı)');
    const lines = c.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    const BOX = ['color', 'backgroundColor', 'borderTopColor', 'fontSize', 'fontWeight', 'paddingTop', 'paddingLeft', 'borderRadius', 'marginTop'];
    const counts = [...c.querySelectorAll('input')].filter((i) => i.placeholder === 'say').map((i) => i.value);
    const errs = [...c.querySelectorAll('[role="alert"]')].filter(vis).map((e) => e.innerText.trim());
    return {
      banner: banner ? { text: banner.innerText.trim().replace(/\n+/g, ' | '), ...css(banner, BOX) } : null,
      approve: approve ? css(approve, ['backgroundColor', 'paddingTop', 'paddingLeft', 'fontSize']) : null,
      summary: lines.find((l) => /daimi işçi/.test(l)) ?? null,
      staffLabel: lines.find((l) => /seçilib/.test(l)) ?? null,
      window: lines.find((l) => /pəncərə:/.test(l)) ?? null,
      save: save
        ? { ...css(save, ['backgroundColor', 'color', 'cursor', 'fontSize', 'fontWeight', 'paddingTop', 'paddingLeft', 'borderRadius']), disabled: save.disabled }
        : null,
      date: date ? { value: date.value, min: date.min, max: date.max } : null,
      note: note ? note.value : null,
      counts,
      errs,
    };
  });

/** Visible toasts outside the dialog: text, kind colour (left edge) and role. */
export const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="alert"], [role="status"]')]
      .filter((e) => e.getClientRects().length && !e.closest('[role="dialog"], .agri-modal-card') && e.innerText.trim())
      .map((e) => {
        const s = getComputedStyle(e);
        return `${e.innerText.trim().replace(/^[✓!]\s*/, '').replace(/\s*×$/, '').replace(/\n+/g, ' ')} [${s.borderLeftColor} ${e.getAttribute('role')}]`;
      }),
  );

export const clearToasts = (p) =>
  p.evaluate(() => {
    for (const e of document.querySelectorAll('[role="alert"], [role="status"]')) {
      if (!e.closest('[role="dialog"], .agri-modal-card')) (e.querySelector('button') ?? e).click();
    }
  });

export const saveBtn = (p) => p.getByRole('button', { name: /^Saxla$/ }).last();
export const dateIn = (p) => p.locator('input[type="date"]').first();

export async function setDate(p, value) {
  const d = dateIn(p);
  await d.fill(value);
  await d.dispatchEvent('change');
  await p.waitForTimeout(350);
}

/** Toggle a staff name in the picker (opens the list first). */
export async function tick(p, name) {
  await p.getByPlaceholder(/işçi axtar və seç/).click();
  await p.waitForTimeout(200);
  const dlg = p.locator('[role="dialog"], .agri-modal-card').last();
  await dlg.getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(200);
}

export async function typeNote(p, value) {
  const n = p.getByPlaceholder('qeyd (istəyə bağlı)');
  await n.fill(value);
  await n.dispatchEvent('change');
  await p.waitForTimeout(250);
}

export async function addRow(p, count) {
  await p.getByRole('button', { name: /Kateqoriya əlavə et/ }).click();
  await p.waitForTimeout(200);
  const c = p.getByPlaceholder('say').last();
  await c.fill(count);
  await c.dispatchEvent('change');
  await p.waitForTimeout(250);
}
