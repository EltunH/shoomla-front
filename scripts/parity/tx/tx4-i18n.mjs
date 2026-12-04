// TX4: adds `machinery.form.*` and `finance.expenseForm.newMachine` to both locales by text insertion (the files keep
// their \u escapes, so they are not re-serialized). Run once: `node scripts/parity/tx/tx4-i18n.mjs`.
import { readFileSync, writeFileSync } from 'node:fs';

const FORM = {
  az: {
    titleMachine: 'Yeni özügedən texnika',
    titleImplement: 'Yeni aqreqat',
    titleEdit: '{{name}} — redaktə',
    editNote:
      'Ad, sinif, alış qiyməti və başlanğıc sayğac dəyişmir (amortizasiya və motor-saat tarixçəsi qorunur). Dəyişiklik auditə yazılır; keçmiş iş qeydləri öz sürücüsünü saxlayır.',
    class: 'Sinif',
    classes: {
      SELF_PROPELLED: { title: 'Özügedən', sub: 'öz mühərriki var' },
      IMPLEMENT: { title: 'Aqreqat', sub: 'traktora qoşulur' },
    },
    name: 'Ad',
    type: 'Növ',
    newType: '+ yeni növ əlavə et',
    newTypeAdd: 'Əlavə',
    typeSaved: 'Yadda saxlanıldı',
    model: 'Model / qeyd',
    buyYear: 'Alış ili',
    buyPrice: 'Alış qiyməti (₼)',
    lifeYears: 'Faydalı ömür (il)',
    baseHours: 'Cari sayğac (m/saat)',
    nextService: 'Növbəti baxım (saatda)',
    fuelNorm: 'Yanacaq norması (L/m-saat)',
    inspection: 'Müayinə/sığorta bitmə tarixi',
    sprayerTank: 'Çiləyici baraban tutumu (L)',
    driver: 'Sürücü',
    driverHint: 'bu texnikanı idarə edən; iş qeydinə avto-doldurulur',
    driverHourly: '{{name}} · {{rate}} ₼/motor-saat',
    driverHourlyMasked: '{{name}} · motor-saat',
    driverDaily: '{{name}} · günəmuzd {{rate}} ₼/gün',
    driverDailyMasked: '{{name}} · günəmuzd',
    driverMonthly: '{{name}} · aylıq maaşlı',
    driverEmpty: '— siyahı boşdur: Reyestr → İşçilər-də «Sürücü» işarəsi qoyun',
    driverNoMatch: 'Tapılmadı.',
    placeholders: {
      name: 'məs. Belarus MTZ-82',
      model: 'istəyə görə',
      buyPrice: 'məs. 45000',
      baseHours: 'məs. 3200',
      nextService: 'məs. 3450',
      fuelNorm: 'boş = yoxlamasız',
      sprayerTank: 'çiləyicidirsə — məs. 2000',
      driver: 'sürücü axtar… (Reyestr → İşçilər-də «Sürücü» işarəlilər)',
    },
    cancel: 'İmtina',
    add: 'Əlavə et',
    save: 'Yadda saxla',
    created: 'Texnika əlavə olundu',
    updated: 'Texnika yeniləndi',
    noChange: 'Dəyişiklik yoxdur',
    errors: {
      buyYear: 'Alış ili 1900 – {{thisYear}} arasında olmalıdır',
      lifeYears: 'Faydalı ömür 1 – 100 arası tam il olmalıdır',
      number: 'Düzgün rəqəm yazın',
      driver: 'Seçilən işçi bu bağın aktiv sürücüsü deyil',
      type: 'Növ bu sinfə aid deyil — siyahıdan seçin',
    },
  },
  en: {
    titleMachine: 'New self-propelled machine',
    titleImplement: 'New implement',
    titleEdit: '{{name}} — edit',
    editNote:
      'Name, class, purchase price and starting meter do not change (depreciation and engine-hour history are kept). The change is written to the audit log; past work entries keep their own driver.',
    class: 'Class',
    classes: {
      SELF_PROPELLED: { title: 'Self-propelled', sub: 'has its own engine' },
      IMPLEMENT: { title: 'Implement', sub: 'hitched to a tractor' },
    },
    name: 'Name',
    type: 'Type',
    newType: '+ add a new type',
    newTypeAdd: 'Add',
    typeSaved: 'Saved',
    model: 'Model / note',
    buyYear: 'Purchase year',
    buyPrice: 'Purchase price (₼)',
    lifeYears: 'Useful life (years)',
    baseHours: 'Current meter (engine h)',
    nextService: 'Next service (at hours)',
    fuelNorm: 'Fuel norm (L/engine h)',
    inspection: 'Inspection/insurance expiry date',
    sprayerTank: 'Sprayer tank capacity (L)',
    driver: 'Driver',
    driverHint: 'who drives this machine; filled into work entries',
    driverHourly: '{{name}} · {{rate}} ₼/engine hour',
    driverHourlyMasked: '{{name}} · engine hour',
    driverDaily: '{{name}} · day wage {{rate}} ₼/day',
    driverDailyMasked: '{{name}} · day wage',
    driverMonthly: '{{name}} · monthly salary',
    driverEmpty: '— the list is empty: mark «Driver» in Registry → Staff',
    driverNoMatch: 'Not found.',
    placeholders: {
      name: 'e.g. Belarus MTZ-82',
      model: 'optional',
      buyPrice: 'e.g. 45000',
      baseHours: 'e.g. 3200',
      nextService: 'e.g. 3450',
      fuelNorm: 'empty = no check',
      sprayerTank: 'if a sprayer — e.g. 2000',
      driver: 'search a driver… (Registry → Staff marked «Driver»)',
    },
    cancel: 'Cancel',
    add: 'Add',
    save: 'Save',
    created: 'Machine added',
    updated: 'Machine updated',
    noChange: 'No changes',
    errors: {
      buyYear: 'The purchase year must be between 1900 and {{thisYear}}',
      lifeYears: 'The useful life must be a whole number of years, 1 – 100',
      number: 'Enter a valid number',
      driver: 'The chosen person is not an active driver of this orchard',
      type: 'The type does not belong to this class — pick one from the list',
    },
  },
};
const NEW_MACHINE = { az: '+ Yeni texnika əlavə et…', en: '+ Add a new machine…' };

