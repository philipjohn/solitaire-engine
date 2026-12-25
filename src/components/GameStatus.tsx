import type { RejectReason, Status } from "@/engine";

const STATUS_TEXT: Record<Status, string> = {
  playing: "",
  won: "You won!",
  stuck: "Stuck: draws and recycles alone lead to no progress move.",
};

interface GameStatusProps {
  moves: number;
  status: Status;
  /** Why the last move tried was rejected, if it was. */
  rejected: RejectReason | null;
}

const GameStatus = ({ moves, status, rejected }: GameStatusProps) => (
  <div className="game-status">
    <div data-testid="move-count">Moves: {moves}</div>
    <div
      className={`game-status__status game-status__status--${status}`}
      data-testid="status"
      data-status={status}
    >
      {STATUS_TEXT[status]}
    </div>
    <div className="game-status__rejected" data-testid="rejected" role="status">
      {rejected === null ? "" : `Illegal move: ${rejected.replace(/-/g, " ")}`}
    </div>
  </div>
);

export default GameStatus;
