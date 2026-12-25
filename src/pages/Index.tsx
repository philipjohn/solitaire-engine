import { useState } from "react";
import type { BoardHandlers, Pick } from "@/components/board";
import GameActions from "@/components/GameActions";
import GameBoard from "@/components/GameBoard";
import GameHeader from "@/components/GameHeader";
import GameStatus from "@/components/GameStatus";
import { useGameState } from "@/hooks/useGameState";
import { type Move, type PileId, type RejectReason, status } from "@/engine";

const Index = () => {
  const { game, canUndo, play, undo, restart, newGame } = useGameState();
  const { piles } = game.state;
  // Click play: the cards picked up, waiting for a target pile.
  const [pick, setPick] = useState<Pick | null>(null);
  const [rejected, setRejected] = useState<RejectReason | null>(null);

  const playMove = (move: Move) => {
    setPick(null);
    setRejected(play(move) ?? null);
  };

  /** Plays picked cards onto a pile; onto their own pile, it just drops them. */
  const playOnto = (cards: Pick, to: PileId) => {
    if (cards.from === to) {
      setPick(null);
      return;
    }
    playMove({ type: "move", from: cards.from, index: cards.index, to });
  };

  const playPickOnto = (to: PileId) => {
    if (pick !== null) playOnto(pick, to);
  };

  const handlers: BoardHandlers = {
    onStockClick: () => {
      playMove({
        type: piles.stock.cards.length > 0 ? "draw" : "recycle",
      });
    },
    onCardClick: (pile, index) => {
      if (pick !== null && pick.from !== pile) {
        playPickOnto(pile);
      } else if (pick?.index === index || index < piles[pile].faceDown) {
        setPick(null);
      } else {
        setRejected(null);
        setPick({ from: pile, index });
      }
    },
    onPileClick: playPickOnto,
    onDrop: playOnto,
  };

  /** Clears the click-play state, which the game's next state may not fit. */
  const withClearedPick = (action: () => void) => () => {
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
            <GameBoard
              piles={piles}
              drawCount={game.rules.drawCount}
              pick={pick}
              handlers={handlers}
            />
          </div>

          <div>
            <GameStatus
              moves={game.moves.length}
              status={status(game.state)}
              rejected={rejected}
            />
            <GameActions
              onUndo={withClearedPick(undo)}
              canUndo={canUndo}
              onNewGame={withClearedPick(newGame)}
              onRestart={withClearedPick(restart)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
