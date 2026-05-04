import { CLOSET, TV_CENTER_X } from '../data/apartment';
import type { Couch, CompatibilityResult } from './types';

// =============================================================================
// Compatibility scoring for Carnegie Mews Apt 12C
//
// Couch back is on the bottom wall (y = 138). Two real lateral constraints:
//   • LEFT_BOUND (18"): couch left end can't pass — dining area on left wall.
//     The dining table can push out a little to make room.
//   • RIGHT_BOUND (199"): closet at x = 199-247 with doors swinging into the
//     room. Couch / chaise can't pass x = 199.
//
// Default placement is TV-centered (x = 144). If the couch overruns the closet,
// shift it left. A modest shift is fine (<= 4" High, <= 24" Med). Anything
// requiring more displacement than that is Low.
//
// Depth constraint: total footprint depth determines how much floor stays open
// for the dining/walk zone. ≤ 70" is comfortable; ≤ 85" is workable; > 85"
// crowds the room. Chaises don't get a separate walking-path penalty because
// the coffee table can slide laterally to the non-chaise side.
// =============================================================================

const LEFT_BOUND = 18;
const RIGHT_BOUND = CLOSET.startX; // 199
const USABLE_SPAN = RIGHT_BOUND - LEFT_BOUND; // 181"

const DEPTH_HIGH = 70;
const DEPTH_MED = 85;

const SHIFT_HIGH = 4;
const SHIFT_MED = 24;

export function scoreCompatibility(c: Couch): CompatibilityResult {
  const reasons: string[] = [];

  // Hard fail on width
  if (c.widthInches > USABLE_SPAN) {
    return {
      rating: 'L',
      reasons: [
        `Width ${c.widthInches}" exceeds usable bottom-wall span ${USABLE_SPAN}".`,
      ],
    };
  }

  // Lateral placement: TV-centered, shift left to clear closet
  const halfW = c.widthInches / 2;
  let leftX = TV_CENTER_X - halfW;
  let rightX = TV_CENTER_X + halfW;
  if (rightX > RIGHT_BOUND) {
    const s = rightX - RIGHT_BOUND;
    leftX -= s;
    rightX = RIGHT_BOUND;
  }
  if (leftX < LEFT_BOUND) {
    return {
      rating: 'L',
      reasons: [`Even shifted, the couch overruns the dining area by ${(LEFT_BOUND - leftX).toFixed(0)}".`],
    };
  }
  const shift = Math.abs(TV_CENTER_X - (leftX + rightX) / 2);
  const closetGap = RIGHT_BOUND - rightX;
  const diningGap = leftX - LEFT_BOUND;

  if (shift < 0.5) {
    reasons.push(`Centers on TV — ${closetGap.toFixed(0)}" to closet, ${diningGap.toFixed(0)}" to dining area.`);
  } else {
    reasons.push(`Shifted ${shift.toFixed(0)}" left of TV center — ${diningGap.toFixed(0)}" to dining, flush against closet.`);
  }

  // Chaise / L-shape descriptive line
  if (c.chaiseDepthInches !== undefined) {
    const which = c.chaiseOrientation ?? 'one-side';
    reasons.push(`${capitalize(which)} chaise, ${c.chaiseDepthInches}" deep — coffee table will need to slide off-center.`);
  } else if (c.isLShape) {
    reasons.push(`L-shape leg projects ${c.depthInches}" into the room.`);
  }

  // Tier
  let rating: 'H' | 'M' | 'L';
  if (shift <= SHIFT_HIGH && c.depthInches <= DEPTH_HIGH) {
    rating = 'H';
    reasons.unshift('Comfortable fit with TV-centered placement.');
  } else if (shift <= SHIFT_MED && c.depthInches <= DEPTH_MED) {
    rating = 'M';
    if (shift > SHIFT_HIGH) reasons.push('Loses TV-centered placement but workable.');
    if (c.depthInches > DEPTH_HIGH) reasons.push(`Footprint ${c.depthInches}" deep — eats into open floor.`);
  } else {
    rating = 'L';
    if (c.depthInches > DEPTH_MED) reasons.push(`Footprint ${c.depthInches}" too deep for the room.`);
    if (shift > SHIFT_MED) reasons.push('Requires shifting too far off the TV.');
  }

  return { rating, reasons };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function compatibilityLabel(rating: 'H' | 'M' | 'L'): string {
  return rating === 'H' ? 'High' : rating === 'M' ? 'Medium' : 'Low';
}

export function compatibilityClasses(rating: 'H' | 'M' | 'L'): string {
  return rating === 'H'
    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
    : rating === 'M'
      ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
      : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200';
}
