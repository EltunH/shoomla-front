// Verifies that every locale file has exactly the same keys as the source locale (az).
// Exit code 1 lists the missing and extra keys per locale.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const LOCALES_DIR = join(import.meta.dirname, '..', 'src', 'shared', 'i18n', 'locales');
const SOURCE = 'az';

function flatten(value, prefix = '') {
  if (value === null || typeof value !== 'object') return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    flatten(child, prefix ? `${prefix}.${key}` : key),
  );
}

function keysOf(locale) {
  const json = JSON.parse(readFileSync(join(LOCALES_DIR, `${locale}.json`), 'utf8'));
  return new Set(flatten(json));
}

const locales = readdirSync(LOCALES_DIR)
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.replace(/\.json$/, ''));
const sourceKeys = keysOf(SOURCE);
let failed = false;

for (const locale of locales.filter((name) => name !== SOURCE)) {
  const keys = keysOf(locale);
  const missing = [...sourceKeys].filter((key) => !keys.has(key));
  const extra = [...keys].filter((key) => !sourceKeys.has(key));
  if (missing.length === 0 && extra.length === 0) {
    console.log(`${locale}: ok (${keys.size} keys, parity with ${SOURCE})`);
    continue;
  }
  failed = true;
  if (missing.length) console.error(`${locale}: missing ${missing.join(', ')}`);
  if (extra.length) console.error(`${locale}: extra ${extra.join(', ')}`);
}

process.exit(failed ? 1 : 0);
