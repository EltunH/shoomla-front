import type { LossReason } from '@/features/registry';
import { STAMP } from './fixtures';

/** A stored reason: one orchard's row (openapi `LossReasonResponseDTO`). */
export type LossReasonRow = LossReason;

/**
 * The backend's system reasons (BE registry-seed.constant.ts:196-202) in the prototype's order (P:7111-7112): the key,
 * the English name the backend stores, the az text the mock's loss records were written with (they keep it until
 * BW8f sends `lossReasonId`). [English names verified only for DRIED_OUT «Dried out» (cmp-registry #6) and FROST_HAIL
 * «Frost / hail» (openapi example); the other three are this mock's own.]
 */
const SYSTEM: [key: string, name: string, stored: string][] = [
  ['DRIED_OUT', 'Dried out', 'Quruma'],
  ['UNPRODUCTIVE_REMOVED', 'Unproductive — removed', 'Məhsuldar deyil — çıxarıldı'],
  ['PEST_DISEASE', 'Pest / disease', 'Zərərverici / xəstəlik'],
  ['MECHANICAL_DAMAGE', 'Mechanical damage', 'Mexaniki zədə'],
  ['FROST_HAIL', 'Frost / hail', 'Şaxta / dolu'],
];

/** (mock) The text a loss record stores for a reason: a system reason's az text, a user reason's own name. */
export const lossReasonText = (reason: LossReasonRow) =>
  SYSTEM.find(([key]) => key === reason.systemKey)?.[2] ?? reason.name;

/**
 * (mock) «Reyestr › İtki səbəbləri»: the five system reasons in every orchard, each orchard with its own row and its own
 * `active` (owner Q210 a). The owner data has no user reasons; the user, switched-off and warn states are reached
 * through the app (add, switch, a reason typed in the tree-loss dialog), as in the prototype live run.
 */
export function seedLossReasons(): LossReasonRow[] {
  return ['f1', 'f2', 'f3', 'f4', 'f5'].flatMap((farmId) =>
    SYSTEM.map(([key, name]) => ({
      id: `lr-${farmId}-${key.toLowerCase()}`,
      createdAt: STAMP,
      updatedAt: STAMP,
      farmId,
      systemKey: key,
      name,
      active: true,
    })),
  );
}
