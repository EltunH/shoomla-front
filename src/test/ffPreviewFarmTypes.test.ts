// FINAL-2026-12 FF-e-5 (docs/inventory/drafts/ff-frontend-fixes.md FF-e5): the tara receipt / count previews and the
// catalogue preview always name one farm; no path sends null («Bütün bağlar» is view only). Checked by the typecheck.
import { expectTypeOf } from 'vitest';
import type {
  CreateTaraMoveRequest,
  TaraCountDraft,
  TaraMoveDraft,
} from '@/features/materials/api/taraApi';
import type { useMaterialPreview } from '@/features/registry/api/materialsApi';

test('FF-e-5: the preview and receipt bodies type `farmId` as one farm', () => {
  expectTypeOf<TaraMoveDraft['farmId']>().toEqualTypeOf<string>();
  expectTypeOf<CreateTaraMoveRequest['farmId']>().toEqualTypeOf<string>();
  expectTypeOf<TaraCountDraft['farmId']>().toEqualTypeOf<string>();
  expectTypeOf<Parameters<typeof useMaterialPreview>[0]['farmId']>().toEqualTypeOf<string>();
});
