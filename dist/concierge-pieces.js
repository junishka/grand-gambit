import * as THREE from './vendor/three.module.js';

const porcelain=color=>new THREE.MeshPhysicalMaterial({color,roughness:.29,metalness:.04,clearcoat:.8,clearcoatRoughness:.2});
const body={w:porcelain(0xffedce),b:porcelain(0x682d52)};
const cream=porcelain(0xffe6bb),plum=porcelain(0x67294e),rose=porcelain(0xd18caa),icing={w:porcelain(0xffe4d3),b:porcelain(0xb96d96)};
export const gold=new THREE.MeshStandardMaterial({color:0xcaa159,metalness:.72,roughness:.27});
const ink=new THREE.MeshStandardMaterial({color:0x301c29,roughness:.55});
const profile=pts=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),40);
export function mesh(geometry,material,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;}
function ball(g,m,r,x,y,z,sx=1,sy=1,sz=1){const o=mesh(new THREE.SphereGeometry(r,24,16),m,g,x,y,z);o.scale.set(sx,sy,sz);return o;}
function ring(g,r,y,t=.024,m=gold){const o=mesh(new THREE.TorusGeometry(r,t,8,40),m,g,0,y);o.rotation.x=Math.PI/2;return o;}
function tube(g,points,r,m=gold){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),Math.max(12,points.length*5),r,6,false),m,g);}
function buttons(g,ys,zs){ys.forEach((y,i)=>ball(g,gold,.047,0,y,zs[i],1,1,.5));}
function moustache(g,y,z,zero=false){
 if(zero){
  // Zero's distinctive pencil moustache: two short, nearly straight strokes.
  tube(g,[[-.145,y-.018,z],[ -.08,y,z+.018],[-.022,y+.002,z+.026]],.022,ink);
  tube(g,[[.022,y+.002,z+.026],[.08,y,z+.018],[.145,y-.018,z]],.022,ink);
 }else for(const s of [-1,1])tube(g,[[s*.02,y,z],[s*.11,y-.045,z+.005],[s*.22,y-.03,z-.02],[s*.26,y+.025,z-.065]],.035,ink);
}
function coat(g,m,top=1.35){
 mesh(profile([[0,.3],[.42,.3],[.49,.43],[.5,.65],[.43,.95],[.29,top],[0,top]]),m,g);
 ring(g,.445,.37);buttons(g,[.58,.79,1.0],[.49,.47,.39]);
}
function collar(g,y){
 for(const s of [-1,1]){const lapel=mesh(new THREE.BoxGeometry(.2,.18,.055),gold,g,s*.13,y,.27);lapel.rotation.z=s*.38;}
}
export function makePiece(type,color){
 const g=new THREE.Group(),m=body[color];g.name=`concierge-${color}-${type}`;
 mesh(profile([[0,0],[.53,0],[.62,.04],[.63,.12],[.6,.21],[.5,.28],[.44,.32],[0,.32]]),m,g);
 ring(g,.60,.17);ring(g,.50,.275,.017);
 if(type==='p'){
  coat(g,m,1.09);collar(g,1.065);
  ball(g,cream,.32,0,1.37,0,1,1.05,.96);
  moustache(g,1.325,.297,true);
  const cap=new THREE.Group();g.add(cap);cap.position.set(0,1.62,0);cap.rotation.z=-.08;
  mesh(new THREE.CylinderGeometry(.34,.35,.20,40),plum,cap,0,.07);ring(cap,.351,.015,.018);ring(cap,.339,.16,.016);
  ball(cap,gold,.043,0,.075,.347,1,.65,.35);
 }else if(type==='r'){
  mesh(profile([[0,.3],[.45,.3],[.48,.43],[.4,.56],[.39,1.4],[.52,1.46],[.53,1.64],[0,1.64]]),m,g);
  ring(g,.43,.51);ring(g,.51,1.49);
  for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,o=mesh(new THREE.BoxGeometry(.30,.30,.27),m,g,Math.sin(a)*.36,1.78,Math.cos(a)*.36);o.rotation.y=a;}
  // Brass luggage-cart handles and a little arched hotel entrance.
  for(const s of [-1,1])tube(g,[[s*.44,.39,0],[s*.61,.53,0],[s*.61,1.16,0],[s*.50,1.31,0],[s*.41,1.16,0]],.036);
  mesh(new THREE.BoxGeometry(.21,.32,.024),plum,g,0,.70,.402);
  tube(g,[[-.15,.53,.417],[-.15,.91,.417],[0,1.07,.42],[.15,.91,.417],[.15,.53,.417]],.023);
 }else if(type==='n'){
  const s=new THREE.Shape();s.moveTo(-.36,.34);s.bezierCurveTo(-.46,.78,-.14,1.04,.1,1.31);s.lineTo(-.22,1.25);s.bezierCurveTo(-.62,1.22,-.65,1.57,-.37,1.76);s.lineTo(-.12,1.94);s.lineTo(-.13,2.12);s.lineTo(.09,1.94);s.bezierCurveTo(.55,1.89,.66,1.33,.37,.35);s.closePath();
  mesh(new THREE.ExtrudeGeometry(s,{depth:.37,bevelEnabled:true,bevelSize:.075,bevelThickness:.07,bevelSegments:3,curveSegments:24}),m,g,0,0,-.185);
  for(const side of [-1,1]){
   ball(g,ink,.04,-.13,1.73,side*.26);ball(g,gold,.045,-.46,1.43,side*.258);
   tube(g,[[-.42,1.54,side*.25],[-.25,1.39,side*.27],[.16,1.25,side*.28]],.024);
  }
  for(let i=0;i<7;i++)ball(g,plum,.115,.39+Math.sin(i*.38)*.11,.62+i*.17,0,1,1,1.9);
  const cap=new THREE.Group();g.add(cap);cap.position.set(.06,2.035,0);cap.rotation.z=.16;
  mesh(new THREE.CylinderGeometry(.25,.27,.16,32),plum,cap);ring(cap,.268,-.065,.017);ring(cap,.25,.072,.014);
  ring(g,.43,.36);
 }else if(type==='b'){
  coat(g,m,1.43);collar(g,1.38);
  const hat=new THREE.Group();g.add(hat);hat.position.y=1.45;hat.rotation.z=-.14;
  mesh(profile([[0,0],[.22,0],[.36,.17],[.34,.38],[.2,.66],[0,.92]]),plum,hat);
  ring(hat,.27,.06);
  tube(hat,[[-.24,.11,.23],[-.20,.32,.29],[-.11,.61,.19],[0,.9,.01]],.017);
  tube(hat,[[.24,.11,.23],[.20,.32,.29],[.11,.61,.19],[0,.9,.01]],.017);
  const slit=mesh(new THREE.BoxGeometry(.065,.42,.026),ink,hat,.018,.44,.30);slit.rotation.z=-.48;
  ball(hat,gold,.063,0,.93,0);
 }else if(type==='q'){
  // Agatha's tailored silhouette: a fitted waist, shaped apron and woven braids.
  const gown=[[.43,.32],[.465,.40],[.485,.52],[.45,.70],[.35,.95],[.23,1.15],[.205,1.26],[.27,1.39],[.25,1.46],[.14,1.54]];
  mesh(profile([[0,.32],...gown,[0,1.54]]),m,g);ring(g,.462,.395,.014);
  const radiusAt=y=>{for(let i=1;i<gown.length;i++)if(y<=gown[i][1]){const [r0,y0]=gown[i-1],[r1,y1]=gown[i];return r0+(r1-r0)*(y-y0)/(y1-y0);}return gown.at(-1)[0];};
  for(let i=1;i<8;i++){const a=i*Math.PI/4;const seam=[];for(let j=0;j<=10;j++){const y=.42+j*.066,r=radiusAt(y)+.003;seam.push([Math.sin(a)*r,y,Math.cos(a)*r]);}tube(g,seam,.008,m);}
  const vertices=[],indices=[],columns=20,rows=20;
  for(let row=0;row<=rows;row++)for(let col=0;col<=columns;col++){
   const t=row/rows,u=col/columns*2-1,y=.46+t*.93+(1-t)*u*u*.055;
   const width=y<1.16?.24-(y-.46)*(.13/.70):.11-(y-1.16)*.05,x=u*width,r=radiusAt(y);
   vertices.push(x,y,Math.sqrt(r*r-x*x)+.008);
  }
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){const a=row*(columns+1)+col,b=a+columns+1;indices.push(a,a+1,b+1,a,b+1,b);}
  const apronGeometry=new THREE.BufferGeometry();apronGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));apronGeometry.setIndex(indices);apronGeometry.computeVertexNormals();mesh(apronGeometry,cream,g);
  ring(g,.225,1.16,.016,rose);for(const side of [-1,1])ball(g,rose,.065,side*.052,1.17,.233,1,.48,.30);ball(g,gold,.022,0,1.17,.254);
  ball(g,cream,.12,0,1.53,0,.84,1,.84);ball(g,cream,.27,0,1.79,0,1,1.13,.94);
  const hair=new THREE.MeshStandardMaterial({color:0xa17b49,roughness:.6,metalness:.06});
  ball(g,hair,.278,0,1.88,-.08,1,.74,.91);
  for(const side of [-1,1]){
   const part=ball(g,hair,.17,side*.12,1.998,.018,.91,.35,.87);part.rotation.z=side*.12;
   for(let strand=0;strand<3;strand++){
    const braid=[];for(let j=0;j<=32;j++){const t=j/32,a=t*Math.PI*7+strand*Math.PI*2/3;braid.push([side*(.251+.018*t+.045*Math.sin(t*Math.PI))+Math.cos(a)*.025,1.955-t*.52,.06+t*.12+Math.sin(a)*.025]);}tube(g,braid,.016,hair);
   }
   for(const wing of [-1,1]){const ribbon=ball(g,rose,.05,side*.27+wing*.028,1.416,.188,1,.58,.35);ribbon.rotation.z=wing*.25;}ball(g,gold,.017,side*.27,1.416,.206);
  }
  // Small facial features and an irregular blush birthmark keep the likeness quiet.
  for(const side of [-1,1])ball(g,ink,.014,side*.085,1.80,.243,1,.7,.5);
  ball(g,cream,.027,0,1.754,.253,.63,1,.65);
  tube(g,[[-.029,1.704,.243],[0,1.70,.249],[.029,1.704,.243]],.005,rose);
  const mark=new THREE.Shape();mark.moveTo(.115,1.76);mark.lineTo(.15,1.775);mark.lineTo(.166,1.747);mark.lineTo(.151,1.72);mark.lineTo(.132,1.725);mark.lineTo(.127,1.743);mark.closePath();
  const markGeometry=new THREE.ShapeGeometry(mark);const positions=markGeometry.attributes.position;
  for(let i=0;i<positions.count;i++){const x=positions.getX(i),dy=(positions.getY(i)-1.79)/1.13;positions.setZ(i,Math.sqrt(.27*.27-x*x-dy*dy)*.94+.003);}positions.needsUpdate=true;markGeometry.computeVertexNormals();mesh(markGeometry,rose,g);
  // An airy pearl-tipped tiara frames a miniature rose pastry, not an oversized hat.
  ring(g,.263,2.048,.018);ring(g,.26,2.073,.009);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5,points=[];
   for(const [angle,y,r]of [[a-.55,2.075,.262],[a-.28,2.14,.275],[a,2.29,.265],[a+.28,2.14,.275],[a+.55,2.075,.262]])points.push([Math.sin(angle)*r,y,Math.cos(angle)*r]);
   tube(g,points,.012);ball(g,cream,.034,Math.sin(a)*.265,2.29,Math.cos(a)*.265);
  }
  ball(g,icing[color],.145,0,2.12,0,1,.46,1);ball(g,icing[color],.095,0,2.20,0,1,.53,1);
  const icingSpiral=[];for(let i=0;i<=26;i++){const t=i/26,a=t*Math.PI*3,r=.085*(1-t)+.012;icingSpiral.push([Math.cos(a)*r,2.19+t*.07,Math.sin(a)*r]);}tube(g,icingSpiral,.012,rose);ball(g,rose,.028,0,2.28,0);
 }else if(type==='k'){
  coat(g,m,1.40);
  for(const s of [-1,1]){const lapel=ball(g,plum,.28,s*.31,1.14,.17,.60,1.23,.4);lapel.rotation.z=s*.40;tube(g,[[s*.15,1.4,.31],[s*.31,1.08,.31],[s*.46,.98,.19]],.021);}
  ring(g,.27,1.42);ball(g,cream,.35,0,1.73,0,1,1,.95);
  moustache(g,1.67,.32);ball(g,cream,.05,0,1.76,.33,1,1,1);
  mesh(new THREE.CylinderGeometry(.27,.28,.13,36),plum,g,0,2.035);ring(g,.28,1.985);ring(g,.265,2.1);
  mesh(new THREE.BoxGeometry(.14,.43,.13),gold,g,0,2.31);mesh(new THREE.BoxGeometry(.40,.13,.13),gold,g,0,2.36);
 }
 return g;
}
