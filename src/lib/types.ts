export type Couch = {
  id: string; // SKU
  collection: 'Axis' | 'Axis Classic' | 'Barrett II' | 'Lounge' | 'Lounge Classic';
  name: string;
  widthInches: number;
  depthInches: number; // total footprint depth (sofa back to chaise foot, or sofa depth if no chaise)
  sofaDepthInches?: number; // depth of the sofa-back portion only (used for floor plan render)
  heightInches: number;
  chaiseDepthInches?: number; // total perpendicular depth of chaise from back wall
  chaiseOrientation?: 'left' | 'right' | 'reversible';
  priceUsd: number;
  salePriceUsd?: number; // current sale price if isOnSale (full sale price, not discount)
  hasStorage: boolean;
  hasSleeper: boolean;
  isOnSale: boolean;
  imageUrl: string;
  productUrl: string;
  isLShape: boolean;
};

export type ChaiseSide = 'none' | 'left' | 'right' | 'reversible';

export type CouchConfig = {
  widthInches: number;
  depthInches: number;
  chaise: ChaiseSide;
  chaiseDepthInches: number;
  chaiseWidthInches: number;
};

export type RugConfig = {
  widthInches: number;
  lengthInches: number;
};

/** User-applied position offsets (deltas from the computed default position).
 * All values in inches. Couch only slides along the bottom wall (X only). */
export type LayoutOffsets = {
  couchX?: number;
  coffee?: { x: number; y: number };
  dining?: { x: number; y: number };
  rug?: { x: number; y: number };
};

export type Compatibility = 'H' | 'M' | 'L';

export type CompatibilityResult = {
  rating: Compatibility;
  reasons: string[];
};
