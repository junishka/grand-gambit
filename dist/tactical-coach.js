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

// Explain observable events in the legal continuation. A lower engine score
// alone is not evidence for a particular threat, lost piece, or forced move.
function replyConsequence(details,player){
 const reply=details.steps[1];
 if(!reply)return {title:'The reply is incomplete.',summary:'The analysis returned no playable reply to explain. Its evaluation alone does not show a concrete tactical consequence.'};
 const move=reply.move,board=new Chess(reply.fen),before=new Chess(reply.before),enemy=other(player);
 const losses=details.steps.slice(1).filter(s=>s.move.color===enemy&&s.move.captured);
 const capture=losses.sort((a,b)=>values[b.move.captured]-values[a.move.captured])[0];
 const promotion=details.steps.find(s=>s.move.color===enemy&&s.move.promotion);
 if(details.gain<0&&capture){
  if(capture===reply)return {title:`Your ${names[move.captured]} is captured.`,summary:`${move.san} captures your ${names[move.captured]}; the exchanges shown cost you ${-details.gain} ${details.gain===-1?'point':'points'} of material.`};
  return {title:`A later capture of your ${names[capture.move.captured]}.`,summary:board.inCheck()?`${move.san} checks your king; later in this line, ${capture.move.san} captures your ${names[capture.move.captured]} on ${capture.move.to}.`:`After ${move.san}, ${capture.move.san} later captures your ${names[capture.move.captured]} on ${capture.move.to} in this line.`};
 }
 if(promotion)return {title:'The opposing pawn promotes.',summary:`${move.san} starts a line where ${promotion.move.san} promotes the opponent’s pawn to a ${names[promotion.move.promotion]}.`};
 if(['Double attack','Pin'].includes(reply.motif))return {title:reply.motif==='Pin'?'Your piece is pinned.':'Two pieces come under attack.',summary:reply.summary};
 if(board.inCheck()){
  const evasions=board.moves({verbose:true});
  return {title:'A check interrupts your plan.',summary:evasions.length===1?`${move.san} checks your king; ${evasions[0].san} is your only legal reply.`:evasions.every(m=>m.piece==='k')?`${move.san} checks your king. You must move the king; the check cannot be blocked or the checking piece captured.`:`${move.san} checks your king, so you must answer the check before carrying on with your plan.`};
 }
 const attackers=before.attackers(move.from,player);
 if(attackers.length&&!board.isAttacked(move.to,player)&&move.piece!=='p')return {title:`The ${names[move.piece]} escapes attack.`,summary:`${move.san} moves the ${names[move.piece]} out of attack from your ${names[before.get(attackers[0]).type]} on ${attackers[0]}.`};
 const threatened=pieces(board).filter(p=>p.color===player&&p.type!=='k'&&board.attackers(p.square,enemy).includes(move.to)&&!before.attackers(p.square,enemy).includes(move.from)).sort((a,b)=>values[b.type]-values[a.type])[0];
 if(threatened)return {title:`A threat to your ${names[threatened.type]}.`,summary:`${move.san} attacks your ${names[threatened.type]} on ${threatened.square}${move.captured?` while capturing your ${names[move.captured]} on ${move.to}`:''}.`};
 const defended=pieces(board).filter(p=>p.color===enemy&&p.type!=='k'&&before.get(p.square)?.color===enemy&&before.isAttacked(p.square,player)&&board.attackers(p.square,enemy).includes(move.to)&&board.attackers(p.square,enemy).length>before.attackers(p.square,enemy).length).sort((a,b)=>values[b.type]-values[a.type])[0];
 if(defended)return {title:'The target gains a defender.',summary:`${move.san} adds a defender to the ${names[defended.type]} on ${defended.square}, which your pieces were attacking.`};
 if(move.captured)return {title:'The opponent answers with a capture.',summary:`${move.san} captures your ${names[move.captured]} on ${move.to}. The shown exchanges ${details.gain>0?`still gain you ${details.gain} material ${details.gain===1?'point':'points'}`:'do not change the material balance'}.`};
 return {title:'A quieter reply to examine.',summary:`${move.san} moves the ${names[move.piece]} from ${move.from} to ${move.to}. No clear tactical consequence is established by this short line.`};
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
 const consequence=replyConsequence(details,player),mate=details.steps.find(s=>s.motif==='Checkmate'&&s.move.color!==player);
 const title=!attempted?'Analysis is unavailable.':!penalize?'No clear refutation found.':losingMate?'This allows a mating attack.':slowerMate?'There is a quicker mate.':consequence.title;
 const summary=!attempted?'Analysis is unavailable. Your move has not been refuted; your streak is unchanged.':
  losingMate?mate?`${reply.move.san} starts the reply; ${mate.move.san} delivers checkmate at the end of the shown line.`:`After ${move.san}, the engine finds mate in ${-a.value} for ${side(other(player))}${reply?', starting with '+reply.move.san:''}.`:
  slowerMate?`${move.san} leads to mate in ${a.value} in the engine’s line; the puzzle’s move gives mate in ${r.value}.`:
  consequence.summary;
 const explanation=summary+(reply?' '+reply.text:'')+' '+details.outcome+' '+(!attempted?'This move has not been evaluated.':!penalize?'Quick analysis has not refuted your move; your streak is unchanged.':lostMate?'The short search no longer finds the mating finish available in the puzzle’s line.':'The engine prefers the puzzle’s continuation. This is one analysed reply, not proof that every continuation fails.');
 return {title,summary,explanation,line,penalize};
}
