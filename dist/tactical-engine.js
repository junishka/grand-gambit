// Stockfish runs in an isolated worker and downloads only when analysis is needed.
export function parseEngineInfo(line){
 const match=line.match(/\bscore (cp|mate) (-?\d+)/),pv=line.match(/\bpv (.+)$/),depth=line.match(/\bdepth (\d+)/);
 if(!match||!pv||/\b(?:upperbound|lowerbound)\b/.test(line))return null;
 return {score:{kind:match[1],value:Number(match[2])},pv:pv[1].trim().split(/\s+/),depth:Number(depth?.[1]||0)};
}

export class TacticalEngine{
 constructor(workerFactory=()=>new Worker(new URL('./vendor/stockfish/stockfish-19-lite-single.js',import.meta.url))){this.workerFactory=workerFactory;this.generation=0;}
 init(){
  if(this.ready)return this.ready;
  this.ready=new Promise((resolve,reject)=>{
   this.readyReject=reject;this.worker=this.workerFactory();const worker=this.worker;
   this.timer=setTimeout(()=>this.fail(new Error('Engine startup timed out')),20000);
   this.worker.onerror=()=>{if(this.worker===worker)this.fail(new Error('Chess analysis could not start'));};
   this.worker.onmessage=event=>{
    if(this.worker!==worker)return;
    for(const line of String(event.data).split('\n')){
     if(line==='uciok'){this.worker.postMessage('setoption name Hash value 16');this.worker.postMessage('isready');}
     if(line==='readyok'){clearTimeout(this.timer);this.readyReject=null;resolve();}
     if(!this.pending)continue;
     const info=parseEngineInfo(line);if(info)this.pending.info=info;
     if(line.startsWith('bestmove ')){
      const pending=this.pending;this.pending=null;clearTimeout(this.timer);
      if(pending.info)pending.resolve(pending.info);else pending.reject(new Error('No reliable analysis returned'));
     }
    }
   };
   this.worker.postMessage('uci');
  });
  return this.ready;
 }
 fail(error){clearTimeout(this.timer);this.readyReject?.(error);this.pending?.reject(error);this.pending=null;this.readyReject=null;this.worker?.terminate();this.worker=null;this.ready=null;}
 cancel(){this.generation++;this.fail(new Error('Analysis cancelled'));}
 async search(fen,move,{milliseconds=800,depth=18}={}){
  const generation=this.generation;
  await this.init();
  if(this.generation!==generation)throw new Error('Analysis cancelled');
  if(this.pending)throw new Error('An analysis is already running');
  return new Promise((resolve,reject)=>{
   this.pending={resolve,reject,info:null};
   this.timer=setTimeout(()=>this.fail(new Error('Analysis timed out')),10000);
   this.worker.postMessage('position fen '+fen);
   this.worker.postMessage(`go depth ${depth} movetime ${milliseconds} searchmoves ${move}`);
  });
 }
 async compare(fen,expected,attempted){
  const generation=this.generation;
  const reference=await this.search(fen,expected);
  if(this.generation!==generation)throw new Error('Analysis cancelled');
  const result=await this.search(fen,attempted);
  if(this.generation!==generation)throw new Error('Analysis cancelled');
  return {reference,attempted:result};
 }
}
