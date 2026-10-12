import fs from 'node:fs';
import {Chess} from '../dist/vendor/chess.js';

// Original guided exercises. These teach a stated plan, not a unique engine-best move.
const step=(title,description,explanation)=>({title,description,explanation,hint:explanation});
const lessons={gentle:[],classic:[],grand:[]};
const add=(level,id,name,setup,line,steps,summary)=>lessons[level].push({id,name,setup,line,steps,summary});

add('gentle','first-knight','Open Game','e4 e5','Nf3',[
 step('Develop with purpose.','Bring your kingside knight toward the centre, attacking Black’s e-pawn.','The knight develops while attacking e5 and helping control d4.')],'A developing move can improve your position and create a threat at the same time.');
add('gentle','defend-develop','Open Game','e4 e5 Nf3','Nc6',[
 step('Defend and develop.','Protect your e-pawn by bringing the queenside knight into the game.','The knight defends e5 and controls the central d4 square.')],'Defending a pawn with a developing move keeps your opening moving forward.');
add('gentle','italian-bishop','Italian Game','e4 e5 Nf3 Nc6','Bc4',[
 step('Aim at the weak point.','Develop your light-squared bishop onto the diagonal aimed at f7.','The bishop joins the game, eyes f7, and clears the way for kingside castling.')],'The Italian bishop combines central activity with pressure near the enemy king.');
add('gentle','white-castle','Italian Game','e4 e5 Nf3 Nc6 Bc4 Bc5','O-O',[
 step('Castle to safety.','Your kingside pieces are developed. Move your king to safety with short castling.','Castling shelters the king and brings the h-rook toward the centre.')],'Development has made castling possible. Your king is safer and your rook is more active.');
add('gentle','queens-gambit','Queen’s Gambit','d4 d5','c4',[
 step('Challenge the centre.','Use your c-pawn to challenge Black’s pawn on d5.','The c-pawn attacks d5 without giving up your own d-pawn’s central foothold.')],'The Queen’s Gambit puts immediate pressure on Black’s central pawn.');
add('gentle','london-bishop','London System','d4 d5 Nf3 Nf6','Bf4',[
 step('Free the bishop first.','Develop the dark-squared bishop to f4 before the e-pawn closes its path.','Developing the bishop first keeps it outside the future e3–d4 pawn chain.')],'Move the bishop before building the pawn chain around it.');
add('gentle','caro-centre','Caro–Kann Defence','e4 c6 d4','d5',[
 step('Strike at the centre.','Your c-pawn has prepared the break. Advance the d-pawn two squares to challenge e4.','The c6 pawn supports a central d5 pawn.')],'The Caro–Kann uses a supporting pawn move before challenging the centre.');
add('gentle','french-centre','French Defence','e4 e6 d4','d5',[
 step('Build a central foothold.','Use the support of your e-pawn to advance the d-pawn and challenge White’s centre.','The e6 pawn supports d5, where the d-pawn attacks e4.')],'The French Defence builds its central counterplay around the d5 pawn.');
add('gentle','fianchetto','King’s Indian Defence','d4 Nf6 c4 g6 Nc3','Bg7',[
 step('Use the long diagonal.','Complete your kingside fianchetto by developing the bishop behind the g-pawn.','The bishop looks along the long diagonal and clears f8 for castling.')],'A fianchetto develops the bishop while preparing a sheltered home for the king.');
add('gentle','queens-knight','Queen’s Gambit Declined','d4 d5 c4 e6 Nc3','Nf6',[
 step('Reinforce the centre.','Develop your kingside knight toward the centre to support d5.','The knight supports the central pawn and begins preparing kingside castling.')],'Central support and development can be achieved with the same move.');
add('gentle','four-knights','Four Knights Game','e4 e5 Nc3 Nf6','Nf3',[
 step('Bring out the other knight.','Develop your kingside knight toward the centre instead of moving the queen early.','Both knights now influence central squares, and the kingside bishop can develop next.')],'Use your minor pieces to establish activity before bringing the queen into play.');
