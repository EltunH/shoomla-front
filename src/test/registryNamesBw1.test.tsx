// Group BW, slice BW1 (inventory docs/inventory/drafts/registry-names-bw1.md B-1 .. B-12): catalogue names follow the
// owner's Z-18 (Q451 b) and the vault (3.10-registry.md:95). The unique key folds only case and i / ı / I / İ; «ə / e»,
// the other Azerbaijani letters, spaces and punctuation make a name only similar: the list's `?similarTo=` returns
// those rows and the form shows the amber «oxşar ad var» note, the save stays on.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { db, listed } from '@/mocks/db';
import { EMPLOYEES, staffName } from '@/mocks/fieldWork';
import { nameKey, similarKey } from '@/mocks/names';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const similarText = (names: string[]) =>
  t('registry.catalog.similarName', { names: names.map((name) => `«${name}»`).join(', ') });

describe('mock keys (E-1, E-2)', () => {
  test('B-3, B-4: the unique key folds case and i / ı / I / İ only', () => {
    expect(nameKey('ƏDƏD')).toBe(nameKey('ədəd'));
    expect(nameKey('KIRMIZI')).toBe(nameKey('Kırmızı'));
    expect(nameKey('İnək')).toBe(nameKey('inək'));
    expect(nameKey('Kelem')).not.toBe(nameKey('Kələm'));
    expect(nameKey('Aaf-Meyvə MMC')).not.toBe(nameKey('Aaf Meyvə MMC'));
  });

  test('B-2, B-6: the similar key is the prototype fold', () => {
    expect(similarKey('Kelem')).toBe(similarKey('Kələm'));
    expect(similarKey('Aaf-Meyve  mmc')).toBe(similarKey('Aaf Meyvə MMC'));
    expect(similarKey('Çay şüşə')).toBe(similarKey('cay suse'));
  });

  test('B-9, B-3: `?similarTo=` returns the alike rows by full name, not the equal one', () => {
    const ask = (name: string) =>
      listed(
        new Request(`http://x/?similarTo=${encodeURIComponent(name)}`),
        EMPLOYEES,
        staffName,
      ).map(staffName);
    expect(ask('Kamran Eliyev')).toEqual(['Kamran Əliyev']);
    expect(ask('KAMRAN ƏLİYEV')).toEqual([]);
    expect(ask('Kamran')).toEqual([]);
  });
});

async function openUnitCreate() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab('units'));
  await screen.findByRole('table');
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni vahid' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni vahid' });
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(/Vahid adı/),
    short: within(dialog).getByLabelText(/Qısaltma/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

describe('the unit form (E-3)', () => {
  test('B-1: one character asks nothing', async () => {
    const requests = recordRequests('GET', '/units');
    const { user, name } = await openUnitCreate();
    await user.type(name, 'e');
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(requests.some((url) => url.includes('similarTo'))).toBe(false);
  });

  // BW8b1: system units are stored in English (Q449 a); the examples are «dəst», stored «dəst» as BR-74 asks (OA9,
  // Q496 a); the 422
  // has no `details` (BR-26): the duplicate text names the typed name.
  test('B-2, B-10: «dest» shows the note with «dəst», the save creates the row; a cleared name drops it', async () => {
    const { user, dialog, name, short, add } = await openUnitCreate();
    await user.type(name, 'dest');
    expect(await within(dialog).findByText(similarText(['dəst']))).toBeInTheDocument();
    await user.clear(name);
    await waitFor(() =>
      expect(within(dialog).queryByText(similarText(['dəst']))).not.toBeInTheDocument(),
    );
    await user.type(name, 'dest');
    await within(dialog).findByText(similarText(['dəst']));
    await user.type(short, 'ds');
    expect(add).toBeEnabled();
    await user.click(add);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(db.units.some((unit) => unit.name === 'dest')).toBe(true);
  });

  // Gate BG1a G-1 (Q498 a): «DƏST» is the system unit's label, refused by the app and named by its label.
  test('B-3: «DƏST» has no note and the save answers the duplicate', async () => {
    const { user, dialog, name, short, add } = await openUnitCreate();
    await user.type(name, 'DƏST');
    await user.type(short, 'x');
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(within(dialog).queryByText(/Oxşar ad var/)).not.toBeInTheDocument();
    await user.click(add);
    expect(
      await within(dialog).findByText(t('registry.catalog.units.duplicate', { name: 'dəst' })),
    ).toBeInTheDocument();
  });

  test('B-8: a failed similar request leaves no note and the form saves', async () => {
    server.use(
      http.get(`${env.apiBaseUrl}/v1/units`, ({ request }) =>
        new URL(request.url).searchParams.has('similarTo')
          ? HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 })
          : undefined,
      ),
    );
    const { user, dialog, name, short, add } = await openUnitCreate();
    // A look-alike of a user unit (QA-Qutu) only the request finds; a system label («edəd» / «Ədəd») is the app's own
    // check since gate BG1a G-27.
    await user.type(name, 'qa qutu');
    await user.type(short, 'qq');
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(within(dialog).queryByText(/Oxşar ad var/)).not.toBeInTheDocument();
    expect(add).toBeEnabled();
  });
});

describe('the party form (E-3, B-5, B-7)', () => {
  test('B-5: «Aaf Meyve MMC» warns and creates a second customer', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('customers'));
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('registry.form.newTitle.CUSTOMER'),
    });
    const before = db.parties.filter((party) => party.farmId === 'f1').length;
    await user.type(
      within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
      'Aaf Meyve MMC',
    );
    expect(await within(dialog).findByText(similarText(['Aaf Meyvə MMC']))).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(db.parties.filter((party) => party.farmId === 'f1').length).toBe(before + 1);
  });

  test('B-7: an edit never lists its own row', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('customers'));
    const table = await screen.findByRole('table');
    await user.click(
      within(table).getByRole('button', { name: `${t('common.actions.edit')}: Aaf Meyvə MMC` }),
    );
    const dialog = await screen.findByRole('dialog');
    const name = within(dialog).getByLabelText(t('registry.form.name'), { exact: false });
    await user.clear(name);
    await user.type(name, 'Aaf Meyve MMC');
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(within(dialog).queryByText(/Oxşar ad var/)).not.toBeInTheDocument();
  });
});
