// sources/ (design export copy) and wiki/ (Obsidian vault) are never formatted: passing their paths would only be
// ignored by Prettier, and a large commit of them overflows the Windows command line.
const own = (files) => files.filter((file) => !/[\\/](sources|wiki)[\\/]/.test(file));
const quoted = (files) => files.map((file) => JSON.stringify(file)).join(' ');

export default {
  // Oxlint with its type-aware engine named (scripts/lint.mjs, ADR 0007). --no-error-on-unmatched-pattern: a staged file
  // under an ignored folder (scripts/parity gate helpers in .ts) is skipped, not an error.
  '*.{ts,tsx}': ['node scripts/lint.mjs --no-error-on-unmatched-pattern', 'prettier --write'],
  // A staged test file runs itself. Not `vitest related`: nearly every test renders the whole App, so «related» is the
  // full suite (~2 min); the full suite runs in CI on every push (.github/workflows/verify.yml).
  '*.test.{ts,tsx}': ['vitest run --passWithNoTests'],
  '*.{json,md,css,mjs,js}': (files) => {
    const formatted = own(files);
    return formatted.length ? [`prettier --write ${quoted(formatted)}`] : [];
  },
};
