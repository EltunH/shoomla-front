import type { Unit } from '@/features/registry';
import { STAMP } from './fixtures';

/**
 * The backend's system units (BE registry-seed.constant.ts:18-27, `api/openapi.json` at 82533ed: stored in English with
 * a `systemKey`, the app shows them by the key, owner Q449 a). [Not verified against the seed file: only «Kilogram» /
 * «kg» (openapi example) and METRE's «m» (BW8b draft section 5); the other English texts are this mock's own.]
 */
const SYSTEM: [key: string, name: string, shortName: string][] = [
  ['PIECE', 'Piece', 'pcs'],
  ['METRE', 'Metre', 'm'],
  ['KILOGRAM', 'Kilogram', 'kg'],
  ['LITRE', 'Litre', 'L'],
  ['ROW', 'Row', 'row'],
  ['HECTARE', 'Hectare', 'ha'],
  ['TON', 'Ton', 't'],
  ['MANAT', 'Manat', '₼'],
  // The ninth system unit the backend is asked to seed (owner Q496 a, BR-74; OA9): name and short «dəst» as BR-74 asks.
  ['SET', 'dəst', 'dəst'],
];

/**
 * (mock) The text the other mock records store for a system unit (task types, materials, tara types keep the unit as
 * text until their own BW8 slices send `unitId`): the az name and short these mocks were seeded with.
 */
const STORED_TEXT: Record<string, [name: string, short: string]> = {
  PIECE: ['ədəd', 'əd'],
  METRE: ['metr', 'metr'],
  KILOGRAM: ['kq', 'kq'],
  LITRE: ['litr', 'L'],
  ROW: ['cərgə', 'cərgə'],
  HECTARE: ['ha', 'ha'],
  TON: ['t', 't'],
  MANAT: ['₼', '₼'],
  SET: ['dəst', 'dəst'],
};

/** (mock) A unit's texts as the other mock records name it: a system unit's stored az texts, a user unit's own. */
export const unitTexts = (unit: Unit): [name: string, short: string] =>
  (unit.systemKey ? STORED_TEXT[unit.systemKey] : undefined) ?? [unit.name, unit.shortName];

/** (mock) The creation stamp of the n-th seeded user unit: the tab lists user units by creation (AN-202). */
const createdAt = (index: number) => new Date(Date.parse(STAMP) + index * 60_000).toISOString();

const user = (index: number, id: string, name: string, shortName: string, active = true): Unit => ({
  id: `unit-${id}`,
  createdAt: createdAt(index),
  updatedAt: STAMP,
  systemKey: null,
  name,
  shortName,
  active,
});

/**
 * (mock) «Reyestr › Vahidlər», the one unit catalogue of the organisation (openapi `/v1/units`, owner Q204 a): the
 * backend's eight system rows and «dəst» (SET, owner Q496 a, BR-74), then the owner data's user units: the four owner
 * data units, «cüt» (the tara form's old own unit) and «Bağlama», switched off (the dimmed row, the «Deaktiv» card).
 */
export const seedUnits = (): Unit[] => [
  ...SYSTEM.map(([key, name, shortName]) => ({
    id: `unit-${key.toLowerCase()}`,
    createdAt: STAMP,
    updatedAt: STAMP,
    systemKey: key,
    name,
    shortName,
    active: true,
  })),
  user(2, 'test', 'test', 'tst'),
  user(3, 'qa-box', 'QA-Qutu', 'qut'),
  user(4, 'qa-tree', 'QA-S Ağac', 'ağ'),
  user(5, 'qa-crate', 'QA-S Yeşik', 'yşk'),
  user(6, 'pair', 'cüt', 'cüt'),
  user(7, 'bundle', 'Bağlama', 'bğl', false),
];
