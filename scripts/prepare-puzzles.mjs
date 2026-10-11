import fs from 'node:fs';
import {Chess} from '../dist/vendor/chess.js';
import {moveObject} from '../dist/session.js';
const rows=fs.readFileSync(process.argv[2]||'/private/tmp/grand-gambit-puzzles.csv','utf8').trim().split('\n').slice(1,-1);
const groups={gentle:[],classic:[],grand:[]};
for(const row of rows){
 const [id,fen,line,ratingStr,dev,pop,plays,themes]=row.split(',');
 const rating=+ratingStr,level=rating<1100?'gentle':rating<1700?'classic':'grand';
 if(groups[level].length>=800||rating<450||rating>2400||+pop<90||+plays<500)continue;
 const sequence=line.split(' ');if(sequence.length<2||sequence.length>8)continue;
 try{
  const chess=new Chess(fen),setup=sequence.shift();chess.move(moveObject(setup));
  const start=chess.fen();if(chess.isGameOver())continue;
  for(const move of sequence)chess.move(moveObject(move));
  groups[level].push({id,fen:start,moves:sequence,rating,themes:themes.split(' '),setup});
 }catch{}
}
// Begin each collection with an inviting, full-board position, then shuffle without repeats in the app.
for(const [level,group]of Object.entries(groups)){
 const first=group.findIndex(p=>p.fen.split(' ')[1]==='w'&&p.themes.includes('mateIn2')&&p.fen.split(' ')[0].replace(/[^a-z]/gi,'').length>=19&&p.moves.length===3);
 if(first>0)group.unshift(group.splice(first,1)[0]);
 console.log(level,group.length,'featured',group[0].id,group[0].fen,group[0].moves);
}
fs.writeFileSync('dist/puzzles.json',JSON.stringify(groups));
