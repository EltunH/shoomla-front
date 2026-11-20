import type { ApiSchemas } from '@/shared/api';
import { STAMP } from './fixtures';

/** A stored product category of one orchard (openapi `ProductCategoryResponseDTO`; no `active`). */
export type ProductCategoryRecord = ApiSchemas['ProductCategoryResponseDTO'];

/**
 * The backend's system product categories (BE registry-seed.constant.ts:30-41) in the prototype's order (`_prodCatBase`,
 * P:16329), with the English name the backend stores. [Verified only for FRUIT «Fruit» (openapi example); the other
 * nine are this mock's own.]
 */
const SYSTEM: [key: string, name: string][] = [
  ['FRUIT', 'Fruit'],
  ['POME_FRUIT', 'Pome fruit'],
  ['STONE_FRUIT', 'Stone fruit'],
  ['BERRY', 'Berry'],
  ['NUT', 'Nut'],
  ['CITRUS', 'Citrus'],
  ['GRAPE', 'Grape'],
  ['VEGETABLE', 'Vegetable'],
  ['GRAIN', 'Grain'],
  ['OTHER', 'Other'],
];

/**
 * (mock) Product categories per orchard (owner Q223 b, openapi «the farm whose vocabulary gets the row»): the ten system
 * rows in every orchard and the owner data's user category «Sirf test ucun» with no product (the «· 0» chip with
 * pencil and ×, live `rc3-products-1280-view.txt`; the prototype's list was organisation-wide, so every orchard has it).
 */
export const seedProductCategories = (): ProductCategoryRecord[] =>
  ['f1', 'f2', 'f3', 'f4', 'f5'].flatMap((farmId) => [
    ...SYSTEM.map(([key, name]) => ({
      id: `pc-${farmId}-${key.toLowerCase()}`,
      createdAt: STAMP,
      updatedAt: STAMP,
      farmId,
      systemKey: key,
      name,
    })),
    {
      id: `pc-${farmId}-test`,
      createdAt: STAMP,
      updatedAt: STAMP,
      farmId,
      systemKey: null,
      name: 'Sirf test ucun',
    },
  ]);
