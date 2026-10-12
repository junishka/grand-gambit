import {Chess} from './vendor/chess.js';
import {moveObject} from './session.js';

const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const values={p:1,n:3,b:3,r:5,q:9,k:0};
const side=color=>color==='w'?'White':'Black';
const other=color=>color==='w'?'b':'w';
const pieces=chess=>chess.board().flat().filter(Boolean);
const material=(chess,color)=>pieces(chess).reduce((sum,p)=>sum+values[p.type]*(p.color===color?1:-1),0);
const join=items=>items.length<2?items[0]||'':items.slice(0,-1).join(', ')+' and '+items.at(-1);
const target=p=>`the ${names[p.type]} on ${p.square}`;

function pin(chess,move){
 if(!'brq'.includes(move.piece))return null;
 const directions=move.piece==='b'?[[1,1],[1,-1],[-1,1],[-1,-1]]:move.piece==='r'?[[1,0],[-1,0],[0,1],[0,-1]]:[[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]];
 for(const [dx,dy] of directions){
  let first=null;
  for(let x=move.to.charCodeAt(0)-97+dx,y=Number(move.to[1])-1+dy;x>=0&&x<8&&y>=0&&y<8;x+=dx,y+=dy){
   const square=String.fromCharCode(97+x)+(y+1),p=chess.get(square);
   if(!p)continue;if(p.color===move.color)break;
   if(!first){first={...p,square};continue;}
   if(p.type==='k')return `This pins ${target(first)} to the king on ${square}: it cannot leave that line without exposing its king.`;
   break;
  }
 }
 return null;
}

export function explainMove(fen,uci,{player,role='solution'}={}){
 const chess=new Chess(fen),beforeCheck=chess.inCheck(),legalCount=chess.moves().length;
 const move=chess.move(moveObject(uci)),who=side(move.color),piece=names[move.piece];
 let text=move.isKingsideCastle()||move.isQueensideCastle()?`${who} castles, moving the king out of the centre and bringing the rook into play.`:
  move.captured?`${who} plays ${move.san}, capturing the ${names[move.captured]} ${move.isEnPassant()?'en passant':'on '+move.to}.`:
  `${who} plays ${move.san}, moving the ${piece} from ${move.from} to ${move.to}.`;
 if(move.promotion)text+=` The pawn becomes a ${names[move.promotion]}.`;
 if(chess.isCheckmate())return {move,fen:chess.fen(),summary:`${move.san} is checkmate: the king has no legal escape from check.`,text:text+' This is checkmate: the king is in check and there is no legal escape, block, or capture of the checking piece.',motif:'Checkmate'};
 if(chess.isStalemate())return {move,fen:chess.fen(),summary:`${move.san} is stalemate: no legal move, but no check. The game is drawn.`,text:text+' This is stalemate: the king is not in check, but its side has no legal move. The game is drawn.',motif:'Stalemate'};
 let summary=text;
 let motif=move.promotion?'Promotion':move.captured?'Capture':'Improving the position';
 const enemy=pieces(chess).filter(p=>p.color!==move.color),king=enemy.find(p=>p.type==='k');
 if(chess.inCheck()){
  const attackers=chess.attackers(king.square,move.color);
  motif=attackers.length>1?'Double check':'Check';
  text+=attackers.length>1?' Two pieces give check at once; the king must move.':' The check requires an immediate answer before the opponent can carry on with another plan.';
  summary=attackers.length>1?`${move.san} gives double check; only a king move can answer it.`:`${move.san} gives check, so the opponent must answer the threat to the king.`;
  const replies=chess.moves();if(replies.length===1)text+=` ${replies[0]} is the only legal reply.`;
 }
 const targets=enemy.filter(p=>p.type!=='p'&&chess.attackers(p.square,move.color).includes(move.to));
 if(targets.length>=2){motif='Double attack';text+=` From ${move.to}, the ${names[move.promotion||move.piece]} attacks ${join(targets.map(target))} at once.`;summary=`${move.san} attacks ${join(targets.slice(0,2).map(target))} at once.`;}
 const pinned=pin(chess,move);if(pinned){motif='Pin';text+=' '+pinned;summary=pinned.replace('This pins',move.san+' pins').split(':')[0]+'.';}
 if(beforeCheck&&!chess.inCheck()&&!move.captured){text+=legalCount===1?' This was the only legal way to answer the check.':' This answers the check, so the king is no longer attacked.';}
 if(role==='solution'&&player&&move.color!==player&&!beforeCheck)text+=' This is the opponent’s reply in the puzzle; the next move shows how to continue against it.';
 return {move,fen:chess.fen(),text,summary,motif};
}

