import type { Unit } from '@/features/registry';
import { STAMP } from './fixtures';

const base = (key: string, name: string, kind: Unit['kind'], short: string): Unit => ({
  id: `unit-${key}`,
  name,
  kind,
  short,
  systemKey: key,
  active: true,
  updatedAt: STAMP,
});

const user = (id: string, name: string, short: string, active = true): Unit => ({
  id: `unit-${id}`,
  name,
  kind: null,
  short,
  systemKey: null,
  active,
  updatedAt: STAMP,
});

/**
 * (mock) «Reyestr › Vahidlər» (AN-203), the one unit catalogue every picker reads (owner Q204 a; 3.10-registry.md:18,
 * :73): the system rows are the prototype pickers' units (material P:16333, task P:16334, tara P:11714) and the units of
 * its five base rows (P:7114-7116: kq, t, əd, ha, ₼), named as the records store them; shorts and kinds of the rows the
 * prototype has none for are filed (MORNING_QUESTIONS Q-RCV-2). «litr» · L: name and short match stock lines (Topaz
 * 100 EC «L»: the detail count and the delete warning). Then the owner data's four user units, «cüt» (the tara form's
 * old own unit) and «Bağlama», switched off (the dimmed row, the «Deaktiv» card).
 */
export const seedUnits = (): Unit[] => [
  base('pcs', 'ədəd', 'COUNT', 'əd'),
  base('metre', 'metr', null, 'metr'),
  base('kg', 'kq', 'WEIGHT', 'kq'),
  base('litre', 'litr', null, 'L'),
  base('set', 'dəst', 'COUNT', 'dəst'),
  base('row', 'cərgə', null, 'cərgə'),
  base('ha', 'ha', 'AREA', 'ha'),
  base('t', 't', 'WEIGHT', 't'),
  base('azn', '₼', 'MONEY', '₼'),
  user('test', 'test', 'tst'),
  user('qa-box', 'QA-Qutu', 'qut'),
  user('qa-tree', 'QA-S Ağac', 'ağ'),
  user('qa-crate', 'QA-S Yeşik', 'yşk'),
  user('pair', 'cüt', 'cüt'),
  user('bundle', 'Bağlama', 'bğl', false),
];