add('gentle','ask-bishop','Ruy Lopez','e4 e5 Nf3 Nc6 Bb5','a6',[
 step('Question the bishop.','Use the a-pawn to ask White’s bishop to retreat or exchange itself.','The pawn attacks the bishop on b5 and makes White choose where it belongs.')],'This is the Morphy Defence: a useful pawn move with an immediate purpose.');

add('classic','italian-safety','Italian Game','e4 e5 Nf3 Nc6','Bc4 Bc5 O-O',[
 step('Develop the Italian bishop.','Put your light-squared bishop on the diagonal aimed at f7.','The bishop becomes active and frees the kingside castling route.'),
 step('Finish with king safety.','Both kingside minor pieces are out. Castle short before starting an attack.','Castling puts the king behind its pawns and activates the rook.')],'Develop a bishop with purpose, then use the cleared back rank to castle.');
add('classic','italian-break','Italian Game','e4 e5 Nf3 Nc6 Bc4 Bc5','c3 Nf6 d4',[
 step('Prepare a central break.','Advance your c-pawn one square so it can support a d-pawn push.','A pawn on c3 supports d4 and gives the centre a second defender.'),
 step('Claim the centre.','Now advance the d-pawn two squares, supported by your c-pawn.','The d-pawn challenges e5 and attacks the bishop on c5.')],'Prepare a pawn break before playing it; central expansion can also gain time against a piece.');
add('classic','scotch','Scotch Game','e4 e5 Nf3 Nc6','d4 exd4 Nxd4',[
 step('Open the centre.','Challenge Black’s e-pawn by advancing your d-pawn two squares.','The d-pawn directly contests Black’s central foothold.'),
 step('Recapture with a knight.','Recover the pawn with your developed knight, keeping your queen at home.','The knight takes a central post while the queen remains safe.')],'The Scotch opens central lines and places a knight in the centre.');
add('classic','open-sicilian','Open Sicilian','e4 c5 Nf3 d6','d4 cxd4 Nxd4',[
 step('Challenge the Sicilian.','Advance your d-pawn two squares to open the centre against the c-pawn.','The central advance creates room for rapid development.'),
 step('Occupy the central outpost.','Recapture the pawn with your kingside knight.','The knight recaptures without exposing the queen.')],'The Open Sicilian trades a central pawn for activity and open lines.');
add('classic','caro-space','Caro–Kann Advance','e4 c6 d4 d5','e5 Bf5 Nf3',[
 step('Gain central space.','Advance your attacked e-pawn one square to establish a pawn chain.','Advancing e5 gains space and fixes the central pawn structure.'),
 step('Develop behind the centre.','Bring your kingside knight toward the centre to support your pawn chain.','The knight supports d4 and helps prepare castling.')],'After gaining space, bring pieces out to support the centre you have built.');
add('classic','french-chain','French Advance','e4 e6 d4 d5','e5 c5 c3',[
 step('Build the pawn chain.','Advance the e-pawn to gain space and keep it supported by d4.','The pawn chain gains space but makes d4 an important base to defend.'),
 step('Support the chain’s base.','Black is attacking d4. Use your c-pawn to reinforce that pawn.','The c3 pawn adds support to d4, the base of the chain.')],'A pawn chain is strongest when its base is supported against counterplay.');
add('classic','qg-knights','Queen’s Gambit Declined','d4 d5 c4 e6','Nc3 Nf6 Nf3',[
 step('Increase central pressure.','Develop the queenside knight toward the centre, adding pressure to d5.','The knight on c3 attacks d5 and supports e4.'),
 step('Complete the knight pair.','Develop your kingside knight toward the centre to support d4.','Both knights now help the central struggle.')],'Develop both knights to useful squares before spending time on queen moves.');
