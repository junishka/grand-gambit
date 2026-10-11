import {Chess} from './vendor/chess.js';
import {moveObject} from './session.js';
const cache=new Map();
const words=['zero','one','two','three','four','five'];
const count=(chess,color,type)=>chess.board().flat().filter(p=>p&&p.color===color&&(!type||p.type===type)).length;
const value=chess=>{let score=0;for(const p of chess.board().flat())if(p)score+=({p:1,n:3,b:3,r:5,q:9,k:0}[p.type])*(p.color==='w'?1:-1);return score;};
export function puzzleObjective(puzzle,ply=0){
 if(puzzle.lesson){
  const index=Math.min(Math.floor(ply/2),puzzle.lesson.steps.length-1),step=puzzle.lesson.steps[index];
  return {...step,type:'opening',turns:puzzle.lesson.steps.length,step:index+1};
 }
 if(cache.has(puzzle.id))return cache.get(puzzle.id);
 const start=new Chess(puzzle.fen),end=new Chess(puzzle.fen),side=start.turn(),opponent=side==='w'?'b':'w';let promoted=false;
 for(let i=0;i<puzzle.moves.length;i++){const move=end.move(moveObject(puzzle.moves[i]));if(i%2===0&&move.promotion)promoted=true;}
 const gain=(value(end)-value(start))*(side==='w'?1:-1),turns=Math.ceil(puzzle.moves.length/2),themes=new Set(puzzle.themes);
 let goal;
 if(end.isCheckmate())goal={title:`Mate in ${turns}.`,description:`Force checkmate in ${words[turns]||turns} ${turns===1?'move':'moves'}. Find the continuation that leaves the opposing king no escape.`,type:'mate',turns};
 else if(promoted)goal={title:'Promote a pawn.',description:'Guide your pawn to the final rank. Find the precise continuation that makes promotion possible.',type:'promotion',turns};
 else if(count(start,opponent,'q')>count(end,opponent,'q')&&count(start,side,'q')===count(end,side,'q')&&gain>=5)goal={title:'Win the queen.',description:'Find the forcing sequence that wins your opponent’s queen.',type:'queen',turns};
 else if(count(start,opponent,'r')>count(end,opponent,'r')&&count(start,side,'r')===count(end,side,'r')&&gain>=4)goal={title:'Win a rook.',description:'Exploit the position to win a rook. Follow the strongest continuation.',type:'rook',turns};
 else if(gain>=2)goal={title:'Win material.',description:'Find the tactical sequence that wins material for your side.',type:'material',turns};
 else if(themes.has('defensiveMove'))goal={title:'Find the defence.',description:'Meet your opponent’s threat with the strongest defensive continuation.',type:'defence',turns};
 else if(themes.has('crushing'))goal={title:'Win the position.',description:'Turn this opportunity into a decisive advantage. Calculate the best continuation.',type:'winning',turns};
 else goal={title:'Gain the advantage.',description:'Find the continuation that improves your position and puts your side ahead.',type:'advantage',turns};
 cache.set(puzzle.id,goal);return goal;
}
