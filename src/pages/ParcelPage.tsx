import { Navigate, useParams } from 'react-router';
import { ParcelDetailView } from '@/features/land';
import { MODULE_PATHS } from '@/shared/config/routes';

export function ParcelPage() {
  const { parcelId } = useParams();
  if (!parcelId) return <Navigate to={MODULE_PATHS.orchards} replace />;
  // key: another parcel is another screen (resets open dialogs).
  return <ParcelDetailView key={parcelId} parcelId={parcelId} />;
}
