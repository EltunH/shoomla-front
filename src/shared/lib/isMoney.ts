const MONEY = /^\d+([.,]\d{1,2})?$/;

/** A typed manat amount in whole qepik: digits with up to two decimals, comma or point. A third is an error, not rounded. */
export const isMoney = (value: string) => MONEY.test(value.trim());
