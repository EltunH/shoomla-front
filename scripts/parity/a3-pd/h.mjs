// Shared helpers for the A3-PD planting drawer parity scripts (prototype and app side by side).
import { chromium, openApp, openProto, protoNav, protoFarm } from '../a3-pl/gate/h.mjs';

export { chromium, protoFarm };

export const OWNER_HINT =
  'set SHOOMLA_OWNER_DATA to the owner export (agri-data-2026-11-03.json) before running';

/** The planting screen, logged in, at the given width. */
export async function openPlantings(browser, side, width = 1280, email = 'sahib@shoomla.az') {
  if (side === 'app') {
    const p = await openApp(browser, '/plantings', width, 900, email);
    await p.waitForTimeout(800);
    return p;
  }
  const p = await openProto(browser, width);
  await protoNav(p, width);
  return p;
}

/** The drawer root element. */
export const drawerOf = (p, side) =>
  side === 'app' ? p.getByRole('dialog') : p.locator('.agri-drawer-body').locator('..');

/** Header create button of the screen. */
export async function openHeaderCreate(p, side) {
  if (side === 'app') await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  else await p.locator('button.agri-btn').filter({ hasText: /əkmə/i }).first().click();
  await p.waitForTimeout(600);
}

/** Title, subtitle, every labelled control of the drawer with its value, and the footer buttons. */
export async function drawerState(p, side) {
  const root = drawerOf(p, side);
  return root.evaluate((el, side) => {
    const vis = (e) => e && e.offsetParent !== null;
    const text = (e) => (e?.innerText ?? '').trim();
    const head =
      side === 'app'
        ? el.querySelector('h2')
        : [...el.querySelectorAll('.agri-drawer-head div')].find((d) => /^(Yeni əkmə|Əkməni redaktə et)$/.test(text(d)));
    const sub = side === 'app' ? el.querySelector('h2')?.nextElementSibling : head?.nextElementSibling;
    const fields = {};
    for (const lab of el.querySelectorAll('label')) {
      if (!vis(lab)) continue;
      const ctl =
        (lab.htmlFor && document.getElementById(lab.htmlFor)) ||
        lab.parentElement.querySelector('input,select');
      if (!ctl || !vis(ctl)) continue;
      const name = text(lab).replace(/\s*\*$/, '').replace(/\s+/g, ' ');
      if (ctl.tagName === 'SELECT')
        fields[name] = {
          value: ctl.options[ctl.selectedIndex]?.text ?? '',
          options: [...ctl.options].map((o) => o.text),
          disabled: ctl.disabled,
        };
      else fields[name] = { value: ctl.value, placeholder: ctl.placeholder, disabled: ctl.disabled || ctl.readOnly };
    }
    const custom = [...el.querySelectorAll('input')].find((i) => vis(i) && /Sortun adını yazın/.test(i.placeholder));
    const buttons = [...el.querySelectorAll('button')]
      .filter(vis)
      .map((b) => text(b))
      .filter((t) => /^(Ləğv et|Əkməni yarat|Yadda saxla)$/.test(t));
    const modeCards = [...el.querySelectorAll('button')].filter((b) => vis(b) && /Mövcud əkinin qeydi|Yeni əkin\b/.test(text(b))).length;
    return {
      title: text(head),
      sub: text(sub),
      fields,
      custom: custom ? { value: custom.value, placeholder: custom.placeholder } : null,
      hint: [...el.querySelectorAll('div,p')].some((d) => vis(d) && text(d).startsWith('Adi hal — bütün cərgə boyu')),
      modeCards,
      buttons,
    };
  }, side);
}

/** Open a search picker by its placeholder and return the visible option rows with selected state. */
export async function pickerOpen(p, side, placeholder) {
  const input = drawerOf(p, side).getByPlaceholder(placeholder).first();
  await input.click();
  await p.waitForTimeout(250);
  return pickerItems(p, side);
}

export async function pickerItems(p, side) {
  return p.evaluate((side) => {
    const rows =
      side === 'app'
        ? [...document.querySelectorAll('[role="listbox"] > [role="option"]')]
        : [...document.querySelectorAll('[data-selbox] > div > div')].filter((d) => d.offsetParent);
    const none = [...document.querySelectorAll('div')].some((d) => d.offsetParent && d.innerText?.trim() === 'Tapılmadı.' && d.children.length === 0);
    return {
      items: rows.map((r) => {
        const s = getComputedStyle(r);
        const sel = s.fontWeight === '700';
        return (sel ? '*' : '') + r.innerText.trim();
      }),
      none,
    };
  }, side);
}

/** Pick a picker option by its exact label. */
export async function pick(p, side, placeholder, label) {
  await pickerOpen(p, side, placeholder);
  const opt =
    side === 'app'
      ? p.getByRole('option', { name: label, exact: true })
      : p.locator('[data-selbox] > div > div').filter({ hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) });
  await opt.first().click();
  await p.waitForTimeout(300);
}

/** Click inside the drawer on neutral ground (its title). */
export async function neutralClick(p, side) {
  await drawerOf(p, side).getByText(/^(Yeni əkmə|Əkməni redaktə et)$/).first().click({ force: true });
  await p.waitForTimeout(250);
}

export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
