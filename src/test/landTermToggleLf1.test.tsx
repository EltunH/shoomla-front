// S3 group LF, slice LF1 (inventory docs/inventory/drafts/land-term-toggle-lf1.md T-1 .. T-20, audit LND-13): the
// «TERMİNOLOGİYA» buttons on the land list write the orchard's level name, the same setting Reyestr › Tənzimləmələr
// writes (RS4a, one PATCH /v1/farm-settings). Built on the «Tövsiyəm» lines: Q392 a («Bütün bağlar»: the text «Bağ
// seçin — hər bağın öz dəyəri», nothing written), Q393 a (reading roles: the two names as plain text, no buttons);
// owner N5 a (per orchard), Q340 b (BW4: the Sahib writes by default), «request buttons busy» (one write per click).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 20_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const TITLE = 'Bölgənizdə fərqli deyilirsə — dəyişin';

const open = (
  login = 'sahib@shoomla.az',
  selection = 'f1',
  path: string = MODULE_PATHS.orchards,
) => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(path);
};
/** The row of the «TERMİNOLOGİYA» label. */
const toggleRow = async () => {
  const label = await screen.findByText(t('land.terminology'));
  const row = label.parentElement;
  if (!(row instanceof HTMLElement)) throw new Error('no toggle row');
  return row;
};
const termButton = async (name: string) => within(await toggleRow()).findByRole('button', { name });

function patchBodies() {
  const bodies: Record<string, unknown>[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PATCH' && new URL(request.url).pathname === '/v1/farm-settings')
      void request
        .clone()
        .json()
        .then((body: Record<string, unknown>) => bodies.push(body));
  });
  return bodies;
}

describe('LF1 writer (T-3 .. T-10, B-1, B-2, B-4)', () => {
  test('B-1, B-2: Sahib on Quba: «Kvartal» → «Parsel» and back, a toast each time, every land text renames', async () => {
    const bodies = patchBodies();
    const { user } = open();
    const kvartal = await termButton('Kvartal');
    expect(kvartal).toBeEnabled();
    expect(kvartal).toHaveAttribute('title', TITLE);
    expect(await termButton('Seksiya')).toHaveAttribute('title', TITLE);
    await user.click(kvartal);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(await termButton('Parsel')).toBeEnabled();
    expect(await screen.findByText('Bağlar, parsel siyahısı və sahələr')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Parsel əlavə et' })).toBeInTheDocument();
    expect(FARM_SETTINGS.f1?.terminologyL2).toBe('Parsel');
    await user.click(await termButton('Parsel'));
    expect(await termButton('Kvartal')).toBeInTheDocument();
    expect(await screen.findByText('Bağlar, kvartal siyahısı və sahələr')).toBeInTheDocument();
    expect(bodies.map((body) => [body.farmId, body.terminologyL2])).toEqual([
      ['f1', 'Parsel'],
      ['f1', 'Kvartal'],
    ]);
  });

  test('B-4: level 3 «Seksiya» → «Blok» writes terminologyL3 only', async () => {
    const bodies = patchBodies();
    const { user } = open();
    await user.click(await termButton('Seksiya'));
    expect(await termButton('Blok')).toBeInTheDocument();
    expect(bodies).toEqual([expect.objectContaining({ farmId: 'f1', terminologyL3: 'Blok' })]);
    expect(bodies[0]).not.toHaveProperty('terminologyL2');
    expect(FARM_SETTINGS.f1?.terminologyL3).toBe('Blok');
  });

  test('B-5, B-6: a custom name «Sahə» shows on the button; a click replaces it with «Kvartal»', async () => {
    FARM_SETTINGS.f1!.terminologyL2 = 'Sahə';
    const bodies = patchBodies();
    const { user } = open();
    await user.click(await termButton('Sahə'));
    expect(await termButton('Kvartal')).toBeInTheDocument();
    expect(bodies.map((body) => body.terminologyL2)).toEqual(['Kvartal']);
  });

  test('B-7: a blank stored name shows the base name and toggles from it', async () => {
    FARM_SETTINGS.f1!.terminologyL2 = '   ';
    const bodies = patchBodies();
    const { user } = open();
    await user.click(await termButton('Kvartal'));
    expect(await termButton('Parsel')).toBeInTheDocument();
    expect(bodies.map((body) => body.terminologyL2)).toEqual(['Parsel']);
  });

  test('B-3, T-17: a double click writes once; both buttons are busy while the PATCH runs', async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.patch(`${v1}/farm-settings`, async () => {
        await held;
        return undefined;
      }),
    );
    const bodies = patchBodies();
    const { user } = open();
    const kvartal = await termButton('Kvartal');
    await user.dblClick(kvartal);
    await waitFor(() => expect(kvartal).toBeDisabled());
    expect(kvartal).toHaveAttribute('aria-busy', 'true');
    expect(await termButton('Seksiya')).toBeDisabled();
    release();
    expect(await termButton('Parsel')).toBeEnabled();
    expect(bodies).toHaveLength(1);
  });

  test('Menecer reads the names as text by default (Q340 b, BW4)', async () => {
    open('menecer@shoomla.az');
    const row = await toggleRow();
    expect(within(row).queryAllByRole('button')).toHaveLength(0);
    expect(within(row).getByText('Kvartal')).toBeInTheDocument();
  });
});

