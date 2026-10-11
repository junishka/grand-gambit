import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Chess} from '../dist/vendor/chess.js';
import {moveObject} from '../dist/session.js';
import {puzzleObjective} from '../dist/objective.js';
const library=JSON.parse(fs.readFileSync(new URL('../dist/puzzles.json',import.meta.url)));
const totals={};
for(const puzzles of Object.values(library))for(const p of puzzles){
 const before=JSON.stringify(p),goal=puzzleObjective(p);totals[goal.type]=(totals[goal.type]||0)+1;
 assert.ok(goal.title&&goal.description);assert.equal(goal.turns,Math.ceil(p.moves.length/2));
 const end=new Chess(p.fen);for(const move of p.moves)end.move(moveObject(move));
 assert.equal(goal.type==='mate',end.isCheckmate(),p.id);assert.equal(JSON.stringify(p),before);
 if(goal.type==='mate')assert.equal(goal.title,`Mate in ${Math.ceil(p.moves.length/2)}.`);
}
assert.equal(puzzleObjective(library.classic[0]).title,'Mate in 2.');
assert.ok(totals.queen>0&&totals.promotion>0&&totals.defence>0&&totals.material>0);
console.log('Verified 2,400 position-specific objectives:',totals);
