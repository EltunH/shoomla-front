// S3 F2e / F2f inventory drafts: which tests pin today's az / en text (or the key) of the F2e / F2f term keys.
// For each key: the longest literal piece of its az and en text, and the key itself, searched in src/test and e2e.
// Usage: node scripts/parity/s3-f2/pinned-texts.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const az = JSON.parse(readFileSync('src/shared/i18n/locales/az.json', 'utf8'));
const en = JSON.parse(readFileSync('src/shared/i18n/locales/en.json', 'utf8'));
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const KEYS = [
  'materials.stock.footNote', 'materials.stock.orphan.placeTip', 'materials.stock.orphan.returnText',
  'materials.parcelField.whole', 'materials.parcelField.modes.MAYA.hint', 'materials.rowShare.captionTail',
  'materials.rowShare.none', 'materials.rowShare.whole', 'materials.rowShare.info',
  'finance.writeOffs.detail.goToParcel', 'finance.writeOffForm.parcel', 'finance.writeOffForm.parcelSearch',
  'finance.writeOffForm.recentTitle', 'finance.writeOffForm.recentNone', 'finance.writeOffForm.infraHint',
  'finance.writeOffForm.fieldEmpty', 'finance.writeOffForm.fieldFlow', 'finance.writeOffForm.fieldShort',
  'finance.cashOp.ops.CASH_OUT.desc',
  'finance.expenseForm.subtitle', 'finance.expenseForm.scopeSplit', 'finance.expenseForm.scopeNote',
  'finance.expenseForm.parcelPlaceholder', 'finance.expenseForm.noParcel', 'finance.expenseForm.groupHint',
  'finance.expenseForm.lineParcel', 'finance.expenseForm.rowsInvalid', 'finance.expenseForm.missingRows',
  'finance.expenseForm.addLine', 'finance.expenseForm.errors.lines', 'finance.expenseForm.shipHint',
  'finance.expenseForm.lotHint', 'finance.capexForm.objectPlaceholder', 'finance.capexForm.objectAll',
  'finance.capexForm.objectProduct', 'finance.capexForm.notePlaceholder',
];
const files = [];
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const f = join(d, n);
    if (statSync(f).isDirectory()) walk(f);
    else if (/\.(tsx?|mjs)$/.test(n)) files.push(f);
  }
};
walk('src/test');
walk('e2e');
const texts = Object.fromEntries(files.map((f) => [f, readFileSync(f, 'utf8').split('\n')]));
const piece = (s) =>
  String(s ?? '')
    .replace(/<\/?b>/g, '\u0000')
    .split(/\{\{[^}]+\}\}|\u0000/)
    .map((x) => x.trim())
    .sort((a, b) => b.length - a.length)[0]
    ?.slice(0, 40);
for (const key of KEYS) {
  const needles = [
    ['key', key.split('.').slice(-2).join('.')],
    ['az', piece(get(az, key))],
    ['en', piece(get(en, key))],
  ].filter(([, n]) => n && n.length >= 4);
  const hits = [];
  for (const [f, lines] of Object.entries(texts))
    lines.forEach((l, i) => {
      for (const [tag, n] of needles) if (l.includes(n)) hits.push(`${tag} ${f.replace(/\\/g, '/')}:${i + 1}`);
    });
  console.log(`${key}\t${hits.length ? hits.join(' | ') : '-'}`);
}
