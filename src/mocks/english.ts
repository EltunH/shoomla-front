/** The English siblings the backend sends next to its own Azerbaijani words (`noteEn`, `crewTextEn`, `locationEn`). */
const WORDS: readonly (readonly [RegExp, string])[] = [
  [/kiçik düzəliş/g, 'small edit'],
  [/seksiyasız/g, 'no sections'],
  [/seksiya arası boşluq/g, 'section gap'],
  [/nömrələmə/g, 'renumbering'],
  [/araya salma/g, 'inserted between'],
  [/cərgə arası/g, 'row spacing'],
  [/ağac arası/g, 'tree spacing'],
  [/qruplar/g, 'groups'],
  [/(\d+)-\p{L}+ kvartal/gu, 'parcel $1'],
  [/(\d+)-\p{L}+ seksiya/gu, 'section $1'],
  [/cərgə/g, 'rows'],
  [/seksiya/g, 'sections'],
  [/ara /g, 'gap '],
  [/İşçi/g, 'Worker'],
  [/nəfər/g, 'people'],
];

export const toEnglish = (text: string) =>
  WORDS.reduce((result, [az, en]) => result.replace(az, en), text);
