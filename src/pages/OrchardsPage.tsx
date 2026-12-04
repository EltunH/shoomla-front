import { canSee } from '@/features/auth';
import { useAccess } from '@/features/farm-scope';
import { lakeWaterQueryOptions } from '@/features/irrigation';
import { LandView } from '@/features/land';

export function OrchardsPage() {
  const access = useAccess();
  // The lake tiles' «Suvarır» is the irrigation read: wired here, only for a role that reads the module (AM4-12).
  return <LandView lakeWater={canSee(access, 'irrigation') ? lakeWaterQueryOptions : undefined} />;
}
