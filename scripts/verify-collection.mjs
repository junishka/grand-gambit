import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {phases,puzzlePhase,puzzlePool,drawPuzzle,assembleCollections} from '../dist/collection.js';
const tactics=JSON.parse(await readFile(new URL('../dist/puzzles.json',import.meta.url)));
const openings=JSON.parse(await readFile(new URL('../dist/openings.json',import.meta.url)));
const library=assembleCollections(tactics,openings);
const counts={};
for(const [level,collection] of Object.entries(library)){
 counts[level]={};
 for(const puzzle of collection)assert.equal(phases.filter(p=>puzzle.themes.includes(p)).length,1,`${puzzle.id}: one source phase`);
 for(const phase of ['random',...phases]){
  const pool=puzzlePool(collection,phase);counts[level][phase]=pool.length;
  assert.ok(pool.length>1,`${level}/${phase}: populated collection`);
  if(phase==='random')assert.equal(pool.length,collection.length);
  else assert.ok(pool.every(p=>p.themes.includes(phase)));
  if(phase==='opening')assert.ok(pool.every(p=>p.lesson&&Number(p.fen.split(' ')[5])<=5));
  let seen=[],previous=null;const visited=new Set();
  for(let i=0;i<pool.length;i++){
   const draw=drawPuzzle(collection,{phase,seen,previous,random:()=>.47});
   assert.equal(draw.restarted,false);assert.ok(!visited.has(draw.puzzle.id));
   visited.add(draw.puzzle.id);seen=draw.seen;previous=draw.puzzle.id;
  }
  const again=drawPuzzle(collection,{phase,seen,previous,random:()=>0});
  assert.equal(again.restarted,true);assert.notEqual(again.puzzle.id,previous);
 }
 // Cycling Opening must preserve the other phases' visited history.
 const opening=puzzlePool(collection,'opening'),other=collection.find(p=>puzzlePhase(p)==='endgame');
 const history=[...opening.map(p=>p.id),other.id];
 const cycle=drawPuzzle(collection,{phase:'opening',seen:history,previous:opening.at(-1).id,random:()=>0});
 assert.ok(cycle.seen.includes(other.id));assert.equal(cycle.seen.length,2);assert.equal(history.length,opening.length+1);
 const mixed=drawPuzzle(collection,{seen:cycle.seen,random:()=>0});
 assert.ok(!cycle.seen.includes(mixed.puzzle.id));
 // Every phase is reachable in Random, including on the initial draw.
 for(const phase of phases){const index=collection.findIndex(p=>puzzlePhase(p)===phase);assert.equal(puzzlePhase(drawPuzzle(collection,{random:()=>(index+.5)/collection.length}).puzzle),phase);}
}
// Even a future one-puzzle collection can safely restart.
const single=[library.gentle[0]];
assert.equal(drawPuzzle(single,{seen:[single[0].id],previous:single[0].id}).puzzle.id,single[0].id);
console.log('Verified phase filtering, random coverage, complete tours, and shared history:',counts);
