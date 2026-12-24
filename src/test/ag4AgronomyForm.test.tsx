import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { addDaysIso } from '@/features/field-work';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { MATERIALS } from '@/mocks/materials';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// Slice AG4 (docs/inventory/drafts/ag4-agronomy-new-fields.md, behaviour table B4-1 .. B4-25): the «Yeni tövsiyə» modal
// as a form: its frame, every field, the options, defaults, prefill, the way one field clears another and the Tab
// order. The save, the validation line and the journal rows are AG5.

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const TITLE = 'Yeni tövsiyə';
const ADD = '+ Tövsiyə yaz';
const ALL_SORTS = 'Bütün sortlar (bütün kvartal)';
const OTHER = 'Başqa (yaz) — siyahıya əlavə olunur…';
const BASE_TARGETS = [
  'Alma meyvə qurdu',
  'Unlu şeh',
  'Qotur (parsha)',
  'Yarpaq biti',
  'Gənə',
  'Monilioz',
  'Mildiu (üzüm)',
  'Qidalanma çatışmazlığı',
  'Alaq otu',
];

async function openForm(email = SAHIB, selection: string | null = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  renderApp(MODULE_PATHS.agronomy);
  fireEvent.click(await screen.findByRole('button', { name: ADD }));
  return screen.findByRole('dialog', { name: TITLE });
}

const select = (dialog: HTMLElement, label: RegExp | string) =>
  within(dialog).getByLabelText<HTMLSelectElement>(label);
const optionTexts = (element: HTMLSelectElement) =>
  [...element.options].map((option) => option.textContent);
const farmSelect = (dialog: HTMLElement) => select(dialog, 'Bağ');
const parcelSelect = (dialog: HTMLElement) => select(dialog, /^Kvartal/);
const targetSelect = (dialog: HTMLElement) => select(dialog, /^Hədəf \(nəyə qarşı\)/);
const names = (dialog: HTMLElement) =>
  within(dialog).getAllByLabelText<HTMLSelectElement>('Preparat');
const doses = (dialog: HTMLElement) => within(dialog).getAllByLabelText<HTMLInputElement>('Doza');
const units = (dialog: HTMLElement) =>
  within(dialog).getAllByLabelText<HTMLSelectElement>('Ölçü vahidi');
const chip = (dialog: HTMLElement, name: string) => within(dialog).getByRole('button', { name });
const sortButton = (dialog: HTMLElement) =>
  within(dialog).queryByRole('button', { expanded: false }) ??
  within(dialog).queryByRole('button', { expanded: true });

/** The ACTIVE parcels of f1 that have a planting. */
function f1Parcels() {
  const planted = db.parcels.filter(
    (item) =>
      item.farmId === 'f1' &&
      item.status === 'ACTIVE' &&
      db.plantings.some((planting) => planting.parcelId === item.id),
  );
  return { planted };
}

/** Waits until the kvartal options are loaded, then picks one by its id. */
async function pickParcel(dialog: HTMLElement, parcelId: string) {
  await waitFor(() => {
    expect(parcelSelect(dialog).options.length).toBeGreaterThan(1);
  });
  fireEvent.change(parcelSelect(dialog), { target: { value: parcelId } });
}

async function pickName(dialog: HTMLElement, index: number, text: string) {
  await waitFor(() => {
    expect(optionTexts(names(dialog)[index]!)).toContain(text);
  });
  const option = [...names(dialog)[index]!.options].find((item) => item.textContent === text)!;
  fireEvent.change(names(dialog)[index]!, { target: { value: option.value } });
}

const safety = (dialog: HTMLElement) =>
  within(dialog)
    .queryAllByTestId('agro-safety')
    .map((item) => item.textContent);

