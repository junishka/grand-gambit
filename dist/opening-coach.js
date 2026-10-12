import {Chess} from './vendor/chess.js';
import {moveObject} from './session.js';

const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const centre=['d4','e4','d5','e5'];
const pieces=board=>board.board().flat().filter(Boolean);
const join=items=>items.length<2?items[0]||'':items.slice(0,-1).join(', ')+' and '+items.at(-1);
const label=p=>`${names[p.type]} on ${p.square}`;
const homeRank=color=>color==='w'?'1':'8';
const waiting=(board,color)=>pieces(board).filter(p=>p.color===color&&'nb'.includes(p.type)&&p.square[1]===homeRank(color));
const centralPawns=(board,color)=>pieces(board).filter(p=>p.color===color&&p.type==='p'&&centre.includes(p.square));
const influence=(board,color)=>centre.reduce((n,s)=>n+board.attackers(s,color).length,0);

// Count empty diagonal squares, not legal moves: the board after an attempt has
// the opponent to move, and we only claim that a route is open, not that it is safe.
function bishopRoom(board,square){
 let room=0;
 for(const [dx,dy] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
  for(let x=square.charCodeAt(0)-97+dx,y=Number(square[1])+dy;x>=0&&x<8&&y>=1&&y<=8;x+=dx,y+=dy){
   if(board.get(String.fromCharCode(97+x)+y))break;
   room++;
  }
 }
 return room;
}

