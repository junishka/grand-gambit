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
function shadowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(64,64,8,64,64,62);gradient.addColorStop(0,'rgba(34,15,26,.38)');gradient.addColorStop(.5,'rgba(34,15,26,.2)');gradient.addColorStop(1,'rgba(34,15,26,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);}
export class HouseSet {
 constructor(board){
  this.board=board;this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera(-1.55,1.55,1.55,-1.55,.1,50);this.camera.position.set(3.5,4.7,8);this.camera.lookAt(0,1.23,0);
  this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setClearColor(0x000000,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.32;this.renderer.autoClear=false;
  this.canvas=this.renderer.domElement;this.canvas.className='pieces-3d';this.canvas.setAttribute('aria-hidden','true');
  this.scene.add(new THREE.HemisphereLight(0xfff3df,0x675061,2.3));
  const key=new THREE.DirectionalLight(0xfff6df,4);key.position.set(-3,7,5);this.scene.add(key);
  const rim=new THREE.DirectionalLight(0xffcedb,2.1);rim.position.set(4,4,-3);this.scene.add(rim);
  const fill=new THREE.DirectionalLight(0xffffff,1);fill.position.set(2,2,6);this.scene.add(fill);
  this.models={};for(const c of ['w','b'])for(const t of ['p','r','n','b','q','k']){const model=makePiece(t,c);model.visible=false;this.scene.add(model);this.models[c+t]=model;}
  const shadow=mesh(new THREE.PlaneGeometry(1.9,1.9),new THREE.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false}),this.scene,.08,.01,0);shadow.rotation.x=-Math.PI/2;
  this.shadow=shadow;this.entries=[];this.resizeObserver=new ResizeObserver(()=>this.draw());this.resizeObserver.observe(board);
  this.canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.board.classList.remove('webgl');});this.canvas.addEventListener('webglcontextrestored',()=>{this.board.classList.add('webgl');this.draw();});
 }
 update(squares,chess,selected){this.entries=squares.map((square,i)=>({square,piece:chess.get(square),i,selected: square===selected}));if(!this.canvas.isConnected)this.board.append(this.canvas);this.board.classList.add('webgl');this.draw();}
 draw(){
  const size=this.board.clientWidth;if(!size||!this.entries.length)return;
  if(this.size!==size){this.size=size;this.renderer.setSize(size,size,false);}
  this.renderer.setScissorTest(false);this.renderer.clear();this.renderer.setScissorTest(true);
  for(const {square,piece,i,selected} of this.entries){if(!piece||square===this.hiddenSquare)continue;const x=(i%8)*size/8,y=(7-Math.floor(i/8))*size/8,w=size/8;
   this.renderer.setViewport(x,y,w,w);this.renderer.setScissor(x,y,w,w);
   const model=this.models[piece.color+piece.type];model.visible=true;model.position.y=selected ? .14 : 0;model.rotation.y=piece.type==='n'?-.26:.12;this.shadow.scale.setScalar(selected?1.13:1);this.renderer.render(this.scene,this.camera);model.visible=false;
  }
  this.renderer.setScissorTest(false);
 }
 setDragging(square){this.hiddenSquare=square;this.draw();}
 dragImage(square){this.draw();const entry=this.entries.find(e=>e.square===square),canvas=document.createElement('canvas');canvas.width=canvas.height=160;const context=canvas.getContext('2d'),size=this.canvas.width/8;context.drawImage(this.canvas,(entry.i%8)*size,Math.floor(entry.i/8)*size,size,size,0,0,160,160);return canvas.toDataURL('image/png');}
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
