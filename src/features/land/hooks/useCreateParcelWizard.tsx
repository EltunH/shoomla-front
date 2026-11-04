import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useSelectedFarm } from '@/features/farm-scope';
import { ROUTES } from '@/shared/config/routes';
import { ParcelWizard } from '../components/ParcelWizard';

/** The create wizard and its opener; the new parcel opens right after saving (prototype P:13018). */
export function useCreateParcelWizard(farmId: string | null) {
  const navigate = useNavigate();
  const { farmId: selectedFarmId, select } = useSelectedFarm();
  const [isOpen, setOpen] = useState(false);
  const wizard =
    isOpen && farmId ? (
      <ParcelWizard
        farmId={farmId}
        parcel={null}
        tenure={null}
        onClose={() => setOpen(false)}
        onSaved={(parcel) => {
          setOpen(false);
          // A kvartal created in another orchard opens with that orchard selected (the wizard's «Bağ», P:5381).
          if (parcel.farmId !== selectedFarmId) select(parcel.farmId);
          void navigate(ROUTES.parcel(parcel.id));
        }}
      />
    ) : null;
  return { open: () => setOpen(true), wizard };
}
