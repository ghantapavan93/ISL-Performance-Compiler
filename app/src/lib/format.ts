// Small formatting helpers. Kept out of component files so React Fast Refresh
// stays happy (component modules should only export components).

export const usdK = (n: number) => `$${(n / 1000).toFixed(1)}k`;
