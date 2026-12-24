import i18n from 'i18next';
import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// S3 B17 (docs/inventory/drafts/land-delete-archive-b17.md, map wiki/prototype/Land Tenure Archive Logic.md §4, §5):
// «Sil» reads the kvartal's linked records (AN-17); none: «Bu kvartal silinsin?» and a hard delete; some: «Bu kvartal
// arxivə göndərilsin?» with the counts and a reason (trim ≥ 3). The archive section «Arxivdə: n kvartal» (B17r, Q128,
// Q135 b; other terms in landTermTexts.test.tsx) names the orchard, when,
// who and the reason; Sahib and Menecer restore (Q15, LND-03). Seed: f1k1 / f1k2 carry plantings (linked).
const v1 = `${env.apiBaseUrl}/v1`;
const LINKS = `${v1}/parcels/:id/links`;
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

const links = (counts: Partial<Record<string, number>>) =>
  server.use(
    http.get(LINKS, () =>
      HttpResponse.json({
        data: { plantings: 0, workEntries: 0, materials: 0, financeRecords: 0, ...counts },
      }),
    ),
  );
const openDetail = (parcelId = 'f1k1', login = 'sahib@shoomla.az') => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(login);
  return renderApp(ROUTES.parcel(parcelId));
};
const sil = () => screen.findByRole('button', { name: 'Sil' });
/** f1k1 without any linked record, so the mock's own count and DELETE answer «none». */
const unlink = () => {
  db.plantings = db.plantings.filter((item) => item.parcelId !== 'f1k1');
  db.losses = db.losses.filter((loss) => db.plantings.some((item) => item.id === loss.plantingId));
  db.workEntries = db.workEntries.filter((entry) => entry.parcelId !== 'f1k1');
  db.fieldMaterials = db.fieldMaterials.filter((item) => item.parcelId !== 'f1k1');
  db.financeEvents = db.financeEvents.filter(
    (event) => !(event.lines ?? []).some((line) => line.parcelId === 'f1k1'),
  );
};
const ARCHIVE_TITLE = 'Bu kvartal arxivə göndərilsin?';
const DELETE_TITLE = 'Bu kvartal silinsin?';

