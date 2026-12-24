/// <reference types="node" />
import { randomUUID } from 'node:crypto';
import { expect, type Browser, type Locator } from '@playwright/test';
import az from '../src/shared/i18n/locales/az.json' with { type: 'json' };

export { az };

export const API = `${process.env.SHOOMLA_API ?? 'http://localhost:5000'}/v1`;
// The cookie routes answer only the backend's APP_PUBLIC_URL origin (docs/process/REAL_BACKEND.md).
export const ORIGIN = 'http://localhost:5180';
/** The seeded organisation (seed-users.mjs, SHOOMLA_TRACK): `sahib.b@shoomla.az` ... */
export const TRACK = process.env.SHOOMLA_TRACK ?? 'b';

/** Makes the names of one run unique. */
export const TAG = Date.now().toString(36).slice(-5);

/** The farm's day (Baku), `shift` days from today, as the API writes it. */
export const day = (shift = 0): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(
    Date.now() + shift * 86_400_000,
  );
/** 2026-12-24 as the screen writes it: 24.12.2026. */
export const shownDay = (iso: string): string => iso.split('-').reverse().join('.');
/** Qəpik as the screen writes it: 1234550 is «12 345,50 ₼». */
export const money = (qepik: number): string => {
  const [whole = '', part = ''] = (Math.abs(qepik) / 100).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ' ');
  return `${qepik < 0 ? '-' : ''}${grouped}${part === '00' ? '' : `,${part}`} ₼`;
};
/** Screen text with plain spaces, on one line. */
export const plain = (text: string): string => text.replace(/[\u00a0\u202f\s]+/g, ' ');
/** A locale text with its {{values}}. */
export const put = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(values[key]));
/** Matches a label or an option that starts with the text. */
export const starts = (text: string): RegExp =>
  new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
export const sum = <T>(rows: readonly T[], of: (row: T) => number): number =>
  rows.reduce((total, row) => total + of(row), 0);

interface Refusal {
  code: string;
  rule?: string;
  message: string;
}
/** The API as one signed-in user. A GET or a write that is refused throws; `why` gives the refusal instead. */
export interface Api {
  get: <T>(path: string) => Promise<T>;
  /** Every page of a list. */
  list: <T>(path: string) => Promise<T[]>;
  /** A write as sent. `create` adds the clientUuid. */
  send: <T>(method: 'POST' | 'PUT' | 'PATCH', path: string, body: object) => Promise<T>;
  create: <T = { id: string }>(path: string, body: object) => Promise<T>;
  /** [status, code, rule] of a write that must be refused; [status] when it was not. */
  why: (path: string, body: object) => Promise<unknown[]>;
}

export async function signInApi(name: string): Promise<Api> {
  const login = async (): Promise<string> => {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
      body: JSON.stringify({ email: `${name}.${TRACK}@shoomla.az`, password: 'demo1234' }),
    });
    if (!res.ok) throw new Error(`sign in ${name}: ${res.status} (seed-users.mjs run?)`);
    return ((await res.json()) as { data: { accessToken: string } }).data.accessToken;
  };
  let token = await login();
  const call = async (method: string, path: string, body?: object) => {
    const ask = () =>
      fetch(API + path, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        ...(body && { body: JSON.stringify(body) }),
      });
    let res = await ask();
    // A chain is longer than an access token lives.
    if (res.status === 401) {
      token = await login();
      res = await ask();
    }
    const answer = (await res.json().catch(() => ({}))) as { data?: unknown; error?: Refusal };
    return { status: res.status, ...answer };
  };
  const must = async <T>(method: string, path: string, body?: object): Promise<T> => {
    const { status, data, error } = await call(method, path, body);
    if (status >= 400) throw new Error(`${method} ${path} ${status} ${JSON.stringify(error)}`);
    return data as T;
  };
  return {
    get: (path) => must('GET', path),
    list: async <T>(path: string) => {
      const rows: T[] = [];
      for (let page = 1; ; page += 1) {
        const join = path.includes('?') ? '&' : '?';
        const next = await must<T[]>('GET', `${path}${join}limit=100&page=${page}`);
        rows.push(...next);
        if (next.length < 100) return rows;
      }
    },
    send: must,
    create: (path, body) => must('POST', path, { clientUuid: randomUUID(), ...body }),
    why: async (path, body) => {
      const { status, error } = await call('POST', path, body);
      return error ? [status, error.code, ...(error.rule ? [error.rule] : [])] : [status];
    },
  };
}

