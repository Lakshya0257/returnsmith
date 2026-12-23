export const round = (amount: number) => Math.round(amount * 100) / 100;

export const sum = (amounts: number[]) => round(amounts.reduce((a, b) => a + b, 0));

export const toPrice = (price: string | null) => (price ? round(Number(price)) : null);

export const allocate = (total: number, weights: number[]): number[] => {
  const weightSum = weights.reduce((a, b) => a + b, 0);
  if (!weightSum) return weights.map(() => 0);
  const cents = Math.round(total * 100);
  const shares = weights.map((w) => Math.floor((cents * w) / weightSum));
  shares[shares.length - 1] += cents - shares.reduce((a, b) => a + b, 0);
  return shares.map((share) => share / 100);
};

export const formatMoney = (amount: number, currency: string) => new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount);
