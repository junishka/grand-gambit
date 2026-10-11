import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Chess} from '../dist/vendor/chess.js';
import {PuzzleSession,moveObject} from '../dist/session.js';
import {puzzleObjective} from '../dist/objective.js';
const lessons=JSON.parse(await readFile(new URL('../dist/openings.json',import.meta.url)));
const ids=new Set(),titles=new Set();let checked=0,castles=0,black=0,branches=0;
for(const [level,puzzles] of Object.entries(lessons))for(const puzzle of puzzles){
 assert.ok(!ids.has(puzzle.id));ids.add(puzzle.id);
 const start=new Chess(puzzle.fen),pieces=start.board().flat().filter(Boolean);
 assert.ok(Number(puzzle.fen.split(' ')[5])<=5,`${puzzle.id}: early-game position`);
 assert.ok(pieces.length>=30,`${puzzle.id}: full opening position`);
 assert.equal(start.inCheck(),false);assert.equal(puzzle.rating,undefined);
 assert.equal(puzzle.lesson.steps.length,{gentle:1,classic:2,grand:3}[level]);
 const reconstructed=new Chess();for(const san of puzzle.lesson.setupSan.split(' '))reconstructed.move(san);
 assert.equal(reconstructed.fen(),puzzle.fen);
 for(const san of puzzle.lesson.lineSan.split(' '))reconstructed.move(san);
 if(start.turn()==='b')black++;
 const session=new PuzzleSession(puzzle);let i=0;
 while(!session.done){
  const goal=puzzleObjective(puzzle,session.ply),expected=puzzle.moves[session.ply],step=puzzle.lesson.steps[i++];
  assert.equal(goal.type,'opening');assert.equal(goal.title,step.title);assert.ok(goal.description&&goal.hint&&step.explanation);titles.add(goal.title);
  assert.ok(!/\b[a-h][1-8]\b|O-O/.test(goal.title+' '+goal.description),'Goals must not disclose squares or castling notation');
  const accepted=new Set(session.continuations.map(line=>line[session.ply]));
  const alternative=session.chess.moves({verbose:true}).find(m=>!accepted.has(m.from+m.to+(m.promotion||'')));
  const before=session.chess.fen();assert.equal(session.attempt(alternative.from+alternative.to+(alternative.promotion||'')).status,'different-plan');assert.equal(session.chess.fen(),before);assert.equal(session.ply,(i-1)*2);
  const result=session.attempt(expected);assert.ok(['correct','solved'].includes(result.status));if(result.move.isKingsideCastle())castles++;
  // A reload between your move and the reply must keep the lesson's position and step.
  const restored=new PuzzleSession(puzzle,session.played);assert.equal(restored.chess.fen(),session.chess.fen());assert.equal(restored.expected,session.expected);
  if(!session.done)session.reply();
 }
 assert.equal(session.chess.fen(),reconstructed.fen());assert.equal(session.chess.isGameOver(),false);
 assert.ok(Number(session.chess.fen().split(' ')[5])<=8);assert.ok(puzzle.lesson.summary);
 // Follow every supported branch, including its own automatic replies and reloads.
 for(const [index,line] of puzzle.variations.entries()){
  const branch=new PuzzleSession(puzzle),position=new Chess(puzzle.fen);
  assert.equal(line.length,puzzle.moves.length);
  for(const san of puzzle.lesson.variationSans[index].split(' '))position.move(san);
  while(!branch.done){
   assert.ok(['correct','solved'].includes(branch.attempt(line[branch.ply]).status));
   const resumed=new PuzzleSession(puzzle,branch.played);
   assert.equal(resumed.expected,branch.expected);
   if(!branch.done){assert.equal(branch.expected,line[branch.ply]);branch.reply();}
  }
  assert.equal(branch.chess.fen(),position.fen());assert.equal(branch.chess.isGameOver(),false);branches++;
 }
 checked++;
}
assert.equal(checked,30);assert.ok(titles.size>=20);assert.ok(black>=10);assert.ok(castles>=5);assert.ok(branches>=50);
console.log(`Verified ${checked} opening studies, ${branches} playable lines, ${titles.size} strategic goals, ${black} Black-side exercises, ${castles} player castles; all start by move 5 and end by move 8.`);
