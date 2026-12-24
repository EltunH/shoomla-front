// S3 IM1a (audit AR-16 import part, inventory docs/inventory/drafts/registry-import-modal-im1a.md, map
// wiki/prototype/Registry Import Logic.md §1-§3.1, §3.3): the header «İmport» and the import modal frame up to the
// column mapping. Owner answers (docs/questions/import-im.md): Q161 b, Q162 a (hidden without party write and in
// «Bütün bağlar»), Q164 a + Q167 a (the owner's template files, customers with valid «Növ»), Q165 b (landowner import),
// Q166 b (.xlsx read in the browser); OQ-18 / OQ-24 (Escape and an outside click close it).
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ROUTES } from '@/shared/config/routes';
import type { PartyTabSegment } from '@/shared/config/routes';
import xlsxFixture from './fixtures/parties-import.xlsx.b64?raw';
import { renderApp, signInAs } from './renderApp';

const SUB =
  'CSV faylı seçin və ya Excel-dən sütunları kopyalayıb yapışdırın; yazmazdan əvvəl hamısı yoxlanır';
const EMPTY =
  'Hələ data yoxdur — yapışdırın və ya fayl seçin. Sütun sırası sərbəstdir: başlıqlara görə avto tanınır, «Nümunə şablon» düyməsi hazır CSV verir.';
const CAPTION = 'SÜTUN UYĞUNLAŞDIRMA — avto təklif olunub, səhvdirsə düzəldin';
const PLACEHOLDER =
  'Excel-dən cədvəli kopyalayıb BURA yapışdırın… (və ya aşağıdan CSV faylı seçin)';
// The owner's files `sources/import-sablonlar/2-musteriler.csv` and `1-techizatcilar.csv` (BOM, CRLF), byte for byte.
const OWNER_CUSTOMERS =
  '\uFEFFAd;Növ;Telefon;Ünvan;VÖEN;Qeyd\r\nAraz Market ASC;Pərakəndə;012 345 67 89;Bakı;1409876543;sezon alıcısı\r\nXaçmaz Meyvə MMC;Topdan;070 111 22 33;Xaçmaz;;ixrac tərəfdaşı\r\n';
const OWNER_SUPPLIERS =
  '\uFEFFAd;Növ;Telefon;Ünvan;VÖEN;Qeyd\r\nAqroKimya Servis MMC;Gübrə-dərman;050 123 45 67;Bakı, Nizami küç. 12;1401234567;əsas dərman təchizatçısı\r\nQuba Ting Bazası;Ting;055 987 65 43;Quba rayonu;;\r\n';
const PARTY_FIELDS = ['Ad *', 'Növ', 'Telefon', 'Ünvan', 'VÖEN', 'Qeyd', 'Bağ'];

const saved: { name: string; text: string }[] = [];
beforeEach(() => {
  saved.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    void blob
      .arrayBuffer()
      .then((bytes) =>
        saved.push({ name: '', text: new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes) }),
      );
    return 'blob:mock';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, text: '' });
  });
});

async function openImport(tab: PartyTabSegment = 'customers', email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(ROUTES.registryTab(tab));
  const button = await screen.findByRole('button', { name: 'İmport' });
  await view.user.click(button);
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  const paste = async (text: string) => {
    fireEvent.change(box, { target: { value: text } });
    await Promise.resolve();
  };
  return { ...view, dialog, box, paste };
}

const mapping = (dialog: HTMLElement) =>
  within(dialog)
    .queryAllByRole('combobox')
    .map(
      (select) =>
        `${(select as HTMLSelectElement).labels[0]?.textContent ?? ''}=${(select as HTMLSelectElement).selectedOptions[0]?.textContent ?? ''}`,
    );
const options = (dialog: HTMLElement) =>
  [...(within(dialog).getAllByRole('combobox')[0] as HTMLSelectElement).options].map(
    (option) => option.textContent,
  );
