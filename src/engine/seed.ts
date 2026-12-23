import { fullDeck } from "./cards";
import { serialiseDealCode } from "./dealCode";
import { describe } from "./describe";

/**
 * Generates a deal code from a seed, a uint32 (an integer from 0 to
 * 2³² − 1). The same seed always gives the same deal code.
 *
 * A seed is only a convenience: deals are identified and saved by their deal
 * code, so this algorithm may change without breaking saves (ADR 0001).
 */
export function dealCodeFromSeed(seed: number): string {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError(`A seed must be a uint32, got ${describe(seed)}`);
  }
  const random = mulberry32(seed);
  // Draw the cards one at a time, each uniformly from those left, so every
  // order is equally likely.
  const remaining = [...fullDeck()];
  const deck = [];
  while (remaining.length > 0) {
    const pick = Math.floor(random() * remaining.length);
    deck.push(...remaining.splice(pick, 1));
  }
  return serialiseDealCode(deck);
}

/** Mulberry32: a small, fast 32-bit PRNG giving floats in [0, 1). */
function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}
