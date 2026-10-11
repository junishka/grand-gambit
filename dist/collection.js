export const phases=['opening','middlegame','endgame'];
export const phaseLabels={random:'Random · all phases',opening:'Opening',middlegame:'Middlegame',endgame:'Endgame'};
export const puzzlePhase=puzzle=>phases.find(phase=>puzzle.themes.includes(phase));
export const puzzlePool=(collection,phase='random')=>phase==='random'?collection:collection.filter(puzzle=>puzzlePhase(puzzle)===phase);
export const assembleCollections=(tactics,openings)=>Object.fromEntries(Object.entries(tactics).map(([level,collection])=>[
 level,[...openings[level],...collection.filter(puzzle=>puzzlePhase(puzzle)!=='opening')]
]));

// A focused collection can start a new tour without erasing other phases' history.
export function drawPuzzle(collection,{phase='random',seen=[],previous=null,random=Math.random}={}){
 const pool=puzzlePool(collection,phase);
 if(!pool.length)throw new Error('No puzzles are available for this game phase.');
 let history=new Set(seen),available=pool.filter(puzzle=>!history.has(puzzle.id));
 const restarted=available.length===0;
 if(restarted){for(const puzzle of pool)history.delete(puzzle.id);available=pool;}
 const alternatives=available.filter(puzzle=>puzzle.id!==previous);
 if(alternatives.length)available=alternatives;
 const puzzle=available[Math.floor(random()*available.length)];
 history.add(puzzle.id);
 return {puzzle,seen:[...history],restarted};
}
