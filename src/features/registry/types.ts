import type { z } from 'zod';
import type { legalFormSchema, partyFormSchema, partySchema, partyTypeSchema } from './schemas';

export type PartyType = z.infer<typeof partyTypeSchema>;
export type LegalForm = z.infer<typeof legalFormSchema>;
export type Party = z.infer<typeof partySchema>;
export type PartyFormValues = z.infer<typeof partyFormSchema>;

/** Editable fields as the API expects them: empty optional text is sent as null, not "". */
export type PartyFields = {
  name: string;
  legalForm: LegalForm | null;
  category: string | null;
  phone: string | null;
  address: string | null;
  taxId: string | null;
  note: string | null;
};

export type CreatePartyRequest = PartyFields & {
  clientUuid: string;
  farmId: string;
  type: PartyType;
};

export type UpdatePartyRequest = Partial<PartyFields> & {
  farmId: string;
  /** Optimistic lock: the backend answers 409 STALE_UPDATE when the row changed since this value. */
  updatedAt: string;
  active?: boolean;
};
