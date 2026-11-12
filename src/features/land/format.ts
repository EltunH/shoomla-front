/**
 * Parcel area in hectares as the prototype's ledger row and phone card print it: raw `toFixed(1)`, a dot and no
 * thousands space («4.7», «1234.5»; P:10874, P:807, P:843). KPI and summaries use `formatHectares` (comma).
 */
export const areaHaRaw = (areaM2: number) => (areaM2 / 10_000).toFixed(1);
