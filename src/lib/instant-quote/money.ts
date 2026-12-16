// Exact money math. Every price is carried as an exact fraction (BigInt numerator/denominator)
// and rounded once, half-up to the cent, at the step the 805 policy says. No float drift.

export type Frac = { n: bigint; d: bigint };

const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};

const norm = (n: bigint, d: bigint): Frac => {
  if (d === 0n) throw new Error("division by zero");
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
};

/** Exact fraction from a JS number written with at most 6 decimals (catalog values, inches, rates). */
export const frac = (x: number | string): Frac => {
  const s = typeof x === "number" ? String(x) : x.trim();
  if (!/^-?\d+(\.\d{1,6})?$/.test(s)) throw new Error(`not an exact decimal: ${s}`);
  const [i, f = ""] = s.split(".");
  const d = 10n ** BigInt(f.length);
  const neg = i.startsWith("-");
  const n = BigInt(i.replace("-", "")) * d + BigInt(f || "0");
  return norm(neg ? -n : n, d);
};

export const add = (...xs: Frac[]): Frac => xs.reduce((a, b) => norm(a.n * b.d + b.n * a.d, a.d * b.d), { n: 0n, d: 1n });
export const sub = (a: Frac, b: Frac): Frac => norm(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (...xs: Frac[]): Frac => xs.reduce((a, b) => norm(a.n * b.n, a.d * b.d), { n: 1n, d: 1n });
export const div = (a: Frac, b: Frac): Frac => norm(a.n * b.d, a.d * b.n);
export const cmp = (a: Frac, b: Frac): number => {
  const l = a.n * b.d, r = b.n * a.d;
  return l < r ? -1 : l > r ? 1 : 0;
};

/** Round half-up (away from zero for .5) to `places` decimals; returns an exact fraction. */
export const roundHalfUp = (x: Frac, places = 2): Frac => {
  const scale = 10n ** BigInt(places);
  const scaled = x.n * scale;
  const neg = scaled < 0n;
  const abs = neg ? -scaled : scaled;
  let q = abs / x.d;
  if ((abs % x.d) * 2n >= x.d) q += 1n;
  return norm(neg ? -q : q, scale);
};

/** Whole cents of an amount already rounded to cents. */
export const toCents = (x: Frac): number => {
  const c = mul(x, { n: 100n, d: 1n });
  if (c.d !== 1n) throw new Error("amount is not whole cents; round first");
  return Number(c.n);
};

export const fromCents = (c: number): Frac => norm(BigInt(c), 100n);

/** Plain decimal string, e.g. 12.5 -> "12.50" for money (places=2). */
export const fmt = (x: Frac, places = 2): string => {
  const r = roundHalfUp(x, places);
  const scale = 10n ** BigInt(places);
  const v = (r.n * scale) / r.d;
  const neg = v < 0n;
  const a = (neg ? -v : v).toString().padStart(places + 1, "0");
  return (neg ? "-" : "") + (places ? `${a.slice(0, -places)}.${a.slice(-places)}` : a);
};

export const toNumber = (x: Frac): number => Number(x.n) / Number(x.d);