describe('«Sil»: delete or archive (I-1 .. I-14)', () => {
  test('B-44 / I-5 / I-6: linked records: the archive dialog with the counts, zero kinds left out', async () => {
    links({ plantings: 4, workEntries: 16, financeRecords: 23 });
    const { user } = openDetail();
    await user.click(await sil());
    const dialog = await screen.findByRole('dialog', { name: ARCHIVE_TITLE });
    expect(plain(within(dialog).getByTestId('archive-links').textContent)).toBe(
      'Bağlı qeydlər: 4 əkmə · 16 iş qeydi · 23 maliyyə qeydi. Kvartal silinmir, arxivə keçir: siyahılarda və yeni qeyd formalarında görünmür, köhnə hesabatlarda və mayada qalır. Geri qaytarmağı yalnız Sahib və Menecer edə bilər.',
    );
    const reason = within(dialog).getByRole('textbox', { name: 'Səbəb (məcburi)' });
    expect(reason).toHaveAttribute(
      'placeholder',
      'məs. ağaclar çıxarıldı, sahə icarəyə qaytarıldı',
    );
    expect(reason).toBeEnabled();
  });

  test('B-45 / I-2 / I-3: no linked record: «Bu kvartal silinsin?» with the plain body and a red «Sil»', async () => {
    unlink();
    const { user } = openDetail();
    await user.click(await sil());
    const dialog = await screen.findByRole('dialog', { name: DELETE_TITLE });
    expect(
      within(dialog).getByText('Quba Bağı — Alma bağı · 1-ci kvartal silinəcək.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Bu kvartal üçün bağlı qeyd yoxdur, ona görə tam silinir.'),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Sil' })).toBeEnabled();
  });

  test('B-46 / B-48 / I-8: a reason under 3 characters: aria-disabled, a click toasts and sends nothing', async () => {
    links({ plantings: 2 });
    const patches = recordRequests('PATCH', '/parcels/f1k1');
    const { user } = openDetail();
    await user.click(await sil());
    const dialog = await screen.findByRole('dialog', { name: ARCHIVE_TITLE });
    const confirm = within(dialog).getByRole('button', { name: 'Arxivə göndər' });
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    const reason = within(dialog).getByRole('textbox');
    await user.type(reason, ' ab ');
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    await user.click(confirm);
    expect(await screen.findByText('Arxivə göndərmə səbəbini yazın.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: ARCHIVE_TITLE })).toBeInTheDocument();
    expect(patches).toEqual([]);
  });

  test('B-47 / B-49 / I-9: « sınaq » is sent trimmed; one toast; to the list; the archive row has who, when, reason', async () => {
    links({ plantings: 2 });
    const bodies: unknown[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PATCH' && request.url.includes('/parcels/f1k1'))
        void request
          .clone()
          .json()
          .then((body) => bodies.push(body));
    });
    const { user, router } = openDetail();
    await user.click(await sil());
    const dialog = await screen.findByRole('dialog', { name: ARCHIVE_TITLE });
    await user.type(within(dialog).getByRole('textbox'), ' sınaq ');
    const confirm = within(dialog).getByRole('button', { name: 'Arxivə göndər' });
    expect(confirm).not.toHaveAttribute('aria-disabled', 'true');
    await user.click(confirm);
    expect(
      await screen.findByText('Alma bağı · 1-ci kvartal arxivə göndərildi.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards));
    expect(bodies[0]).toMatchObject({ status: 'ARCHIVED', archiveReason: 'sınaq' });
    await user.click(await screen.findByText('Arxivdə: 1 kvartal'));
    const row = await screen.findByTestId('archived-row');
    expect(plain(within(row).getByTestId('archived-sub').textContent)).toMatch(
      /^Quba Bağı · arxivə: \d{2}\.\d{2}\.\d{4} \d{2}:\d{2} · Elçin Şəfa$/,
    );
    expect(within(row).getByText('Səbəb: sınaq')).toBeInTheDocument();
    server.events.removeAllListeners();
  });

  test('B-50 / I-4 / I-10: delete removes the kvartal (not archived), to the list, toast (Q126 a)', async () => {
    unlink();
    const deletes = recordRequests('DELETE', '/parcels/f1k1');
    const { user, router } = openDetail();
    await user.click(await sil());
    const dialog = await screen.findByRole('dialog', { name: DELETE_TITLE });
    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    expect(await screen.findByText('Alma bağı · 1-ci kvartal silindi.')).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards));
    expect(deletes).toHaveLength(1);
    expect(db.parcels.some((parcel) => parcel.id === 'f1k1')).toBe(false);
    expect(screen.queryByText(/Arxivdə:/)).not.toBeInTheDocument();
  });

  test('B-51: a double click on «Sil» sends one DELETE', async () => {
    unlink();
    const deletes = recordRequests('DELETE', '/parcels/f1k1');
    const { user } = openDetail();
    await user.click(await sil());
    const dialog = await screen.findByRole('dialog', { name: DELETE_TITLE });
    await slowDoubleClick(within(dialog).getByRole('button', { name: 'Sil' }));
    await screen.findByText('Alma bağı · 1-ci kvartal silindi.');
    expect(deletes).toHaveLength(1);
  });

  test('B-52: a 409 on delete (a link appeared) turns the dialog into the archive form with the new counts', async () => {
    links({});
    server.use(
      http.delete(`${v1}/parcels/:id`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'LOCKED',
              message: 'linked',
              details: { plantings: 1, workEntries: 0, materials: 2, financeRecords: 0 },
            },
          },
          { status: 409 },
        ),
      ),
    );
    const { user } = openDetail();
    await user.click(await sil());
    const dialog = await screen.findByRole('dialog', { name: DELETE_TITLE });
    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    const archive = await screen.findByRole('dialog', { name: ARCHIVE_TITLE });
    expect(plain(within(archive).getByTestId('archive-links').textContent)).toMatch(
      /^Bağlı qeydlər: 1 əkmə · 2 material\./,
    );
  });

  test('B-52: a failed archive write toasts the error, the dialog stays with the reason', async () => {
    links({ plantings: 1 });
    server.use(
      http.patch(`${v1}/parcels/:id`, () =>
        HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 }),
      ),
    );
    const patches = recordRequests('PATCH', '/parcels/f1k1');
    const { user } = openDetail();
    await user.click(await sil());
    const dialog = await screen.findByRole('dialog', { name: ARCHIVE_TITLE });
    await user.type(within(dialog).getByRole('textbox'), 'sınaq');
    const confirm = within(dialog).getByRole('button', { name: 'Arxivə göndər' });
    await user.click(confirm);
    await waitFor(() => expect(patches).toHaveLength(1));
    await waitFor(() => expect(confirm).not.toHaveAttribute('aria-busy', 'true'));
    expect(screen.getByRole('dialog', { name: ARCHIVE_TITLE })).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox')).toHaveValue('sınaq');
  });

  // BW8e3: a failed read opens the archive form, no hard delete without the backend's counts (owner Q524 a, §46; was
  // a toast and no dialog).
  test('B-53 / I-1: «Sil» is busy while the counts load; a failed read is said and opens nothing', async () => {
    server.use(
      http.get(LINKS, async () => {
        await delay(200);
        return HttpResponse.json(
          { error: { code: 'UNAVAILABLE', message: 'down' } },
          { status: 503 },
        );
      }),
    );
    const { user } = openDetail();
    const button = await sil();
    await user.click(button);
    expect(button).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(button).not.toHaveAttribute('aria-busy', 'true'));
    expect(await screen.findByText(i18n.t('common.errors.unavailable'))).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('B-54 / I-11: «İmtina» and «Sil» again: the reason is empty', async () => {
    links({ plantings: 1 });
    const { user } = openDetail();
    await user.click(await sil());
    let dialog = await screen.findByRole('dialog', { name: ARCHIVE_TITLE });
    await user.type(within(dialog).getByRole('textbox'), 'sınaq');
    await user.click(within(dialog).getByRole('button', { name: 'İmtina' }));
    // A typed reason asks first (owner Q717 a, Q720 a, slice OB9b).
    await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await user.click(await sil());
    dialog = await screen.findByRole('dialog', { name: ARCHIVE_TITLE });
    expect(within(dialog).getByRole('textbox')).toHaveValue('');
  });

  test('S-9: the mock counts a kvartal with plantings as linked and an empty one as not', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = openDetail('f1k2');
    await user.click(await sil());
    expect(await screen.findByRole('dialog', { name: ARCHIVE_TITLE })).toBeInTheDocument();
  });
});

