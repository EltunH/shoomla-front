import type { ProductCategory } from '@/features/registry';
import { STAMP } from './fixtures';

/** The prototype's base product categories in their order (`_prodCatBase`, P:16329). */
const BASE: [string, string][] = [
  ['fruit', 'Meyvə'],
  ['pome', 'Tumlu meyvə'],
  ['stone', 'Çəyirdəkli meyvə'],
  ['berry', 'Giləmeyvə'],
  ['nut', 'Qərzəkli'],
  ['citrus', 'Sitrus'],
  ['grape', 'Üzüm'],
  ['veg', 'Tərəvəz'],
  ['grain', 'Dənli'],
  ['other', 'Digər'],
];

/**
 * (mock) Product categories (AN-216), one organisation-wide list: the ten base rows and the owner data's user category
 * «Sirf test ucun» with no product (the «· 0» chip with pencil and ×, live `rc3-products-1280-view.txt`).
 */
export const seedProductCategories = (): ProductCategory[] => [
  ...BASE.map(([key, name]) => ({
    id: `pc-${key}`,
    name,
    systemKey: key,
    active: true,
    updatedAt: STAMP,
  })),
  { id: 'pc-test', name: 'Sirf test ucun', systemKey: null, active: true, updatedAt: STAMP },
];
