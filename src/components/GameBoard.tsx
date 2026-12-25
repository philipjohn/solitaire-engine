import type { BoardProps } from "./board";
import FoundationPiles from "./FoundationPiles";
import StockAndWaste from "./StockAndWaste";
import TableauColumns from "./TableauColumns";

const GameBoard = (props: BoardProps) => (
  <div className="game-board">
    <div className="game-board__top">
      <StockAndWaste {...props} />
      <FoundationPiles {...props} />
    </div>
    <TableauColumns {...props} />
  </div>
);

export default GameBoard;
