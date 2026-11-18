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
 * (mock) «Reyestr › Vahidlər» (AN-203): the prototype's five base rows (P:7114-7116; which rows are the system units is
 * owner Q204, open) and the owner data's four user units, then two more so every state is reachable: «litr» · L, whose
 * name and short match stock lines (Topaz 100 EC «L» on Quba and Şamaxı: the detail count and the delete warning), and
 * «Bağlama», switched off (the dimmed row, the «Deaktiv» card).
 */
export const seedUnits = (): Unit[] => [
  base('kg', 'Kiloqram', 'WEIGHT', 'kq'),
  base('t', 'Ton', 'WEIGHT', 't'),
  base('pcs', 'Ədəd', 'COUNT', 'əd'),
  base('ha', 'Hektar', 'AREA', 'ha'),
  base('azn', 'Manat', 'MONEY', '₼'),
  user('test', 'test', 'tst'),
  user('qa-box', 'QA-Qutu', 'qut'),
  user('qa-tree', 'QA-S Ağac', 'ağ'),
  user('qa-crate', 'QA-S Yeşik', 'yşk'),
  user('litre', 'litr', 'L'),
  user('bundle', 'Bağlama', 'bğl', false),
];