describe('LF1 one setting, per orchard (T-12, T-13, B-9)', () => {
  test('B-9: a toggle on Quba leaves Şamaxı its own «Parsel / Blok»; Şamaxı toggles on its own', async () => {
    const { user } = open();
    await user.click(await termButton('Seksiya'));
    await termButton('Blok');
    expect(FARM_SETTINGS.f2).toMatchObject({ terminologyL2: 'Parsel', terminologyL3: 'Blok' });
    useFarmScopeStore.setState({ selection: 'f2' });
    await user.click(await termButton('Parsel'));
    expect(await termButton('Kvartal')).toBeInTheDocument();
    expect(FARM_SETTINGS.f2?.terminologyL2).toBe('Kvartal');
    expect(FARM_SETTINGS.f1).toMatchObject({ terminologyL2: null, terminologyL3: 'Blok' });
  });

  test('T-12: the Tənzimləmələr chips read the value the land button wrote', async () => {
    const { user, router } = open();
    await user.click(await termButton('Kvartal'));
    await termButton('Parsel');
    await router.navigate('/registry/config');
    const level2 = await screen.findByRole('group', { name: '2-ci səviyyənin adı' });
    expect(within(level2).getByRole('button', { name: 'Parsel' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

describe('LF1 no write (T-14, T-15, Q392 a, Q393 a)', () => {
  test('Q392 a: «Bütün bağlar» shows «Bağ seçin — hər bağın öz dəyəri» in place of the buttons', async () => {
    open('sahib@shoomla.az', 'all');
    const row = await toggleRow();
    expect(within(row).queryAllByRole('button')).toHaveLength(0);
    expect(within(row).getByText(t('registry.settings.allFarms'))).toBeInTheDocument();
  });

  test.each(['muhasib@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az'])(
    'Q393 a: %s reads the two names as text, no button',
    async (login) => {
      open(login);
      const row = await toggleRow();
      expect(await within(row).findByText('Kvartal')).toBeInTheDocument();
      expect(within(row).getByText('Seksiya')).toBeInTheDocument();
      expect(within(row).queryAllByRole('button')).toHaveLength(0);
    },
  );
});

describe('LF1 failed write (T-18)', () => {
  test('a failed PATCH: error toast, the name stays, the buttons are live again', async () => {
    server.use(
      http.patch(`${v1}/farm-settings`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      ),
    );
    const { user } = open();
    await user.click(await termButton('Kvartal'));
    expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
    expect(await termButton('Kvartal')).toBeEnabled();
    expect(FARM_SETTINGS.f1?.terminologyL2).toBeNull();
  });

  test('409: the stale toast, every settings read refetched, the buttons show the stored name', async () => {
    const { user } = open();
    const kvartal = await termButton('Kvartal');
    // Another writer saved «Blok» meanwhile: the token the page holds is stale.
    FARM_SETTINGS.f1 = { ...FARM_SETTINGS.f1!, terminologyL3: 'Blok', updatedAt: 'later' };
    await user.click(kvartal);
    expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
    expect(await termButton('Blok')).toBeInTheDocument();
    expect(await termButton('Kvartal')).toBeEnabled();
    expect(FARM_SETTINGS.f1.terminologyL2).toBeNull();
  });
});
