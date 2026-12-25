import { useState } from "react";
import type { BoardHandlers, Pick } from "@/components/board";
import GameActions from "@/components/GameActions";
import GameBoard from "@/components/GameBoard";
import GameHeader from "@/components/GameHeader";
import GameStatus from "@/components/GameStatus";
import { useGameState } from "@/hooks/useGameState";
import { type Move, type PileId, type RejectReason, status } from "@/engine";

const Index = () => {
  const game = useGameState();
  const { piles } = game.game.state;
  // Click play: the cards picked up, waiting for a target pile.
  const [pick, setPick] = useState<Pick | null>(null);
  const [rejected, setRejected] = useState<RejectReason | null>(null);

  const playMove = (move: Move) => {
    setPick(null);
    setRejected(game.play(move) ?? null);
  };

  /** Clicking a pile plays the picked cards onto it. */
  const target = (to: PileId) => {
    if (pick === null) return;
    if (pick.from === to) {
      setPick(null);
      return;
    }
    playMove({ type: "move", from: pick.from, index: pick.index, to });
  };

  const handlers: BoardHandlers = {
    onStockClick: () => {
      playMove({
        type: piles.stock.cards.length > 0 ? "draw" : "recycle",
      });
    },
    onCardClick: (pile, index) => {
      if (pick !== null && pick.from !== pile) {
        target(pile);
      } else if (pick?.index === index || index < piles[pile].faceDown) {
        setPick(null);
      } else {
        setRejected(null);
        setPick({ from: pile, index });
      }
    },
    onPileClick: target,
    onDrop: (dropped, to) => {
      if (dropped.from === to) return;
      playMove({ type: "move", from: dropped.from, index: dropped.index, to });
    },
  };

  /** Clears the click-play state, which the game's next state may not fit. */
  const reset = (action: () => void) => () => {
    setPick(null);
    setRejected(null);
    action();
  };

  return (
    <div className="page">
      <div className="page__inner">
        <GameHeader />

        <div className="page__layout">
          <div className="page__main">
            <GameBoard piles={piles} pick={pick} handlers={handlers} />
          </div>

          <div>
            <GameStatus
              moves={game.game.moves.length}
              status={status(game.game.state)}
              rejected={rejected}
            />
            <GameActions
              onUndo={reset(game.undo)}
              canUndo={game.canUndo}
              onNewGame={reset(game.newGame)}
              onRestart={reset(game.restart)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
