import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ROUTES } from '@/shared/config/routes';
import { ParcelWizard } from '../components/ParcelWizard';

/** The create wizard and its opener; the new parcel opens right after saving (prototype P:13018). */
export function useCreateParcelWizard(farmId: string | null) {
  const navigate = useNavigate();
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
          void navigate(ROUTES.parcel(parcel.id));
        }}
      />
    ) : null;
  return { open: () => setOpen(true), wizard };
}
