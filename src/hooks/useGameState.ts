import { useState } from "react";
import {
  canUndo,
  createGame,
  type Game,
  type Move,
  play,
  type RejectReason,
  undo,
} from "@/engine";

/** A random uint32 seed for a new deal. */
function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

/**
 * A thin React adapter over the engine's game object: it holds the game and
 * re-renders when it changes. The game logic is the engine's.
 */
export const useGameState = () => {
  const [game, setGame] = useState<Game>(() =>
    createGame({ seed: randomSeed() }),
  );

  return {
    game,
    canUndo: canUndo(game),
    /** Plays a move, or returns why the engine rejected it. */
    // Plays on the game as rendered: each click or drop plays one move.
    play: (move: Move): RejectReason | undefined => {
      const result = play(game, move);
      if (!result.ok) return result.reason;
      setGame(result.game);
      return undefined;
    },
    undo: () => {
      setGame(undo);
    },
    /** A new game from the current deal code and rules. */
    restart: () => {
      setGame((current) =>
        createGame({ deal: current.deal, rules: current.rules }),
      );
    },
    /** A new game from a random seed, under the current rules. */
    newGame: () => {
      setGame((current) =>
        createGame({ seed: randomSeed(), rules: current.rules }),
      );
    },
  };
};
