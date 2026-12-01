// Gate BG1b checker G: the new i18n keys the BW8c inventory names exist in az and en (with their texts).
// Usage: node scripts/parity/gates/bg1b/G-i18n.mjs > scripts/parity/gates/bg1b/out/G-i18n.txt
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../../../../src/shared/i18n/locales/', import.meta.url);
const load = (lng) => {
  let files;
  try {
    files = readdirSync(new URL(`${lng}/`, dir)).filter((f) => f.endsWith('.json'));
  } catch {
    return JSON.parse(readFileSync(new URL(`${lng}.json`, dir), 'utf8'));
  }
  return Object.assign({}, ...files.map((f) => JSON.parse(readFileSync(new URL(`${lng}/${f}`, dir), 'utf8'))));
};
const get = (o, k) => k.split('.').reduce((a, p) => (a == null ? a : a[p]), o);
const az = load('az');
const en = load('en');
for (const k of [
  'registry.delete.blockedFuel', 'registry.delete.blockedTara', 'registry.kassa.errors.inactive', 'registry.kassa.errors.read',
  'finance.opening.errors.taken', 'registry.importSkip.REPEATED', 'registry.importRowError', 'registry.importTooLarge',
  'registry.importFormat', 'common.errors.noCashPermission', 'finance.expenseForm.errors.noCashPermission',
  'registry.catalog.blocked.driverRefused', 'registry.form.nameTaken', 'validation.textTooLong', 'registry.form.duplicateName',
]) console.log(`${k}\n  az: ${JSON.stringify(get(az, k))}\n  en: ${JSON.stringify(get(en, k))}`);