add('classic','kings-indian-centre','King’s Indian Defence','d4 Nf6 c4 g6 Nc3 Bg7','e4 d6 Nf3',[
 step('Build a broad centre.','Occupy e4 with your e-pawn while Black develops on the flank.','The c3 knight supports the central pawn advance.'),
 step('Support your space.','Develop your kingside knight to support d4 and prepare castling.','The knight helps hold the centre while the remaining kingside pieces develop.')],'Space is useful when your pieces can support it.');
add('classic','london-chain','London System','d4 d5 Nf3 Nf6','Bf4 e6 e3',[
 step('Develop before closing.','Bring the dark-squared bishop to f4 before moving the e-pawn.','The bishop escapes before the pawn chain closes its diagonal.'),
 step('Build the supporting chain.','Advance your e-pawn one square, supporting d4 and opening the other bishop.','The e3 pawn reinforces d4 and frees the f1 bishop.')],'The London develops its bishop outside a compact central pawn chain.');
add('classic','ruy-safety','Ruy Lopez','e4 e5 Nf3 Nc6 Bb5 a6','Ba4 Nf6 O-O',[
 step('Keep the bishop active.','Retreat the attacked bishop along its diagonal to a4.','The bishop keeps pressure on the c6 knight while avoiding the pawn attack.'),
 step('Put the king first.','Castle kingside while your opponent develops another piece.','Castling improves king safety and brings a rook closer to the central files.')],'Preserve useful pieces, then complete king safety before making further plans.');

add('grand','two-knights','Italian Game · Black’s development','e4 e5 Nf3','Nc6 Bc4 Nf6 d3 Bc5',[
 step('Defend while developing.','Defend e5 with your queenside knight.','The knight both protects the centre and enters the game.'),
 step('Counterattack the centre.','Develop your kingside knight toward White’s e-pawn.','The knight attacks e4 rather than merely making a defensive move.'),
 step('Activate the bishop.','Develop your dark-squared bishop onto the diagonal aimed at f2.','The bishop joins the central fight and clears the castling path.')],'Black has developed three minor pieces with central purpose and is ready to castle.');
add('grand','dragon','Sicilian Dragon','e4 c5 Nf3 d6 d4 cxd4 Nxd4','Nf6 Nc3 g6 Be3 Bg7',[
 step('Attack the central pawn.','Develop your kingside knight toward White’s pawn on e4.','Pressure on e4 encourages White to defend the centre.'),
 step('Prepare the fianchetto.','Advance your g-pawn one square to make a home for the bishop.','The pawn move opens g7 for the dark-squared bishop.'),
 step('Complete the Dragon setup.','Develop the bishop behind the g-pawn onto the long diagonal.','The bishop becomes active and the king is ready to castle.')],'The Dragon pairs central pressure from the knight with a bishop on the long diagonal.');
add('grand','french-pressure','French Advance · Black’s counterplay','e4 e6 d4 d5 e5','c5 c3 Nc6 Nf3 Qb6',[
 step('Attack the pawn-chain base.','Challenge White’s d4 pawn with your c-pawn.','Attacking d4 undermines the support for the advanced e5 pawn.'),
 step('Add another attacker.','Develop your queenside knight toward the centre, increasing pressure on d4.','The knight joins the c-pawn’s attack on the chain’s base.'),
 step('Build pressure on d4.','Place your queen on b6, where it adds pressure to d4 and b2.','Here the queen has a concrete job: increasing pressure on White’s pawn structure.')],'Coordinate a pawn, knight, and queen against the base of the opposing pawn chain.');
