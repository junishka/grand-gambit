import * as THREE from './vendor/three.module.js';

const profile = (pts) => new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),64);
const baseProfile=[[0,0],[.54,0],[.62,.04],[.65,.12],[.64,.18],[.56,.23],[.56,.3],[.5,.35],[.46,.37]];
const bodies={
 p:[[.43,.36],[.4,.43],[.31,.5],[.22,.67],[.19,.92],[.23,1.09],[.32,1.13],[.32,1.21],[.22,1.27],[0,1.27]],
 r:[[.46,.36],[.43,.46],[.32,.52],[.29,1.05],[.34,1.13],[.42,1.18],[.42,1.28],[.39,1.33],[.42,1.8],[0,1.8]],
 n:[[.46,.36],[.43,.44],[.36,.49],[.32,.57],[.33,.64],[0,.64]],
 b:[[.46,.36],[.42,.45],[.32,.53],[.22,.88],[.18,1.18],[.24,1.33],[.35,1.37],[.35,1.44],[.27,1.49],[0,1.49]],
 q:[[.46,.36],[.43,.46],[.31,.55],[.23,.88],[.18,1.18],[.22,1.45],[.34,1.48],[.34,1.57],[.27,1.65],[.36,1.86],[.46,2.1],[0,2.1]],
 k:[[.46,.36],[.43,.46],[.31,.55],[.23,.88],[.18,1.18],[.22,1.47],[.36,1.52],[.36,1.6],[.28,1.65],[.43,1.84],[.38,2.02],[.22,2.13],[0,2.13]]
};
const bodyMaterials={
 w:new THREE.MeshPhysicalMaterial({color:0xffedce,roughness:.24,metalness:.05,clearcoat:.75,clearcoatRoughness:.22}),
 b:new THREE.MeshPhysicalMaterial({color:0x682d52,roughness:.25,metalness:.08,clearcoat:.9,clearcoatRoughness:.2})
};
const gold=new THREE.MeshStandardMaterial({color:0xcaa159,metalness:.72,roughness:.27});
const eye=new THREE.MeshStandardMaterial({color:0x221521,roughness:.3});
function mesh(geometry,material,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;}
function ring(parent,radius,y,tube=.026){const t=mesh(new THREE.TorusGeometry(radius,tube,8,64),gold,parent,0,y);t.rotation.x=Math.PI/2;return t;}
function makePiece(type,color){
 const g=new THREE.Group(),m=bodyMaterials[color];
 mesh(profile(baseProfile),m,g);mesh(profile(bodies[type]),m,g);
 ring(g,.615,.19,.024);ring(g,.49,.355,.022);
 if(type==='p'){
  mesh(new THREE.SphereGeometry(.34,40,24),m,g,0,1.53);ring(g,.31,1.18,.018);
 }else if(type==='r'){
  ring(g,.39,1.34,.025);ring(g,.43,1.73,.022);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;const battlement=mesh(new THREE.BoxGeometry(.22,.26,.21),m,g,Math.sin(a)*.32,1.9,Math.cos(a)*.32);battlement.rotation.y=a;}
 }else if(type==='b'){
  const head=new THREE.Group();g.add(head);head.position.y=1.47;
  const geo=profile([[0,0],[.21,.03],[.31,.17],[.34,.3],[.29,.44],[.17,.6],[.045,.76],[0,.79]]);
  mesh(geo,m,head);
  // A dark, inset diagonal band creates the bishop's distinctive mitre slit.
  const slit=mesh(new THREE.BoxGeometry(.065,.34,.027),color==='w'?new THREE.MeshStandardMaterial({color:0xb39b76}):new THREE.MeshStandardMaterial({color:0x31192e}),head,.02,.43,.302);slit.rotation.z=-.48;
  mesh(new THREE.SphereGeometry(.075,20,12),gold,g,0,2.31);ring(g,.34,1.405,.02);
 }else if(type==='q'){
  ring(g,.34,1.54,.025);ring(g,.4,2.02,.024);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const x=Math.sin(a)*.4,z=Math.cos(a)*.4;mesh(new THREE.SphereGeometry(.072,20,14),gold,g,x,2.22,z);const spike=mesh(new THREE.ConeGeometry(.095,.27,18),m,g,x*.97,2.115,z*.97);spike.rotation.z=-Math.sin(a)*.25;spike.rotation.x=Math.cos(a)*.25;}
  mesh(new THREE.SphereGeometry(.105,24,16),gold,g,0,2.26);
 }else if(type==='k'){
  ring(g,.345,1.56,.025);ring(g,.32,2.07,.025);
  mesh(new THREE.BoxGeometry(.15,.48,.15),m,g,0,2.34);mesh(new THREE.BoxGeometry(.43,.14,.15),m,g,0,2.4);
  mesh(new THREE.BoxGeometry(.06,.35,.17),gold,g,0,2.34);mesh(new THREE.BoxGeometry(.3,.045,.17),gold,g,0,2.4);
 }else if(type==='n'){
  const s=new THREE.Shape();s.moveTo(-.38,.6);s.bezierCurveTo(-.43,1.02,-.2,1.3,.1,1.55);s.lineTo(-.2,1.49);s.lineTo(-.43,1.58);s.lineTo(-.5,1.77);s.lineTo(-.19,2.12);s.lineTo(-.19,2.36);s.lineTo(.05,2.18);s.bezierCurveTo(.59,2.09,.64,1.62,.37,.62);s.closePath();
  const horse=mesh(new THREE.ExtrudeGeometry(s,{depth:.34,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.08,bevelThickness:.08,curveSegments:24}),m,g,0,0,-.17);
  mesh(new THREE.SphereGeometry(.048,16,12),eye,g,-.1,1.96,.267);mesh(new THREE.SphereGeometry(.048,16,12),eye,g,-.1,1.96,-.267);
  for(let i=0;i<7;i++) {const yy=.92+i*.15;mesh(new THREE.SphereGeometry(.055,12,8),gold,g,.41+Math.sin(i*.4)*.065,yy,-.01);}
  ring(g,.335,.61,.022);
 }
 return g;
}
const SQUARE_LIGHT=0x719c9e, SQUARE_DARK=0x244f54;
const PIECE_SCALE=.45, BOARD_TOP=.14;
function blockGeometry(width,depth,height,bevel=.06){
 const s=new THREE.Shape();s.moveTo(-width/2,-depth/2);s.lineTo(width/2,-depth/2);s.lineTo(width/2,depth/2);s.lineTo(-width/2,depth/2);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:height,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:bevel,bevelThickness:bevel});g.rotateX(-Math.PI/2);g.translate(0,-height/2,0);return g;
}
function roomEnvironment(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const c=canvas.getContext('2d');
 const gradient=c.createLinearGradient(0,0,0,256);gradient.addColorStop(0,'#e2c6b6');gradient.addColorStop(.45,'#958280');gradient.addColorStop(1,'#504b50');c.fillStyle=gradient;c.fillRect(0,0,512,256);
 c.fillStyle='#fff2d4';c.fillRect(50,48,50,85);c.fillRect(350,50,90,65);c.fillStyle='#c399a2';c.fillRect(180,85,100,65);
 const texture=new THREE.CanvasTexture(canvas);texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
function labelTexture(text){
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');ctx.font='500 68px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ecd5a8';ctx.fillText(text,128,68);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function squarePosition(square){return {x:square.charCodeAt(0)-97-3.5,z:4.5-Number(square[1])};}
export class HouseSet {
 constructor(board,{onSquare=()=>{}}={}){
  this.board=board;this.onSquare=onSquare;this.scene=new THREE.Scene();this.scene.environment=roomEnvironment();this.camera=new THREE.PerspectiveCamera(36,1,.1,100);this.target=new THREE.Vector3(0,.13,0);
  this.theta=.22;this.phi=.64;this.distance=17.2;this.side='w';this.orbitOffset=0;this.pointers=new Map();this.raycaster=new THREE.Raycaster();this.tiles=new Map();this.pieces=new Map();this.animations=new Map();this.pickables=[];this.markers=[];this.frame=0;
  this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.1;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;
  this.canvas=this.renderer.domElement;this.canvas.className='pieces-3d';this.canvas.setAttribute('aria-hidden','true');
  this.scene.add(new THREE.HemisphereLight(0xfff3df,0x726071,1.55));
  const key=new THREE.DirectionalLight(0xffecd1,3.4);key.position.set(-4,11,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:30});key.shadow.bias=-.00025;key.shadow.normalBias=.025;key.shadow.radius=4;this.scene.add(key);
  const rim=new THREE.DirectionalLight(0xffcadb,1.45);rim.position.set(5,7,-5);this.scene.add(rim);const fill=new THREE.DirectionalLight(0xe1f4ef,.75);fill.position.set(2,4,8);this.scene.add(fill);
  this.templates={};for(const c of ['w','b'])for(const t of ['p','r','n','b','q','k']){const model=makePiece(t,c);model.scale.setScalar(PIECE_SCALE);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});this.templates[c+t]=model;}
  this.buildBoard();this.bindPointer();this.moveCamera();
  this.resizeObserver=new ResizeObserver(()=>this.draw());this.resizeObserver.observe(board);
  this.canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.board.classList.remove('webgl');this.board.closest('.chess-table').classList.remove('scene-mode');this.lost=true;});
  this.canvas.addEventListener('webglcontextrestored',()=>{this.lost=false;this.board.classList.add('webgl');this.board.closest('.chess-table').classList.add('scene-mode');this.renderer.shadowMap.needsUpdate=true;this.draw();});
 }
 buildBoard(){
  const darkWood=new THREE.MeshStandardMaterial({color:0x27494b,metalness:.12,roughness:.3,envMapIntensity:.5});const edge=new THREE.MeshStandardMaterial({color:0x80603f,roughness:.31,metalness:.28});
  const lower=mesh(blockGeometry(9.2,9.2,.3,.07),darkWood,this.scene,0,-.37);lower.castShadow=true;lower.receiveShadow=true;
  mesh(blockGeometry(9.24,9.24,.025,.03),gold,this.scene,0,-.24);
  const upper=mesh(blockGeometry(9.08,9.08,.24,.055),darkWood,this.scene,0,-.08);upper.castShadow=true;upper.receiveShadow=true;
  for(const side of [-1,1]){
   mesh(new THREE.BoxGeometry(8.98,.025,.023),gold,this.scene,0,.152,side*4.46);mesh(new THREE.BoxGeometry(.023,.025,8.98),gold,this.scene,side*4.46,.152,0);
   mesh(new THREE.BoxGeometry(8.06,.025,.024),gold,this.scene,0,.158,side*4.025);mesh(new THREE.BoxGeometry(.024,.025,8.06),gold,this.scene,side*4.025,.158,0);
   for(const side2 of [-1,1]){const foot=mesh(new THREE.SphereGeometry(.22,24,16),edge,this.scene,side*3.8,-.5,side2*3.8);foot.scale.set(1,.7,1);foot.castShadow=true;}
  }
  for(let rank=1;rank<=8;rank++)for(let file=0;file<8;file++){
   const square=String.fromCharCode(97+file)+rank,dark=(file+rank)%2===1,color=dark?SQUARE_DARK:SQUARE_LIGHT;
   const material=new THREE.MeshStandardMaterial({color,roughness:dark ? .4 : .48,metalness:.05,envMapIntensity:.4});const pos=squarePosition(square);
   const tile=mesh(new THREE.BoxGeometry(.997,.04,.997),material,this.scene,pos.x,BOARD_TOP-.02,pos.z);tile.receiveShadow=true;tile.userData={square,color};this.tiles.set(square,tile);
  }
  for(let i=0;i<8;i++){
   const f=String.fromCharCode(65+i),rank=String(8-i);
   for(const [text,x,z,rot]of [[f,i-3.5,4.25,0],[f,i-3.5,-4.25,Math.PI],[rank,-4.25,i-3.5,-Math.PI/2],[rank,4.25,i-3.5,Math.PI/2]]){
    const mat=new THREE.MeshBasicMaterial({map:labelTexture(text),transparent:true,depthWrite:false});const label=mesh(new THREE.PlaneGeometry(.34,.18),mat,this.scene,x,.164,z);label.rotation.set(-Math.PI/2,0,rot);
   }
  }
  for(const x of [-4.25,4.25])for(const z of [-4.25,4.25]){const detail=mesh(new THREE.BoxGeometry(.13,.016,.13),gold,this.scene,x,.162,z);detail.rotation.y=Math.PI/4;}
  const floor=mesh(new THREE.PlaneGeometry(80,80),new THREE.ShadowMaterial({color:0x492b36,opacity:.2}),this.scene,0,-.66);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
 }
 update(squares,chess,selected,options={}){
  this.options=options;this.chess=chess;this.selected=selected;
  if(!this.canvas.isConnected)this.board.append(this.canvas);if(!this.lost){this.board.classList.add('webgl');this.board.closest('.chess-table').classList.add('scene-mode');}
  const side=options.flipped?'b':'w';if(side!==this.side){this.theta+=Math.PI;this.side=side;}
  // Move the existing object so its glide, silhouette, and shadows stay continuous.
  if(options.arrival&&options.lastMove){const {from,to}=options.lastMove,old=this.pieces.get(from),p=chess.get(to);if(old&&p&&old.userData.code===p.color+p.type){const capture=this.pieces.get(to);if(capture)this.scene.remove(capture);this.pieces.delete(from);this.pieces.set(to,old);this.animations.set(old,{from:old.position.clone(),to:new THREE.Vector3(squarePosition(to).x,BOARD_TOP,squarePosition(to).z),start:performance.now()});}}
  const next=new Map();
  for(const square of squares){const p=chess.get(square);if(!p)continue;const code=p.color+p.type;let piece=this.pieces.get(square);if(piece?.userData.code!==code){if(piece)this.scene.remove(piece);piece=this.templates[code].clone(true);this.scene.add(piece);}
   piece.userData={square,code};piece.traverse(o=>{if(o.isMesh)o.userData.square=square;});const pos=squarePosition(square);
   if(!this.animations.has(piece))piece.position.set(pos.x,BOARD_TOP+(selected===square ? .10 : 0),pos.z);
   piece.rotation.y=p.type==='n'?(p.color==='w'?-.22:Math.PI-.22):0;next.set(square,piece);
  }
  for(const [square,piece]of this.pieces)if(!next.has(square)){this.scene.remove(piece);this.animations.delete(piece);}
  this.pieces=next;this.pickables=[...this.tiles.values(),...this.pieces.values()];
  this.paintSquares();this.renderer.shadowMap.needsUpdate=true;this.moveCamera();this.draw();
 }
 paintSquares(){
  for(const marker of this.markers){this.scene.remove(marker);marker.geometry.dispose();marker.material.dispose();}this.markers=[];
  const opts=this.options||{},legal=new Set(opts.legal||[]);
  for(const [square,tile]of this.tiles){const last=opts.lastMove&&(opts.lastMove.from===square||opts.lastMove.to===square),selected=square===this.selected;tile.material.color.setHex(tile.userData.color);tile.material.emissive.setHex(0);tile.material.emissiveIntensity=0;
   if(last)tile.material.color.lerp(new THREE.Color(0xd5b96a),.28);
   if(selected){tile.material.color.lerp(new THREE.Color(0xf0c777),.58);this.addMarker(square,'ring',0xffdb8f,.39);}
   if(legal.has(square))this.addMarker(square,this.chess.get(square)?'ring':'dot',0xf5d79a,this.chess.get(square) ? .39 : .09);
   if(square===opts.hintFrom)this.addMarker(square,'ring',0xffda86,.43);
   if(square===opts.hintTo)this.addMarker(square,'dot',0xf4ad62,.15);
   const p=this.chess.get(square);if(p?.type==='k'&&p.color===this.chess.turn()&&this.chess.inCheck())tile.material.color.lerp(new THREE.Color(0xa54652),.5);
  }
 }
 addMarker(square,type,color,radius){const pos=squarePosition(square),geo=type==='dot'?new THREE.CircleGeometry(radius,32):new THREE.RingGeometry(radius-.025,radius,48),mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,depthWrite:false});const marker=mesh(geo,mat,this.scene,pos.x,BOARD_TOP+.013,pos.z);marker.rotation.x=-Math.PI/2;this.markers.push(marker);}
 setFocus(square){if(this.focusMarker){this.scene.remove(this.focusMarker);this.focusMarker.geometry.dispose();this.focusMarker.material.dispose();}const pos=squarePosition(square),geo=new THREE.EdgesGeometry(new THREE.BoxGeometry(.94,.01,.94));this.focusMarker=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xffe2a0}));this.focusMarker.position.set(pos.x,BOARD_TOP+.024,pos.z);this.scene.add(this.focusMarker);this.draw();}
 flashWrong(square){const tile=this.tiles.get(square);if(!tile)return;tile.material.emissive.setHex(0xf64458);tile.material.emissiveIntensity=.6;this.draw();setTimeout(()=>{tile.material.emissiveIntensity=0;this.draw();},450);}
 moveCamera(){
  const aspect=this.board.clientWidth/Math.max(1,this.board.clientHeight),tangent=Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2));
  const direction=new THREE.Vector3().setFromSphericalCoords(1,this.phi,this.theta),right=new THREE.Vector3(Math.cos(this.theta),0,-Math.sin(this.theta)),up=new THREE.Vector3().crossVectors(direction,right);let fit=0;
  for(const x of [-4.7,4.7])for(const z of [-4.7,4.7])for(const y of [-.66,1.35]){const point=new THREE.Vector3(x,y,z).sub(this.target),depth=point.dot(direction);fit=Math.max(fit,depth+Math.abs(point.dot(right))/(tangent*aspect*.91),depth+Math.abs(point.dot(up))/(tangent*.91));}
  this.camera.position.copy(direction.multiplyScalar(fit*this.distance/17.2)).add(this.target);this.camera.lookAt(this.target);this.camera.updateMatrixWorld();
 }
 resetView(){this.theta=(this.side==='b'?Math.PI:0)+.22;this.phi=.64;this.distance=17.2;this.moveCamera();this.draw();this.viewChanged('Perspective');}
 topView(){this.theta=this.side==='b'?Math.PI:0;this.phi=.015;this.distance=17.2;this.moveCamera();this.draw();this.viewChanged('Top view');}
 zoom(delta){this.distance=THREE.MathUtils.clamp(this.distance+delta,12,24);this.moveCamera();this.draw();}
 viewChanged(label){const target=document.querySelector('#camera-view');if(target)target.textContent=label;}
 hit(event){const rect=this.canvas.getBoundingClientRect();const point=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);this.raycaster.setFromCamera(point,this.camera);return this.raycaster.intersectObjects(this.pickables,true).find(hit=>hit.object.userData.square)?.object.userData.square||null;}
 bindPointer(){
  this.canvas.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();this.canvas.setPointerCapture(event.pointerId);this.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});this.press={x:event.clientX,y:event.clientY,moved:false};if(this.pointers.size>1){this.press.moved=true;this.pinchDistance=this.pointerDistance();}this.canvas.classList.add('orbiting');});
  this.canvas.addEventListener('pointermove',event=>{
   const previous=this.pointers.get(event.pointerId);if(!previous){const hit=this.hit(event);this.canvas.style.cursor=hit?'pointer':'grab';return;}
   this.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
   if(this.pointers.size>1){this.press.moved=true;const distance=this.pointerDistance();if(this.pinchDistance)this.zoom((this.pinchDistance-distance)*.035);this.pinchDistance=distance;return;}
   if(!this.press.moved&&Math.hypot(event.clientX-this.press.x,event.clientY-this.press.y)<6)return;
   this.press.moved=true;this.theta-=(event.clientX-previous.x)*.007;this.phi=THREE.MathUtils.clamp(this.phi-(event.clientY-previous.y)*.005,.015,1.3);this.moveCamera();this.draw();this.viewChanged('Free camera');
  });
  this.canvas.addEventListener('pointerup',event=>{const moved=this.press?.moved;this.pointers.delete(event.pointerId);if(this.canvas.hasPointerCapture(event.pointerId))this.canvas.releasePointerCapture(event.pointerId);if(!this.pointers.size){this.canvas.classList.remove('orbiting');this.pinchDistance=null;if(!moved){const square=this.hit(event);if(square)this.onSquare(square);}this.press=null;}});
  this.canvas.addEventListener('pointercancel',()=>{this.pointers.clear();this.press=null;this.pinchDistance=null;this.canvas.classList.remove('orbiting');});
  this.canvas.addEventListener('wheel',event=>{event.preventDefault();this.zoom(event.deltaY*.008);},{passive:false});
  this.canvas.addEventListener('dblclick',event=>{event.preventDefault();});
 }
 pointerDistance(){const [a,b]=[...this.pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;}
 draw(){
  if(this.lost)return;const width=this.board.clientWidth,height=this.board.clientHeight;if(!width||!height)return;
  if(width!==this.width||height!==this.height){this.width=width;this.height=height;this.renderer.setSize(width,height,false);this.camera.aspect=width/height;this.camera.updateProjectionMatrix();this.moveCamera();}
  const time=performance.now();for(const [piece,a]of this.animations){const t=Math.min(1,(time-a.start)/280),e=1-Math.pow(1-t,3);piece.position.lerpVectors(a.from,a.to,e);piece.position.y+=Math.sin(t*Math.PI)*.28;if(t===1)this.animations.delete(piece);this.renderer.shadowMap.needsUpdate=true;}
  this.renderer.render(this.scene,this.camera);if(this.animations.size&&!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw();});
 }
 showInspector(container){
  const r=new THREE.WebGLRenderer({alpha:true,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(container.clientWidth,280);r.setClearColor(0,0);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.35;r.outputColorSpace=THREE.SRGBColorSpace;container.append(r.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,container.clientWidth/280,.1,50);camera.position.set(0,2.2,7);camera.lookAt(0,1.1,0);scene.add(new THREE.HemisphereLight(0xffeed5,0x684657,2.5));const light=new THREE.DirectionalLight(0xffe8c5,5);light.position.set(-3,6,4);scene.add(light);const rim=new THREE.DirectionalLight(0xffadc3,3);rim.position.set(3,4,-3);scene.add(rim);
  const group=new THREE.Group();scene.add(group);const ivory=makePiece('n','w'),plum=makePiece('k','b');ivory.position.x=-.78;plum.position.x=.78;group.add(ivory,plum);
  const plinth=mesh(new THREE.CylinderGeometry(1.6,1.7,.18,64),gold,scene,0,-.1);let rotation=0,dragging=false,lastX=0,frame;
  r.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;r.domElement.setPointerCapture(e.pointerId);});r.domElement.addEventListener('pointermove',e=>{if(dragging){rotation+=(e.clientX-lastX)*.013;lastX=e.clientX;}});r.domElement.addEventListener('pointerup',()=>dragging=false);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate=()=>{if(!container.isConnected||!container.closest('dialog')?.open){cancelAnimationFrame(frame);r.dispose();scene.traverse(o=>{if(o.isMesh)o.geometry.dispose();});return;}if(!dragging&&!reduce)rotation+=.004;group.rotation.y=rotation;r.render(scene,camera);frame=requestAnimationFrame(animate);};animate();
 }
}
