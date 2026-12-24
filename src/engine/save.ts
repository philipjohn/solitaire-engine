import type { RejectReason } from "./apply";
import { parseDealCode } from "./dealCode";
import { createGame, type Game, play } from "./game";
import type { Move } from "./moves";
import { type Rules, rules } from "./rules";

/** The save format version that `save` writes and `load` reads. */
export const SAVE_VERSION = 1;

/**
 * A saved game, per ADR 0001: the rules, the deal code and the moves played,
 * replayed on load. Plain and JSON-safe; it holds no state.
 */
export interface Save {
  readonly version: typeof SAVE_VERSION;
  readonly rules: Rules;
  readonly deal: string;
  readonly moves: readonly Move[];
}

/**
 * Why `load` rejected a save. A closed list. Only the first problem found is
 * reported, checking in this order: that the save is an object, its version,
 * deal code and rules, that its moves are an array, then each move.
 */
export type LoadError =
  /** Not an object, or its moves aren't an array. */
  | { readonly kind: "malformed-save" }
  | { readonly kind: "unknown-version"; readonly version: unknown }
  /** The deal code is missing, isn't a string or doesn't parse. */
  | { readonly kind: "invalid-deal"; readonly deal: unknown }
  /** An option is missing or out of range. Defaults are never filled in. */
  | { readonly kind: "invalid-rules"; readonly rules: unknown }
  | {
      readonly kind: "illegal-move";
      /** The move's position in `moves`, counted from 0. */
      readonly index: number;
      readonly reason: RejectReason;
    };

export type LoadResult =
  | { readonly ok: true; readonly game: Game }
  | { readonly ok: false; readonly error: LoadError };

const RULE_OPTIONS: readonly (keyof Rules)[] = [
  "drawCount",
  "recycleLimit",
  "foundationToTableau",
];

/** Saves a game as its rules, deal code and moves. */
export function save(game: Game): Save {
  return {
    version: SAVE_VERSION,
    rules: game.rules,
    deal: game.deal,
    moves: game.moves,
  };
}

/**
 * Loads a save by replaying its moves on its deal, so each move is checked
 * again and every game it returns could have been played. Saves come from
 * outside, so for any JSON value it returns an error rather than throwing.
 */
export function load(saved: Save): LoadResult {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- saves come from outside TypeScript
  if (typeof saved !== "object" || saved === null || Array.isArray(saved)) {
    return failed({ kind: "malformed-save" });
  }
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- saves come from outside TypeScript
  if (saved.version !== SAVE_VERSION) {
    return failed({ kind: "unknown-version", version: saved.version });
  }
  // Read as unknown: nothing in a save can be trusted until it is checked.
  const fields: { readonly [K in keyof Save]: unknown } = saved;
  const { deal, rules: savedRules, moves } = fields;
  if (typeof deal !== "string" || !parseDealCode(deal).ok) {
    return failed({ kind: "invalid-deal", deal });
  }
  const gameRules = validRules(savedRules);
  if (gameRules === undefined) {
    return failed({ kind: "invalid-rules", rules: savedRules });
  }
  if (!Array.isArray(moves)) return failed({ kind: "malformed-save" });

  let game = createGame({ deal, rules: gameRules });
  for (const [index, move] of (moves as unknown[]).entries()) {
    // Cast because `play` checks every move, rejecting malformed ones.
    const result = play(game, move as Move);
    if (!result.ok) {
      return failed({ kind: "illegal-move", index, reason: result.reason });
    }
    game = result.game;
  }
  return { ok: true, game };
}

/** The rules if every option is given and valid, or else `undefined`. */
function validRules(value: unknown): Rules | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const allGiven = RULE_OPTIONS.every((key) =>
    Object.prototype.hasOwnProperty.call(value, key),
  );
  if (!allGiven) return undefined;
  try {
    return rules(value);
  } catch {
    return undefined;
  }
}

function failed(error: LoadError): LoadResult {
  return { ok: false, error };
}