add('grand','caro-bishop','Caro–Kann Advance · Black’s setup','e4 c6 d4 d5 e5','Bf5 Nf3 e6 Be2 c5',[
 step('Release the light bishop.','Develop the c8 bishop to f5 before closing the diagonal with your e-pawn.','The bishop escapes the pawn chain before it forms.'),
 step('Reinforce your foothold.','Advance the e-pawn one square to support d5 and free the other bishop.','The e6 pawn supports the centre without trapping the already-developed bishop.'),
 step('Challenge White’s centre.','Advance the c-pawn again to attack White’s d4 pawn.','This pawn break challenges the base of White’s central chain.')],'Develop the bishop, support your centre, then strike at the opposing pawn chain.');
add('grand','qgd-castle','Queen’s Gambit Declined · King safety','d4 d5 c4 e6 Nc3','Nf6 Nf3 Be7 Bg5 O-O',[
 step('Develop a central defender.','Develop your kingside knight toward the centre to reinforce d5.','The knight supports d5 and clears g8.'),
 step('Clear the king’s route.','Develop your dark-squared bishop to the compact square e7.','The bishop clears f8, completing the castling route.'),
 step('Complete king safety.','Castle kingside now that the route is clear.','The king reaches safety without moving its protective pawns.')],'Develop the kingside pieces in sequence, then castle before the central fight intensifies.');
add('grand','kid-castle','King’s Indian · Classical setup','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6','Nf3 O-O Be2 e5 O-O',[
 step('Support the central pawns.','Develop your kingside knight toward the centre to support d4.','The knight supports your broad pawn centre and clears g1.'),
 step('Prepare short castling.','Develop the light-squared bishop to e2 behind your central pawns.','The bishop clears f1 without blocking the central pawns.'),
 step('Secure the king.','Black has challenged the centre. Castle kingside before it opens.','Castling moves the king away from the central files.')],'Support your central space with development and king safety.');
add('grand','accelerated-dragon','Accelerated Dragon','e4 c5 Nf3 Nc6 d4 cxd4 Nxd4','g6 Nc3 Bg7 Be3 Nf6',[
 step('Prepare the long diagonal.','Advance your g-pawn one square to prepare a kingside fianchetto.','The pawn clears g7 for the bishop without committing the d-pawn.'),
 step('Develop the bishop.','Place your dark-squared bishop behind the g-pawn.','The bishop influences the centre from the long diagonal.'),
 step('Bring out the last knight.','Develop your kingside knight toward White’s e4 pawn.','The knight attacks e4 and clears the way for castling.')],'Coordinate the fianchettoed bishop and knights while keeping the d-pawn flexible.');
add('grand','nimzo','Nimzo–Indian Defence','d4 Nf6 c4 e6 Nc3','Bb4 e3 O-O Bd3 d5',[
 step('Pin the central knight.','Develop your dark-squared bishop to b4, pinning the c3 knight to the king.','The pin limits a piece that would otherwise support an e4 advance.'),
 step('Secure your own king.','Castle kingside before challenging the centre with another pawn.','The king moves to safety while the bishop maintains its pin.'),
 step('Establish central control.','Advance your d-pawn two squares to contest the centre.','The d5 pawn claims central space with support from e6 and the knight.')],'Restrict the opponent’s central support, castle, and then build your own foothold.');

