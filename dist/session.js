import { Chess } from './vendor/chess.js';
export const moveObject = uci => ({from:uci.slice(0,2),to:uci.slice(2,4),...(uci[4]?{promotion:uci[4]}:{})});
export class PuzzleSession {
 constructor(puzzle,played=[]) {
  this.puzzle=puzzle;this.chess=new Chess(puzzle.fen);this.player=this.chess.turn();this.played=[];this.sans=[];this.ply=0;this.done=false;
  for(const uci of played) { const r=this.chess.move(moveObject(uci));this.played.push(uci);this.sans.push(r.san);this.ply++; }
  this.done=this.ply>=puzzle.moves.length||this.chess.isCheckmate();
 }
 get continuations(){return (this.puzzle.variations||[this.puzzle.moves]).filter(line=>this.played.every((move,i)=>line[i]===move));}
 get expected(){return (this.continuations[0]||this.puzzle.moves)[this.ply];}
 get isPlayerTurn(){return !this.done&&this.chess.turn()===this.player;}
 attempt(uci) {
  if(!this.isPlayerTurn)return {status:'busy'};
  let result;try{result=this.chess.move(moveObject(uci));}catch{return {status:'illegal'};}
  const followsPlan=this.continuations.some(line=>line[this.ply]===uci);
  if(!followsPlan&&(this.puzzle.lesson||!this.chess.isCheckmate())){this.chess.undo();return {status:this.puzzle.lesson?'different-plan':'incorrect',move:result};}
  this.record(uci,result);
  return {status:this.done?'solved':'correct',move:result};
 }
 reply(){
  if(this.done||this.isPlayerTurn)return null;
  const uci=this.expected,result=this.chess.move(moveObject(uci));this.record(uci,result);return result;
 }
 revealStep(){
  if(this.done)return null;
  const uci=this.expected,result=this.chess.move(moveObject(uci));this.record(uci,result);return result;
 }
 record(uci,result){this.played.push(uci);this.sans.push(result.san);this.ply++;this.done=this.ply>=this.puzzle.moves.length||this.chess.isCheckmate();}
}
