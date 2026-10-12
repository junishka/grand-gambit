Stockfish.js 19.0.1 — unmodified lite single-thread release

Project: https://github.com/nmrugg/stockfish.js
Release: https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.1
Engine: GPL v3 (LICENSE.txt). JavaScript glue: MIT, as stated in its header.

The matching complete source is bundled as stockfish-source-v19.0.1.zip,
downloaded from https://github.com/nmrugg/stockfish.js/archive/refs/tags/v19.0.1.zip.
The network is bundled as nn-61e7af4bb97d.nnue, downloaded from
https://tests.stockfishchess.org/api/nn/nn-61e7af4bb97d.nnue
SHA256: 61e7af4bb97d51eeeb25d322916f86513b5cd3a827ce189c98c6e31946f99e5b

To build the lite single-thread engine, extract the source zip, copy the
bundled network into its src/ directory, install Emscripten 6.0.9 and Node.js,
and run in the extracted source root:
  node build.js --lite --single-threaded
See the bundled README.md, build.js, src/Makefile, and scripts/net.sh for
upstream build instructions and options. No engine source modifications.
The network is embedded in the shipped WebAssembly binary; the separate
network and source archive are provided for rebuilding, not fetched in play.
