// Small seeded random generator (mulberry32) so test data is identical on every run.
export function makeRng(seed: number) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1));
  return {
    next,
    int,
    /** Uniform-ish BigInt in [lo, hi]. */
    bigint(lo: bigint, hi: bigint) {
      const span = hi - lo + 1n;
      const r = (BigInt(int(0, 2 ** 30 - 1)) << 60n) | (BigInt(int(0, 2 ** 30 - 1)) << 30n) | BigInt(int(0, 2 ** 30 - 1));
      return lo + (r % span);
    },
    pick<T>(arr: readonly T[]): T {
      return arr[int(0, arr.length - 1)];
    },
    array(n: number, lo: number, hi: number) {
      return Array.from({ length: n }, () => int(lo, hi));
    },
    word(n: number, alphabet = "abcdefghijklmnopqrstuvwxyz") {
      let s = "";
      for (let i = 0; i < n; i++) s += alphabet[int(0, alphabet.length - 1)];
      return s;
    },
  };
}
export type Rng = ReturnType<typeof makeRng>;

export const tokens = (input: string) => input.split(/\s+/).filter(Boolean);
