import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Chess,validateFen} from '../dist/vendor/chess.js';
import {PuzzleSession,moveObject} from '../dist/session.js';
const library=JSON.parse(fs.readFileSync(new URL('../dist/puzzles.json',import.meta.url)));
const ids=new Set();let plies=0,black=0,promotions=0,castles=0,enPassants=0;
for(const [level,puzzles]of Object.entries(library)){
 assert.equal(puzzles.length,800);
 for(const p of puzzles){
  assert.ok(!ids.has(p.id),`Duplicate ${p.id}`);ids.add(p.id);assert.ok(validateFen(p.fen).ok,p.id);assert.ok(p.moves.length%2===1,p.id);
  const s=new PuzzleSession(p);if(s.player==='b')black++;
  for(let i=0;i<p.moves.length;i++){
   const before=s.chess.fen();
   if(i%2===0){assert.ok(s.isPlayerTurn);const wrong=s.chess.moves({verbose:true}).find(m=>m.from+m.to+(m.promotion||'')!==p.moves[i]&&!m.san.endsWith('#'));
    if(wrong){assert.equal(s.attempt(wrong.from+wrong.to+(wrong.promotion||'')).status,'incorrect',p.id);assert.equal(s.chess.fen(),before);}
    assert.equal(s.attempt(p.moves[i]).status,i===p.moves.length-1?'solved':'correct',p.id);
   }else{assert.ok(!s.isPlayerTurn);assert.ok(s.reply());}
   const played=s.chess.history({verbose:true}).at(-1);if(played.promotion)promotions++;if(played.isKingsideCastle()||played.isQueensideCastle())castles++;if(played.isEnPassant())enPassants++;plies++;
  }
  assert.ok(s.done);assert.equal(s.attempt('a1a2').status,'busy');
  const restored=new PuzzleSession(p,s.played);assert.equal(restored.chess.fen(),s.chess.fen());assert.ok(restored.done);
  if(p.themes.some(t=>/^mateIn[1-5]$/.test(t)))assert.ok(s.chess.isCheckmate(),`Mate label mismatch ${p.id}`);
 }
}
// Illegal moves never change the position; an alternate immediate mate is accepted.
const test=new PuzzleSession({fen:'7k/5K2/6Q1/8/8/8/8/8 w - - 0 1',moves:['g6g7']});
const original=test.chess.fen();assert.equal(test.attempt('a1a8').status,'illegal');assert.equal(test.chess.fen(),original);
const alternate=test.chess.moves({verbose:true}).find(m=>m.san.endsWith('#')&&m.from+m.to!=='g6g7');assert.ok(alternate);assert.equal(test.attempt(alternate.from+alternate.to).status,'solved');
console.log(`Verified ${ids.size} puzzles, ${plies} legal solution plies, ${black} Black-to-play positions, ${promotions} promotions, ${castles} castles, ${enPassants} en-passant captures. Incorrect moves, restoration, and alternate immediate mates passed.`);
