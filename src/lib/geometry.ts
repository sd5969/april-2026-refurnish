import {
  TV_CENTER_X,
  ROOM,
  TOP_WALL_ITEMS,
  COFFEE_TABLE,
  DINING_TABLE,
  CHAIR_RIGHT,
  SIDE_TABLE_LEFT,
} from '../data/apartment';
import type { CouchConfig, LayoutOffsets, RugConfig } from './types';

// Geometry helpers — pure functions only. All units = inches.

export type Rect = { x: number; y: number; w: number; h: number };

const NO_OFFSETS: LayoutOffsets = {};

/** Couch sits along the bottom wall, centered on the TV stand horizontally
 *  (plus an optional X offset from drag). Back stays flush with the bottom wall. */
export function couchRect(c: CouchConfig, offsets: LayoutOffsets = NO_OFFSETS): Rect {
  const x = TV_CENTER_X - c.widthInches / 2 + (offsets.couchX ?? 0);
  const y = ROOM.depth - c.depthInches;
  return { x, y, w: c.widthInches, h: c.depthInches };
}

/** Chaise extension (perpendicular to back, projecting up into the room). */
export function chaiseRect(c: CouchConfig, offsets: LayoutOffsets = NO_OFFSETS): Rect | null {
  if (c.chaise === 'none') return null;
  const couch = couchRect(c, offsets);
  const onLeft = c.chaise === 'left';
  const w = c.chaiseWidthInches;
  const totalDepth = c.chaiseDepthInches;
  const projection = Math.max(totalDepth - couch.h, 0);
  if (projection <= 0) return null;
  return {
    x: onLeft ? couch.x : couch.x + couch.w - w,
    y: couch.y - projection,
    w,
    h: projection,
  };
}

/** Side table at left foot of couch — flush bottom wall, against couch left side. */
export function sideTableLeftRect(c: CouchConfig, offsets: LayoutOffsets = NO_OFFSETS): Rect {
  const couch = couchRect(c, offsets);
  return {
    x: Math.max(ROOM.bottomLeftInset, couch.x - SIDE_TABLE_LEFT.width),
    y: ROOM.depth - SIDE_TABLE_LEFT.depth,
    w: SIDE_TABLE_LEFT.width,
    h: SIDE_TABLE_LEFT.depth,
  };
}

/** Chair at right foot of couch. */
export function chairRightRect(c: CouchConfig, offsets: LayoutOffsets = NO_OFFSETS): Rect {
  const couch = couchRect(c, offsets);
  return {
    x: couch.x + couch.w,
    y: ROOM.depth - CHAIR_RIGHT.depth,
    w: CHAIR_RIGHT.width,
    h: CHAIR_RIGHT.depth,
  };
}

export function coffeeTableRect(offsets: LayoutOffsets = NO_OFFSETS): Rect {
  const off = offsets.coffee ?? { x: 0, y: 0 };
  return {
    x: COFFEE_TABLE.centerX - COFFEE_TABLE.width / 2 + off.x,
    y: COFFEE_TABLE.topY + off.y,
    w: COFFEE_TABLE.width,
    h: COFFEE_TABLE.depth,
  };
}

export function tvStandRect(): Rect {
  const tv = TOP_WALL_ITEMS.find((i) => i.id === 'tv')!;
  return { x: tv.startX, y: 0, w: tv.endX - tv.startX, h: tv.depth };
}

export function diningTableCircle(
  offsets: LayoutOffsets = NO_OFFSETS,
): { cx: number; cy: number; r: number } {
  const off = offsets.dining ?? { x: 0, y: 0 };
  return {
    cx: DINING_TABLE.centerX + off.x,
    cy: DINING_TABLE.centerY + off.y,
    r: DINING_TABLE.diameter / 2,
  };
}

/** Rug — defaults to centered on coffee table, plus optional offset. */
export function rugRect(rug: RugConfig, offsets: LayoutOffsets = NO_OFFSETS): Rect {
  const off = offsets.rug ?? { x: 0, y: 0 };
  return {
    x: COFFEE_TABLE.centerX - rug.widthInches / 2 + off.x,
    y: COFFEE_TABLE.topY + COFFEE_TABLE.depth / 2 - rug.lengthInches / 2 + off.y,
    w: rug.widthInches,
    h: rug.lengthInches,
  };
}

/** Front (top edge from the room's perspective) of couch+chaise combined. */
export function couchFrontY(c: CouchConfig, offsets: LayoutOffsets = NO_OFFSETS): number {
  const couch = couchRect(c, offsets);
  const chaise = chaiseRect(c, offsets);
  return chaise ? Math.min(couch.y, chaise.y) : couch.y;
}

/** Distance from couch (or chaise) front to coffee table back. */
export function clearanceCouchToCoffee(
  c: CouchConfig,
  offsets: LayoutOffsets = NO_OFFSETS,
): number {
  const front = couchFrontY(c, offsets);
  const coffee = coffeeTableRect(offsets);
  const couch = couchRect(c, offsets);
  const chaise = chaiseRect(c, offsets);
  const couchOverlap = horizontalOverlap(couch, coffee);
  let frontEdge = couchOverlap ? couch.y : Number.POSITIVE_INFINITY;
  if (chaise && horizontalOverlap(chaise, coffee)) {
    frontEdge = Math.min(frontEdge, chaise.y);
  }
  if (!isFinite(frontEdge)) frontEdge = front;
  return Math.round(frontEdge - (coffee.y + coffee.h));
}

/** Distance from coffee table front (top y) to TV stand front (its bottom edge). */
export function clearanceCoffeeToTV(offsets: LayoutOffsets = NO_OFFSETS): number {
  const tv = tvStandRect();
  const coffee = coffeeTableRect(offsets);
  return Math.round(coffee.y - (tv.y + tv.h));
}

/** Horizontal distance from couch left edge to dining table edge. Negative = overlap. */
export function clearanceCouchToDining(
  c: CouchConfig,
  offsets: LayoutOffsets = NO_OFFSETS,
): number {
  const couch = couchRect(c, offsets);
  const dining = diningTableCircle(offsets);
  const sideTable = sideTableLeftRect(c, offsets);
  const leftMost = Math.min(couch.x, sideTable.x);
  const diningRightEdge = dining.cx + dining.r;
  return Math.round(leftMost - diningRightEdge);
}

/** Distance from couch right (or chair-at-right) to foyer entry (right wall). */
export function clearanceCouchToFoyer(
  c: CouchConfig,
  offsets: LayoutOffsets = NO_OFFSETS,
): number {
  const chair = chairRightRect(c, offsets);
  return Math.round(ROOM.topWallWidth - (chair.x + chair.w));
}

function horizontalOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x;
}