export function explainLine(fen,line,{player=new Chess(fen).turn(),role='solution'}={}){
 let position=fen;const steps=[];
 for(const uci of line){const step=explainMove(position,uci,{player,role});steps.push({...step,uci,before:position});position=step.fen;}
 for(let i=0;i<steps.length;i++){
  const step=steps[i],next=steps[i+2];
  if(step.motif==='Improving the position'&&next&&next.move.color===step.move.color&&next.move.from===step.move.to){
   if(next.move.captured)step.text+=` In this continuation, that ${names[step.move.piece]} goes on to capture ${target({type:next.move.captured,square:next.move.to})} after ${steps[i+1].move.san}.`;
   else if(next.move.san.includes('+')||next.move.san.includes('#'))step.text+=` This places the ${names[step.move.piece]} for ${next.move.san} after the reply ${steps[i+1].move.san}.`;
  }
 }
 const start=new Chess(fen),end=new Chess(position),gain=material(end,player)-material(start,player);
 const mating=end.isCheckmate(),draw=end.isStalemate();
 let outcome=mating?`${side(other(end.turn()))} delivers checkmate.`:draw?'The line ends in stalemate.':
  gain>0?`${side(player)} finishes this line ${gain} ${gain===1?'point':'points'} ahead in the material exchanged.`:
  gain<0?`${side(player)} gives up ${-gain} ${gain===-1?'point':'points'} of material in this line.`:'The material balance is unchanged in this line.';
 if(!mating&&!draw&&steps.some(s=>s.move.promotion))outcome+=' A pawn also reaches promotion.';
 const first=steps.find(s=>s.move.color===player),tactic=steps.find(s=>['Double attack','Pin','Double check'].includes(s.motif));
 let idea=tactic?`${tactic.motif}: ${tactic.text}`:first?.move.san.includes('+')?'Start with a check to make the opponent respond, then follow the forcing continuation.':
  steps.some(s=>s.move.color===player&&s.move.captured)?'Follow the captures and recaptures: the order of moves determines which pieces are left at the end.':
  'Follow each change in the position, including checks, threats, and the opponent’s replies.';
 const keyMove=steps.find(s=>s.move.color===player&&['Double attack','Pin','Double check','Promotion'].includes(s.motif))||first;
 return {fen,line,steps,gain,outcome,summary:keyMove?.summary||outcome,explanation:outcome+' '+idea};
}

function validLine(fen,line){
 const chess=new Chess(fen),valid=[];
 for(const uci of line||[]){try{chess.move(moveObject(uci));valid.push(uci);}catch{break;}}
 return valid;
}

export function explainAttempt(fen,uci,{reference,attempted,goal}={}){
 const chess=new Chess(fen),player=chess.turn(),move=chess.move(moveObject(uci));
 // Terminal positions are exact, even when the engine cannot run.
 if(chess.isStalemate())return {title:'This lets the game end in a draw.',summary:`${move.san} causes stalemate: the opponent has no legal move, but is not in check.`,explanation:`${move.san} leaves ${side(chess.turn())} with no legal move, but the king is not in check. That is stalemate, so it cannot achieve ${goal?.title?.toLowerCase().replace(/\.$/,'')||'the winning goal'}.`,line:[uci],penalize:true};
 const mateReply=chess.moves({verbose:true}).find(m=>m.san.endsWith('#'));
 if(mateReply)return {title:'This allows checkmate.',summary:`After ${move.san}, ${side(chess.turn())} can deliver checkmate with ${mateReply.san}.`,explanation:`After ${move.san}, ${side(chess.turn())} can play ${mateReply.san}. Your king is then in check with no legal escape. Check the opponent’s forcing replies before starting your own plan.`,line:[uci,mateReply.from+mateReply.to+(mateReply.promotion||'')],penalize:true};
 const line=validLine(fen,attempted?.pv?.[0]===uci?attempted.pv.slice(0,10):[uci]);
 const details=explainLine(fen,line,{player,role:'response'}),reply=details.steps[1];
 const a=attempted?.score,r=reference?.score;
 const losingMate=a?.kind==='mate'&&a.value<0;
 const slowerMate=r?.kind==='mate'&&r.value>0&&a?.kind==='mate'&&a.value>r.value;
 const lostMate=r?.kind==='mate'&&r.value>0&&a?.kind==='cp'&&a.value<200;
 const drop=r?.kind==='cp'&&a?.kind==='cp'&&r.value-a.value>=150;
 const penalize=!!(losingMate||slowerMate||lostMate||drop);
 let title=losingMate?'This gives the opponent a mating attack.':slowerMate?'There is a quicker mate.':penalize&&reply?.move.captured&&details.gain<0?`The opponent can take your ${names[reply.move.captured]}.`:penalize?'The opponent has a stronger reply.':'A different continuation.';
 let summary=!attempted?'The chess analysis is unavailable, so this move has not been refuted. The exercise follows a selected line; your streak is unchanged.':
  !penalize?`Quick analysis does not establish a clear tactical refutation of ${move.san}. It may be playable; this exercise follows a selected continuation. Your streak is unchanged.`:
  losingMate?`After ${move.san}, the engine finds a forced mating line for ${side(other(player))}.`:
  slowerMate?`${move.san} still leads to mate in the checked line, but the puzzle’s continuation forces it sooner. Look for a more forcing move.`:
  `After ${move.san}, the opponent can answer with ${reply?.move.san||'a stronger defence'}. This gives up part of the advantage found in the puzzle’s continuation.`;
 if(reply){
  summary+=' '+reply.text;
  if(details.gain<0&&!losingMate)summary+=' '+details.outcome;
 }
 const explanation=summary;
 summary=!attempted?'Analysis is unavailable. Your move has not been refuted; your streak is unchanged.':
  !penalize?`${move.san} may be playable; this study follows another line. Your streak is unchanged.`:
  losingMate?`${move.san} allows a forced mating line${reply?' beginning with '+reply.move.san:''} in the engine’s analysis.`:
  slowerMate?`${move.san} still leads to mate, but the puzzle’s line gets there sooner.`:
  reply?.move.captured&&details.gain<0?`${reply.move.san} captures your ${names[reply.move.captured]}; the exchanges shown cost you ${-details.gain} ${details.gain===-1?'point':'points'} of material.`:
  reply?`${reply.move.san} reduces your advantage in the analysed line.`:'This move gives up part of your advantage in the engine’s analysis.';
 return {title,summary,explanation,line,penalize};
}
