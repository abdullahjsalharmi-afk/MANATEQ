/**
 * The company's logo, when the data pack carries it (`data/source/brand/`, built into `generated/brand.json` by
 * `scripts/build-data.mjs`). The artwork is not part of the published source: without it both values are null
 * and the app shows its own prototype mark instead.
 */
export interface BrandArt {
  /** The artwork as it was supplied, as an image address. It is never redrawn or recoloured. */
  src: string;
  /** Its natural proportions. */
  width: number;
  height: number;
}

export interface Brand {
  /** The whole logo: emblem, wordmarks, descriptor. */
  logo: BrandArt | null;
  /** The emblem alone, for small places. */
  symbol: BrandArt | null;
}

// A glob, not an import: an older data pack has no brand file, and the app must still build.
const found = import.meta.glob<{ default: Partial<Brand> }>('./generated/brand.json', { eager: true });
const data: Partial<Brand> = Object.values(found)[0]?.default ?? {};

export const brand: Brand = { logo: data.logo ?? null, symbol: data.symbol ?? null };
