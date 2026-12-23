import { apply, type RejectReason } from "./apply";
import { parseDealCode } from "./dealCode";
import { describe } from "./describe";
import type { Move } from "./moves";
import { type Rules, rules } from "./rules";
import { dealCodeFromSeed } from "./seed";
import { initialState, type State } from "./state";

/**
 * A deal, its rules and the moves played so far, with the state they lead
 * to. Plain, readonly and JSON-safe: functions such as `play` and `undo`
 * return a new game and never change the one they are given.
 *
 * `state` and `history` follow from the deal, rules and moves; they are kept
 * so that undo is exact and cheap. A game is not a save: per ADR 0001, a
 * save holds only the rules, deal code and moves, and is replayed on load.
 */
export interface Game {
  readonly rules: Rules;
  /** The deal code. A game made from a seed keeps only the code. */
  readonly deal: string;
  /** Every move played, in order, recycles included. */
  readonly moves: readonly Move[];
  /** The current state, after all of `moves`. */
  readonly state: State;
  /**
   * The state before each move: `history[i]` is the state `moves[i]` was
   * played from, so undo restores it exactly.
   */
  readonly history: readonly State[];
}

/** How to start a game: from a deal code or from a seed, never both. */
export type GameOptions =
  | {
      readonly deal: string;
      readonly seed?: never;
      readonly rules?: Partial<Rules>;
    }
  | {
      readonly seed: number;
      readonly deal?: never;
      readonly rules?: Partial<Rules>;
    };

/**
 * Starts a game. Rules not given take their defaults. Throws a `TypeError`
 * if the options aren't an object or give both a deal code and a seed, or
 * neither, and a
 * `RangeError` for an invalid deal code, seed or rules.
 */
export function createGame(options: GameOptions): Game {
  // Checked at run time too: options can come from outside TypeScript.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- options can come from outside TypeScript, such as a save
  if (typeof options !== "object" || options === null) {
    throw new TypeError(
      `A game needs a deal code or a seed, got ${describe(options)}`,
    );
  }
  const { deal: dealCode, seed } = options;
  if ((dealCode === undefined) === (seed === undefined)) {
    throw new TypeError("A game needs a deal code or a seed: one, not both");
  }
  const deal = seed === undefined ? dealCode : dealCodeFromSeed(seed);
  // Checked because options can come from outside TypeScript, such as a save.
  if (typeof deal !== "string") {
    throw new RangeError(`A deal code must be a string, got ${describe(deal)}`);
  }
  const parsed = parseDealCode(deal);
  if (!parsed.ok) {
    throw new RangeError(
      `The deal code is invalid (${parsed.error.kind}), got ${deal}`,
    );
  }
  const gameRules = rules(options.rules);
  return {
    rules: gameRules,
    deal,
    moves: [],
    state: initialState(parsed.deck, gameRules),
    history: [],
  };
}

export type PlayResult =
  | { readonly ok: true; readonly game: Game }
  | { readonly ok: false; readonly reason: RejectReason };

/**
 * Plays a move if it is legal, returning the game with the move recorded,
 * or rejects it with `apply`'s reason. Being won or stuck blocks nothing.
 */
export function play(game: Game, move: Move): PlayResult {
  // Copied first and the copy applied, so the record is the move applied.
  const record = copyOf(move);
  const result = apply(game.state, record);
  if (!result.ok) return result;
  return {
    ok: true,
    game: {
      ...game,
      moves: [...game.moves, record],
      state: result.state,
      history: [...game.history, game.state],
    },
  };
}

/** Whether any move has been played that `undo` can take back. */
export function canUndo(game: Game): boolean {
  return game.history.length > 0;
}

/**
 * Takes back the last move, restoring the state before it exactly: undoing
 * a recycle gives its pass back, and undoing the winning move reopens the
 * game. At the start of the game there is nothing to undo, and the game is
 * returned as it is. There is no redo.
 */
export function undo(game: Game): Game {
  const previous = game.history[game.history.length - 1];
  if (previous === undefined) return game;
  return {
    ...game,
    moves: game.moves.slice(0, -1),
    state: previous,
    history: game.history.slice(0, -1),
  };
}

/** The move as plain data, so a caller's object can't change the record. */
function copyOf(move: Move): Move {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- moves can come from outside TypeScript, such as a save
  if (typeof move !== "object" || move === null) return move;
  const type = move.type;
  return type === "move"
    ? { type: "move", from: move.from, index: move.index, to: move.to }
    : { type };
}
