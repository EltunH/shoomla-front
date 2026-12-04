import { z } from 'zod';
import type { ApiSchemas } from '@/shared/api';

// Contract for `/v1/machines*` and `/v1/machine-types` (backend `src/modules/machinery/`, openapi BW8g4 / TX0 probe
// scripts/parity/tx/out/tx0-backend.txt). Every figure is the backend's (machine-figures.dto.ts); the app formats only.

export const machineClassSchema = z.enum(['SELF_PROPELLED', 'IMPLEMENT']);

const depreciationSchema = z.object({
  yearly: z.number().int(),
  accumulated: z.number().int(),
  residual: z.number().int(),
}) satisfies z.ZodType<ApiSchemas['MachineDepreciationDTO']>;

/** The figures the list row reads (`MachineFiguresDTO`, M-2 .. M-12); the card (TX2) reads the rest. */
const figuresSchema = z.object({
  usedMilli: z.number().int(),
  counterMilli: z.number().int().nullable(),
  serviceDue: z.boolean(),
  repairValue: z.number().int(),
  costPerHour: z.number().int().nullable(),
  depreciation: depreciationSchema.nullable(),
}) satisfies z.ZodType<Partial<ApiSchemas['MachineFiguresDTO']>>;

/** `GET /v1/machines?farmId&machineClass` item (`MachineListItemResponseDTO`): the card and its figures. */
export const machineSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
  machineClass: machineClassSchema,
  typeId: z.string(),
  model: z.string().nullable(),
  nextServiceMilli: z.number().int().nullable(),
  driverId: z.string().nullable(),
  figures: figuresSchema,
}) satisfies z.ZodType<Partial<Omit<ApiSchemas['MachineListItemResponseDTO'], 'figures'>>>;

/** `GET /v1/machines/options` (`MachineOptionResponseDTO`, MACHINE_LIST READ: the Operator too). */
export const machineOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  machineClass: machineClassSchema,
  typeId: z.string(),
}) satisfies z.ZodType<Partial<ApiSchemas['MachineOptionResponseDTO']>>;

/** `GET /v1/machine-types?farmId`: a system type carries `systemKey` (its label, TX1-42 / AN-369). */
export const machineTypeSchema = z.object({
  id: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
}) satisfies z.ZodType<Pick<ApiSchemas['MachineTypeResponseDTO'], 'id' | 'systemKey' | 'name'>>;

export type MachineClass = z.infer<typeof machineClassSchema>;
/** The page's machine tabs and the class each reads (`?tab=machines` «Özügedən», `implements` «Aqreqat»). */
export const CLASS_OF = { machines: 'SELF_PROPELLED', implements: 'IMPLEMENT' } as const;
export type MachineTab = keyof typeof CLASS_OF;
export type Machine = z.infer<typeof machineSchema>;
/** A register row the other modules name a machine by (the Materiallar mirror, the Ziyan journal). */
export type MachineRegisterRow = Pick<
  Machine,
  'id' | 'farmId' | 'name' | 'machineClass' | 'typeId' | 'model'
>;
