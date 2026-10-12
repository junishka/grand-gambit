import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Chess} from '../dist/vendor/chess.js';
import {PuzzleSession} from '../dist/session.js';
import {explainOpeningAttempt} from '../dist/opening-coach.js';

const studies=Object.values(JSON.parse(await readFile(new URL('../dist/openings.json',import.meta.url)))).flat();
const explain=(id,uci,played=[])=>{
 const puzzle=studies.find(p=>p.id==='opening-study-'+id),session=new PuzzleSession(puzzle,played);
 return explainOpeningAttempt(session.chess.fen(),uci,puzzle.lesson.steps[session.ply/2]).explanation;
};

assert.match(explain('first-knight','a2a3'),/a3.*knight on b1.*bishop on c1.*bishop on f1.*knight on g1.*no new knight or bishop/s);
assert.match(explain('first-knight','g1h3'),/Nh3.*h3.*none of the four central squares/s);
assert.match(explain('first-knight','f1c4'),/Bc4.*controlling d5.*has not been refuted.*streak is unchanged/s);
assert.match(explain('defend-develop','a7a6'),/pawn on e5 has no defender; White can capture it with Nxe5/);
assert.match(explain('queens-gambit','g1f3'),/Nf3.*influences d4 and e5.*no pressure.*pawn on d5/s);
assert.match(explain('white-castle','e1f1'),/all remaining castling rights/);
assert.match(explain('white-castle','h1g1'),/that side’s castling rights/);
assert.match(explain('white-castle','b1c3'),/Nc3.*king is still on e1/s);
assert.match(explain('italian-safety','b1c3'),/bishop on f1 still blocks/);
assert.match(explain('london-bishop','e2e3'),/opens a diagonal.*bishop on f1.*pawn on e3 cuts short.*bishop on c1/s);
assert.match(explain('fianchetto','a7a6'),/bishop on f8 is still waiting/);
assert.match(explain('ask-bishop','g7g6'),/no attack on the bishop on b5/);
assert.match(explain('scotch','d1d4',['d2d4','e5d4']),/Qxd4.*recovers material.*queen in the centre/s);
assert.match(explain('scotch','b1c3',['d2d4','e5d4']),/pawn on d4 remains.*recovers no material/s);
assert.match(explain('french-chain','g1h3',['e4e5','c7c5']),/no defender to your pawn on d4, which is under attack/);
assert.match(explain('ruy-safety','b1c3'),/axb5.*taking your bishop on b5/);
// A direct refutation is stated only when the opponent can actually play it.
assert.match(explainOpeningAttempt('rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2','g2g4').explanation,/Qh4#.*checkmate/);

// The same developing move must describe the actual position, not just echo
// that it supports an opening goal. Neither observation is an engine verdict.
const advice=(id,uci,played=[])=>{
 const puzzle=studies.find(p=>p.id==='opening-study-'+id),session=new PuzzleSession(puzzle,played);
 return explainOpeningAttempt(session.chess.fen(),uci,puzzle.lesson.steps[session.ply/2]);
};
const bishopControl=advice('qg-knights','c1f4');
const bishopDefender=advice('caro-space','c1f4',['e4e5','c8f5']);
assert.match(bishopControl.summary,/Bf4 develops your bishop to f4, controlling e5/);
assert.match(bishopDefender.summary,/Bf4 develops your bishop and adds a defender to your pawn on e5/);
assert.notEqual(bishopControl.title,bishopDefender.title);
for(const a of [bishopControl,bishopDefender]){
 assert.match(a.summary,/alternative isn’t analysed/);
 assert.match(a.explanation,/not a full evaluation/);
 assert.equal(a.line.length,1,'An unanalysed plan must not invent a reply');
}
assert.match(advice('first-knight','f1d3').summary,/Bd3 develops your bishop, but blocks your pawn on d2 from advancing/);
assert.match(advice('defend-develop','f7f6').summary,/f6 adds a defender to your pawn on e5/);
assert.match(advice('fianchetto','e7e6').summary,/e6 opens a diagonal for your bishop on f8/);

// Exercise every rejected legal move, on every step of every supported branch.
// The coach must inspect the restored position and never echo a goal or disclose
// a source continuation. Curated alternatives and score semantics stay intact.
let positions=0,attempts=0;
for(const puzzle of studies)for(const line of puzzle.variations){
 const session=new PuzzleSession(puzzle);
 while(!session.done){
  const step=puzzle.lesson.steps[session.ply/2],fen=session.chess.fen(),played=[...session.played];
  assert.ok(step.focus);
  const accepted=new Set(session.continuations.map(line=>line[session.ply]));
  for(const move of session.chess.moves({verbose:true})){
   const uci=move.from+move.to+(move.promotion||'');
   if(accepted.has(uci))continue;
   assert.equal(session.attempt(uci).status,'different-plan');
   const advice=explainOpeningAttempt(session.chess.fen(),uci,step),text=advice.explanation;
   assert.ok(advice.summary.split(/\s+/).length<=30,advice.summary);
   assert.ok(advice.summary.startsWith(move.san+' '),advice.summary);
   assert.ok(!advice.summary.includes('supports the opening idea'),advice.summary);
   assert.notEqual(advice.title,'A different opening plan.');
   const review=new Chess(fen);
   assert.equal(advice.line[0],uci);
   for(const reviewed of advice.line)review.move({from:reviewed.slice(0,2),to:reviewed.slice(2,4),...(reviewed[4]?{promotion:reviewed[4]}:{})});
   assert.ok(text.startsWith(move.san+' '),text);
   assert.ok(!text.includes(step.description)&&!text.includes(step.explanation),text);
   assert.ok(!/undefined|null|NaN|A legal move, but a different plan/.test(text),text);
   assert.ok(text.length<720,text);
   assert.equal(session.chess.fen(),fen);assert.deepEqual(session.played,played);
   attempts++;
  }
  assert.ok(['correct','solved'].includes(session.attempt(line[session.ply]).status));
  if(!session.done)session.reply();positions++;
 }
}
console.log(`Verified opening feedback for ${attempts} legal alternatives across ${positions} branch positions, concrete consequences, unrefuted plans, both colours, and unchanged sessions.`);
