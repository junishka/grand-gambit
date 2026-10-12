# The Grand Gambit

A Grand Budapest–inspired chess puzzle retreat with a fully three-dimensional teal board and a sculpted ivory-and-plum Concierge Parade set, 30 original opening studies and 2,257 curated Lichess tactical puzzles, three difficulty collections, piece-first hints, automatic replies and advancement, optional synthesized sound, and browser-local progress.

The Concierge Parade has bellboy pawns with Zero’s pencil moustache, luggage-tower rooks, pillbox-capped horse knights, tilted mitred bishops, an Agatha-inspired queen with woven braids, a tailored apron and pearl-tipped pastry tiara, and a moustached concierge king. “Meet the pieces” opens a six-piece inspector with both colours, descriptive captions and drag-to-rotate viewing. Both armies face their opponents; the horse knights face forward along the files. Board flipping changes the camera, not the pieces’ facing. Illustrated fallback and promotion choices use the same designs.

Drag the scene to orbit the camera; click a piece and destination to move. Scroll, pinch, or use the zoom buttons to adjust the distance. Top view and Reset view restore useful playing angles. The objective card names the actual goal and game phase of the current puzzle and tracks the remaining moves. Choose Random to mix all phases, or focus on Opening, Middlegame, or Endgame independently of difficulty. The selection persists between visits. Opening mode teaches development, central control, pawn breaks, and castling through named opening lines. All studies start on moves 2–5 with at least 30 pieces and finish by move 8. Goals describe strategic aims without naming a destination square or prescribing a piece. Explanations change at each player step; precise move guidance stays behind hints. The first hint names and highlights the exact piece; the second names and marks its destination, including any promotion. Curated alternative lines are accepted with replies that follow the chosen branch. Gentle, Classic, and Grand contain one-, two-, and three-step plans respectively. Other legal moves receive position-specific feedback about development, central pressure, exposed pieces, bishop routes, or king safety. Unlisted alternatives describe their actual effects: new central defenders or attackers, controlled squares, opened bishop routes, and blocked pawn advances. Their headings reflect those effects, and they are explicitly marked as unanalysed without breaking the streak. Initial feedback gives a short, concrete takeaway. Optional board exploration shows the full opening explanation and any verified capture or mating reply; returning restores the original position.

The How to play guide uses three illustrated steps, a two-stage hint diagram, compact camera tips, and expandable rules. Dialogs scroll within their outer frame, with a persistent close button and no decorative border overlay.

## Run

No build or installation is required. Run `npm run dev`, then open http://localhost:4173. Production assets are in `dist/`.

## Verify

Run `npm test`. Opening feedback checks every legal alternative across all curated branches, including specific positional consequences and useful unrefuted plans. Tactical coaching verification covers all 8,572 source plies, factual motifs, mate and stalemate refutations, uncertain alternatives, offline fallback, real-engine replies, worker cancellation and restart. The verification scripts check every included solution with chess.js, wrong-move rollback, restoration, alternate immediate checkmates, all 2,400 position-specific objective labels, phase filtering, random coverage, collection history, and every opening lesson’s setup, steps, replies, castling, rollback, and restoration. The retained source tactical dataset contains 8,572 solution plies, 75 promotions, 5 castling moves, and 2 en-passant captures. Its 143 opening-tagged tactics are replaced in the playable collection by the original guided studies.

Tactical puzzles accept the source solution line and any immediate alternate checkmate. Opening studies follow a stated playable plan rather than claiming a unique best move. A lazy-loaded Stockfish worker compares noncanonical tactical moves with the source move. When it finds a defence, the coach explains an observable consequence: a forcing check, later capture, promotion, pin, new threat, escape, or additional defender. It explicitly says when the short line shows no clear tactical consequence rather than substituting a vague evaluation. Optional board review lets players inspect the line. Full analysis and move annotations appear inside that optional review; solution summaries are also concise. Unrefuted alternatives and engine failures do not cause an unverified streak penalty, but still ask the player to find the source continuation. Hints, confirmed mistakes, and skips reset the streak. Solution review annotates each legal move, including checks, captures, double attacks, pins, promotion, and the material or mating outcome. Review pauses auto-advance and never mutates the puzzle session. Opening auto-advance allows ten seconds for reading; tactical puzzles allow fifteen. Viewing solutions and replaying completed puzzles do not increment the solve count. Each selected collection cycles only after all of its puzzles have been visited. Cycling one phase preserves the visited history of the other phases. Middlegame and Endgame use the original Lichess phase tags: 1,095 middlegame and 1,162 endgame puzzles. Opening mode exclusively uses the 30 original studies.

## Files

- `dist/app.js`: interaction, continuous session, local persistence, accessibility, audio.
- `dist/collection.js`: game-phase filters and shuffled selection with shared visit history.
- `dist/session.js`: chess puzzle state and validation.
- `dist/concierge-pieces.js`: procedural three-dimensional Concierge Parade sculptures.
- `dist/pieces.js`: matching illustrated fallback and promotion pieces.
- `dist/set3d.js`: one Three.js scene with a physical board, original lathed and extruded pieces, lighting and shadows, orbit controls, raycast move input, and an interactive set display. Falls back to the original SVG pieces if WebGL is unavailable.
- `dist/tactical-coach.js`: legal-position explanations and annotated review lines.
- `dist/tactical-engine.js`: lazy Stockfish worker, bounded analysis, cancellation, and timeout handling.
- `dist/objective.js`: derives checkmate, promotion, material, and defensive objectives from each solution line.
- `dist/openings.json`: original guided opening studies, generated with `node scripts/prepare-openings.mjs`.
- `dist/puzzles.json`: retained source dataset of 800 tactical puzzles per difficulty, ratings 450–1099, 1100–1699, and 1700–2400.
- `scripts/prepare-puzzles.mjs`: creates the curated collection from a CSV sample of the public Lichess database. Provide a CSV path as the first argument.
- `.openai/hosting.json`: private Sites identity and static deployment configuration.

## Sources and licenses

- Puzzle positions, solution lines, ratings, and tags: https://database.lichess.org/#puzzles (CC0). Source IDs are retained in the bundled JSON.
- chess.js 1.4.0: BSD-2-Clause; license bundled in `dist/vendor/`.
- Stockfish.js 19.0.1 lite single-thread: GPL v3 engine, MIT JavaScript glue; unmodified engine, complete tagged source, network, license, and build notes bundled in `dist/vendor/stockfish/`. https://github.com/nmrugg/stockfish.js
- Three.js 0.180.0: MIT; license bundled in `dist/vendor/`.
- DM Sans and Italiana: SIL Open Font License; fonts and licenses bundled in `dist/fonts/`.
- Opening studies and explanations are original; general teaching reference: https://www.chess.com/article/view/learn-chess-opening-principles.
- House set geometry, hotel facade, and interface artwork are original. This is an independent film-inspired project.