// The player sees a strategic objective. Concrete moves are reserved for hints.
const goals={
 develop:step('Get your pieces into play.','Improve your development and increase your influence over the centre.','Active pieces give you more useful choices in the centre.'),
 defend:step('Secure your centre.','Keep your central foothold intact while improving your position.','A well-supported centre gives the rest of your army time to develop.'),
 prepareKing:step('Prepare king safety.','Improve your development so your king can reach shelter soon.','Clearing the back rank prepares a safer home for the king.'),
 king:step('Protect your king.','Give your king a safer home before the central struggle intensifies.','A sheltered king lets your other pieces become more active.'),
 challenge:step('Challenge the centre.','Contest your opponent’s central foothold instead of allowing it to settle undisturbed.','Central pressure makes it harder for the opponent to develop freely.'),
 freedom:step('Avoid a cramped position.','Give your pieces room to work before fixing your pawn structure.','Developing outside a pawn chain prevents your own pawns from restricting a piece.'),
 distant:step('Improve long-range control.','Bring a waiting piece into play so it influences the centre from a distance.','Long-range activity can influence the centre without occupying it.'),
 tempo:step('Challenge an active piece.','Make your opponent respond to a threat while improving your own setup.','A useful threat can gain time for the rest of your development.'),
 prepareCentre:step('Prepare your central play.','Strengthen your position before committing to a larger struggle in the centre.','Supporting the centre first makes your next developing move more effective.'),
 control:step('Strengthen central control.','Increase your presence in the middle with the support you have prepared.','Pawns and pieces work best when they support one another in the centre.'),
 open:step('Open the central struggle.','Challenge the opposing central pawn and create room for your pieces.','A central exchange can open useful lines for development.'),
 recover:step('Recover the centre efficiently.','Restore the material balance while improving a piece’s activity and keeping your queen sheltered.','An active recapture can recover material without exposing the queen.'),
 space:step('Claim central space.','Gain room in the middle and make it harder for your opponent’s pieces to find good squares.','Extra space is useful when your pieces can support the pawns that claim it.'),
 support:step('Support your central space.','Strengthen the foothold you have built before making another commitment.','A broad centre needs support to withstand counterplay.'),
 chain:step('Protect the pawn-chain base.','Your opponent is attacking the foundation of your centre. Reinforce it.','Supporting the base keeps the entire pawn chain more stable.'),
 coordinate:step('Coordinate your development.','Bring more of your army into the game so your pieces share the central work.','Coordinated development is stronger than relying on one active piece.'),
 reinforce:step('Reinforce your foothold.','Strengthen your central structure while keeping useful routes open for your pieces.','A compact, supported pawn structure gives your developing pieces a stable base.'),
 preserve:step('Preserve your activity.','Answer the threat to your developed piece while keeping it useful.','A retreat can preserve activity rather than surrender it.'),
 attackChain:step('Undermine the centre.','Put pressure on the base of your opponent’s pawn chain.','The base supports the advanced pawns, so attacking it challenges the whole structure.'),
 pressure:step('Increase central pressure.','Bring another attacker into the central struggle. Make your pieces work together.','Coordinated pressure forces the opponent to spend more effort defending the centre.'),
 room:step('Make room for development.','Create a useful route into the game for a piece still waiting on the back rank.','A purposeful pawn move can open a route for development.'),
 restrict:step('Limit central counterplay.','Use development to make it harder for your opponent to expand in the centre.','Restricting a central defender can limit the opponent’s pawn advances.')
};
const plans={
 'first-knight':['develop'],'defend-develop':['defend'],'italian-bishop':['develop'],'white-castle':['king'],
 'queens-gambit':['challenge'],'london-bishop':['freedom'],'caro-centre':['challenge'],'french-centre':['challenge'],
 'fianchetto':['distant'],'queens-knight':['defend'],'four-knights':['develop'],'ask-bishop':['tempo'],
 'italian-safety':['prepareKing','king'],'italian-break':['prepareCentre','control'],'scotch':['open','recover'],
 'open-sicilian':['open','recover'],'caro-space':['space','develop'],'french-chain':['space','chain'],
 'qg-knights':['develop','coordinate'],'kings-indian-centre':['space','support'],'london-chain':['freedom','reinforce'],
 'ruy-safety':['preserve','king'],'two-knights':['defend','develop','prepareKing'],'dragon':['develop','room','prepareKing'],
 'french-pressure':['attackChain','pressure','pressure'],'caro-bishop':['freedom','reinforce','attackChain'],
 'qgd-castle':['develop','prepareKing','king'],'kid-castle':['develop','prepareKing','king'],
 'accelerated-dragon':['room','develop','develop'],'nimzo':['restrict','king','challenge']
};
// Reviewed playable branches with the same strategic objectives at each step.
// Replies belong to the chosen branch; the player is not forced back to the original line.
const alternatives={
 'first-knight':['Nc3'],'defend-develop':['d6'],'italian-bishop':['Bb5','Nc3'],
 'queens-gambit':['Nc3'],'london-bishop':['Bg5'],'queens-knight':['c6'],'four-knights':['Bc4'],
 'italian-safety':['Bb5 Nf6 O-O','Be2 Bc5 O-O'],'italian-break':['d3 Nf6 Nc3'],
 'caro-space':['e5 Bf5 Bd3','e5 Bf5 Be2'],'french-chain':['e5 c5 Nf3'],
 'qg-knights':['Nf3 Nf6 Nc3'],'kings-indian-centre':['e4 d6 f3'],'london-chain':['Bg5 e6 e3'],
 'ruy-safety':['Bc4 Nf6 O-O'],'two-knights':['Nc6 Bc4 Bc5 d3 Nf6'],
 'dragon':['Nf6 Nc3 e6 Be3 Be7'],'french-pressure':['c5 c3 Qb6 Nf3 Nc6'],
 'caro-bishop':['Bg4 Nf3 e6 Be2 c5'],'qgd-castle':['Be7 Nf3 Nf6 Bg5 O-O'],
 'kid-castle':['Be2 O-O Nf3 e5 O-O'],'accelerated-dragon':['e6 Nc3 Nf6 Be3 Bb4'],
 'nimzo':['Bb4 e3 O-O Bd3 c5']
};
const names={
 'italian-bishop':'Open Game · Active pieces','queens-gambit':'Queen’s Pawn Game · Central pressure',
 'london-bishop':'Queen’s Pawn Game · Free development','four-knights':'Open Game · Minor-piece development',
 'italian-safety':'Open Game · Development & safety','london-chain':'Queen’s Pawn Game · A flexible structure',
 'dragon':'Sicilian · Prepare king safety','accelerated-dragon':'Sicilian · Flexible development'
};
const summaries={
 'italian-bishop':'An active minor piece helps control the centre while the rest of your army develops.',
 'queens-gambit':'Central pressure makes your opponent work to maintain their foothold.',
 'queens-knight':'A secure centre gives your remaining pieces time to develop.',
 'london-bishop':'Keeping a piece outside the pawn chain preserves its future activity.',
 'london-chain':'Free development and a compact central structure can reinforce one another.',
 'italian-break':'Supporting the centre and developing pieces can go hand in hand.',
 'dragon':'Central pressure and coordinated development prepare your king for safety.',
 'accelerated-dragon':'Choose a coherent setup: give your pieces useful roles while preserving central flexibility.'
};
const output={};
for(const [level,entries] of Object.entries(lessons))output[level]=entries.map(entry=>{
 const board=new Chess();let last;
 for(const san of entry.setup.split(' '))last=board.move(san);
 const fen=board.fen();
 const variationSans=[entry.line,...alternatives[entry.id]||[]];
 const variations=variationSans.map(line=>{const position=new Chess(fen);return line.split(' ').map(san=>{const move=position.move(san);return move.from+move.to+(move.promotion||'');});});
 const moves=variations[0];
 if(entry.steps.length!==Math.ceil(moves.length/2))throw new Error('Missing lesson step: '+entry.id);
 return {id:'opening-study-'+entry.id,fen,moves,variations,themes:['opening'],setup:last.from+last.to+(last.promotion||''),
  lesson:{name:names[entry.id]||entry.name,steps:plans[entry.id].map(key=>({...goals[key],focus:key})),summary:summaries[entry.id]||entry.summary,setupSan:entry.setup,lineSan:entry.line,variationSans}};
});
fs.writeFileSync(new URL('../dist/openings.json',import.meta.url),JSON.stringify(output));
console.log('Prepared guided openings:',Object.fromEntries(Object.entries(output).map(([k,v])=>[k,v.length])));
