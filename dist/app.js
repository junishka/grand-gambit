import { PuzzleSession, moveObject } from './session.js';
import { pieceSVG, names } from './pieces.js?v=concierge-parade';
import { puzzleObjective } from './objective.js';
import { phases, phaseLabels, puzzlePhase, puzzlePool, drawPuzzle, assembleCollections } from './collection.js';
import {Chess} from './vendor/chess.js';
import {explainAttempt,explainLine} from './tactical-coach.js?v=concrete-replies';
import {TacticalEngine} from './tactical-engine.js';
import {explainOpeningAttempt} from './opening-coach.js?v=opening-consequences';

const $=s=>document.querySelector(s);
const STORAGE='grand-gambit-v1';
const defaults={version:1,solved:0,streak:0,best:0,assisted:0,skipped:0,visits:0,level:'classic',phase:'random',auto:true,sound:false,seen:{gentle:[],classic:[],grand:[]},active:null};
let saved={...defaults};
try{const data=JSON.parse(localStorage.getItem(STORAGE));if(data?.version===1){saved={...defaults,...data};for(const k of ['solved','streak','best','assisted','skipped','visits'])if(!Number.isFinite(saved[k])||saved[k]<0)saved[k]=0;for(const k of ['gentle','classic','grand'])if(!Array.isArray(saved.seen?.[k]))saved.seen={...defaults.seen};}}catch{}
if(!['gentle','classic','grand'].includes(saved.level))saved.level='classic';
if(!['random',...phases].includes(saved.phase))saved.phase='random';
let houseSet=null;
let library,session,selected=null,flipped=false,lastMove=null,hintLevel=0,assisted=false,hadMistake=false,revealed=false,counted=false,locked=false,focusedSquare=null,advanceTimer=null,toastTimer=null,round=0,drag=null,audioContext=null;
const timers=new Set();
const tacticalEngine=new TacticalEngine();
let coachRequest=0,coachData=null,review=null;
const levelLabels={gentle:'A GENTLE STROLL',classic:'A LITTLE INTRIGUE',grand:'THE GRAND CHALLENGE'};
const phaseDescriptions={random:'Every chapter of the game.',opening:'Development, central play & king safety.',middlegame:'Tactics in the thick of play.',endgame:'Fewer pieces. A precise finish.'};
const paceDescriptions={gentle:'A welcoming collection of discoveries.',classic:'A satisfying spot of calculation.',grand:'For the delightfully determined.'};
const themeNames={mateIn1:'Mate in one',mateIn2:'Mate in two',mateIn3:'Mate in three',mateIn4:'Mate in four',fork:'A fork',pin:'A pin',skewer:'A skewer',discoveredAttack:'A discovered attack',doubleCheck:'A double check',deflection:'A deflection',attraction:'An attraction',backRankMate:'A back-rank mate',hangingPiece:'An unprotected piece',promotion:'A promotion',sacrifice:'A sacrifice',quietMove:'A quiet move',endgame:'An endgame',crushing:'A winning advantage'};
const priority=['mateIn1','mateIn2','mateIn3','mateIn4','backRankMate','doubleCheck','fork','pin','skewer','discoveredAttack','deflection','attraction','promotion','hangingPiece','sacrifice','quietMove','endgame'];
const mainTheme=()=>priority.find(t=>session.puzzle.themes.includes(t))||'crushing';
const sideName=color=>color==='w'?'White':'Black';
const uciOf=m=>m.from+m.to+(m.promotion||'');
function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);return id;}
function cancelTimers(){for(const id of timers)clearTimeout(id);timers.clear();clearTimeout(advanceTimer);advanceTimer=null;}
function persist(){
 if(session)saved.active={id:session.puzzle.id,played:session.played,assisted,hadMistake,revealed,counted,hintLevel,hintVersion:2,flipped,round};
 try{localStorage.setItem(STORAGE,JSON.stringify(saved));}catch{$('.saved-note').textContent='Progress stays here while this tab is open.';}
 renderStats();
}
function renderStats(){$('#solved-count').textContent=saved.solved;$('#streak-count').textContent=saved.streak;}
function toast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2700);}
function feedback(message,type=''){const el=$('#feedback');el.className='feedback '+type;$('#feedback-text').textContent=message;$('.feedback-symbol').textContent=type==='success'?'✦':type==='error'?'↺':type==='busy'?'✧':'◇';}
function announce(message){$('#live-announcement').textContent=message;}
function sound(kind='move'){
 if(!saved.sound)return;
 try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const now=audioContext.currentTime;
 const frequencies=kind==='success'?[523.25,659.25,783.99]:kind==='wrong'?[220,196]:kind==='capture'?[349.23]:[440];
 frequencies.forEach((frequency,i)=>{const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();oscillator.type='sine';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(0,now+i*.09);gain.gain.linearRampToValueAtTime(.09,now+i*.09+.007);gain.gain.exponentialRampToValueAtTime(.001,now+i*.09+.2);oscillator.connect(gain).connect(audioContext.destination);oscillator.start(now+i*.09);oscillator.stop(now+i*.09+.22);});
 }catch{}
}
function renderSettings(){
 $('#difficulty').value=saved.level;$('#pace-description').textContent=paceDescriptions[saved.level];
 $('#phase').value=saved.phase;$('#phase-description').textContent=phaseDescriptions[saved.phase];
 $('#auto-toggle').classList.toggle('on',saved.auto);$('#auto-toggle').setAttribute('aria-checked',String(saved.auto));
 $('#sound-toggle').setAttribute('aria-pressed',String(saved.sound));$('#sound-toggle').setAttribute('aria-label',saved.sound?'Turn sound off':'Turn sound on');
 $('#sound-toggle').innerHTML=`<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m11 5-5 4H3v6h3l5 4V5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>${saved.sound?'<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>':'<path d="m16 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'}</svg>`;
}
function boardSquares(){const files=flipped?'hgfedcba':'abcdefgh',ranks=flipped?'12345678':'87654321';return [...ranks].flatMap(r=>[...files].map(f=>f+r));}
function renderBoard(arrival=null){
 const position=review?.chess||session.chess,displayLastMove=review?review.lastMove:lastMove;
 const previousFocus=document.activeElement?.dataset.square;
 const moves=selected&&session.isPlayerTurn&&!locked&&!review?position.moves({square:selected,verbose:true}):[];
 const fromHint=hintLevel>=1&&!session.done&&!review?session.expected?.slice(0,2):null,toHint=hintLevel>=2&&!session.done&&!review?session.expected?.slice(2,4):null;
 const squares=boardSquares();
 if(!focusedSquare)focusedSquare=squares.find(s=>position.get(s)?.color===session.player)||squares[0];
 $('#board').innerHTML=squares.map(square=>{
  const p=position.get(square),possible=moves.some(m=>m.to===square),dark=(square.charCodeAt(0)-97+Number(square[1]))%2===1;
  const check=p?.type==='k'&&p.color===position.turn()&&position.inCheck();
  const classes=['square',dark?'dark':'',p?'occupied':'',selected===square?'selected':'',possible?'possible':'',displayLastMove&&(displayLastMove.from===square||displayLastMove.to===square)?'last':'',fromHint===square?'hint-from':'',toHint===square?'hint-to':'',check?'check':''].filter(Boolean).join(' ');
  const label=`${square}${p?', '+sideName(p.color)+' '+names[p.type]:', empty'}${possible?', available destination':''}${selected===square?', selected':''}`;
  return `<button class="${classes}" type="button" data-square="${square}" aria-label="${label}" aria-pressed="${selected===square}" tabindex="${focusedSquare===square?'0':'-1'}">${p?pieceSVG(p.type,p.color,square).replace('class="piece"',`class="piece${arrival===square?' enter':''}"`):''}</button>`;
 }).join('');
 $('#ranks').innerHTML=[...(flipped?'12345678':'87654321')].map(x=>`<span>${x}</span>`).join('');
 $('#files').innerHTML=[...(flipped?'hgfedcba':'abcdefgh')].map(x=>`<span>${x}</span>`).join('');
 houseSet?.update(squares,position,selected,{flipped,lastMove:displayLastMove,arrival,legal:moves.map(m=>m.to),hintFrom:fromHint,hintTo:toHint});
 if(previousFocus)$(`[data-square="${previousFocus}"]`)?.focus({preventScroll:true});
 $('#board').setAttribute('aria-label',review?'Reviewing a continuation. Use Previous and Next move to explore it.':`${sideName(session.player)} to play. Chess puzzle ${session.puzzle.id}. Use arrow keys to navigate, Enter to select a piece and destination.`);
}
function renderMoves(){
 $('#move-receipt').hidden=session.sans.length===0;
 const start=Number(session.puzzle.fen.split(' ')[5]),offset=session.player==='b'?1:0;
 $('#move-list').innerHTML=session.sans.map((san,i)=>{const moveNo=start+Math.floor((i+offset)/2),prefix=(i+offset)%2===0?`${moveNo}. `:i===0?`${moveNo}… `:'';return `<span class="${i%2===0?'player-move':'reply'}">${prefix}${san}</span>`;}).join('');
}
function renderActions(){
 const done=session.done;
 $('#hint-button').hidden=done||revealed;$('#next-button').hidden=!done;$('#skip-button').hidden=done;$('#solution-button').hidden=done||revealed;$('#replay-button').hidden=!done;
 $('#hint-button').disabled=locked||!!review||!session.isPlayerTurn;$('#solution-button').disabled=locked||!!review;
 $('#hint-label').textContent=hintLevel===0?'Which piece?':hintLevel===1?'Show its destination':'The move is marked';
}
function showInitialNote(){
 const goal=puzzleObjective(session.puzzle,session.ply);
 $('#objective-heading').textContent=session.puzzle.lesson?'YOUR OPENING PLAN':'YOUR OBJECTIVE';
 $('#opening-context').hidden=!session.puzzle.lesson;
 if(session.puzzle.lesson)$('#opening-context').textContent=`${session.puzzle.lesson.name} · Move ${session.chess.fen().split(' ')[5]}`;
 $('#status-title').textContent=goal.title;
 $('#status-description').textContent=(session.chess.inCheck()?'Your king is in check. ':'')+goal.description;
 const remaining=Math.ceil((session.puzzle.moves.length-session.ply)/2);
 $('#objective-progress').textContent=session.puzzle.lesson?`${sideName(session.player)} to move · Step ${goal.step} of ${goal.turns}`:`${sideName(session.player)} to move · ${remaining} ${remaining===1?'move':'moves'} ${session.ply?'remaining':'to solve'}`;
 $('#objective-progress').hidden=false;
 $('#difficulty-dots').textContent=saved.level==='gentle'?'● ○ ○':saved.level==='classic'?'● ● ○':'● ● ●';
 $('#rating-label').textContent=session.puzzle.lesson?'GUIDED OPENING · '+({gentle:'ONE IDEA',classic:'A SHORT PLAN',grand:'BUILD A SETUP'}[saved.level]):levelLabels[saved.level];
}
function updatePuzzleHeading(){
 $('#turn-text').textContent=sideName(session.player)+' to play';$('#turn-token').classList.toggle('black',session.player==='b');
 $('#puzzle-phase').textContent=phaseLabels[puzzlePhase(session.puzzle)];
 const no=String(round).padStart(3,'0');$('#puzzle-label').textContent=`${session.puzzle.lesson?'STUDY':'PUZZLE'} No. ${no}`;$('#note-number').textContent=`No. ${no}`;
}
function nextPuzzle({initial=false}={}){
 clearCoach();
 cancelTimers();locked=true;selected=null;hintLevel=0;assisted=false;hadMistake=false;revealed=false;counted=false;focusedSquare=null;
 const draw=drawPuzzle(library[saved.level],{phase:saved.phase,seen:saved.seen[saved.level],previous:session?.puzzle.id});
 const puzzle=draw.puzzle;
 if(draw.restarted)toast('A new tour of your selected collection begins.');
 const mount=()=>{
  session=new PuzzleSession(puzzle);flipped=session.player==='b';lastMove={from:puzzle.setup.slice(0,2),to:puzzle.setup.slice(2,4)};
  round=++saved.visits;saved.seen[saved.level]=draw.seen;locked=false;
  updatePuzzleHeading();showInitialNote();renderBoard();renderMoves();renderActions();feedback(session.puzzle.lesson?'Find a move that serves the goal. A hint is here if you need it.':'Select a piece to begin.');persist();
  $('#board-transition').classList.remove('show');announce(`New ${phaseLabels[puzzlePhase(puzzle)].toLowerCase()} puzzle. ${sideName(session.player)} to play.`);
 };
 if(initial)mount();else{$('#board-transition').classList.add('show');later(mount,220);}
}
function selectSquare(square){
 if(!session||locked||review||session.done||!session.isPlayerTurn)return;
 focusedSquare=square;
 const piece=session.chess.get(square);
 if(selected===square){selected=null;renderBoard();return;}
 if(selected){const options=session.chess.moves({square:selected,verbose:true}).filter(m=>m.to===square);if(options.length){if(options.some(m=>m.promotion)){choosePromotion(selected,square);return;}makeMove(selected+square);return;}}
 if(piece?.color===session.player){selected=square;renderBoard();feedback(`Choose a square for your ${names[piece.type]}.`);return;}
 if(selected){feedback('That square is not a legal destination. Try a marked square.','error');flashWrong(square);}else feedback(`Select a ${sideName(session.player).toLowerCase()} piece first.`);
}
function flashWrong(square){houseSet?.flashWrong(square);const el=$(`[data-square="${square}"]`);el?.classList.add('wrong');later(()=>el?.classList.remove('wrong'),480);}
function clearCoach(){
 coachRequest++;tacticalEngine.cancel();coachData=null;review=null;
 $('#tactic-coach').hidden=true;$('#coach-review').hidden=true;
}
function showCoach(data){
 coachData={...data,details:explainLine(data.fen,data.line,{role:data.kind==='solution'?'solution':'response'})};
 $('#tactic-coach').hidden=false;$('#coach-title').textContent=data.title;
 $('#coach-summary').textContent=data.summary;$('#coach-summary').hidden=false;
 $('#coach-review').hidden=true;$('#coach-explore').hidden=false;
 $('#coach-explore').textContent=data.kind==='solution'?'Study the solution, move by move →':data.line.length>1?'Explore this reply on the board →':'Explore your move on the board →';
 $('#coach-footnote').hidden=true;
 announce(data.title+' '+data.summary);
}
async function checkTacticalMove(uci){
 clearCoach();selected=null;locked=true;renderBoard();renderActions();
 const request=coachRequest,active=session,fen=session.chess.fen(),goal=puzzleObjective(session.puzzle);
 feedback('Checking your move and the opponent’s reply…','busy');
 let analysis;
 try{analysis=await tacticalEngine.compare(fen,session.expected,uci);}catch{analysis=null;}
 if(request!==coachRequest||session!==active)return;
 const result=explainAttempt(fen,uci,{...analysis,goal});locked=false;
 if(result.penalize){hadMistake=true;saved.streak=0;flashWrong(uci.slice(2,4));sound('wrong');}
 showCoach({...result,kind:'response',fen});
 feedback('Try again, or explore the reply.',result.penalize?'error':'');
 renderActions();persist();
}
function startCoachReview(){
 if(!coachData)return;
 clearTimeout(advanceTimer);advanceTimer=null;selected=null;
 $('#next-button').innerHTML='Another little intrigue <span>→</span>';
 review={chess:new Chess(coachData.fen),ply:0,lastMove:null};
 $('#coach-explore').hidden=true;$('#coach-summary').hidden=true;$('#coach-review').hidden=false;
 $('#coach-return').textContent=coachData.kind==='solution'?'Return to the result':'Back to puzzle — try again';
 $('#coach-footnote').hidden=false;
 $('#coach-footnote').textContent=coachData.kind==='solution'?'The next puzzle is paused while you study.':coachData.kind==='opening'?'Your opening position and streak are unchanged.':'One analysed line. Returning restores your position.';
 setReviewPly(coachData.kind==='solution'?0:1);
}
function setReviewPly(ply){
 if(!review||!coachData)return;
 review.ply=Math.max(0,Math.min(coachData.line.length,ply));
 review.chess=new Chess(coachData.fen);review.lastMove=null;
 for(const uci of coachData.line.slice(0,review.ply))review.lastMove=review.chess.move(moveObject(uci));
 const step=coachData.details.steps[review.ply-1];
 $('#coach-progress').textContent=step?`Move ${review.ply} of ${coachData.line.length} · ${sideName(step.move.color)}: ${step.move.san}`:'The starting position';
 $('#coach-annotation').textContent=step?(review.ply===1&&coachData.kind!=='solution'?coachData.explanation||step.text:step.text):(coachData.kind==='solution'?coachData.explanation||coachData.details.explanation:'The position before your attempted move.');
 $('#coach-prev').disabled=review.ply===0;$('#coach-next').disabled=review.ply===coachData.line.length;
 $('#turn-text').textContent='Review · '+sideName(review.chess.turn())+' to move';$('#turn-token').classList.toggle('black',review.chess.turn()==='b');
 $('#move-receipt').hidden=true;renderBoard(review.lastMove?.to);renderActions();
 feedback('Review mode. Use Previous and Next move to examine the line.');
}
function leaveCoachReview(){
 if(!review)return;
 review=null;updatePuzzleHeading();renderBoard();renderMoves();renderActions();
 $('#coach-review').hidden=true;$('#coach-explore').hidden=false;$('#coach-summary').hidden=false;$('#coach-footnote').hidden=true;
 feedback(session.done?'The explanation stays here until you choose the next puzzle.':'Your original position is restored. Try another move.');
}
function makeMove(uci){
 const result=session.attempt(uci);
 if(result.status==='different-plan'){
  clearCoach();selected=null;renderBoard();
  const fen=session.chess.fen();
  showCoach({...explainOpeningAttempt(fen,uci,puzzleObjective(session.puzzle,session.ply)),kind:'opening',fen});
  feedback('Your position is unchanged. Try another move.');return;
 }
 if(result.status==='incorrect'){
  checkTacticalMove(uci);return;
 }
 if(result.status==='illegal'){feedback('That move is not legal in this position.','error');return;}
 if(result.status==='busy')return;
 clearCoach();
 selected=null;hintLevel=0;lastMove=result.move;renderBoard(result.move.to);renderMoves();sound(result.move.captured?'capture':'move');persist();
 if(result.status==='solved'){complete();return;}
 locked=true;feedback('Precisely. Your opponent is considering…','busy');renderActions();
 later(playReply,650);
}
function playReply(){
 if(session.done){locked=false;complete();return;}
 const reply=session.reply();locked=false;
 if(reply){const remaining=Math.ceil((session.puzzle.moves.length-session.ply)/2);$('#objective-progress').textContent=`${sideName(session.player)} to move · ${remaining} ${remaining===1?'move':'moves'} remaining`;lastMove=reply;renderBoard(reply.to);renderMoves();sound(reply.captured?'capture':'move');announce(`Opponent plays ${reply.san}. Your move.`);}
 if(session.done)complete();else{if(session.puzzle.lesson){showInitialNote();feedback(session.puzzle.lesson.steps[Math.floor(session.ply/2)-1].explanation,'success');}else feedback(explainLine(session.puzzle.fen,session.played).steps.at(-2).summary,'success');renderActions();persist();}
}
function complete({restore=false}={}){
 locked=false;selected=null;renderBoard();renderMoves();renderActions();
 $('#status-title').textContent=session.puzzle.lesson?(revealed?'Opening explored.':'A sound beginning.'):revealed?'Solution revealed.':session.chess.isCheckmate()?'Checkmate.':'Objective complete.';
 $('#objective-progress').textContent=session.puzzle.lesson?`${session.puzzle.lesson.steps.length} ${session.puzzle.lesson.steps.length===1?'step':'steps'} completed`:puzzleObjective(session.puzzle).title;
 $('#status-description').textContent=session.puzzle.lesson?session.puzzle.lesson.summary:explainLine(session.puzzle.fen,session.played).outcome;
 $('#rating-label').textContent=session.puzzle.lesson?'GUIDED OPENING · PLAN COMPLETE':`${themeNames[mainTheme()]||'A winning continuation'} · ${session.puzzle.rating}`;
 $('#next-button').innerHTML='Another little intrigue <span>→</span>';
 if(!restore&&!counted&&!revealed){
  saved.solved++;if(assisted){saved.assisted++;saved.streak=0;}else if(!hadMistake){saved.streak++;saved.best=Math.max(saved.best,saved.streak);}counted=true;
  sound('success');$('.board-column').classList.add('celebrate');later(()=>$('.board-column').classList.remove('celebrate'),1200);
 }
 feedback(session.puzzle.lesson?session.puzzle.lesson.steps.at(-1).explanation:revealed?'The full continuation is yours to study.':assisted?'Solved, with a little help from the house.':hadMistake?'Solved. A little persistence pays off.':'Beautifully done. A small triumph.','success');persist();
 if(!session.puzzle.lesson){const explanation=explainLine(session.puzzle.fen,session.played);showCoach({kind:'solution',title:'Why the continuation works',summary:explanation.summary,explanation:explanation.explanation,fen:session.puzzle.fen,line:[...session.played]});}
 if(saved.auto&&!revealed)startAdvance();
}
function startAdvance(){
 clearTimeout(advanceTimer);if(!session?.done||revealed||review||!saved.auto)return;
 let remaining=session.puzzle.lesson?10:15;
 const tick=()=>{if(!saved.auto||!session.done||revealed)return;if($('#modal').open){advanceTimer=setTimeout(tick,1000);return;}
  $('#next-button').innerHTML=`Next puzzle in ${remaining}s <span>→</span>`;
  if(remaining--===0){nextPuzzle();return;}advanceTimer=setTimeout(tick,1000);
 };tick();
}
function hint(){
 if(!session?.isPlayerTurn||locked||review)return;
 clearCoach();assisted=true;saved.streak=0;hintLevel=Math.min(2,hintLevel+1);
 const from=session.expected.slice(0,2),to=session.expected.slice(2,4),piece=session.chess.get(from);
 selected=from;
 if(hintLevel===1)feedback(`Move your ${names[piece.type]} on ${from}. Choose where it should go.`);
 if(hintLevel===2)feedback(`Move your ${names[piece.type]} from ${from} to ${to}${session.expected[4]?`, promoting to a ${names[session.expected[4]]}`:''}.`);
 renderBoard();renderActions();persist();
}
function reveal(){
 if(!session||locked||review||session.done)return;
 clearCoach();
 if(!session.puzzle.lesson){
  cancelTimers();assisted=true;revealed=true;saved.streak=0;hintLevel=0;selected=null;
  session=new PuzzleSession(session.puzzle);while(!session.done)session.revealStep();
  lastMove=moveObject(session.played.at(-1));complete();startCoachReview();return;
 }
 cancelTimers();assisted=true;revealed=true;saved.streak=0;hintLevel=0;selected=null;locked=true;
 session=new PuzzleSession(session.puzzle);lastMove=null;renderBoard();renderActions();renderMoves();feedback('The house will walk you through it.','busy');
 const step=()=>{if(session.puzzle.lesson&&session.isPlayerTurn)showInitialNote();const move=session.revealStep();if(move){lastMove=move;renderBoard(move.to);renderMoves();sound();persist();}if(session.done)complete();else later(step,900);};later(step,450);
}
function replay(){
 clearCoach();
 cancelTimers();assisted=true;hintLevel=0;revealed=false;hadMistake=false;locked=false;selected=null;session=new PuzzleSession(session.puzzle);lastMove={from:session.puzzle.setup.slice(0,2),to:session.puzzle.setup.slice(2,4)};
 // A replay is practice: it cannot inflate the solve count or streak.
 counted=true;updatePuzzleHeading();showInitialNote();renderBoard();renderMoves();renderActions();feedback('Once more, for the pleasure of it. This is a practice replay.');persist();
}
function skip(){if(locked&&revealed)return;if(!session.done){saved.streak=0;saved.skipped++;}nextPuzzle();}
function flip(){if(!session)return;flipped=!flipped;renderBoard();persist();toast('A fresh perspective.');}
function openModal(html,{guide=false}={}){
 const modal=$('#modal'),content=$('#modal-content');
 content.innerHTML=html;modal.classList.toggle('guide-modal',guide);
 const heading=content.querySelector('h2');if(heading){heading.id='modal-title';modal.setAttribute('aria-labelledby','modal-title');}
 modal.showModal();content.scrollTop=0;
}
function closeModal(){$('#modal').close();}
function choosePromotion(from,to){
 openModal(`<p class="modal-eyebrow">A WELL-EARNED PROMOTION</p><h2 class="modal-heading">A grand new role.</h2><p class="modal-copy" style="text-align:center">Choose a piece for your pawn.</p><div class="promotion-options">${['q','r','b','n'].map(t=>`<button class="promotion-option" data-promote="${t}" aria-label="Promote to ${names[t]}">${pieceSVG(t,session.player,'promote-'+t)}</button>`).join('')}</div>`);
 $('#modal-content').querySelectorAll('[data-promote]').forEach(button=>button.addEventListener('click',()=>{closeModal();makeMove(from+to+button.dataset.promote);}));
}
function guide(){
 openModal(`
  <p class="modal-eyebrow">A NOTE FROM THE CONCIERGE</p>
  <h2 class="modal-heading">A few good moves.</h2>
  <p class="guide-intro">Your quick guide to the playing room.</p>
  <ol class="guide-cards">
   <li>
    <div class="guide-art guide-goal-art" aria-hidden="true"><span>YOUR GOAL</span><strong>Win a rook.</strong>${pieceSVG('r','b','guide-rook')}</div>
    <div class="guide-card-copy"><h3><span>01</span> Read the goal</h3><p>The card tells you what to achieve. Your colour is shown above the board.</p></div>
   </li>
   <li>
    <div class="guide-art" aria-hidden="true"><div class="guide-mini-board">${Array.from({length:9},(_,i)=>`<span class="guide-tile${i===8?' guide-origin':i===1?' guide-destination':''}">${i===8?pieceSVG('n','w','guide-knight'):''}</span>`).join('')}<svg class="guide-move-arrow" viewBox="0 0 96 96"><path d="M80 63V16H49m7-6-7 6 7 6"/></svg></div></div>
    <div class="guide-card-copy"><h3><span>02</span> Make your move</h3><p>Click a piece, then a marked square. Your opponent replies automatically.</p></div>
   </li>
   <li>
    <div class="guide-art guide-review-art" aria-hidden="true"><span class="guide-explore-label">Explore the reply</span><div class="guide-playback"><span>←</span><i></i><i></i><i></i><span>→</span></div><span class="guide-review-caption">One move at a time</span></div>
    <div class="guide-card-copy"><h3><span>03</span> See why it works</h3><p>Tap <strong>Explore</strong> to walk through a reply. Return to try your puzzle again.</p></div>
   </li>
  </ol>
  <div class="guide-tools">
   <section><h3><span aria-hidden="true">✧</span> Need a nudge?</h3><div class="guide-hint-steps"><span><b>1</b> Your piece</span><span aria-hidden="true">→</span><span><b>2</b> Its destination</span></div><p>Ask once to highlight the piece. Ask again to reveal its square.</p></section>
   <section><h3><span aria-hidden="true">↔</span> Find your favourite view</h3><p><strong>Drag</strong> to turn the board. <br><strong>Scroll or pinch</strong> to zoom. <br><strong>Top view</strong> looks straight down.</p></section>
  </div>
  <details class="guide-details"><summary>Puzzles, timing & your streak <span aria-hidden="true">+</span></summary><div class="guide-detail-content">
   <section><h3>Choose your chapter</h3><p><strong>Opening</strong> teaches a plan. <strong>Middlegame</strong> and <strong>Endgame</strong> test tactics. <strong>Random</strong> mixes all three. Choose your difficulty on the left.</p></section>
   <section><h3>Take your time</h3><p>“Keep them coming” advances after <strong>10 seconds</strong> for openings or <strong>15 seconds</strong> for tactics. Exploring a tactical solution pauses the countdown.</p></section>
   <section><h3>A little winning streak</h3><p>Solve first try without hints to extend it. Hints, confirmed mistakes, and skips reset it. Unrefuted alternatives keep it intact; revealed solutions are practice.</p></section>
   <p class="guide-analysis-note">Opening studies follow prepared plans. Short tactical analysis can miss ideas; a different move is not automatically a mistake.</p>
  </div></details>
  <div class="keyboard-shortcuts" aria-label="Keyboard shortcuts"><span><kbd>H</kbd> Hint</span><span><kbd>F</kbd> Flip</span><span><kbd>N</kbd> Next</span><span><kbd>↑ ↓ ← →</kbd> Navigate</span><span><kbd>Enter</kbd> Select</span></div>
  <button class="primary-button modal-primary" id="begin-playing">Let’s play <span aria-hidden="true">→</span></button>
 `,{guide:true});
 $('#begin-playing').addEventListener('click',closeModal);
}
function guestbook(){
 openModal(`<p class="modal-eyebrow">A RECORD OF SMALL TRIUMPHS</p><h2 class="modal-heading">Your guestbook.</h2><div class="guestbook-grid"><div class="guestbook-stat"><strong>${saved.solved}</strong><span>PUZZLES SOLVED</span></div><div class="guestbook-stat"><strong>${saved.streak}</strong><span>CURRENT STREAK</span></div><div class="guestbook-stat"><strong>${saved.best}</strong><span>YOUR FINEST STREAK</span></div><div class="guestbook-stat"><strong>${saved.assisted}</strong><span>SOLVED WITH A HINT</span></div></div><p class="guestbook-footnote">Every good move deserves a little remembrance.<br>Your progress is saved in this browser.</p><button class="primary-button modal-primary" id="guestbook-return">Back to the playing room <span>→</span></button>`);
 $('#guestbook-return').addEventListener('click',closeModal);
}
function about(){
 const count=library?Object.values(library).reduce((n,a)=>n+a.length,0):2287;
 openModal(`<p class="modal-eyebrow">THE HOUSE NOTES</p><h2 class="modal-heading">A curious little place.</h2><p class="modal-copy">The Grand Gambit is an unhurried retreat for the tactically curious. A Grand Budapest–inspired house of rose-pink walls, gilded details, a Concierge Parade of porcelain bellboys, an Agatha-inspired queen, and pleasing possibilities.</p><p class="modal-copy">Our collection holds ${count.toLocaleString()} exercises: 30 original guided opening studies and 2,257 tactical puzzles from the <a href="https://database.lichess.org/#puzzles" target="_blank" rel="noopener">Lichess open database</a>, released under CC0. Opening studies begin on moves 2–5 with nearly all pieces on the board. They teach a specific playable plan with an explanation for every step. Choose Random to mix studies and tactics, or focus on one phase. Middlegame and Endgame use the source phase tags. Puzzles repeat only once your selected collection is exhausted.</p><p class="modal-copy">A gentle stroll: ratings 450–1099.<br>A little intrigue: ratings 1100–1699.<br>The grand challenge: ratings 1700–2400.<br>These are source tactical-puzzle ratings, not a rating of your play. Opening studies instead progress from one idea to two-step plans and three-step setups.</p><p class="modal-copy">Opening studies and explanations are original. General teaching reference: <a href="https://www.chess.com/article/view/learn-chess-opening-principles" target="_blank" rel="noopener">Chess.com’s opening principles</a>. The studies accept curated alternative lines; they do not evaluate every possible plan or claim that other legal moves are wrong.</p><p class="modal-copy">Tactical alternatives are checked locally with <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">Stockfish.js 19.0.1</a>. A short search guides the explanation; it cannot settle every alternative. <a href="./vendor/stockfish/LICENSE.txt" target="_blank" rel="noopener">GPL v3 license</a> · <a href="./vendor/stockfish/stockfish-source-v19.0.1.zip">Engine source</a> · <a href="./vendor/stockfish/nn-61e7af4bb97d.nnue">Network</a> · <a href="./vendor/stockfish/README.txt" target="_blank" rel="noopener">Build notes</a>.</p><p class="modal-copy">Move validation by <a href="https://github.com/jhlywa/chess.js" target="_blank" rel="noopener">chess.js</a> (<a href="./vendor/CHESS-LICENSE.txt" target="_blank" rel="noopener">BSD-2-Clause</a>). Original 3D house-set artwork, rendered with Three.js (<a href="./vendor/THREE-LICENSE.txt" target="_blank" rel="noopener">MIT license</a>). Progress is stored only in this browser.</p>`);
}
$('#board').addEventListener('click',event=>{if(drag?.moved)return;const square=event.target.closest('[data-square]')?.dataset.square;if(square)selectSquare(square);});
$('#board').addEventListener('keydown',event=>{
 const square=event.target.dataset.square;if(!square)return;
 const keys={ArrowRight:1,ArrowLeft:-1,ArrowDown:8,ArrowUp:-8};
 if(event.key in keys){event.preventDefault();const squares=boardSquares(),index=squares.indexOf(square),next=index+keys[event.key];if(next>=0&&next<64&&(!(Math.abs(keys[event.key])===1)||Math.floor(index/8)===Math.floor(next/8))){focusedSquare=squares[next];event.target.tabIndex=-1;const target=$(`[data-square="${focusedSquare}"]`);target.tabIndex=0;target.focus();houseSet?.setFocus(focusedSquare);}}
 if(event.key==='Escape'){if(review){leaveCoachReview();return;}selected=null;renderBoard();feedback('Select a piece to begin.');}
});
$('#board').addEventListener('pointerdown',event=>{
 if(houseSet&&!houseSet.lost)return;
 if(event.button!==0||!session?.isPlayerTurn||locked||review||$('#modal').open)return;
 const square=event.target.closest('[data-square]')?.dataset.square,p= square&&session.chess.get(square);if(!p||p.color!==session.player)return;
 drag={square,piece:p,x:event.clientX,y:event.clientY,moved:false,id:event.pointerId};
});
window.addEventListener('pointermove',event=>{
 if(!drag)return;if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<7)return;
 if(!drag.moved){drag.moved=true;selected=drag.square;renderBoard();const ghost=document.createElement('div');ghost.className='drag-ghost';ghost.innerHTML=pieceSVG(drag.piece.type,drag.piece.color,'drag');document.body.append(ghost);drag.ghost=ghost;$(`[data-square="${drag.square}"]`)?.classList.add('drag-source');}
 drag.ghost.style.left=event.clientX+'px';drag.ghost.style.top=event.clientY+'px';
});
window.addEventListener('pointerup',event=>{
 if(!drag)return;const current=drag;
 if(current.moved){const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-square]')?.dataset.square;current.ghost?.remove();if(target&&target!==current.square)selectSquare(target);else renderBoard();setTimeout(()=>{if(drag===current)drag=null;},0);}else drag=null;
});
window.addEventListener('pointercancel',()=>{drag?.ghost?.remove();drag=null;if(session)renderBoard();});
const paradeDescriptions={p:'The bellboy pawn: a pillbox cap, brass buttons, and Zero’s little pencil moustache.',r:'The luggage-tower rook: sturdy battlements, arched brass handles, and a tiny hotel doorway.',n:'The knight: a jaunty hotel horse with a pillbox cap, curled mane, and a brass bridle.',b:'The bishop: a tall buttoned coat and an extravagantly tilted, slotted mitre.',q:'Agatha’s queen: a tailored gown and apron, fine woven braids, and a delicate pearl-tipped tiara framing a little rose pastry.',k:'The concierge king: a plum lapelled coat, curled moustache, and a grand gold cross.'};
$('#set-open').addEventListener('click',()=>{
 openModal(`<p class="modal-eyebrow">THE CONCIERGE PARADE · EST. 1932</p><h2 class="modal-heading">Quite the characters.</h2><div class="set-choices" role="group" aria-label="Choose a piece to inspect">${Object.entries(names).map(([type,name])=>`<button data-inspect="${type}" aria-pressed="${type==='p'}">${name[0].toUpperCase()+name.slice(1)}</button>`).join('')}</div><div id="set-inspector"></div><p class="inspector-caption">IVORY PORCELAIN · AUBERGINE ENAMEL · BRUSHED GOLD</p><p class="modal-copy set-description" id="set-description" aria-live="polite"></p><p class="inspector-help">Drag to turn the pieces in your hand.</p>`);
 const el=$('#set-inspector');let inspector;try{if(houseSet&&!houseSet.lost)inspector=houseSet.showInspector(el);}catch{el.replaceChildren();}
 const inspect=type=>{$('#set-description').textContent=paradeDescriptions[type];document.querySelectorAll('[data-inspect]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.inspect===type)));if(inspector)inspector.select(type);else el.innerHTML=pieceSVG(type,'w','inspect-white')+pieceSVG(type,'b','inspect-black');};
 document.querySelectorAll('[data-inspect]').forEach(b=>b.addEventListener('click',()=>inspect(b.dataset.inspect)));inspect('p');
});
$('#reset-camera').addEventListener('click',()=>houseSet?.resetView());$('#top-camera').addEventListener('click',()=>houseSet?.topView());$('#zoom-in').addEventListener('click',()=>houseSet?.zoom(-1.2));$('#zoom-out').addEventListener('click',()=>houseSet?.zoom(1.2));
$('#hint-button').addEventListener('click',hint);$('#next-button').addEventListener('click',()=>nextPuzzle());$('#skip-button').addEventListener('click',skip);$('#solution-button').addEventListener('click',reveal);$('#replay-button').addEventListener('click',replay);$('#flip-board').addEventListener('click',flip);
$('#coach-explore').addEventListener('click',startCoachReview);$('#coach-prev').addEventListener('click',()=>setReviewPly(review.ply-1));$('#coach-next').addEventListener('click',()=>setReviewPly(review.ply+1));$('#coach-return').addEventListener('click',leaveCoachReview);
$('#auto-toggle').addEventListener('click',()=>{saved.auto=!saved.auto;renderSettings();persist();clearTimeout(advanceTimer);if(session?.done){$('#next-button').innerHTML='Another little intrigue <span>→</span>';if(saved.auto)startAdvance();}});
$('#sound-toggle').addEventListener('click',()=>{saved.sound=!saved.sound;renderSettings();persist();if(saved.sound)sound();toast(saved.sound?'A little sound, for the atmosphere.':'The quiet room. Sound is off.');});
$('#difficulty').addEventListener('change',event=>{if(!library)return;saved.level=event.target.value;renderSettings();nextPuzzle({initial:true});toast(paceDescriptions[saved.level]);});
$('#phase').addEventListener('change',event=>{if(!library)return;saved.phase=event.target.value;renderSettings();nextPuzzle({initial:true});toast(saved.phase==='random'?'All three chapters, shuffled together.':phaseLabels[saved.phase]+' puzzles · '+phaseDescriptions[saved.phase]);});
$('.nav-link.active').addEventListener('click',()=>{$('#board').scrollIntoView({behavior:'smooth',block:'center'});$('[data-square][tabindex="0"]')?.focus({preventScroll:true});});
$('.session-stats').setAttribute('role','button');$('.session-stats').setAttribute('tabindex','0');$('.session-stats').setAttribute('aria-label','Open your guestbook and progress');$('.session-stats').addEventListener('click',guestbook);$('.session-stats').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();guestbook();}});
$('#guide-open').addEventListener('click',guide);$('#guestbook-open').addEventListener('click',guestbook);$('#about-open').addEventListener('click',about);$('#modal-close').addEventListener('click',closeModal);
$('#modal').addEventListener('click',event=>{if(event.target===$('#modal')){const rect=$('#modal').getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeModal();}});
document.addEventListener('keydown',event=>{if($('#modal').open||event.ctrlKey||event.metaKey||event.altKey||event.target.matches('input,select,textarea')||event.repeat)return;switch(event.key.toLowerCase()){case'h':event.preventDefault();hint();break;case'f':event.preventDefault();flip();break;case'n':event.preventDefault();if(session&&!locked)session.done?nextPuzzle():skip();break;}});
async function init(){
 renderSettings();renderStats();
 try{
  const responses=await Promise.all([fetch('./puzzles.json'),fetch('./openings.json?v=opening-feedback')]);if(responses.some(response=>!response.ok))throw new Error('Puzzle collection could not be loaded');
  const [tactics,openings]=await Promise.all(responses.map(response=>response.json()));library=assembleCollections(tactics,openings);
  for(const [level,puzzles] of Object.entries(library)){const valid=new Set(puzzles.map(p=>p.id));saved.seen[level]=saved.seen[level].filter(id=>valid.has(id));}
  const active=saved.active,puzzle=active&&puzzlePool(library[saved.level],saved.phase).find(p=>p.id===active.id);
  if(puzzle){
   try{session=new PuzzleSession(puzzle,active.played||[]);assisted=!!active.assisted;hadMistake=!!active.hadMistake;revealed=!!active.revealed;counted=!!active.counted;hintLevel=Math.max(0,Math.min(2,(active.hintLevel||0)-(active.hintVersion===2?0:1)));flipped=!!active.flipped;round=active.round||saved.visits||1;lastMove=session.played.length?moveObject(session.played.at(-1)):moveObject(puzzle.setup);
    updatePuzzleHeading();showInitialNote();renderBoard();renderMoves();renderActions();
    if(session.done)complete({restore:true});else if(revealed){locked=true;const step=()=>{if(session.puzzle.lesson&&session.isPlayerTurn)showInitialNote();const move=session.revealStep();lastMove=move;renderBoard(move?.to);renderMoves();persist();if(session.done)complete();else later(step,900);};later(step,700);}else if(!session.isPlayerTurn){locked=true;renderActions();feedback('Your opponent is considering…','busy');later(playReply,650);}else feedback('Welcome back. Your next good move awaits.');
   }catch{saved.active=null;nextPuzzle({initial:true});}
  }else nextPuzzle({initial:true});
 }catch(error){console.error(error);$('#board').innerHTML='<div class="loading-board">Your table needs a moment.</div>';feedback('The puzzle collection could not load. Refresh to try again.','error');$('#hint-button').disabled=true;$('#solution-button').disabled=true;$('#skip-button').disabled=true;}
}
init();
import('./set3d.js?v=concierge-facing').then(({HouseSet})=>{try{houseSet=new HouseSet($('#board'),{onSquare:selectSquare});$('#camera-controls').hidden=false;$('#camera-help').hidden=false;if(session)renderBoard();}catch(error){console.warn('3D rendering unavailable. Using the illustrated house set.',error);$('#set-open').title='View the illustrated house set';}}).catch(error=>console.warn('The illustrated set is active.',error));
