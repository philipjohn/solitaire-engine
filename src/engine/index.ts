/**
 * The engine's public API. Everything else under `src/engine/` is private
 * to the engine.
 */
export {
  createGame,
  play,
  undo,
  canUndo,
  type Game,
  type GameOptions,
  type PlayResult,
} from "./game";
export { apply, type ApplyResult, type RejectReason } from "./apply";
export { legalMoves } from "./legalMoves";
export { status, isWon, type Status } from "./status";
export { safeAutoMoves } from "./safeAutoMoves";
export type { Move } from "./moves";
export type { State } from "./state";
export { rules, type Rules } from "./rules";
export {
  cardCode,
  parseCardCode,
  colour,
  suitColour,
  SUITS,
  RANKS,
  type Card,
  type Colour,
  type Rank,
  type Suit,
} from "./cards";
export {
  PILE_IDS,
  TABLEAU_IDS,
  FOUNDATION_IDS,
  FOUNDATION_SUIT,
  isPileId,
  isTableauId,
  isFoundationId,
  type FoundationId,
  type Pile,
  type PileId,
  type Piles,
  type TableauId,
} from "./piles";
export {
  parseDealCode,
  type DealCodeError,
  type ParseDealCodeResult,
} from "./dealCode";
export { dealCodeFromSeed } from "./seed";
export {
  save,
  load,
  SAVE_VERSION,
  type LoadError,
  type LoadResult,
  type Save,
} from "./save";
export {
  checkSolvable,
  createSolver,
  hint,
  createHinter,
  winnableDeal,
  createWinnableDealSearch,
  type Hint,
  type Solver,
  type Verdict,
  type WinnableDeal,
  type WinnableDealOptions,
} from "./solver";