const headerSwitch = (dialog: HTMLElement) =>
  within(dialog).getByRole('switch', { name: 'İlk sətir başlıqdır' });
const saveButton = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: /^Yaz — / });

test('I-1, I-2 (Q161 b, Q162 a): «İmport» enabled with its title for the party writers on an orchard', async () => {
  for (const email of ['sahib@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az']) {
    signInAs(email);
    renderApp(ROUTES.registryTab('customers'));
    const button = await screen.findByRole('button', { name: 'İmport' });
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute('title', 'CSV faylından və ya Excel-dən yapışdırmaqla gətir');
    // «İxrac» is built by IM2 (registryExportIm2.test.tsx): enabled.
    expect(screen.getByRole('button', { name: 'İxrac' })).toBeEnabled();
    cleanup();
  }
});

test('I-2 (Q161 b): no «İmport» for the Viewer', async () => {
  signInAs('baxis@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  expect(await screen.findByRole('button', { name: 'İxrac' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
});

test('I-2 (Q162 a): no «İmport» in «Bütün bağlar»', async () => {
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('suppliers'));
  expect(await screen.findByRole('button', { name: 'İxrac' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
});

test('B-1, I-3, I-6, I-17, I-18: the empty modal: title, sub, template, box, switch on, empty note, «Yaz — 0 qeyd» off', async () => {
  const { dialog, box, user } = await openImport();
  expect(dialog).toHaveAccessibleName('İmport — Müştərilər');
  expect(within(dialog).getByText(SUB)).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' })).toBeInTheDocument();
  expect(box).toHaveValue('');
  expect(box).toHaveAttribute('placeholder', PLACEHOLDER);
  expect(box).toHaveAttribute('rows', '5');
  expect(within(dialog).getByLabelText('CSV və ya Excel faylı')).toHaveAttribute(
    'accept',
    '.csv,text/csv,text/plain,.xlsx',
  );
  expect(headerSwitch(dialog)).toBeChecked();
  expect(within(dialog).getByText(EMPTY)).toBeInTheDocument();
  expect(within(dialog).queryByText(CAPTION)).toBeNull();
  // B-4: the app disables the button at 0 (the prototype greys it and ignores the click).
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
  // I-18: «Bağla» closes.
  await user.click(within(dialog).getByRole('button', { name: 'Bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('B-2, B-9 (OQ-18 / OQ-24, Q717 a): Escape and an outside click close after the ask; reopening starts empty with the switch on', async () => {
  const { user, paste, dialog } = await openImport();
  await paste('Ad\nAb');
  await user.click(headerSwitch(dialog));
  await user.keyboard('{Escape}');
  // Typed input: the close asks first (OB3-4, OB3-8).
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  await user.click(screen.getByRole('button', { name: 'İmport' }));
  const again = await screen.findByRole('dialog');
  expect(within(again).getByRole('textbox')).toHaveValue('');
  expect(headerSwitch(again)).toBeChecked();
  fireEvent.change(within(again).getByRole('textbox'), { target: { value: 'Ad\nAb' } });
  // A press on the overlay around the card.
  await user.click(again.parentElement as HTMLElement);
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('B-3, I-19: with a fine pointer the box takes the focus and Tab stays inside the modal', async () => {
  const media = window.matchMedia;
  window.matchMedia = (query: string) =>
    ({ matches: query === '(pointer: fine)', media: query }) as MediaQueryList;
  try {
    const { dialog, box, user } = await openImport();
    expect(box).toHaveFocus();
    for (let i = 0; i < 6; i += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  } finally {
    window.matchMedia = media;
  }
});

test('B-5, I-7 (Q164 a, Q167 a): «Nümunə şablon (CSV)» saves the owner customers file with valid «Növ»; the modal stays', async () => {
  const { dialog, user } = await openImport();
  await user.click(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  expect(saved.find((item) => item.name)?.name).toBe('import-sablon-customers.csv');
  expect(saved.find((item) => item.text)?.text).toBe(
    OWNER_CUSTOMERS.replace('Pərakəndə', 'Hüquqi').replace('Topdan', 'Hüquqi'),
  );
  expect(saved.find((item) => item.text)?.text.startsWith('\uFEFFAd;Növ;Telefon')).toBe(true);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('I-7 (Q164 a): the suppliers template is the owner file as it is', async () => {
  const { dialog, user } = await openImport('suppliers');
  expect(dialog).toHaveAccessibleName('İmport — Təchizatçılar');
  await user.click(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  expect(saved.find((item) => item.name)?.name).toBe('import-sablon-suppliers.csv');
  expect(saved.find((item) => item.text)?.text).toBe(OWNER_SUPPLIERS);
});

test('B-27 (Q165 b): Torpaq sahibləri has its own import: title, six fields, header-line template', async () => {
  const { dialog, user, paste } = await openImport('landowners');
  expect(dialog).toHaveAccessibleName('İmport — Torpaq sahibləri');
  await user.click(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  expect(saved.find((item) => item.name)?.name).toBe('import-sablon-landowners.csv');
  expect(saved.find((item) => item.text)?.text).toBe('\uFEFFAd;Telefon;Ünvan;VÖEN;Qeyd\n');
  await paste('Ad;Növ;Telefon;Qeyd\nSahib Bir;x;050 1;qeyd');
  expect(mapping(dialog)).toEqual([
    'Ad *=Sütun 1 — Ad',
    'Telefon=Sütun 3 — Telefon',
    'Ünvan=— yoxdur',
    'VÖEN=— yoxdur',
    'Qeyd=Sütun 4 — Qeyd',
    'Bağ=— yoxdur',
  ]);
});

test('B-6, B-7: the switch on an empty box, a header line only, blank lines only: still the empty note', async () => {
  const { dialog, user, paste } = await openImport();
  await user.click(headerSwitch(dialog));
  expect(headerSwitch(dialog)).not.toBeChecked();
  expect(within(dialog).getByText(EMPTY)).toBeInTheDocument();
  await user.click(headerSwitch(dialog));
  expect(headerSwitch(dialog)).toBeChecked();
  await paste('Ad;Növ;Telefon');
  expect(within(dialog).getByText(EMPTY)).toBeInTheDocument();
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  await paste('   \n\n  ');
  expect(within(dialog).getByText(EMPTY)).toBeInTheDocument();
});

test('B-8, B-10, I-13, I-15: typed text maps at once: caption, seven fields, named column options', async () => {
  const { dialog, box, user, paste } = await openImport();
  await user.type(box, 'Ad{Enter}Ab');
  expect(box).toHaveFocus();
  expect(within(dialog).queryByText(EMPTY)).toBeNull();
  expect(mapping(dialog)).toEqual([
    'Ad *=Sütun 1 — Ad',
    'Növ=— yoxdur',
    'Telefon=— yoxdur',
    'Ünvan=— yoxdur',
    'VÖEN=— yoxdur',
    'Qeyd=— yoxdur',
    'Bağ=— yoxdur',
  ]);
  await paste(
    // Two XƏTA rows on the backend's rules (BW8c2, Q511 a): a customer «Növ» not Fiziki / Hüquqi (BR-28), no name.
    'Ad;Növ;Telefon\nYeni Alıcı MMC;Hüquqi;+994 50 111 22 33\nYanlış Növlü;Topdan;+994 1\n;Fiziki;',
  );
  expect(within(dialog).getByText(CAPTION)).toBeInTheDocument();
  expect(mapping(dialog)).toEqual([
    'Ad *=Sütun 1 — Ad',
    'Növ=Sütun 2 — Növ',
    'Telefon=Sütun 3 — Telefon',
    'Ünvan=— yoxdur',
    'VÖEN=— yoxdur',
    'Qeyd=— yoxdur',
    'Bağ=— yoxdur',
  ]);
  expect(options(dialog)).toEqual([
    '— yoxdur',
    'Sütun 1 — Ad',
    'Sütun 2 — Növ',
    'Sütun 3 — Telefon',
  ]);
  // IM1b dry run, owner Q160 b: an XƏTA row keeps «Yaz» at 0.
  expect(
    await within(dialog).findByText('1 yeni · 0 dəyişiksiz (ötürülür) · 2 xəta'),
  ).toBeInTheDocument();
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('B-11, B-17: switch off: unnamed options and mapping by position; ragged rows give unnamed extra columns', async () => {
  const { dialog, user, paste } = await openImport();
  await paste('X;Y;Z\nAlpha Alıcı;Fiziki;050 123 45 67');
  expect(mapping(dialog)).toEqual(PARTY_FIELDS.map((field) => `${field}=— yoxdur`));
  await user.click(headerSwitch(dialog));
  expect(mapping(dialog)).toEqual([
    'Ad *=Sütun 1',
    'Növ=Sütun 2',
    'Telefon=Sütun 3',
    'Ünvan=— yoxdur',
    'VÖEN=— yoxdur',
    'Qeyd=— yoxdur',
    'Bağ=— yoxdur',
  ]);
  expect(options(dialog)).toEqual(['— yoxdur', 'Sütun 1', 'Sütun 2', 'Sütun 3']);
  await user.click(headerSwitch(dialog));
  await paste('Ad;Növ;Telefon\nRagged Alıcı\nİkinci Alıcı;Fiziki;050 123 45 67;extra;more');
  expect(options(dialog)).toEqual([
    '— yoxdur',
    'Sütun 1 — Ad',
    'Sütun 2 — Növ',
    'Sütun 3 — Telefon',
    'Sütun 4',
    'Sütun 5',
  ]);
});

test('I-13: a long header is cut to 16 characters in the option', async () => {
  const { dialog, paste } = await openImport();
  await paste('Müştərinin tam rəsmi adı;Telefon\nA;B');
  expect(options(dialog)[1]).toBe('Sütun 1 — Müştərinin tam r');
});

test('B-18 .. B-21, I-16: manual picks, the same value again, one column on two fields; the switch and new text go back to auto', async () => {
  const { dialog, user, paste } = await openImport();
  await paste('Telefon;Ad\n050 111 22 33;Manual Alıcı');
  const select = (label: string) => within(dialog).getByRole('combobox', { name: label });
  expect(mapping(dialog).slice(0, 3)).toEqual([
    'Ad *=Sütun 2 — Ad',
    'Növ=— yoxdur',
    'Telefon=Sütun 1 — Telefon',
  ]);
  await user.selectOptions(select('Ad *'), '— yoxdur');
  expect(mapping(dialog)[0]).toBe('Ad *=— yoxdur');
  expect(mapping(dialog)[2]).toBe('Telefon=Sütun 1 — Telefon');
  await user.selectOptions(select('Ad *'), 'Sütun 2 — Ad');
  await user.selectOptions(select('Ad *'), 'Sütun 2 — Ad');
  expect(mapping(dialog)[0]).toBe('Ad *=Sütun 2 — Ad');
  await user.selectOptions(select('Telefon'), 'Sütun 2 — Ad');
  expect(mapping(dialog).slice(0, 3)).toEqual([
    'Ad *=Sütun 2 — Ad',
    'Növ=— yoxdur',
    'Telefon=Sütun 2 — Ad',
  ]);
  // B-21: the switch drops the manual map: auto by position.
  await user.click(headerSwitch(dialog));
  expect(mapping(dialog).slice(0, 3)).toEqual(['Ad *=Sütun 1', 'Növ=Sütun 2', 'Telefon=— yoxdur']);
  await user.click(headerSwitch(dialog));
  await user.selectOptions(select('Ad *'), '— yoxdur');
  // New text drops it too.
  await paste('Telefon;Ad\n050 111 22 33;Başqa Alıcı');
  expect(mapping(dialog)[0]).toBe('Ad *=Sütun 2 — Ad');
});

test('B-22 .. B-24, I-9: a BOM + CRLF file, the same file again, an emptied picker, Latin-1 bytes', async () => {
  const { dialog, box, user, paste } = await openImport();
  const input = within(dialog).getByLabelText('CSV və ya Excel faylı');
  const bom = () =>
    new File(
      [
        new Uint8Array([0xef, 0xbb, 0xbf]),
        'Ad;Telefon\r\nFayl Alıcı;050 123 45 67\r\nİkinci Fayl;\r\n',
      ],
      'musteriler.csv',
      { type: 'text/csv' },
    );
  await user.upload(input, bom());
  await waitFor(() => expect(box.value).toContain('Fayl Alıcı'));
  expect(box.value.startsWith('Ad;Telefon')).toBe(true);
  expect(mapping(dialog).slice(0, 3)).toEqual([
    'Ad *=Sütun 1 — Ad',
    'Növ=— yoxdur',
    'Telefon=Sütun 2 — Telefon',
  ]);
  // The file picked again after an edit (a browser sends no change for the very same pick, as in the prototype).
  await paste('başqa mətn');
  await user.upload(input, bom());
  await waitFor(() => expect(box.value).toContain('Fayl Alıcı'));
  // A picker closed without a file keeps the text.
  fireEvent.change(input, { target: { files: [] } });
  expect(box.value).toContain('Fayl Alıcı');
  const latin1 = new File([new Uint8Array([0x4d, 0xfc, 0x73, 0x74, 0x65, 0x72, 0x69])], 'l.csv', {
    type: 'text/csv',
  });
  await user.upload(input, latin1);
  await waitFor(() => expect(box).toHaveValue('M\uFFFDsteri'));
});

test('Q166 b: an .xlsx file: the first sheet goes into the box as tab text and maps', async () => {
  const { dialog, box, user } = await openImport();
  // The fixture (scripts/parity/s3-im/im1a-make-xlsx.py) is kept as base64 text.
  const bytes = Uint8Array.from(atob(xlsxFixture.trim()), (char) => char.charCodeAt(0));
  const xlsx = new File([bytes], 'tereflər.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  await user.upload(within(dialog).getByLabelText('CSV və ya Excel faylı'), xlsx);
  await waitFor(() => expect(box.value).not.toBe(''));
  expect(box.value).toBe(
    'Ad\tNöv\tTelefon\tVÖEN\tTarix\tBakı, Nizami küç.\nExcel Alıcı\tHüquqi\t050 123 45 67\t1401234567\t2025-12-09\t\nExcel Alıcı\t\t12.5\ttrue\t\t',
  );
  expect(mapping(dialog)).toEqual([
    'Ad *=Sütun 1 — Ad',
    'Növ=Sütun 2 — Növ',
    'Telefon=Sütun 3 — Telefon',
    'Ünvan=— yoxdur',
    'VÖEN=Sütun 4 — VÖEN',
    'Qeyd=— yoxdur',
    'Bağ=— yoxdur',
  ]);
});

test('Q166 b: an unreadable .xlsx keeps the text and says so', async () => {
  const { dialog, box, user, paste } = await openImport();
  await paste('Ad\nAb');
  await user.upload(
    within(dialog).getByLabelText('CSV və ya Excel faylı'),
    new File(['bu zip deyil'], 'xarab.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  );
  expect(
    await screen.findByText(
      'Excel faylı oxunmadı. Faylı yoxlayın və ya cədvəli kopyalayıb yapışdırın.',
    ),
  ).toBeInTheDocument();
  expect(box).toHaveValue('Ad\nAb');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});
