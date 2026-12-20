// FINAL-2026-12 «Frontend fixes before handoff», tara items FF-e-1, FF-e-3, FF-e-4
// (docs/inventory/drafts/ff-frontend-fixes.md part 2, rows FF-e1 .. FF-e4).
import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const BAKI = 'Bakı Marketləri ASC';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** The BR-51 body of `POST /v1/tara/receipts` without a deposit (FINAL BR-51 «Request»). */
const BR51_KEYS = [
  'clientUuid',
  'date',
  'depositQepik',
  'farmId',
  'from',
  'kind',
  'note',
  'qtyMilli',
  'to',
  'typeId',
];

/** The JSON bodies of every POST to a path ending so, from now to the end of the test. */
function postBodies(pathEnd: string) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith(pathEnd))
      seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return () => Promise.all(seen);
}

async function openTara() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(/^Yararsız kimi işarələnməyən material sistemdə mövcud görünür/);
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
async function openForm(user: UserEvent, kind?: string) {
  await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
  const form = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
  await form.findByTestId('tara-balance');
  if (kind) await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), kind);
  return form;
}
type Form = Awaited<ReturnType<typeof openForm>>;
const save = (form: Form) => form.getByRole('button', { name: 'Qəbzi yaz' });
const qtyBox = (form: Form) => form.getByRole('spinbutton', { name: /^Say/ });
async function pick(user: UserEvent, form: Form, label: RegExp, option: string) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}
/** Turns the qaldı income toggle off when it is shown and on. */
async function noIncome(user: UserEvent, form: Form) {
  const toggle = await form.findByRole('switch');
  if (toggle.getAttribute('aria-checked') === 'true') await user.click(toggle);
}

describe('FF-e-1 the qaldı receipt carries its clientUuid and the BR-51 keys only', () => {
  test('without the income toggle: POST /tara/receipts has a uuid `clientUuid` and exactly the BR-51 keys', async () => {
    const bodies = postBodies('/v1/tara/receipts');
    const { user } = await openTara();
    const form = await openForm(user, 'qaldi');
    await pick(user, form, /^Haradan/, BAKI);
    await user.type(qtyBox(form), '1');
    await noIncome(user, form);
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await bodies();
    expect(body?.clientUuid).toMatch(UUID);
    expect(Object.keys(body!).toSorted()).toEqual(BR51_KEYS);
  });

  test('with the income toggle: the other-income `taraMove` is the same BR-51 body with its clientUuid', async () => {
    const bodies = postBodies('/v1/finance/other-income');
    const { user } = await openTara();
    const form = await openForm(user, 'qaldi');
    await pick(user, form, /^Haradan/, BAKI);
    await user.type(qtyBox(form), '1');
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    const drawer = within(await screen.findByRole('dialog', { name: 'Yeni gəlir' }));
    await user.type(drawer.getByLabelText(/^Tarix/), todayIso());
    await user.selectOptions(drawer.getByRole('combobox', { name: /^Kateqoriya/ }), 'Xidmət');
    await pick(user, drawer, /^Qəbul edən/, 'Elşən Quliyev');
    const incomeSave = drawer.getByRole('button', { name: i18n.t('finance.incomeForm.save') });
    await waitFor(() => expect(incomeSave).toBeEnabled());
    await user.click(incomeSave);
    expect(await screen.findByText('Gəlir + tara qəbzi birgə yazıldı')).toBeVisible();
    const [body] = await bodies();
    const move = body?.taraMove as Record<string, unknown>;
    expect(move.clientUuid).toMatch(UUID);
    expect(Object.keys(move).toSorted()).toEqual(BR51_KEYS);
  });
});

describe('FF-e-3 a kind change after «Qaytar» never sends the return link on a qaldı', () => {
  test('«Qaytar» of the Bim, then «Onlarda qaldı»: the body has no `typeIdTo` / `ret`', async () => {
    // A party holds the Bim of Quba Bağı, so «Haradan» lists it on a qaldı.
    db.taraMoves = [
      ...db.taraMoves,
      {
        id: 'TA-035',
        kind: 'gonder',
        typeId: 'tt-f1-bim',
        qtyMilli: 5000,
        date: '2026-10-02',
        from: 'f:f1',
        to: `p:${BAKI}`,
        note: '',
        depozit: null,
        who: 'Elçin Şəfa',
        createdAt: '2026-10-02T09:00:00',
      },
    ];
    const bodies = postBodies('/v1/tara/receipts');
    const { user } = await openTara();
    const section = within(
      (await screen.findByRole('heading', { name: 'Bağlararası köçürmə' })).closest('section')!,
    );
    const row = section.getByText('Bim').closest('li')!;
    await user.click(within(row).getByRole('button', { name: 'Qaytar' }));
    const form = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
    await form.findByTestId('tara-balance');
    await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qaldi');
    expect(form.getByRole('combobox', { name: /^Tara növü/ })).toHaveValue('tt-f1-bim');
    await pick(user, form, /^Haradan/, BAKI);
    await user.clear(qtyBox(form));
    await user.type(qtyBox(form), '1');
    await noIncome(user, form);
    await waitFor(() => expect(save(form)).toBeEnabled());
    await user.click(save(form));
    expect(await screen.findByText('TA-036 yazıldı')).toBeVisible();
    const [body] = await bodies();
    expect(body).not.toHaveProperty('typeIdTo');
    expect(body).not.toHaveProperty('ret');
    expect(Object.keys(body!).toSorted()).toEqual(BR51_KEYS);
  });
});

describe('FF-e-4 the tara texts stop at 200 characters (openapi tara-moves `reason` maxLength 200)', () => {
  test('the receipt note takes at most 200', async () => {
    const { user } = await openTara();
    const form = await openForm(user);
    const note = form.getByRole('textbox', { name: /^Qeyd/ });
    await user.click(note);
    await user.paste('a'.repeat(250));
    expect(note).toHaveValue('a'.repeat(200));
  });

  test('the count reason takes at most 200', async () => {
    const { user } = await openTara();
    await user.click(await screen.findByRole('button', { name: 'Sayım' }));
    const form = within(await screen.findByRole('dialog', { name: 'Tara sayımı' }));
    await form.findByTestId('tara-count-system');
    const total = form.getByRole('spinbutton', { name: /^İndi neçə var/ });
    await user.type(total, '1');
    const reason = await form.findByRole('textbox', { name: /^Fərqin səbəbi/ });
    await user.click(reason);
    await user.paste('b'.repeat(250));
    expect(reason).toHaveValue('b'.repeat(200));
  });
});