/** Explain observable consequences, without treating an unlisted plan as a blunder. */
export function explainOpeningAttempt(fen,uci,{focus='develop'}={}){
 const before=new Chess(fen),after=new Chess(fen),move=after.move(moveObject(uci));
 const color=move.color,enemy=color==='w'?'b':'w',opponent=color==='w'?'Black':'White';
 const rank=homeRank(color),backRank=waiting(after,color),develops='nb'.includes(move.piece)&&move.from[1]===rank&&move.to[1]!==rank;
 const controlled=centre.filter(s=>after.attackers(s,color).includes(move.to));
 const bishops=waiting(before,color).filter(p=>p.type==='b');
 const opened=bishops.find(p=>after.get(p.square)?.type==='b'&&bishopRoom(after,p.square)>bishopRoom(before,p.square));
 const closed=bishops.find(p=>after.get(p.square)?.type==='b'&&bishopRoom(after,p.square)<bishopRoom(before,p.square));
 const castles=move.isKingsideCastle()||move.isQueensideCastle();
 let observation;
 if(castles)observation=`${move.san} shelters your king and brings the rook toward the centre.`;
 else if(move.captured)observation=`${move.san} captures the ${names[move.captured]} on ${move.to}.`;
 else if(develops)observation=`${move.san} develops your ${names[move.piece]}${controlled.length?' and influences '+join(controlled):' to '+move.to}.`;
 else if(move.piece==='q')observation=`${move.san} brings your queen to ${move.to}${controlled.length?', influencing '+join(controlled):''}.`;
 else if('nb'.includes(move.piece))observation=`${move.san} moves your already developed ${names[move.piece]} again${move.to[1]===rank?', returning it to the back rank':''}.`;
 else if(move.piece==='p'&&opened)observation=`${move.san} opens a diagonal for your ${label(opened)}.`;
 else observation=`${move.san} moves your ${names[move.piece]} from ${move.from} to ${move.to}.`;
 const explain=(reason,summary,reply,title=`After ${move.san}.`)=>({title,summary,explanation:observation+' '+reason,line:[uci,...reply?[reply.from+reply.to+(reply.promotion||'')]:[]]});
 const alternative=()=>{
  // Describe the actual change, not a verdict about an unanalysed continuation.
  // Count changes for the whole position: a pawn move can uncover another piece.
  const supported=centralPawns(after,color).find(p=>before.get(p.square)?.type==='p'&&before.get(p.square)?.color===color&&after.attackers(p.square,color).length>before.attackers(p.square,color).length);
  const pressured=centralPawns(after,enemy).find(p=>before.get(p.square)?.color===enemy&&after.attackers(p.square,color).length>before.attackers(p.square,color).length);
  const attacked=pieces(after).filter(p=>p.color===enemy&&p.type!=='k'&&after.attackers(p.square,color).includes(move.to)&&!before.attackers(p.square,color).includes(move.from));
  const newControl=centre.filter(s=>after.attackers(s,color).length>before.attackers(s,color).length);
  const blockedPawn=pieces(before).find(p=>p.color===color&&p.type==='p'&&after.get(p.square)?.type==='p'&&after.get(p.square)?.color===color&&'de'.includes(p.square[0])&&!before.get(move.to)&&p.square[0]+(Number(p.square[1])+(color==='w'?1:-1))===move.to);
  const development=develops?`develops your ${names[move.piece]} and `:'';
  let fact=observation,title=`Your ${names[move.piece]} on ${move.to}.`;
  if(castles){fact=`${move.san} places your king on ${move.to} and brings the rook to ${move.isKingsideCastle()?'f':'d'}${rank}.`;title='King and rook together.';}
  else if(move.captured){fact=`${move.san} captures the ${names[move.captured]} on ${move.to}${controlled.length?', while influencing '+join(controlled):''}.`;title='A capture in the opening.';}
  else if(blockedPawn){fact=`${move.san} ${develops?'develops':'repositions'} your ${names[move.piece]}, but blocks your pawn on ${blockedPawn.square} from advancing.`;title='A blocked central pawn.';}
  else if(supported){fact=`${move.san} ${development}adds a defender to your pawn on ${supported.square}.`;title='More support for your centre.';}
  else if(pressured){fact=`${move.san} ${development}adds an attacker to the opposing pawn on ${pressured.square}.`;title='More pressure on the centre.';}
  else if(develops&&controlled.length){fact=`${move.san} develops your ${names[move.piece]} to ${move.to}, controlling ${join(controlled)}.`;title=`Your ${names[move.piece]} joins the game.`;}
  else if(attacked.length){fact=`${move.san} ${development}attacks the ${label(attacked[0])}.`;title=`Pressure on the ${names[attacked[0].type]}.`;}
  else if(develops){fact=`${move.san} develops your ${names[move.piece]} to ${move.to}${controlled.length?', controlling '+join(controlled):''}.`;title=`Your ${names[move.piece]} joins the game.`;}
  else if(opened){fact=`${move.san} opens a diagonal for your ${label(opened)}${newControl.length?' and adds control of '+join(newControl):''}.`;title='A route for your bishop.';}
  else if(move.piece==='p'&&centre.includes(move.to)){fact=`${move.san} places a pawn on ${move.to}${controlled.length?', controlling '+join(controlled):''}.`;title='A pawn in the centre.';}
  else if(newControl.length){fact=`${move.san} increases your influence over ${join(newControl)}${'nb'.includes(move.piece)?` by repositioning your ${names[move.piece]}`:''}.`;title='A change in central control.';}
  const result=explain('',fact+' This alternative isn’t analysed.',null,title);
  const developmentNote=backRank.length?` Your ${join(backRank.map(label))} still await development.`:'';
  result.explanation=fact+developmentNote+' This move is outside the prepared lines. Your move has not been refuted by this check; your streak is unchanged. These observations are not a full evaluation.';
  return result;
 };

 // These replies are legal in the resulting position. Do not infer a forced
 // material loss from attack counts or pretend to perform an engine search.
 const replies=after.moves({verbose:true}),mate=replies.find(m=>m.san.endsWith('#'));
 if(mate)return explain(`${opponent} can answer ${mate.san}, delivering checkmate. Check the threats against your king before continuing your plan.`,`${move.san} allows ${mate.san}: checkmate.`,mate);
 const rightsBefore=before.getCastlingRights(color),rightsAfter=after.getCastlingRights(color);
 if(!castles&&(rightsBefore.k&&!rightsAfter.k||rightsBefore.q&&!rightsAfter.q))return explain(`Moving that ${names[move.piece]} gives up ${move.piece==='k'?'all remaining':'that side’s'} castling rights, even if it returns. Your king loses a way to reach shelter.`,`${move.san} gives up ${move.piece==='k'?'your remaining':'that side’s'} castling rights, even if the ${names[move.piece]} returns.`);
 const exposed=replies.find(m=>m.captured&&m.to===move.to&&m.captured!=='p'&&!after.attackers(m.to,color).length);
 if(exposed)return explain(`${opponent} can reply ${exposed.san}, capturing that unprotected ${names[move.piece]}. Check its defenders before choosing a new square.`,`${move.san} leaves your ${names[move.piece]} unprotected. ${opponent} can capture it with ${exposed.san}.`,exposed);
 const looseCentre=replies.find(m=>m.captured==='p'&&centre.includes(m.to)&&!after.attackers(m.to,color).length);
 if(looseCentre)return explain(`Your pawn on ${looseCentre.to} has no defender; ${opponent} can capture it with ${looseCentre.san}. The central foothold needs attention before you spend a move elsewhere.`,`${move.san} leaves your ${looseCentre.to} pawn undefended; ${opponent} can play ${looseCentre.san}.`,looseCentre);
 if(closed&&bishopRoom(after,closed.square)===0)return explain(`Your ${label(closed)} now has no open diagonal: its own pawns block both routes. This pawn move makes that piece harder to develop.`,`${move.san} blocks the last open diagonal of your ${label(closed)}.`);
 if(focus==='freedom'&&closed?.square==='c'+rank)return explain(`But the pawn on ${move.to} cuts short the diagonal of your ${label(closed)}. That bishop can no longer get outside the central pawn chain along that route.`,`${move.san} restricts your ${label(closed)}, keeping it inside the pawn chain.`);

 if(focus==='king'&&!castles){
  const king=pieces(after).find(p=>p.color===color&&p.type==='k');
  return explain(`Your king is still on ${king.square}, with its rook still separate. This move postpones the king-and-rook move that the cleared back rank has made possible.`,`${move.san} leaves your king on ${king.square}. The cleared back rank already offers a way to shelter it.`);
 }
 if(focus==='recover'){
  if(move.piece==='q'&&move.captured)return explain(`It recovers material, but puts your queen in the centre while ${backRank.length} minor pieces are still on the back rank. The lesson looks for a recapture that also improves a minor piece.`,`${move.san} recovers the material but brings your queen out while ${backRank.length} minor pieces still await development.`);
  if(!move.captured){const pawn=centralPawns(after,enemy)[0];return explain(`${pawn?`The opposing pawn on ${pawn.square} remains in the centre; t`:'T'}his move recovers no material from the exchange. Look at which pieces can recapture.`,`${move.san} recovers no material${pawn?`; the opposing pawn remains on ${pawn.square}`:''}.`);}
 }
 if(focus==='preserve'){
  const threatened=replies.find(m=>m.captured==='b');
  if(threatened)return explain(`${opponent} can still play ${threatened.san}, taking your bishop on ${threatened.to}. The threat to that active piece has not been answered.`,`${move.san} leaves your bishop on ${threatened.to} under threat from ${threatened.san}.`,threatened);
  if(move.piece==='b')return alternative();
 }
 if(focus==='tempo'){
  const bishop=pieces(after).find(p=>p.color===enemy&&p.type==='b'&&p.square[1]!==homeRank(enemy));
  if(bishop&&after.attackers(bishop.square,color).length<=before.attackers(bishop.square,color).length)return explain(`It adds no attack on the bishop on ${bishop.square}. That active piece is not being asked to retreat or exchange itself by a new threat.`,`${move.san} adds no threat against the active bishop on ${bishop.square}.`);
  return alternative();
 }
 if(['defend','support','chain','reinforce'].includes(focus)){
  const pawns=centralPawns(before,color).filter(p=>after.get(p.square)?.color===color&&after.get(p.square)?.type==='p')
   .sort((a,b)=>after.attackers(b.square,enemy).length-after.attackers(a.square,enemy).length);
  const pawn=pawns[0];
  if(pawn){
   const oldCount=before.attackers(pawn.square,color).length,newCount=after.attackers(pawn.square,color).length;
   if(newCount<=oldCount)return explain(`${newCount<oldCount?'It removes a defender from':'It adds no defender to'} your pawn on ${pawn.square}${after.isAttacked(pawn.square,enemy)?', which is under attack':''}. That pawn anchors your central structure.`,`${move.san} ${newCount<oldCount?'removes a defender from':'adds no support to'} your central pawn on ${pawn.square}${after.isAttacked(pawn.square,enemy)?', which is under attack':''}.`);
   return alternative();
  }
 }
 if(['challenge','open','attackChain','pressure'].includes(focus)){
  const pawns=centralPawns(before,enemy).filter(p=>after.get(p.square)?.color===enemy);
  const pawn=pawns.sort((a,b)=>before.attackers(b.square,color).length-before.attackers(a.square,color).length)[0];
  if(pawn&&after.attackers(pawn.square,color).length<=before.attackers(pawn.square,color).length)return explain(`It adds no pressure to the opposing pawn on ${pawn.square}. Your opponent keeps that central foothold without having to meet a new attacker.`,`${move.san} adds no pressure to the opposing pawn on ${pawn.square}, leaving that central foothold intact.`);
  if(pawn)return alternative();
 }
 if(focus==='prepareKing'&&!castles){
  const blockers=['f','g'].map(f=>({square:f+rank,...after.get(f+rank)})).filter(p=>p.color===color&&'nb'.includes(p.type));
  const cleared=['f','g'].some(f=>before.get(f+rank)?.color===color&&!after.get(f+rank));
  if(!cleared&&blockers.length)return explain(`Your ${join(blockers.map(label))} still ${blockers.length===1?'blocks':'block'} the route between king and rook. This move does not clear any of those squares.`,`${move.san} leaves your ${join(blockers.map(label))} blocking the king’s castling route.`);
  if(cleared)return alternative();
 }
 if(['freedom','room','distant'].includes(focus)){
  if(move.piece==='b'&&develops||opened)return alternative();
  const bishop=bishops.find(p=>p.square===(focus==='freedom'?'c':'f')+rank)||bishops[0];
  if(bishop)return explain(`Your ${label(bishop)} is still waiting, and this move opens no new diagonal for it. ${bishopRoom(after,bishop.square)?'It already has room to leave the back rank.':'Its own pawns still restrict its exit.'}`,`${move.san} leaves your ${label(bishop)} waiting, without opening a new diagonal for it.`);
 }
 if(focus==='space'){
  const pawns=centralPawns(before,color),unchanged=pawns.length&&pawns.every(p=>after.get(p.square)?.color===color&&after.get(p.square)?.type==='p');
  if(unchanged&&centralPawns(after,color).length===pawns.length)return explain(`Your central pawns remain on ${join(pawns.map(p=>p.square))}; this move gains no additional space with them. It leaves the boundary of your pawn centre in the same place.`,`${move.san} gains no space with your central pawns; they remain on ${join(pawns.map(p=>p.square))}.`);
 }
 if(move.piece==='q'&&backRank.length)return explain(`Your ${join(backRank.map(label))} still await development. Moving the queen uses a turn that could bring another piece into play, and can invite attacks on the queen.`,`${move.san} moves the queen while ${backRank.length} minor pieces still await development. The queen may become a target.`);
 if(['develop','coordinate','prepareKing'].includes(focus)&&!develops&&backRank.length)return explain(`Your ${join(backRank.map(label))} still await development. This move brings no new knight or bishop into play.`,`${move.san} develops no new knight or bishop; ${backRank.length} minor pieces are still on the back rank.`);
 if(develops&&!controlled.length)return explain(`From ${move.to}, it influences none of the four central squares. Compare how much of the centre it could reach from a more central post.`,`${move.san} develops your ${names[move.piece]}, but from ${move.to} it influences none of the four central squares.`);
 if(influence(after,color)<=influence(before,color)&&!move.captured&&!castles)return explain('It adds no overall control of the four central squares. Compare which central squares your pieces would attack or defend after another move.',`${move.san} adds no overall control of the four central squares.`);
 return alternative();
}
