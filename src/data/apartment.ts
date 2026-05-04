// Apartment geometry — all units in inches.
// Origin (0, 0) is at the top-left of the room. X increases right, Y increases down.

export const ROOM = {
  // Width along the top wall (window-corner to kitchen-corner)
  topWallWidth: 252,
  // Width along the bottom wall (couch wall) — bottom-left is inset 5" (trapezoid)
  bottomWallWidth: 247,
  bottomLeftInset: 5,
  depth: 138,
  // Top-left cutout: a 24x24 wall jut-out
  cutout: { width: 24, height: 24 },
} as const;

// Foyer attached to right wall at the bottom. Juts 18" east.
export const FOYER = {
  depth: 18, // east projection
  height: 36, // along right wall
  // Bottom edge aligns with room bottom edge
  // So foyer top y = ROOM.depth - 36 = 102
} as const;

export const KITCHEN_ENTRY = {
  // 32" tall opening on the right wall, ~33" down from top-right corner.
  topY: 33,
  height: 32,
} as const;

export const HALLWAY_ENTRY = {
  // 36" wide on the right end of the top wall
  width: 36,
} as const;

// Fixed furniture along the top wall (range in inches from window-corner / x=0)
// Adjusted to total exactly 252.
export type TopWallItem = {
  id: string;
  label: string;
  startX: number;
  endX: number;
  depth: number; // y projection into room
  kind: 'wall' | 'storage' | 'opening' | 'cluster';
};

export const TOP_WALL_ITEMS: TopWallItem[] = [
  { id: 'cutout', label: 'Cutout', startX: 0, endX: 24, depth: 24, kind: 'wall' },
  { id: 'cabinet', label: '2-drawer chest', startX: 24, endX: 44, depth: 18, kind: 'storage' },
  { id: 'desk', label: 'Desk', startX: 44, endX: 80, depth: 24, kind: 'storage' },
  { id: 'cluster', label: 'Lamp / guitar / longboard', startX: 80, endX: 110, depth: 18, kind: 'cluster' },
  { id: 'tv', label: 'TV stand', startX: 110, endX: 178, depth: 18, kind: 'storage' },
  { id: 'turntable', label: 'Turntable stand', startX: 178, endX: 202, depth: 16, kind: 'storage' },
  // open floor 202–236 (34")
  { id: 'hallway', label: 'Hallway entry', startX: 236, endX: 252, depth: 0, kind: 'opening' },
];

// Right-wall items (below the kitchen entry), flush against right wall (x = 252).
export const RIGHT_WALL_ITEMS = [
  { id: 'trash', label: 'Trash bin', width: 11, depth: 10, topY: 92 }, // small, top
  { id: 'bookcase', label: 'Bookcase', width: 12, depth: 30, topY: 102 - 30 - 1 - 11 }, // roughly above foyer top
];

// Center of the TV stand — couch should auto-center on this x.
export const TV_CENTER_X =
  (TOP_WALL_ITEMS.find((i) => i.id === 'tv')!.startX +
    TOP_WALL_ITEMS.find((i) => i.id === 'tv')!.endX) /
  2;

// Coffee table fixed in room: 60" wide x 24" deep, centered on TV stand,
// front (bottom) edge 18" forward of default couch front (default couch depth 38).
// Top edge y = 58, bottom edge y = 82.
export const COFFEE_TABLE = {
  width: 60,
  depth: 24,
  centerX: TV_CENTER_X,
  topY: 58,
} as const;

// Dining table — 30" diameter, ~60" from left wall, vertically centered.
// Can be pushed out a bit (centerY can shift) to free up the bottom-left corner
// for couch / left-chaise extension.
export const DINING_TABLE = {
  diameter: 30,
  centerX: 60,
  centerY: 69,
} as const;

// Closet — alcove SOUTH of the bottom wall (like the foyer is east of the
// right wall). Doors open along the bottom wall into the room, so the
// door-swing zone INSIDE the room must be kept clear.
export const CLOSET = {
  width: 48,
  depth: 24, // alcove depth, south of bottom wall (y > ROOM.depth)
  // Bottom-wall x range. Bottom wall ends at x = topWallWidth (252).
  startX: 252 - 48, // = 204
  endX: 252,
  doorSwingDepth: 24, // clearance the couch / chaise must leave inside the room
} as const;

// Side table at left foot of couch & chair at right foot of couch —
// computed dynamically from couch position in FloorPlan.

export const SIDE_TABLE_LEFT = { width: 12, depth: 11 } as const;
export const CHAIR_RIGHT = { width: 14, depth: 13 } as const;

// Couch defaults
export const COUCH_DEFAULTS = {
  width: 78,
  depth: 38,
  chaiseExtensionDepth: 65, // total depth of chaise extension (perpendicular to back)
  chaiseWidth: 36, // lateral width of chaise extension
} as const;

// Rug defaults (inches)
export const RUG_DEFAULTS = {
  widthInches: 7 * 12,
  lengthInches: 5 * 12,
} as const;
