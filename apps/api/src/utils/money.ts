// Money is stored and sent as plain decimal amounts (253.00), but every
// calculation happens in integer cents so results are exact to the cent.

/**
 * A decimal amount as integer cents, rounding half away from zero. It works
 * from the decimal digits rather than the float, so 1.005 is 101 cents, not 100.
 */
export const toCents = (amount: number): number => {
  if (!Number.isFinite(amount)) return 0;
  const [whole, fraction = ''] = Math.abs(amount).toFixed(6).split('.');
  const micros = Number(whole) * 1_000_000 + Number(fraction.padEnd(6, '0'));
  const cents = Math.floor((micros + 5_000) / 10_000);
  return amount < 0 ? -cents : cents;
};

export const fromCents = (cents: number) => cents / 100;

/** An amount rounded to the cent. */
export const round = (amount: number) => fromCents(toCents(amount));

/** Adds amounts as cents, so many lines never drift. */
export const sum = (amounts: number[]) => fromCents(amounts.reduce((total, amount) => total + toCents(amount), 0));

/** A unit price times a quantity, exact to the cent. */
export const times = (amount: number, quantity: number) => fromCents(toCents(amount) * quantity);

export const toPrice = (price: string | null) => (price ? round(Number(price)) : null);

/**
 * Splits a total across weights in whole cents. Leftover cents go to the
 * largest remainders, so the parts always add back up to the total.
 */
export const allocate = (total: number, weights: number[]): number[] => {
  const weightSum = weights.reduce((a, b) => a + b, 0);
  if (!weightSum) return weights.map(() => 0);
  const cents = toCents(total);
  const exact = weights.map((w) => (cents * w) / weightSum);
  const shares = exact.map(Math.floor);
  let left = cents - shares.reduce((a, b) => a + b, 0);
  const order = exact.map((value, i) => ({ i, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    shares[i] += 1;
    left -= 1;
  }
  return shares.map(fromCents);
};

export const formatMoney = (amount: number, currency: string) => new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount);
