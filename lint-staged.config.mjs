// sources/ (design export copy) and wiki/ (Obsidian vault) are never formatted: passing their paths would only be
// ignored by Prettier, and a large commit of them overflows the Windows command line.
const own = (files) => files.filter((file) => !/[\\/](sources|wiki)[\\/]/.test(file));
const quoted = (files) => files.map((file) => JSON.stringify(file)).join(' ');

export default {
  // --no-warn-ignored: a staged file under an ESLint-ignored folder (scripts/parity gate helpers in .ts) is skipped, not a
  // warning that fails --max-warnings 0.
  '*.{ts,tsx}': ['eslint --max-warnings 0 --no-warn-ignored', 'prettier --write'],
  '*.{json,md,css,mjs,js}': (files) => {
    const formatted = own(files);
    return formatted.length ? [`prettier --write ${quoted(formatted)}`] : [];
  },
};
