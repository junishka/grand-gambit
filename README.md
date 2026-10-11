# The Grand Gambit

A Grand Budapest–inspired chess puzzle retreat with a fully three-dimensional teal board and sculpted ivory-and-plum pieces, 2,400 curated Lichess puzzles, three difficulty collections, progressive hints, automatic replies and advancement, optional synthesized sound, and browser-local progress.

Drag the scene to orbit the camera; click a piece and destination to move. Scroll, pinch, or use the zoom buttons to adjust the distance. Top view and Reset view restore useful playing angles. The objective card names the actual goal and game phase of the current puzzle and tracks the remaining moves. Choose Random to mix all phases, or focus on Opening, Middlegame, or Endgame independently of difficulty. The selection persists between visits.

## Run

No build or installation is required. Run `npm run dev`, then open http://localhost:4173. Production assets are in `dist/`.

## Verify

Run `npm test`. The verification scripts check every included solution with chess.js, wrong-move rollback, restoration, alternate immediate checkmates, all 2,400 position-specific objective labels, phase filtering, random coverage, and collection history. The current collection includes 8,572 solution plies, 75 promotions, 5 castling moves, and 2 en-passant captures.

The app accepts the source solution line and any immediate alternate checkmate. It does not evaluate arbitrary alternative winning lines. Hints, mistakes, and skips reset the streak. Viewing solutions and replaying completed puzzles do not increment the solve count. Each selected collection cycles only after all of its puzzles have been visited. Cycling one phase preserves the visited history of the other phases. Phase labels use the original Lichess tags: 143 opening, 1,095 middlegame, and 1,162 endgame puzzles.

## Files

- `dist/app.js`: interaction, continuous session, local persistence, accessibility, audio.
- `dist/collection.js`: game-phase filters and shuffled selection with shared visit history.
- `dist/session.js`: chess puzzle state and validation.
- `dist/set3d.js`: one Three.js scene with a physical board, original lathed and extruded pieces, lighting and shadows, orbit controls, raycast move input, and an interactive set display. Falls back to the original SVG pieces if WebGL is unavailable.
- `dist/objective.js`: derives checkmate, promotion, material, and defensive objectives from each solution line.
- `dist/puzzles.json`: 800 puzzles per difficulty, ratings 450–1099, 1100–1699, and 1700–2400.
- `scripts/prepare-puzzles.mjs`: creates the curated collection from a CSV sample of the public Lichess database. Provide a CSV path as the first argument.
- `.openai/hosting.json`: private Sites identity and static deployment configuration.

## Sources and licenses

- Puzzle positions, solution lines, ratings, and tags: https://database.lichess.org/#puzzles (CC0). Source IDs are retained in the bundled JSON.
- chess.js 1.4.0: BSD-2-Clause; license bundled in `dist/vendor/`.
- Three.js 0.180.0: MIT; license bundled in `dist/vendor/`.
- DM Sans and Italiana: SIL Open Font License; fonts and licenses bundled in `dist/fonts/`.
- House set geometry, hotel facade, and interface artwork are original. This is an independent film-inspired project.
