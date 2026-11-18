import type { LossReason } from '@/features/registry';
import { STAMP } from './fixtures';

/** A stored reason: one orchard's row (AN-210). */
export type LossReasonRow = LossReason & { farmId: string };

/** The prototype's base reasons in their order (P:7111-7112). */
const BASE: [string, string][] = [
  ['dried', 'Quruma'],
  ['unproductive', 'Məhsuldar deyil — çıxarıldı'],
  ['pest', 'Zərərverici / xəstəlik'],
  ['mechanical', 'Mexaniki zədə'],
  ['frost', 'Şaxta / dolu'],
];

/**
 * (mock) «Reyestr › İtki səbəbləri»: the five base reasons in every orchard, each orchard with its own row and its own
 * `active` (owner Q210 a, planned). The owner data has no user reasons; the user, switched-off and warn states are
 * reached through the app (add, switch, a reason typed in the tree-loss dialog), as in the prototype live run.
 */
export function seedLossReasons(): LossReasonRow[] {
  return ['f1', 'f2', 'f3', 'f4', 'f5'].flatMap((farmId) =>
    BASE.map(([key, name]) => ({
      id: `lr-${farmId}-${key}`,
      farmId,
      name,
      systemKey: key,
      active: true,
      updatedAt: STAMP,
    })),
  );
}
