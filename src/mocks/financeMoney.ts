import { ok } from './respond';
import { seesMoney } from './session';

/**
 * The backend's `FINANCE_MONEY_KEYS` (BE finance-money-mask.interceptor.ts:22-222): without «Pul məbləğlərini görür» a
 * finance answer leaves each of them out at any depth, never null and never 0.
 */
const MONEY_KEYS = new Set(
  `
  advanceTotal advanceUsed aging amount amountOpen averagePriceE4 balance baseAmount capex
  capexAllYears capexTotal cash cashIn cashOut closing cost costOfSold costPerKg costPerKgE4
  counted countedAmount covered credit current d30 d60 d90 dayRate debt debtTotal depreciation
  diff difference direct directCost directMaterial directWage earned expected expense fuelCost
  fullCost fullCostPerKg gross hourRate in income indirect indirectCost initialInvestment loss
  lossAmount margin marginBp materialCost maxPaidNow net netCash open openAmount opening
  openingBalance other otherCost out overhead overpay owed owedByFarms owedToFarms paid
  paidAmount paidNow paidNowTotal payable pieceRateE4 pieceWage price productionCost profit rate
  rateFemale receivable remaining revenue revenueAmount salary shortfall shortfallValue sum
  system systemAmount taraCost targetsRemaining total totalAmount totalCost totalIn totalOpen
  totalOut totalOwed totalPaid totalValue unitCost unitPrice unpriced value valueTotal
  valuedCount wage wageCost wageShare wageTotal yearly accumulated residual actualBp
  actualRevenue balanceAfter carriedAmount deviationBp directAmount employeesOpen expectedPrice
  expectedRevenue forecastCostPerKgE4 itemAmount seasonCost sharedAmount unassignedAmount
  wagesOpen youngCapitalAmount deviates incomplete costKnown initialCapital grandTotal
  partyTotal receivableExternal payableExternal receivableInterFarm payableInterFarm
  payableNoParty salesTotal paymentsIn advance creditIncome partyOwed groupTotal advancePaid targetedPaid
  generalPaid recordAmount perKgE4 noHarvestCost sharePercent deferredAmount carriedInAmount
  averagePrice salePrice marginE4 costMinE4 costMaxE4 rateE4 fullPerKgE4 revenuePerKgE4
  netPerKgE4 marginPercent completeCount incompleteCount production remainderValue isComplete
  residualValueQepik hasPrice cashBalance systemBalance
`
    .trim()
    .split(/\s+/),
);

function strip(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strip);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !MONEY_KEYS.has(key))
      .map(([key, inner]) => [key, strip(inner)]),
  );
}

/** The answer as the caller may see it. */
export const masked = (request: Request, value: unknown) =>
  seesMoney(request) ? value : strip(value);
/** `ok` of a finance answer, its money left out for a caller who may not see it. */
export const moneyOk = (request: Request, value: unknown, status?: number) =>
  ok(masked(request, value), status);