describe('archive section (I-15 .. I-20)', () => {
  const archive = (id: string, extra: Record<string, unknown> = {}) => {
    const parcel = db.parcels.find((item) => item.id === id)!;
    Object.assign(parcel, {
      status: 'ARCHIVED',
      archivedAt: '2026-10-21T14:04:00.000Z',
      archivedBy: 'Elçin Şəfa',
      archiveReason: 'QA-S arxiv sınağı',
      ...extra,
    });
  };
  const openList = (login = 'sahib@shoomla.az', selection = 'f1') => {
    useFarmScopeStore.setState({ selection });
    signInAs(login);
    return renderApp(MODULE_PATHS.orchards);
  };

  test('I-15 / I-16 / I-17 / I-18: head, title, orchard · when · who, reason', async () => {
    archive('f1k2');
    const { user } = openList();
    await user.click(await screen.findByText('Arxivdə: 1 kvartal'));
    const row = await screen.findByTestId('archived-row');
    expect(within(row).getByText('Alma bağı · 2-ci kvartal')).toBeInTheDocument();
    expect(plain(within(row).getByTestId('archived-sub').textContent)).toMatch(
      /^Quba Bağı · arxivə: 21\.10\.2026 \d{2}:04 · Elçin Şəfa$/,
    );
    expect(within(row).getByText('Səbəb: QA-S arxiv sınağı')).toBeInTheDocument();
    expect(screen.getByText('hesabatda qalır · siyahıda yox')).toBeInTheDocument();
  });

  test('I-18: no reason reads «Səbəb: —»', async () => {
    archive('f1k2', { archiveReason: null, archivedBy: null, archivedAt: null });
    const { user } = openList();
    await user.click(await screen.findByText('Arxivdə: 1 kvartal'));
    expect(await screen.findByText('Səbəb: —')).toBeInTheDocument();
  });

  test('B-56 / I-20: Sahib restores after the confirm; the toast names product and kvartal', async () => {
    archive('f1k2');
    const { user } = openList();
    await user.click(await screen.findByText('Arxivdə: 1 kvartal'));
    await user.click(await screen.findByRole('button', { name: 'Geri qaytar' }));
    const confirm = await screen.findByRole('dialog');
    await user.click(within(confirm).getByRole('button', { name: 'Geri qaytar' }));
    expect(
      await screen.findByText('Alma bağı · 2-ci kvartal arxivdən qaytarıldı.'),
    ).toBeInTheDocument();
  });

  test('B-57 / I-19: a reader sees «geri qaytarma — yalnız Sahib və Menecer», no button', async () => {
    archive('f1k2');
    const { user } = openList('baxis@shoomla.az');
    await user.click(await screen.findByText('Arxivdə: 1 kvartal'));
    expect(await screen.findByText('geri qaytarma — yalnız Sahib və Menecer')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Geri qaytar' })).not.toBeInTheDocument();
  });

  test('B-58: «Bütün bağlar» lists the rows with their orchard, no «Geri qaytar»', async () => {
    archive('f1k2');
    const { user } = openList('sahib@shoomla.az', 'all');
    await user.click(await screen.findByText(/^Arxivdə: \d+ kvartal$/));
    const row = await screen.findByTestId('archived-row');
    expect(plain(within(row).getByTestId('archived-sub').textContent)).toMatch(/^Quba Bağı · /);
    expect(screen.queryByRole('button', { name: 'Geri qaytar' })).not.toBeInTheDocument();
  });
});
