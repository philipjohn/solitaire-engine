# Saved games are deal code + moves, replayed on load

A saved game is `{version, rules, deal, moves}`, where `deal` is the 104-character deal code. Loading it replays the moves. We don't store a state snapshot, and we don't identify a deal by a seed. Replaying keeps saves small and means every save the engine loads is valid, because each move is checked again on load. Storing the deal code instead of a seed gives three things: every one of the 52! deals can be named, deals can be imported from elsewhere, and changing the seed PRNG can never change an existing save.

## Considered Options

- **Full state snapshot**: loads without replay, but saves are larger, could hold an impossible state, and lose the history that undo needs.
- **uint32 seed as the deal identity**: short, but reaches only about 4.3 billion of the 52! deals, and ties every save to one PRNG algorithm forever.