describe('AG4 «Yeni tövsiyə» form', () => {
  test('T1 B4-1, B4-3, B4-4: the defaults on the orchard on screen, a changed form asks on Escape and İmtina (OB6, Q717 a), fresh after', async () => {
    const dialog = await openForm();
    expect(farmSelect(dialog)).toHaveValue('f1');
    expect(parcelSelect(dialog)).toHaveValue('');
    expect(parcelSelect(dialog).options[0]).toHaveTextContent('— bütün bağ (hər kvartal)');
    expect(targetSelect(dialog)).toHaveValue('');
    expect(targetSelect(dialog).options[0]).toHaveTextContent('— hədəf seçin');
    expect(names(dialog)).toHaveLength(1);
    expect(names(dialog)[0]).toHaveValue('');
    expect(names(dialog)[0]!.options[0]).toHaveTextContent('— preparat seçin');
    expect(doses(dialog)[0]).toHaveValue('');
    expect(units(dialog)[0]).toHaveValue('L_PER_HA');
    expect(chip(dialog, 'çiləmə')).toHaveAttribute('aria-pressed', 'true');
    expect(chip(dialog, 'fertiqasiya')).toHaveAttribute('aria-pressed', 'false');
    expect(within(dialog).getByLabelText('Son icra tarixi')).toHaveValue(addDaysIso(todayIso(), 5));
    expect(select(dialog, 'Prioritet')).toHaveValue('NORMAL');
    expect(within(dialog).getByLabelText('Qeyd')).toHaveValue('');
    // No close button in the head (P:3563); the head is the leaf tile and the title.
    expect(within(dialog).queryByRole('button', { name: 'Bağla' })).not.toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText('Qeyd'), { target: { value: 'küləksiz' } });
    fireEvent.click(chip(dialog, 'fertiqasiya'));
    fireEvent.keyDown(dialog, { key: 'Escape' });
    const ask = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
    expect(await screen.findByRole('dialog', { name: ask })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Formaya qayıt' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: ask })).not.toBeInTheDocument();
    });
    expect(within(dialog).getByLabelText('Qeyd')).toHaveValue('küləksiz');
    fireEvent.click(within(dialog).getByRole('button', { name: 'İmtina' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    // Focus back on the page button, where the prototype leaves it (live app run before the fix: BODY).
    expect(screen.getByRole('button', { name: ADD })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: ADD }));
    const again = await screen.findByRole('dialog', { name: TITLE });
    expect(within(again).getByLabelText('Qeyd')).toHaveValue('');
    expect(chip(again, 'çiləmə')).toHaveAttribute('aria-pressed', 'true');
  });

  test('T2 B4-5: the Bağ select lists the orchards the role writes on', async () => {
    const dialog = await openForm('sezon@shoomla.az', 'f5');
    expect(optionTexts(farmSelect(dialog))).toEqual(['Sezon Bağı', 'Böyük Bağ']);
    expect(farmSelect(dialog)).toHaveValue('f5');
  });

  test('T3 B4-7, B4-25: kvartal options are the ACTIVE parcels by product, then number; none on an empty orchard; a failed read shows the error', async () => {
    const seed = db.parcels.find((item) => item.id === 'f1k2')!;
    // A later Alma kvartal listed first in the table and an archived one: the order is the product, then the number.
    db.parcels.unshift(
      { ...seed, id: 'f1k9', position: 5 },
      { ...seed, id: 'f1k8', position: 6, status: 'ARCHIVED' },
    );
    const dialog = await openForm();
    await waitFor(() => {
      expect(optionTexts(parcelSelect(dialog))).toEqual([
        '— bütün bağ (hər kvartal)',
        'Alma bağı · 1-ci kvartal',
        'Alma bağı · 2-ci kvartal',
        'Alma bağı · 3-cü kvartal',
        'Alma bağı · 5-ci kvartal',
        'Şaftalı bağı · 1-ci kvartal',
      ]);
    });
    fireEvent.change(parcelSelect(dialog), { target: { value: 'f1k9' } });
    expect(parcelSelect(dialog)).toHaveValue('f1k9');
  });

  test('T3b B4-7: an orchard without kvartals offers only the placeholder', async () => {
    const dialog = await openForm('yeni@shoomla.az', 'f3');
    await waitFor(() => {
      expect(within(dialog).queryByText('— preparat seçin')).toBeInTheDocument();
    });
    expect(optionTexts(parcelSelect(dialog))).toEqual(['— bütün bağ (hər kvartal)']);
  });

  test('T3c B4-25: a failed kvartal read shows the error with a retry inside the form', async () => {
    server.use(http.get(`${v1}/parcels`, () => apiError(500, 'INTERNAL', 'boom')));
    const dialog = await openForm();
    // The cards' and the feed's place lines share this read; each new observer re-reads an errored query
    // (`retryOnMount`), and with no data yet a re-read clears the error, so the alert node is replaced: wait for the
    // state, never hold one node (push 2026-12-04: «element could not be found in the document»).
    await waitFor(() => {
      expect(within(dialog).getByRole('alert')).toBeInTheDocument();
      expect(within(dialog).getByRole('button', { name: 'Yenidən cəhd et' })).toBeInTheDocument();
    });
  });

  test('T4 B4-8 .. B4-11: planted sorts, toggles, «Bütün sortlar» clears, Escape closes only the list (OQ-32 a, OB gate G-1), «Bağla» closes it, a kvartal change clears the picks', async () => {
    const { planted } = f1Parcels();
    const parcel = planted[0]!;
    // A kvartal without a planting (a copy of a seeded one under a new id).
    const bare = { ...parcel, id: 'f1k9', position: 7 };
    db.parcels.push(bare);
    const sorts = new Set(
      db.plantings.filter((item) => item.parcelId === parcel.id).map((item) => item.varietyId),
    );
    const dialog = await openForm();
    expect(sortButton(dialog)).toBeNull();
    await pickParcel(dialog, parcel.id);
    const button = await within(dialog).findByRole('button', { name: ALL_SORTS });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(button);
    const list = within(dialog).getByRole('group', { name: /^Sort/ });
    const rows = within(list).getAllByRole('button', { pressed: false });
    expect(within(list).getByRole('button', { name: ALL_SORTS, pressed: true })).toBeVisible();
    expect(rows).toHaveLength(sorts.size);
    const first = rows[0]!.textContent;
    fireEvent.click(rows[0]!);
    expect(within(list).getByRole('button', { name: ALL_SORTS })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(button).toHaveTextContent(first);
    // f1k1 has more than one planted sort (seed): two picks join with ', ', the same row again unpicks.
    expect(rows.length).toBeGreaterThan(1);
    const second = rows[1]!.textContent;
    fireEvent.click(rows[1]!);
    expect(button).toHaveTextContent(`${first}, ${second}`);
    fireEvent.click(rows[1]!);
    expect(button).toHaveTextContent(first);
    fireEvent.click(rows[0]!);
    expect(button).toHaveTextContent(ALL_SORTS);
    fireEvent.click(rows[0]!);
    fireEvent.click(within(list).getByRole('button', { name: ALL_SORTS }));
    expect(button).toHaveTextContent(ALL_SORTS);

    fireEvent.click(rows[0]!);
    // Escape in the open list closes only the list, on a changed form too: no ask, the pick stays (owner OQ-32 a).
    const ask = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
    fireEvent.keyDown(rows[0]!, { key: 'Escape' });
    expect(within(dialog).queryByRole('group', { name: /^Sort/ })).not.toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveTextContent(first);
    expect(screen.queryByRole('dialog', { name: ask })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: TITLE })).toBe(dialog);
    // The next Escape is the form's: the changed form asks; «Formaya qayıt» keeps it.
    fireEvent.keyDown(button, { key: 'Escape' });
    fireEvent.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: ask })).not.toBeInTheDocument();
    });
    fireEvent.click(button);
    const reopened = within(dialog).getByRole('group', { name: /^Sort/ });
    fireEvent.click(within(dialog).getByText('Prioritet'));
    expect(within(dialog).getByRole('group', { name: /^Sort/ })).toBeInTheDocument();
    fireEvent.click(within(reopened).getByRole('button', { name: 'Bağla' }));
    expect(within(dialog).queryByRole('group', { name: /^Sort/ })).not.toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'false');

    // A kvartal change clears the picks; one without plantings has no Sort field; the placeholder hides it.
    const other = planted.find((item) => item.id !== parcel.id);
    if (other) {
      fireEvent.change(parcelSelect(dialog), { target: { value: other.id } });
      expect(await within(dialog).findByRole('button', { name: ALL_SORTS })).toBeVisible();
    }
    fireEvent.change(parcelSelect(dialog), { target: { value: bare.id } });
    expect(within(dialog).queryByRole('button', { name: ALL_SORTS })).not.toBeInTheDocument();
    fireEvent.change(parcelSelect(dialog), { target: { value: parcel.id } });
    expect(await within(dialog).findByRole('button', { name: ALL_SORTS })).toBeVisible();
    fireEvent.change(parcelSelect(dialog), { target: { value: '' } });
    expect(within(dialog).queryByRole('button', { name: ALL_SORTS })).not.toBeInTheDocument();
  });

  test('T5 B4-12: a Bağ change clears kvartal, sorts and the preparation rows; target, due, priority, method, note stay (owner Q697 a)', async () => {
    const { planted } = f1Parcels();
    const dialog = await openForm();
    await pickParcel(dialog, planted[0]!.id);
    fireEvent.click(await within(dialog).findByRole('button', { name: ALL_SORTS }));
    fireEvent.click(
      within(within(dialog).getByRole('group', { name: /^Sort/ })).getAllByRole('button', {
        pressed: false,
      })[0]!,
    );
    await waitFor(() => {
      expect(optionTexts(targetSelect(dialog))).toContain('Monilioz');
    });
    fireEvent.change(targetSelect(dialog), { target: { value: 'Monilioz' } });
    await pickName(dialog, 0, 'Topaz 100 EC');
    fireEvent.click(within(dialog).getByRole('button', { name: '+ preparat' }));
    fireEvent.click(chip(dialog, 'fertiqasiya'));
    fireEvent.change(within(dialog).getByLabelText('Son icra tarixi'), {
      target: { value: '2027-01-10' },
    });
    fireEvent.change(select(dialog, 'Prioritet'), { target: { value: 'URGENT' } });
    fireEvent.change(within(dialog).getByLabelText('Qeyd'), { target: { value: 'səhər' } });

    fireEvent.change(farmSelect(dialog), { target: { value: 'f2' } });
    expect(farmSelect(dialog)).toHaveValue('f2');
    expect(parcelSelect(dialog)).toHaveValue('');
    expect(within(dialog).queryByRole('button', { name: ALL_SORTS })).not.toBeInTheDocument();
    expect(names(dialog)).toHaveLength(1);
    expect(names(dialog)[0]).toHaveValue('');
    expect(doses(dialog)[0]).toHaveValue('');
    expect(units(dialog)[0]).toHaveValue('L_PER_HA');
    expect(safety(dialog)).toEqual([]);
    // The targets are the farm's (`?farmId`, agro-target.controller.ts:25): the base one is in the new list too.
    await waitFor(() => {
      expect(targetSelect(dialog)).toHaveValue('Monilioz');
    });
    expect(chip(dialog, 'fertiqasiya')).toHaveAttribute('aria-pressed', 'true');
    expect(within(dialog).getByLabelText('Son icra tarixi')).toHaveValue('2027-01-10');
    expect(select(dialog, 'Prioritet')).toHaveValue('URGENT');
    expect(within(dialog).getByLabelText('Qeyd')).toHaveValue('səhər');
  });

  test('T5b: a target only the old farm has goes to «Başqa» with its name on a Bağ change (targets per farm)', async () => {
    db.agroTargets.push({ name: 'Armud psillası', farmId: 'f1' });
    const dialog = await openForm();
    await waitFor(() => {
      expect(optionTexts(targetSelect(dialog))).toContain('Armud psillası');
    });
    fireEvent.change(targetSelect(dialog), { target: { value: 'Armud psillası' } });
    fireEvent.change(farmSelect(dialog), { target: { value: 'f2' } });
    await waitFor(() => {
      expect(optionTexts(targetSelect(dialog))).toContain('Monilioz');
    });
    expect(targetSelect(dialog)).toHaveValue('__other');
    expect(within(dialog).getByPlaceholderText('məs. Şaftalı yarpaq qıvrımı')).toHaveValue(
      'Armud psillası',
    );
  });

  test('T6 B4-13: the targets of the farm and «Başqa» last; «Başqa» shows the text input and keeps its text', async () => {
    db.agroTargets.push(
      { name: 'Armud psillası', farmId: 'f1' },
      // Another farm's additions are not listed (agro-target.service.ts:30).
      { name: 'Başqa təşkilat', farmId: 'f4' },
      { name: 'UNLU ŞEH', farmId: 'f2' },
    );
    const dialog = await openForm();
    await waitFor(() => {
      expect(optionTexts(targetSelect(dialog))).toEqual([
        '— hədəf seçin',
        ...BASE_TARGETS,
        'Armud psillası',
        OTHER,
      ]);
    });
    const placeholder = 'məs. Şaftalı yarpaq qıvrımı';
    expect(within(dialog).queryByPlaceholderText(placeholder)).not.toBeInTheDocument();
    fireEvent.change(targetSelect(dialog), { target: { value: '__other' } });
    const input = within(dialog).getByPlaceholderText(placeholder);
    fireEvent.change(input, { target: { value: 'Yeni zərərverici' } });
    fireEvent.change(targetSelect(dialog), { target: { value: 'Unlu şeh' } });
    expect(within(dialog).queryByPlaceholderText(placeholder)).not.toBeInTheDocument();
    fireEvent.change(targetSelect(dialog), { target: { value: '__other' } });
    expect(within(dialog).getByPlaceholderText(placeholder)).toHaveValue('Yeni zərərverici');
  });

  test('T6b AG4-25: without the target route (the real backend today) only the placeholder and «Başqa»', async () => {
    server.use(http.get(`${v1}/agro-targets`, () => apiError(404, 'NOT_FOUND', 'Cannot GET')));
    const dialog = await openForm();
    await waitFor(() => {
      expect(optionTexts(targetSelect(dialog))).toEqual(['— hədəf seçin', OTHER]);
    });
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
  });

  test('T7 B4-14 .. B4-18: name pick fills an empty dose and the unit, keeps a typed dose, shows the safety parts; the amber note without preparations', async () => {
    MATERIALS.push(
      {
        id: 'mat-f1-hand',
        farmId: 'f1',
        name: 'Əl preparatı',
        unit: 'L',
        category: 'AGROCHEMICAL',
        dose: { unit: 'L_PER_HA', normMilli: 1_500 },
        phiDays: 0,
        reEntryHandDays: 2,
      },
      {
        id: 'mat-f1-machine',
        farmId: 'f1',
        name: 'Maşın preparatı',
        unit: 'L',
        category: 'AGROCHEMICAL',
        dose: null,
        reEntryMachineDays: 4,
      },
    );
    const dialog = await openForm();
    await waitFor(() => {
      expect(optionTexts(names(dialog)[0]!)).toEqual([
        '— preparat seçin',
        'Bordo qarışığı',
        'Əl preparatı',
        'Karbamid',
        'Maşın preparatı',
        'Topaz 100 EC',
      ]);
    });
    // B4-14: an empty dose takes the catalogue dose and unit.
    await pickName(dialog, 0, 'Topaz 100 EC');
    expect(doses(dialog)[0]).toHaveValue('40');
    expect(units(dialog)[0]).toHaveValue('ML_PER_100L');
    expect(safety(dialog)).toEqual([
      'PHI 14 gün (yığıma qədər) · sahəyə çıxış: əl 7 gün · maşın 3 gün · suvarma gözləməsi 6 saat',
    ]);
    // B4-15: a typed dose stays, the unit follows the catalogue.
    fireEvent.change(doses(dialog)[0]!, { target: { value: '7' } });
    await pickName(dialog, 0, 'Bordo qarışığı');
    expect(doses(dialog)[0]).toHaveValue('7');
    expect(units(dialog)[0]).toHaveValue('KG_PER_HA');
    expect(safety(dialog)).toEqual(['PHI yazılmayıb · sahəyə çıxış yazılmayıb']);
    // B4-16: no catalogue dose: the dose stays empty, the unit is kept.
    fireEvent.change(doses(dialog)[0]!, { target: { value: '' } });
    await pickName(dialog, 0, 'Karbamid');
    expect(doses(dialog)[0]).toHaveValue('');
    expect(units(dialog)[0]).toHaveValue('KG_PER_HA');
    await pickName(dialog, 0, 'Əl preparatı');
    expect(doses(dialog)[0]).toHaveValue('1,5');
    expect(units(dialog)[0]).toHaveValue('L_PER_HA');
    expect(safety(dialog)).toEqual(['PHI yazılmayıb · sahəyə çıxış: əl 2 gün']);
    fireEvent.change(doses(dialog)[0]!, { target: { value: '' } });
    await pickName(dialog, 0, 'Maşın preparatı');
    expect(safety(dialog)).toEqual(['PHI yazılmayıb · maşın 4 gün']);
    // B4-17: back to the placeholder: no safety line, dose and unit stay.
    fireEvent.change(names(dialog)[0]!, { target: { value: '' } });
    expect(safety(dialog)).toEqual([]);
    expect(units(dialog)[0]).toHaveValue('L_PER_HA');
  });

  test('T7b B4-18: an orchard without preparations shows the amber note and keeps the empty row', async () => {
    const dialog = await openForm('yeni@shoomla.az', 'f3');
    expect(
      await within(dialog).findByText(
        'Kataloqda «Gübrə-dərman» kateqoriyalı material yoxdur — Reyestr → Materiallar → Kateqoriya.',
      ),
    ).toBeVisible();
    expect(names(dialog)).toHaveLength(1);
    expect(optionTexts(names(dialog)[0]!)).toEqual(['— preparat seçin']);
  });

  test('T7c AG4-28: the Aqronom reads the orchard preparations', async () => {
    const dialog = await openForm('aqronom@shoomla.az', 'f1');
    await waitFor(() => {
      expect(optionTexts(names(dialog)[0]!)).toEqual([
        '— preparat seçin',
        'Bordo qarışığı',
        'Karbamid',
        'Topaz 100 EC',
      ]);
    });
  });

  test('T8 B4-19, B4-20: rows add and remove, × only from two rows, the dose text is kept as typed', async () => {
    const dialog = await openForm();
    expect(within(dialog).queryAllByRole('button', { name: 'Sil' })).toHaveLength(0);
    fireEvent.click(within(dialog).getByRole('button', { name: '+ preparat' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '+ preparat' }));
    expect(names(dialog)).toHaveLength(3);
    expect(units(dialog).map((item) => item.value)).toEqual(['L_PER_HA', 'L_PER_HA', 'L_PER_HA']);
    ['abc', '-3', '1,5'].forEach((value, index) => {
      fireEvent.change(doses(dialog)[index]!, { target: { value } });
    });
    expect(doses(dialog).map((item) => item.value)).toEqual(['abc', '-3', '1,5']);
    expect(doses(dialog)[0]).toHaveAttribute('inputmode', 'decimal');
    expect(doses(dialog)[0]).toHaveAttribute('placeholder', 'doza');
    expect(within(dialog).getAllByRole('button', { name: 'Sil' })).toHaveLength(3);
    fireEvent.click(within(dialog).getAllByRole('button', { name: 'Sil' })[0]!);
    expect(doses(dialog).map((item) => item.value)).toEqual(['-3', '1,5']);
    fireEvent.click(within(dialog).getAllByRole('button', { name: 'Sil' })[1]!);
    expect(doses(dialog).map((item) => item.value)).toEqual(['-3']);
    expect(within(dialog).queryAllByRole('button', { name: 'Sil' })).toHaveLength(0);
    for (const value of ['0', '1.5', '  ']) {
      fireEvent.change(doses(dialog)[0]!, { target: { value } });
      expect(doses(dialog)[0]).toHaveValue(value);
    }
  });

  test('T9 B4-21, B4-22: method chips toggle; the past-due hint only before today', async () => {
    const dialog = await openForm();
    fireEvent.click(chip(dialog, 'çiləmə'));
    expect(
      ['çiləmə', 'fertiqasiya', 'kök altı'].map((name) =>
        chip(dialog, name).getAttribute('aria-pressed'),
      ),
    ).toEqual(['false', 'false', 'false']);
    fireEvent.click(chip(dialog, 'fertiqasiya'));
    fireEvent.click(chip(dialog, 'kök altı'));
    expect(
      ['çiləmə', 'fertiqasiya', 'kök altı'].map((name) =>
        chip(dialog, name).getAttribute('aria-pressed'),
      ),
    ).toEqual(['false', 'false', 'true']);

    const hint = 'Son tarix keçmişdədir — tövsiyə dərhal «gecikmiş» görünəcək.';
    const due = within(dialog).getByLabelText('Son icra tarixi');
    expect(within(dialog).queryByText(hint)).not.toBeInTheDocument();
    fireEvent.change(due, { target: { value: addDaysIso(todayIso(), -1) } });
    expect(within(dialog).getByText(hint)).toBeVisible();
    for (const value of [todayIso(), addDaysIso(todayIso(), 1), '']) {
      fireEvent.change(due, { target: { value } });
      expect(within(dialog).queryByText(hint)).not.toBeInTheDocument();
    }
    expect(optionTexts(select(dialog, 'Prioritet'))).toEqual(['adi', 'vacib', 'təcili']);
  });

  test('T10 B4-23: Tab order of the form, kept inside the card', async () => {
    const dialog = await openForm();
    const user = userEvent.setup();
    await waitFor(() => {
      expect(farmSelect(dialog)).toHaveFocus();
    });
    const order = [
      parcelSelect(dialog),
      targetSelect(dialog),
      names(dialog)[0]!,
      doses(dialog)[0]!,
      units(dialog)[0]!,
      within(dialog).getByRole('button', { name: '+ preparat' }),
      chip(dialog, 'çiləmə'),
      chip(dialog, 'fertiqasiya'),
      chip(dialog, 'kök altı'),
      within(dialog).getByLabelText('Son icra tarixi'),
      select(dialog, 'Prioritet'),
      within(dialog).getByLabelText('Qeyd'),
      within(dialog).getByRole('button', { name: 'İmtina' }),
      within(dialog).getByRole('button', { name: 'Tövsiyəni yaz' }),
      farmSelect(dialog),
    ];
    for (const element of order) {
      await user.tab();
      expect(element).toHaveFocus();
    }
  });
});