interface Farm {
  id: string;
  name: string;
  status: string;
  updatedAt: string;
}
export const farmNamed = async (api: Api, name: string): Promise<Farm> => {
  const farm = (await api.get<Farm[]>('/farms?limit=100')).find((row) => row.name === name);
  if (!farm) throw new Error(`no orchard «${name}»`);
  return farm;
};
/** An orchard of the chain's own, every figure from zero. Archive it at the end: only active ones count to the limit. */
export async function newFarm(api: Api, name: string) {
  const { id } = await api.create('/farms', { name, location: 'Quba' });
  return {
    id,
    name,
    archive: async () => {
      const { updatedAt } = await farmNamed(api, name);
      await api.send('PATCH', `/farms/${id}`, { updatedAt, status: 'ARCHIVED' });
    },
  };
}

/** A signed-in browser page on one orchard, with the picks every form of the app shares. */
export async function signIn(browser: Browser, name: string, farmId: string) {
  const context = await browser.newContext({ acceptDownloads: true });
  await context.addInitScript((selection) => {
    const store = (key: string, state: object) =>
      localStorage.setItem(`shoomla.${key}`, JSON.stringify({ state, version: 1 }));
    store('language', { language: 'az' });
    store('farm-scope', { selection });
  }, farmId);
  const page = await context.newPage();
  /** What went wrong unseen: an answer >= 400 no step expected, an answer the schemas refuse, a page error. */
  const problems: string[] = [];
  let allowed: string[] = [];
  page.on('response', (res) => {
    const path = new URL(res.url()).pathname;
    if (res.status() < 400 || !path.startsWith('/v1/') || path.endsWith('/auth/refresh')) return;
    if (!allowed.includes(`${res.status()} ${path.split('/').at(-1)}`))
      problems.push(`${res.request().method()} ${path} ${res.status()}`);
  });
  page.on('console', (message) => {
    if (message.text().includes('does not match the contract'))
      problems.push(message.text().slice(0, 500));
  });
  page.on('pageerror', (error) => problems.push(String(error).slice(0, 300)));

  await page.goto('/login');
  await page.locator('input[type=email]').fill(`${name}.${TRACK}@shoomla.az`);
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });

  /** The open dialog or drawer. */
  const dialog = page.getByRole('dialog').last();
  const button = (label: string) => dialog.getByRole('button', { name: label, exact: true });
  return {
    page,
    dialog,
    button,
    problems,
    /** `['422 complete']`: a refusal the next steps mean to get (status and the path's last part). */
    allow: (refusals: string[]) => {
      allowed = refusals;
    },
    /** Opens a screen afresh: the steps also write past the page. */
    open: async (path: string) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined);
    },
    /** Picks from a search field of the dialog: the last one of that label, as a new line comes last. */
    pick: async (label: string, text: string) => {
      const box = dialog.getByRole('combobox', { name: starts(label) }).last();
      await box.click();
      await box.fill(text);
      await dialog.getByRole('option').filter({ hasText: text }).first().click();
    },
    /** A labelled input, select or area of the dialog. */
    field: (label: string): Locator =>
      dialog
        .locator('input, select, textarea')
        .and(dialog.getByLabel(starts(label)))
        .last(),
    /** Presses a button of the dialog after its fields settled (a step of a wizard, the way into the next one). */
    press: async (label: string) => {
      await page.waitForTimeout(500);
      await button(label).click();
    },
    /** Presses the save when it opens (it waits for the preview) and waits for the dialog to close. */
    save: async (label: string) => {
      await page.waitForTimeout(700);
      await button(label).click();
      await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 30_000 });
    },
  };
}
export type Ui = Awaited<ReturnType<typeof signIn>>;

/** Retries a screen text until it holds every piece (a list refetches after a write). */
export const shows = async (ui: Ui, where: Locator, pieces: string[]): Promise<void> => {
  for (const piece of pieces)
    await expect
      .soft(async () => expect(plain((await where.allInnerTexts()).join(' | '))).toContain(piece))
      .toPass({ timeout: 15_000 });
  expect.soft(ui.problems).toEqual([]);
};
