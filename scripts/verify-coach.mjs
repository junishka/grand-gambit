import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {Chess} from '../dist/vendor/chess.js';
import {moveObject,PuzzleSession} from '../dist/session.js';
import {explainMove,explainLine,explainAttempt} from '../dist/tactical-coach.js';
import {TacticalEngine,parseEngineInfo} from '../dist/tactical-engine.js';

const library=JSON.parse(fs.readFileSync(new URL('../dist/puzzles.json',import.meta.url)));
let steps=0;
for(const puzzle of Object.values(library).flat()){
 const explanation=explainLine(puzzle.fen,puzzle.moves);
 assert.equal(explanation.steps.length,puzzle.moves.length);
 assert.ok(explanation.summary.split(/\s+/).length<=30,explanation.summary);
 assert.ok(explanation.explanation.length>=explanation.summary.length);
 for(const step of explanation.steps){
  const chess=new Chess(step.before);chess.move(moveObject(step.uci));
  assert.equal(step.fen,chess.fen());assert.ok(step.text.length>35);
  assert.ok(step.summary.split(/\s+/).length<=30,step.summary);
  if(step.motif==='Checkmate')assert.ok(chess.isCheckmate());
  if(step.motif==='Stalemate')assert.ok(chess.isStalemate());steps++;
 }
}
const fools='rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2';
const mate=explainAttempt(fools,'g2g4');assert.ok(mate.penalize);assert.match(mate.summary,/Qh4#/);
assert.equal(explainLine(fools,mate.line).steps.at(-1).motif,'Checkmate');
const stale=explainAttempt('7k/5K2/6Q1/8/8/8/8/8 w - - 0 1','g6f5');assert.ok(stale.penalize);assert.match(stale.summary,/stalemate/i);
assert.equal(explainMove('4k3/7q/8/3N4/8/8/8/K7 w - - 0 1','d5f6').motif,'Double attack');
assert.equal(explainMove('4k3/4n3/8/8/8/8/8/K3R3 w - - 0 1','e1e2').motif,'Pin');
const quiet=new Chess().fen();
assert.equal(explainAttempt(quiet,'e2e4').penalize,false);
assert.match(explainAttempt(quiet,'e2e4').summary,/unavailable.*not been refuted.*streak is unchanged/);
assert.equal(explainAttempt(quiet,'e2e4',{reference:{score:{kind:'cp',value:45}},attempted:{score:{kind:'cp',value:39},pv:['e2e4','e7e5']}}).penalize,false);
assert.equal(parseEngineInfo('info depth 15 score cp 20 lowerbound pv e2e4'),null);
assert.deepEqual(parseEngineInfo('info depth 15 score mate -2 pv e2e4 e7e5').score,{kind:'mate',value:-2});

// Scores select the feedback path; every claimed event must also be visible in
// the supplied legal line. A score drop alone must never invent a refutation.
const response=(fen,pv)=>{
 const chess=new Chess(fen);for(const uci of pv)chess.move(moveObject(uci));
 const result=explainAttempt(fen,pv[0],{reference:{score:{kind:'cp',value:500}},attempted:{score:{kind:'cp',value:100},pv}});
 assert.deepEqual(result.line,pv);assert.ok(result.penalize);
 assert.ok(result.summary.split(/\s+/).length<=30,result.summary);
 assert.ok(!/reduces your advantage|gives up part of/.test(result.summary));
 return result;
};
assert.match(response('2r1k3/8/8/8/8/8/3Q4/4K3 w - - 0 1',['d2d3','c8c1','e1f2']).summary,/Rc1\+ checks your king.*answer the check/);
assert.match(response('2r1k3/8/8/8/8/8/3Q4/B3K3 w - - 0 1',['d2d3','c8c1','e1f2','c1a1']).summary,/Rc1\+ checks your king.*Rxa1 captures your bishop on a1/);
assert.match(response('4k3/8/7q/8/8/8/P7/K6R w - - 0 1',['a2a3','h6g6']).summary,/Qg6.*queen out of attack from your rook on h1/);
assert.match(response('4k3/8/8/8/3n4/8/P6Q/K4R2 w - - 0 1',['a2a3','d4f3']).summary,/Nf3 attacks your queen on h2/);
assert.match(response('4k3/2q5/8/8/8/8/P7/K1R5 w - - 0 1',['a2a3','e8d7']).summary,/Kd7 adds a defender to the queen on c7/);
assert.match(response('4r2k/8/8/8/8/8/P3N3/4K3 w - - 0 1',['a2a3','e8e7']).summary,/Re7 pins the knight on e2 to the king on e1/);
assert.match(response('4k3/8/8/8/8/8/P6p/K7 w - - 0 1',['a2a3','h2h1q']).summary,/h1=Q\+.*promotes.*queen/);
assert.match(response(quiet,['e2e4','e7e5']).summary,/No clear tactical consequence is established/);
const incomplete=explainAttempt(quiet,'e2e4',{reference:{score:{kind:'cp',value:500}},attempted:{score:{kind:'cp',value:100},pv:['e2e4','a8a1']}});
assert.deepEqual(incomplete.line,['e2e4']);assert.match(incomplete.summary,/no playable reply/);

// Exercise the bundled, real engine through the same UCI adapter as the browser.
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'gambit-engine-'));
const enginePath=path.join(directory,'stockfish-19-lite-single.cjs');
fs.copyFileSync(new URL('../dist/vendor/stockfish/stockfish-19-lite-single.js',import.meta.url),enginePath);
fs.copyFileSync(new URL('../dist/vendor/stockfish/stockfish-19-lite-single.wasm',import.meta.url),path.join(directory,'stockfish-19-lite-single.wasm'));
function worker(){
 const child=spawn(process.execPath,[enginePath],{stdio:['pipe','pipe','pipe']});
 const adapter={postMessage:line=>child.stdin.write(line+'\n'),terminate:()=>child.kill()};
 createInterface({input:child.stdout}).on('line',data=>adapter.onmessage?.({data}));
 child.on('error',error=>adapter.onerror?.(error));
 child.stderr.on('data',data=>{if(String(data).includes('Error'))adapter.onerror?.(new Error(String(data)));});
 return adapter;
}
const engine=new TacticalEngine(worker);
try{
 const fen='4k3/8/8/8/8/2n5/3Q4/4K3 w - - 0 1';
 const result=await engine.compare(fen,'d2c3','d2d1');
 assert.equal(result.reference.pv[0],'d2c3');assert.equal(result.attempted.pv[0],'d2d1');
 const explanation=explainAttempt(fen,'d2d1',result);
 assert.ok(explanation.penalize,JSON.stringify(result));assert.ok(explanation.line.length>1);
 assert.match(explanation.summary,/queen/);
 assert.ok(explanation.summary.split(/\s+/).length<=30);
 assert.ok(explanation.explanation.length>explanation.summary.length);
 const session=new PuzzleSession({fen,moves:['d2c3']});
 session.attempt('d2d1');const before=session.chess.fen();explainLine(fen,explanation.line);assert.equal(session.chess.fen(),before);
 console.log('Real engine refutation:',explanation.summary);
 const pending=engine.search(quiet,'e2e4',{milliseconds:4000});engine.cancel();
 await assert.rejects(pending);
 // Re-initialization after cancellation must still return legal output.
 const restarted=await engine.search(quiet,'g1f3',{milliseconds:100,depth:8});assert.equal(restarted.pv[0],'g1f3');
}finally{engine.cancel();fs.rmSync(directory,{recursive:true,force:true});}
console.log(`Verified ${steps} legal annotated plies, forks, pins, stalemate, mate refutations, playable alternatives, offline fallback, real engine comparisons, cancellation, and restoration.`);
