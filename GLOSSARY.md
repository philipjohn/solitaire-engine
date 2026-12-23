# Glossary

**Klondike**: The only solitaire variant the engine plays.

**Deal**: The starting arrangement of the 52 cards, identified by its **Deal code**.

**Deal code**: The deck order written card by card, which fully identifies a deal. It is the way to name or save a deal.

**Seed**: A number that generates a deal code. It is just a convenience for getting random or reproducible deals, and a deal is never identified by its seed.

**Rules**: The options a game is played under, fixed when the game starts: draw count (1 or 3), recycle limit (unlimited or a number of passes), and whether cards may move from a foundation back to the tableau.

**Stock**: The face-down pile that cards are drawn from.

**Waste**: The face-up pile that drawn cards land on.

**Recycle**: Turning the waste back over to form a new stock. This is a move, and each one counts as a pass against the recycle limit.

**Foundation**: One of four piles, each built up from ace to king in a single suit.

**Tableau**: The seven columns that are built down in alternating colours.

**Pile**: Any of the places cards sit: the stock, the waste, the four foundations and the seven tableau columns. Each foundation is named by its suit, not by a position.

**Move**: One legal change to the game: a draw, a recycle, or moving cards from one pile to another.

**Progress move**: A move that brings the game closer to a win: any move to a foundation, any move from the waste to the tableau, or a tableau move that turns over a face-down card or empties a column. Moving a king that has nothing under it to another empty column is a legal move but not a progress move, and neither are foundation→tableau moves or tableau moves that reveal nothing.

**Stuck**: A game in which no position reachable by draws and recycles alone, within the remaining recycle limit, offers a progress move. It is a signal, not a proof: only a solvability check decides whether a game can still be won. A stuck game can still be played and undone.

**Safe auto-move**: A move to a foundation that can never make the game harder to win. The engine lists safe auto-moves but never plays them itself.

**Game**: A deal, its rules, and the moves played so far. A game can be undone move by move, and saving and restoring it reproduces it exactly.

**Save**: A game written as its rules, deal code and moves, with a format version. Loading a save replays the moves, checking each one again, and fails on the first illegal move. A save never holds a state or a state hash.

**Hint**: The next move of a winning line the solver found from the current position. Like a solvability check, it can also come back unsolvable or unknown, and it never guesses.

**Restart**: Starting a new game from the current game's deal code and rules.

**Solvability check**: The solver's verdict on a position, reached within a budget: solved (with the winning line of moves), unsolvable, or unknown.

**Winnable deal**: A deal whose solvability check came back solved.

**Demo**: The minimal UI that plays the engine. It is used for end-to-end tests and nothing else.
