import type { Piles } from "@/engine";
import type { BoardHandlers, Pick } from "./board";
import FoundationPiles from "./FoundationPiles";
import StockAndWaste from "./StockAndWaste";
import TableauColumns from "./TableauColumns";

interface GameBoardProps {
  piles: Piles;
  pick: Pick | null;
  handlers: BoardHandlers;
}

const GameBoard = ({ piles, pick, handlers }: GameBoardProps) => (
  <div className="game-board">
    <div className="game-board__top">
      <StockAndWaste piles={piles} pick={pick} handlers={handlers} />
      <FoundationPiles piles={piles} pick={pick} handlers={handlers} />
    </div>
    <TableauColumns piles={piles} pick={pick} handlers={handlers} />
  </div>
);

export default GameBoard;