/** The object as JSON lines indented to sit at `depth` levels of two spaces. */
const block = (key, value, depth) =>
  `${'  '.repeat(depth)}"${key}": ${JSON.stringify(value, null, 2).replace(/\n/g, `\n${'  '.repeat(depth)}`)},\n`;

for (const locale of ['az', 'en']) {
  const path = `src/shared/i18n/locales/${locale}.json`;
  let text = readFileSync(path, 'utf8');
  if (text.includes('"titleMachine"')) throw new Error(`${path}: already has machinery.form`);
  const open = '\n  "machinery": {\n';
  const at = text.indexOf(open);
  if (at < 0 || text.indexOf(open, at + 1) >= 0) throw new Error(`${path}: machinery not unique`);
  text = text.slice(0, at + open.length) + block('form', FORM[locale], 2) + text.slice(at + open.length);
  const lines = text.split('\n');
  const form = lines.findIndex((line) => /^\s+"expenseForm": \{$/.test(line));
  const hits = lines.flatMap((line, index) =>
    index > form && /^\s+"noMachine": /.test(line) ? [index] : [],
  );
  if (form < 0 || hits.length === 0) throw new Error(`${path}: expenseForm.noMachine not found`);
  hits.length = 1;
  const indent = lines[hits[0]].match(/^\s+/)[0];
  lines.splice(hits[0] + 1, 0, `${indent}"newMachine": ${JSON.stringify(NEW_MACHINE[locale])},`);
  if (!lines[hits[0]].endsWith(',')) throw new Error(`${path}: noMachine is the last key`);
  text = lines.join('\n');
  JSON.parse(text);
  writeFileSync(path, text);
  console.log(`${path}: ok`);
}
