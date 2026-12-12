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

**Move**: One legal change to the game: a draw, a recycle, or moving cards from one pile to another.

**Game**: A deal, its rules, and the moves played so far. A game can be undone move by move, and saving and restoring it reproduces it exactly.

**Hint**: The next move the solver suggests from the current position.

**Solvability check**: The solver's verdict on a position, reached within a budget: solved (with the winning line of moves), unsolvable, or unknown.

**Winnable deal**: A deal whose solvability check came back solved.

**Demo**: The minimal UI that plays the engine. It is used for end-to-end tests and nothing else.
