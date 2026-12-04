import {touchInput} from './touch.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {map,S,open,node,id,point,near,cells,zone,doors,edge,route,distance,clear,acoustics,sharedWall} from './layout.js';
import {makeSound} from './round-audio.js';
const $=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(73,1,.045,100);scene.add(camera);scene.background=new T.Color(0x020405);scene.fog=new T.FogExp2(0x030605,.032);
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)}resize();addEventListener('resize',resize);
let seed=712;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const mat=color=>new T.MeshStandardMaterial({color,roughness:.72});
const enamel=mat(0x738a7b),steel=mat(0x435951),chrome=mat(0xa6b2a1),black=mat(0x192422),brass=mat(0xcf8e46);
const plaster=mat(0x7d8170), rust=mat(0x965239),waterline=mat(0x42665f);
const glow=c=>new T.MeshBasicMaterial({color:c});
function tiles(hue,light){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#414e47';g.fillRect(0,0,256,256);
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
 const l=light+rand()*9;g.fillStyle='hsl('+hue+',12%,'+l+'%)';g.fillRect(x*32+1,y*32+1,31,31);
 g.fillStyle='#fff2';g.fillRect(x*32+1,y*32+1,31,1);g.fillStyle='#182a2440';g.fillRect(x*32+31,y*32+1,1,30);
 }for(let n=0;n<8000;n++){g.fillStyle=rand()<.5?'#231d150c':'#f3ead009';g.fillRect(rand()*256,rand()*256,1,1+rand()*5)}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshStandardMaterial({map:t,roughness:.53});
}
const wall=tiles(147,50),floor=tiles(63,40),basin=tiles(160,49);
function mesh(geo,m,x,y,z,parent=scene){const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o}
function box(x,y,z,w,h,d,m){
 const geo=new T.BoxGeometry(w,h,d);
 if(m.map){const uv=geo.attributes.uv;for(let i=0;i<24;i++){let f=Math.floor(i/4);uv.setXY(i,uv.getX(i)*(f<2?d:w)/1.8,uv.getY(i)*(f===2||f===3?d:h)/1.8)}}
 return mesh(geo,m,x,y,z);
}
function pipe(x,y,z,r,len,m,axis='y'){const o=mesh(new T.CylinderGeometry(r,r,len,10),m,x,y,z);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;return o}
function sign(label,x,y,z,width,height,rot=0,bg='#28463d',fg='#eee8c9'){
 const c=document.createElement('canvas');c.width=768;c.height=144;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.strokeStyle=fg;g.lineWidth=3;g.strokeRect(7,7,754,130);g.fillStyle=fg;g.font='bold 80px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(label,384,77,722);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const o=mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({map:t,roughness:.65}),x,y,z);o.rotation.y=rot;return o
}

const boilerTile=tiles(23,36),showerTile=tiles(184,44),concrete=tiles(90,41),grate=mat(0x444c48);
const startNode=id(1,12),keyNode=id(13,1),gateZ=12.5*S,gateX=S;
const amber=glow(0xfe9b4c),green=glow(0x689d7b),red=glow(0x891e16);
const stations=[];
const wallInfo=new Map();
for(const n of cells){const {x,z}=point(n),i=n%15,j=Math.floor(n/15),sector=zone(n),surface=sector==='Shower block'?showerTile:sector==='Boiler room'?boilerTile:concrete;
 box(x,-.11,z,S,.22,S,sector==='Filter gallery'?grate:floor);box(x,3.2,z,S,.18,S,plaster);
 const walls=[];for(const [di,dj] of [[0,-1],[1,0],[0,1],[-1,0]]){
 if(open(i+di,j+dj)||(n===startNode&&dj===1))continue;
 const wx=x+di*S/2,wz=z+dj*S/2,rot=Math.atan2(-di,-dj);
 box(wx,1.55,wz,di?.16:S,3.1,dj?.16:S,surface);
 box(wx-di*.09,1.23,wz-dj*.09,di?.022:S,.092,dj?.022:S,sector==='Boiler room'?rust:waterline);
 box(wx-di*.10,.11,wz-dj*.10,di?.03:S,.16,dj?.03:S,steel);
 walls.push({x:wx-di*.13,z:wz-dj*.13,rot,di,dj})
 }
 wallInfo.set(n,walls);
 if(walls.length&&n%3!==0){const w=walls[0];pipe(w.x-w.di*.14,2.77,w.z-w.dj*.14,.065,S,steel,w.di?'z':'x');pipe(w.x-w.di*.28,2.91,w.z-w.dj*.28,.033,S,rust,w.di?'z':'x')}
 if(sector==='Filter gallery'){for(let k=-2;k<=2;k++)box(x+k*.12,.008,z,.035,.02,S,black)}
 if(n%7===0&&walls.length){const w=walls.at(-1);box(w.x,2.26,w.z,w.di?.14:.24,.15,w.dj?.14:.24,black);box(w.x-w.di*.09,2.26,w.z-w.dj*.09,w.di?.014:.13,.035,w.dj?.014:.13,n%2?red:green)}
}
function plaque(n,label,h=1.77,width=2.4){const w=wallInfo.get(n)?.[0];if(w)sign(label,w.x-w.di*.04,h,w.z-w.dj*.04,width,.35,w.rot,'#24332e')}
for(const n of cells){if(near(n).length<3)continue;
 const r=route(n,keyNode),g=route(n,startNode),dir=m=>({1:'E',[-1]:'W',15:'S',[-15]:'N'})[m-n];
 plaque(n,'FILTER '+dir(r[1])+'   /   GATE '+dir(g[1]),1.72,2.8)}
plaque(startNode,'KEY  /  FILTER GALLERY',1.64,2.9);
plaque(keyNode,'GARDEN  /  SPARE KEY',2.05,2.5);
for(const [i,j,txt] of [[1,6,'02   SHOWERS'],[7,4,'03   BOILER'],[11,7,'04   FILTERS'],[6,11,'01   GARDEN PASSAGE']])plaque(id(i,j),txt);
const wallClocks=[];
for(const n of [id(6,11),id(1,5),id(9,7),id(11,3)]){const w=wallInfo.get(n)?.at(-1);if(!w)continue;
 const c=document.createElement('canvas');c.width=256;c.height=96;const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const face=mesh(new T.PlaneGeometry(.59,.22),new T.MeshBasicMaterial({map:tex}),w.x-w.di*.09,2.29,w.z-w.dj*.09);face.rotation.y=w.rot;wallClocks.push({g:c.getContext('2d'),tex})}
let lastDigits='';
function updateClocks(text,danger){if(lastDigits===text+danger)return;lastDigits=text+danger;for(const {g,tex} of wallClocks){g.fillStyle='#060807';g.fillRect(0,0,256,96);g.font='62px monospace';g.fillStyle=danger?'#e59255':'#69785e';g.textAlign='center';g.fillText(text,128,70);tex.needsUpdate=true}}
const panels=cells.filter(n=>wallInfo.get(n).length&&n%3===0&&n!==keyNode&&n!==startNode);
for(const n of panels){const w=wallInfo.get(n).at(-1);const pos={x:w.x-w.di*.15,z:w.z-w.dj*.15};box(pos.x,1.34,pos.z,w.di?.22:.43,.64,w.dj?.22:.43,steel);box(pos.x-w.di*.115,1.36,pos.z-w.dj*.115,w.di?.12:.17,.09,w.dj?.12:.17,rust);
 const lamp=box(pos.x-w.di*.13,1.52,pos.z-w.dj*.13,w.di?.025:.095,.055,w.dj?.025:.095,black);stations.push({n,...pos,lamp});}
const kw=wallInfo.get(keyNode)[0],keyAt={x:kw.x-kw.di*.20,z:kw.z-kw.dj*.20};box(keyAt.x,1.46,keyAt.z,kw.di?.12:.55,.62,kw.dj?.12:.55,black);
const keyMesh=new T.Group();scene.add(keyMesh);keyMesh.position.set(keyAt.x-kw.di*.09,1.5,keyAt.z-kw.dj*.09);keyMesh.rotation.y=kw.rot;
const keyMat=mat(0xe5bd67);keyMat.emissive=new T.Color(0x332008);mesh(new T.TorusGeometry(.079,.016,8,24),keyMat,0,.065,0,keyMesh);mesh(new T.BoxGeometry(.032,.21,.03),keyMat,0,-.076,0,keyMesh);mesh(new T.BoxGeometry(.09,.033,.03),keyMat,.03,-.15,0,keyMesh);
const dc=document.createElement('canvas');dc.width=256;dc.height=384;const dg=dc.getContext('2d');dg.fillStyle='#455750';dg.fillRect(0,0,256,384);
for(let i=0;i<18000;i++){const y=rand()*384;dg.fillStyle=rand()<.52?'#c3ba960d':'#11181020';dg.fillRect(rand()*256,y,rand()*3+1,rand()*5+1)}
for(let i=0;i<320;i++){dg.strokeStyle=rand()<.5?'#b98d6a64':'#18201d77';const x=rand()*256,y=rand()*384;dg.beginPath();dg.moveTo(x,y);dg.lineTo(x+rand()*8-4,y+2+rand()*16);dg.stroke()}
const doorTexture=new T.CanvasTexture(dc);doorTexture.colorSpace=T.SRGBColorSpace;const doorPaint=new T.MeshStandardMaterial({map:doorTexture,roughness:.72,metalness:.18});
function makeDoor(a,b,garden=false){
 const A=point(a),B=point(b),x=(A.x+B.x)/2,z=(A.z+B.z)/2,across=A.x===B.x;
 const rotation=across?0:Math.PI/2,group=new T.Group();group.position.set(x,0,z);group.rotation.y=rotation;scene.add(group);
 const model=new T.Group();group.add(model);model.position.x=-.83;
 function cube(parent,w,h,d,m,x,y,z){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent)}
 const viewingSlot=b===startNode&&!garden;
 if(viewingSlot){
 cube(model,1.66,1.38,.10,doorPaint,.83,.69,0);
 cube(model,1.66,.35,.10,doorPaint,.83,2.135,0);
 for(const x of [.13,1.53])cube(model,.26,.58,.10,doorPaint,x,1.67,0);
 for(const x of [.48,.83,1.18])cube(model,.012,.58,.016,steel,x,1.67,0);
 }else cube(model,1.66,2.31,.10,garden?enamel:doorPaint,.83,1.155,0);for(const s of [-1,1]){cube(model,1.2,.055,.06,chrome,.84,1.04,s*.067);if(!viewingSlot)cube(model,.34,.36,.025,black,.82,1.8,s*.059)}
 for(const s of [-1,1])cube(group,(S-1.66)/2,3.12,.21,wall,s*(.83+(S-1.66)/4),1.56,0);
 cube(group,1.68,.78,.22,wall,0,2.72,0);cube(group,.47,.045,.02,garden?green:red,0,2.44,-.13);
 group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 const seam=cube(group,.64,.014,.135,glow(0x788b90),0,.017,0);seam.visible=false;
 const d={seam,a,b,x,z,across,group,model,angle:0,want:0,stay:0,closing:false,garden};if(!garden)doors.set(edge(a,b),d);return d
}
for(const [x,z,dx,dz] of [[3,11,1,0],[1,8,0,1],[5,4,0,1],[7,2,0,1],[11,3,1,0],[13,7,0,1],[8,9,1,0]]){if(open(x,z)&&open(x+dx,z+dz))makeDoor(id(x,z),id(x+dx,z+dz))}
const gate=makeDoor(startNode,id(1,13),true);
sign('GARDEN EXIT',gate.x,2.62,gate.z-.14,1.65,.25,Math.PI);
const allDoors=[...doors.values(),gate];
// An exterior pocket has its own materials so daylight cannot illuminate the tunnels.
const lawn=glow(0x465747),bark=glow(0x283932),leaves=[0x3c5143,0x293f36,0x52654d].map(glow);
box(gateX,-.16,gateZ+14,60,.28,28,lawn);
for(let i=0;i<80;i++){const x=gateX+(rand()-.5)*53,z=gateZ+4+rand()*22;if(Math.abs(x-gateX)<6.8&&z<gateZ+18)continue;const h=2+rand()*4;pipe(x,h/2,z,.085+rand()*.16,h,bark);mesh(new T.IcosahedronGeometry(1.7+rand(),1),leaves[i%3],x,h,z)}


const pool={x:gateX+3.7,z:gateZ+9.2},gardenExit={x:gateX,z:gateZ+17};
const water=mesh(new T.CylinderGeometry(1,1,.045,60),glow(0x637e79),pool.x,.019,pool.z);water.scale.set(2.5,1,1.65);
const stone=glow(0x586257),reed=glow(0x747c53);
for(let i=0;i<32;i++){const a=i*.84,r=1.03+rand()*.16,x=pool.x+Math.cos(a)*2.5*r,z=pool.z+Math.sin(a)*1.65*r;
 const rock=mesh(new T.IcosahedronGeometry(.12+rand()*.13,0),stone,x,.065,z);rock.scale.y=.48;
 for(let j=0;j<2;j++){const stem=pipe(x+.08*j,.22,z,.012,.44+rand()*.22,reed);stem.rotation.z=(rand()-.5)*.4}}
for(let i=0;i<28;i++){const z=gateZ+1+i*.56;const o=mesh(new T.CylinderGeometry(.68,.76,.045,8),glow(i%2?0x707669:0x626e61),gateX+.37*Math.sin(i*.22),.012,z);o.scale.z=.53}
for(const side of [-1,1]){box(gardenExit.x+side*2.35,.72,gardenExit.z,2.4,.09,.08,bark);for(let i=0;i<8;i++)box(gardenExit.x+side*(1.15+i*.32),.58,gardenExit.z,.10,1.16,.11,bark)}
for(let i=0;i<7;i++)box(gardenExit.x-.91+i*.3,.48,gardenExit.z,.12,.96,.08,glow(0x788576));
box(gardenExit.x,.68,gardenExit.z,2,.09,.13,bark);

// Soft pools of shade and irregular grass break up the lawn outside.
const moss=[0x455b43,0x596a4c,0x697451].map(glow);
for(let i=0;i<440;i++){const x=gateX+(rand()-.5)*16,z=gateZ+1+rand()*17;
 if(Math.abs(x-gateX)<1.1||((x-pool.x)/2.8)**2+((z-pool.z)/1.9)**2<1)continue;
 const blade=mesh(new T.ConeGeometry(.035+rand()*.035,.12+rand()*.19,3),moss[i%3],x,.077,z);blade.rotation.z=(rand()-.5)*.8}
for(const o of scene.children){if(!o.isMesh||!leaves.includes(o.material))continue;
 const normals=o.geometry.attributes.normal,colors=[];
 for(let i=0;i<normals.count;i++){const k=.76+.26*normals.getY(i)-.12*normals.getX(i);colors.push(k,k,k)}
 o.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));o.material.vertexColors=true}
// Each ward has its original fittings. Keep them shallow enough to preserve routes.
for(const n of cells){const walls=wallInfo.get(n);if(!walls.length||n===startNode||n===keyNode)continue;
 const w=walls.at(-1),sector=zone(n),q=(side,height,inset)=>[w.x+w.dj*side-w.di*inset,height,w.z-w.di*side-w.dj*inset];
 if(n%4===0&&sector==='Shower block'){
 for(const side of [-.65,.65]){pipe(...q(side,1.56,.10),.026,1.27,chrome);pipe(...q(side,2.18,.19),.035,.25,chrome,w.di?'x':'z');pipe(...q(side,2.13,.30),.093,.055,steel);
 const knob=mesh(new T.TorusGeometry(.074,.015,8,12),rust,...q(side,.99,.15));knob.rotation.y=w.rot}
 }else if(n%4===1&&sector==='Boiler room'){
 pipe(...q(.72,1.55,.14),.13,3.04,rust);for(let y of [.46,1.68,2.65])pipe(...q(.72,y,.14),.15,.06,steel);
 const valve=mesh(new T.TorusGeometry(.17,.025,8,20),rust,...q(.72,1.14,.36));valve.rotation.y=w.rot;
 for(let a=0;a<3;a++){const bar=mesh(new T.BoxGeometry(.31,.018,.02),rust,...q(.72,1.14,.36));bar.rotation.order='YXZ';bar.rotation.y=w.rot;bar.rotation.z=a*Math.PI/3}
 }else if(n%4===2){const slot=box(...q(.5,.71,.04),w.di?.065:.77,.37,w.dj?.065:.77,black);for(let k=0;k<6;k++)box(...q(.5,.56+k*.057,.08),w.di?.019:.72,.021,w.dj?.019:.72,steel)}
}

// Merge scenery into spatial chunks for shadow culling.
const batches=new Map();
for(const o of [...scene.children])if(o.isMesh&&!stations.some(s=>s.lamp===o)){o.updateMatrix();o.geometry.applyMatrix4(o.matrix);const k=o.material.uuid+':'+Math.floor(o.position.x/12)+':'+Math.floor(o.position.z/12);if(!batches.has(k))batches.set(k,{m:o.material,g:[]});batches.get(k).g.push(o.geometry);scene.remove(o)}
for(const {m,g} of batches.values()){const o=new T.Mesh(mergeGeometries(g),m);o.castShadow=o.receiveShadow=true;scene.add(o);g.forEach(x=>x.dispose())}

function toyBoat(color){const group=new T.Group();scene.add(group);
 const outline=new T.Shape();outline.moveTo(0,-.38);outline.quadraticCurveTo(.19,-.17,.145,.24);outline.lineTo(.09,.30);outline.lineTo(-.09,.30);outline.lineTo(-.145,.24);outline.quadraticCurveTo(-.19,-.17,0,-.38);
 const hull=mesh(new T.ExtrudeGeometry(outline,{depth:.052,bevelEnabled:true,bevelThickness:.025,bevelSize:.014,bevelSegments:1}),glow(color),0,-.045,0,group);hull.rotation.x=-Math.PI/2;
 mesh(new T.CylinderGeometry(.011,.014,.47,8),bark,0,.24,0,group);
 const sail=new T.BufferGeometry();sail.setAttribute('position',new T.Float32BufferAttribute([0,.44,0,0,.12,-.22,0,.12,0],3));
 mesh(sail,new T.MeshBasicMaterial({color:0xd9cfaf,side:T.DoubleSide}),0,0,0,group);return group}
const ripples=Array.from({length:5},(_,i)=>{const ring=mesh(new T.RingGeometry(.19,.198,28),new T.MeshBasicMaterial({color:0xb8c6b7,transparent:true,opacity:.22,depthWrite:false}),pool.x+Math.sin(i*3)*1.6,.046,pool.z+Math.cos(i*2)*.9);ring.rotation.x=-Math.PI/2;return ring});
const drifting=toyBoat(0x905e41),waiting=toyBoat(0x696b58);
let boatTime=-1;
function animateBoats(){for(const [i,r] of ripples.entries()){const k=(time*.48+i*.27)%1;r.scale.setScalar(.3+2*k);r.material.opacity=.29*(1-k)}const k=boatTime<0?0:Math.min(1,(time-boatTime)/7),t=k*k*(3-2*k);
 drifting.position.set(pool.x-2+2.55*t,.12+.013*Math.sin(time*1.6),pool.z-.37+.74*t);
 drifting.rotation.set(0,-.36+t*.22,.06*Math.sin(time*1.5));
 waiting.position.set(pool.x+.91,.12+.012*Math.sin(time*1.6+.7),pool.z+.70);waiting.rotation.y=.35}
function gardenAction(){if(distance(player,gardenExit)<1.9)return {type:'leave',label:'↗'};
 if(boatTime<0&&distance(player,drifting.position)<1.75)return {type:'boat',label:'✋'};return null}
function gardenUse(){const a=gardenAction();if(a?.type==='boat'){boatTime=time;sound.emit('drip',player,.45)}
 if(a?.type==='leave')menu('won','Municipal baths / Dawn','Outside.','Rain in the trees. Behind you, the gate stays shut.','Play again →')}
const figure=new T.Group();scene.add(figure);
const skin=mat(0xb4b5a0),cloth=mat(0x293832), sockets=mat(0x45473c);
function oval(parent,x,y,z,sx,sy,sz,m){const o=mesh(new T.SphereGeometry(1,14,12),m,x,y,z,parent);o.scale.set(sx,sy,sz);return o}
function garment(parent,profile,depth,m){
 const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),36),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),a=Math.atan2(x,z),fold=1+.06*Math.sin(a*11+y*3)+.04*Math.cos(a*7-y*4);pos.setXYZ(i,x*fold,y+.008*Math.sin(a*5),z*depth*fold)}
 geo.computeVertexNormals();return mesh(geo,m,0,0,0,parent)
}
cloth.side=T.DoubleSide;cloth.roughness=.38;
garment(figure,[[.206,.44],[.195,.67],[.151,.96],[.185,1.16],[.212,1.34],[.157,1.39],[.071,1.42]],.74,cloth);
oval(figure,0,1.445,-.017,.067,.117,.072,skin);
const head=new T.Group();head.position.set(0,1.60,-.03);figure.add(head);
garment(head,[[.029,-.15],[.079,-.127],[.103,-.063],[.108,.04],[.099,.116],[.07,.15],[.001,.168]],1.07,skin);
for(const s of [-1,1]){oval(head,s*.052,.001,-.102,.031,.009,.009,sockets);oval(head,s*.05,.013,-.106,.037,.009,.009,skin)}
oval(head,.002,-.033,-.113,.016,.034,.022,skin);oval(head,.005,-.089,-.089,.027,.003,.008,sockets);
const limbs=[];for(const s of [-1,1])for(const arm of [false,true]){
 const joint=new T.Group();joint.position.set(s*(arm?.192:.093),arm?1.345:.86,0);figure.add(joint);
 if(arm){oval(joint,s*.024,-.137,0,.065,.187,.068,cloth);oval(joint,s*.037,-.37,-.012,.041,.19,.045,skin);oval(joint,s*.041,-.563,-.019,.039,.083,.025,skin);
 for(let i=0;i<4;i++)oval(joint,s*(.015+i*.014),-.643,-.019,.008,.047,.009,skin)}
 else{oval(joint,0,-.22,0,.076,.25,.082,cloth);oval(joint,0,-.608,0,.051,.23,.054,skin);oval(joint,0,-.824,-.045,.055,.038,.108,skin)}
 limbs.push({joint,s,arm})}

figure.scale.set(1.02,1.18,1.02);figure.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
// The attendant wears a split rubber bathing cap and an enamel staff badge.
oval(head,0,.10,.01,.111,.084,.118,cloth);
for(const s of [-1,1]){oval(head,s*.089,-.012,.03,.021,.12,.08,cloth);oval(head,s*.05,.01,-.104,.031,.013,.008,sockets)}
const badge=mesh(new T.BoxGeometry(.061,.039,.009),brass,-.1,1.30,-.129,figure);
const whistle=mesh(new T.CylinderGeometry(.02,.016,.075,8),brass,0,1.34,-.16,figure);whistle.rotation.z=.4;
for(let s of [-1,1]){const cord=mesh(new T.CylinderGeometry(.007,.007,.21,6),black,s*.035,1.43,-.12,figure);cord.rotation.z=-s*.32}
function torch(color,power,angle,radius){
 const light=new T.SpotLight(color,power,radius,angle,.59,1.28);light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.0002;light.shadow.normalBias=.018;light.shadow.camera.near=.10;
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),pat=g.createRadialGradient(64,64,0,64,64,64);for(const [v,col] of [[0,'#ffffff'],[.32,'#eeeada'],[.55,'#c7c7ba'],[.74,'#939987'],[.84,'#858877'],[1,'#383d37']])pat.addColorStop(v,col);g.fillStyle=pat;g.fillRect(0,0,128,128);light.map=new T.CanvasTexture(c);scene.add(light,light.target);return light
}
const beam=torch(0xffefd2,48,.46,21),hunterBeam=torch(0xc5d5e0,42,.37,17);
const shaftGeometry=new T.ConeGeometry(.54,3.8,24,1,true);shaftGeometry.translate(0,-1.9,0);shaftGeometry.rotateX(Math.PI/2);
const shaft=new T.Mesh(shaftGeometry,new T.MeshBasicMaterial({color:0xb8c9cd,transparent:true,opacity:.025,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));scene.add(shaft);
const lens=mesh(new T.CircleGeometry(.039,16),glow(0xf6f1dc),.23,.86,-.16,figure);lens.rotation.y=Math.PI;
const handPaint=glow(0x29302a),handEdge=glow(0x4c554d);const hand=new T.Group();camera.add(hand);hand.position.set(.22,-.205,-.39);hand.rotation.x=-.11;hand.rotation.y=.035;
const tube=mesh(new T.CylinderGeometry(.038,.042,.20,16),handPaint,0,0,0,hand);tube.rotation.x=Math.PI/2;
const bezel=mesh(new T.CylinderGeometry(.056,.043,.071,20),handEdge,0,0,-.106,hand);bezel.rotation.x=Math.PI/2;
for(let i=0;i<4;i++){const o=mesh(new T.TorusGeometry(.04,.003,5,20),handEdge,0,0,.03+i*.014,hand)}
hand.traverse(o=>{if(!o.isMesh)return;const attr=o.geometry.attributes.normal,colors=[];for(let i=0;i<attr.count;i++){const k=.42+.55*Math.max(0,attr.getY(i)*.45-attr.getX(i)*.70+attr.getZ(i)*.3);colors.push(k,k,k)}o.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));o.material.vertexColors=true});
const ambient=new T.HemisphereLight(0x708779,0x29302c,.006);scene.add(ambient);
const player={x:S,z:11.86*S,yaw:0,pitch:-.035,height:1.6},hunter={x:0,z:0,yaw:0};
const sound=makeSound(()=>player),keys=new Set();
let mode='menu',ai='patrol',time=0,cycle=0,rounds=0,target=null,way=null,patrol=0,search=0,sense=0,known=null,hasKey=false,unlocked=false,bolted=false,lit=true,active=null,hold=0,moveKind='walk',walkDist=0,hDist=0,hSteps=0,footCarry=0,hCarry=0,stepSide=false,sway=0,note='',noteLeft=0,drip=0,breath=0,closingBeat=0;
const observed=new Map();let seenCell=null;
let listen=0,listenHeading=0;
const patrolNodes=[[1,11],[1,7],[7,11],[3,11],[1,5],[7,1],[13,3],[13,11],[9,9],[7,5]].map(([i,j])=>id(i,j));
const aimVec=new T.Vector3(),vRight=new T.Vector3(),up=new T.Vector3(0,1,0);
const surge=()=>cycle>=100;
const compass=y=>['N','W','S','E'][((Math.round(y/(Math.PI/2))%4)+4)%4];
function msg(s,sec=2){note=s;noteLeft=sec}
function doorUse(d,who){if(!d.want){d.want=1.48;d.closing=false;sound.emit('latch',d,.85);sound.emit('hinge',d,.74);if(who==='player')heard(d,16,false)}d.stay=2.3}
function doorStep(dt){for(const d of allDoors){
 const close=Math.min(Math.hypot(player.x-d.x,player.z-d.z),Math.hypot(hunter.x-d.x,hunter.z-d.z));
 if(d.want&&!d.garden){d.stay-=dt;if(d.stay<0&&close>1.3){d.want=0;d.closing=true;sound.emit('hinge',d,.38)}}
 const prev=d.angle;d.angle=T.MathUtils.damp(d.angle,d.want,d.want?6.8:3.3,dt);d.model.rotation.y=-d.angle;if(d.closing&&prev>.04&&d.angle<=.04){d.closing=false;sound.emit('closer',d,1.05)}
}}
function walkable(x,z){
 const outside=z>gateZ;if(outside){if(Math.abs(x-gateX)>(bolted?7.2:1.42)||z>gateZ+(bolted?17.1:6))return false;if(bolted&&((x-pool.x)/2.43)**2+((z-pool.z)/1.59)**2<1)return false}
 else if(!open(Math.round(x/S),Math.round(z/S)))return false;
 for(const d of allDoors){const cross=d.across?Math.abs(z-d.z):Math.abs(x-d.x),lat=d.across?x-d.x:z-d.z;if(cross<.24&&Math.abs(lat)<S/2+.15&&(Math.abs(lat)>.60||d.angle<1.07))return false}
 return true}
function valid(p){for(let sx of [-.16,.16])for(let sz of [-.16,.16])if(!walkable(p.x+sx,p.z+sz))return false;return true}
function slide(p,dx,dz){if(valid({x:p.x+dx,z:p.z}))p.x+=dx;if(valid({x:p.x,z:p.z+dz}))p.z+=dz}
function redirect(n,state){if(!n||!cells.includes(n))return;if(target!==n||ai!==state){way=null;target=n}ai=state}
const visits=new Map();let lastWall=-20,lastEvidence=-20,ambushDoor=null,ambushUsed=false,ambushUntil=0,ambushStart=0,reaction=0,whistleAt=-30;
function heard(p,range,walking=range===8){
 if(bolted||p.z>gateZ||behindEntrance()||ai==='chase'||reaction>0)return;
 if(ambushDoor){
 // Hold the hiding place only while the target is still approaching its far side.
 const d=ambushDoor,axis=d.across?'z':'x';
 if((p[axis]-d[axis])*(hunter[axis]-d[axis])<0&&distance(p,d)<5&&acoustics(p,hunter).d<=range)
 ambushUntil=Math.min(ambushStart+9,Math.max(ambushUntil,time+2));
 return}
 const sp=acoustics(p,hunter),h=node(hunter);
 if(sp.d<=range){known=node(p);recordTrail(known);search=0;lastEvidence=time;redirect(known,'investigate');return}
 if(!sharedWall(p,hunter)||distance(p,hunter)>(range>=18?12:walking?7.5:range>=8?9.5:0))return;
 const repeated=time-lastWall<3;lastWall=lastEvidence=time;search=0;
 if(walking&&!repeated){ai='listen';listen=1.65;listenHeading=Math.atan2(hunter.x-p.x,hunter.z-p.z);return}
 const path=route(h,node(p));let opening=1;while(opening<path.length-2&&path[opening]-path[opening-1]===path[opening+1]-path[opening]&&!doors.has(edge(path[opening],path[opening+1])))opening++;known=path[opening]??h;redirect(known,'investigate')
}
function los(a,b){if(a.z<=gateZ&&b.z<=gateZ)return clear(a,b);
 if(!unlocked)return false;const steps=Math.ceil(distance(a,b)/.19);
 for(let i=1;i<=steps;i++){const t=i/steps;if(!walkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false}return true}
function spot(){if(behindEntrance())return false;const dx=player.x-hunter.x,dz=player.z-hunter.z,d=Math.hypot(dx,dz);if(d>18||!los(hunter,player))return false;const front=(-Math.sin(hunter.yaw)*dx-Math.cos(hunter.yaw)*dz)/(d||1);
 const towards=(Math.sin(player.yaw)*dx+Math.cos(player.yaw)*dz)/(d||1);
 return d<1.42||(front>.44&&d<(lit?14:moveKind==='crouch'?3.4:6.5))||(lit&&towards>.89&&front>-.15&&d<16)}
function nextPatrol(){if(patrol>=3){const h=node(hunter);
 const score=n=>(visits.get(n)??-120)+distance(point(h),point(n))*.9;
 const candidates=cells.filter(n=>n!==startNode&&n!==h&&near(n).length>=2);
 redirect(candidates.sort((a,b)=>score(a)-score(b))[0],'patrol');return}let n;do{n=patrolNodes[patrol++%patrolNodes.length]}while(n===node(hunter));redirect(n,'patrol')}
let searchExits=[],trackCell=null,trackDirection=0,trackTime=-100;
function recordTrail(n){
 if(trackCell!==n){
 trackDirection=time-trackTime<4&&near(trackCell??-100).includes(n)?n-trackCell:0;
 trackCell=n
 }
 trackTime=time
}
function investigateNext(){
 const h=node(hunter);
 if(search===0){
 const fresh=time-trackTime<12&&trackCell===h;
 const score=n=>(observed.get(h)===n?4:0)+(fresh&&n-h===trackDirection?3:0)-(fresh&&h-n===trackDirection?4:0)
   +Math.min(1,(time-(visits.get(n)??-120))/30)+rand()*.45;
 searchExits=near(h).map(n=>({n,score:score(n)})).sort((a,b)=>b.score-a.score).slice(0,hasKey||rounds>0?3:2).map(e=>e.n)
 }
 const next=searchExits[search++];if(next!==undefined){redirect(next,'search');return}
 known=null;search=0;nextPatrol()
}
function hunt(dt){
 visits.set(node(hunter),time);
 if(reaction>0){reaction-=dt;return}
 if(ambushDoor){if(ambushDoor.want){reaction=.75;ambushDoor=null;way=null;return}
 if(!surge()&&time<ambushUntil)return;ambushDoor=null;way=null}

 if(firstDeparture&&node(player)!==startNode)firstDeparture=false;
 if(hunter.z>gateZ&&!los(hunter,player)){const dx=gateX-hunter.x,dz=gateZ-.7-hunter.z,len=Math.hypot(dx,dz)||1;slide(hunter,dx/len*2.4*dt,dz/len*2.4*dt);return}
 if(unlocked&&!bolted&&player.z>gateZ&&distance(hunter,gate)<S&&hunter.z>gateZ-S&&los(hunter,player)){ai='chase';known=startNode;target=startNode}
 sense-=dt;let visible=false;if(sense<=0){sense=.12;visible=spot();if(visible){lastEvidence=time;const pn=node(player);recordTrail(pn);if(seenCell!==null&&near(seenCell).includes(pn))observed.set(seenCell,pn);seenCell=pn;known=player.z>gateZ?startNode:node(player);search=0;redirect(known,'chase')}else if(ai==='chase'){ai='investigate';way=null}}
 if(ai==='listen'){
 listen-=dt;hunter.yaw+=Math.atan2(Math.sin(listenHeading-hunter.yaw),Math.cos(listenHeading-hunter.yaw))*Math.min(1,dt*2);
 if(time-whistleAt>30&&listen<1&&distance(player,hunter)<8){sound.emit('whistle',hunter,.56);whistleAt=time}
 if(listen<=0)investigateNext();return
 }
 if(!target)nextPatrol();const direct=ai==='chase'&&los(hunter,player);let aim;
 if(direct)aim=player;
 else{if(!way){const path=route(node(hunter),target);way=point(path[1]??target)}
 aim=way;if(distance(hunter,aim)<.15){way=null;if(node(hunter)===target){if(ai==='patrol')nextPatrol();else if(ai==='investigate'){ai='listen';listen=1.65;listenHeading=hunter.yaw}else investigateNext()}return}}
 const dx=aim.x-hunter.x,dz=aim.z-hunter.z,len=Math.hypot(dx,dz);if(len<.01)return;
 for(const d of doors.values())if(!(d===training&&trainingLocked)&&distance(hunter,d)<1.70&&((d.across&&(aim.z-d.z)*(hunter.z-d.z)<=0)||(!d.across&&(aim.x-d.x)*(hunter.x-d.x)<=0))){
 if(!ambushUsed&&!surge()&&ai==='investigate'&&time-lastEvidence<5&&d!==training&&!d.want&&d.angle<.1&&rand()<.14){
 ambushUsed=true;ambushDoor=d;ambushStart=time;ambushUntil=time+6;hunter.yaw=Math.atan2(hunter.x-d.x,hunter.z-d.z);return}
 doorUse(d,'hunter')}
 const speed=surge()?5.25:ai==='chase'?3.98:ai==='patrol'?2.85+Math.min(.36,rounds*.09):3.20+(hasKey?.30:0);
 const step=Math.min(speed*dt,len),ox=hunter.x,oz=hunter.z;slide(hunter,dx/len*step,dz/len*step);
 if(distance(hunter,{x:ox,z:oz})<.001&&!direct){const center=point(node(hunter));if(distance(hunter,center)>.24)slide(hunter,Math.sign(center.x-hunter.x)*Math.min(step,Math.abs(center.x-hunter.x)),Math.sign(center.z-hunter.z)*Math.min(step,Math.abs(center.z-hunter.z)))}
 hunter.yaw+=Math.atan2(Math.sin(Math.atan2(-dx,-dz)-hunter.yaw),Math.cos(Math.atan2(-dx,-dz)-hunter.yaw))*Math.min(1,dt*7);
 const delta=Math.hypot(hunter.x-ox,hunter.z-oz);hDist+=delta;hCarry+=delta;if(hCarry>.81){hCarry-=.81;hSteps++;sound.emit(hSteps%2?'boot':'drag',hunter,1.55,zone(node(hunter))==='Filter gallery'?'grate':'tile',surge())}
 if(distance(player,hunter)<.74&&los(hunter,player)&&!bolted)capture();
}

const training=makeDoor(id(1,11),startNode);allDoors.push(training);let trainingLocked=true,firstDeparture=true;
function behindEntrance(){return firstDeparture&&node(player)===startNode}
function breakerSelect(){const options=stations.map(s=>({s,d:route(node(player),s.n).length})).filter(x=>x.d>0);options.sort((a,b)=>Math.abs(a.d-5)-Math.abs(b.d-5));active=options[0]?.s||stations[0];active.lamp.material=amber;msg('Relay live · '+zone(active.n),3)}
function resetClock(){if(active)active.lamp.material=black;cycle=0;active=null;hold=0;rounds++}
function useTarget(){
 const outdoors=player.z>gateZ+.44;
 if(distance(player,gate)<1.9&&(outdoors||(!unlocked&&distance(player,gate)<distance(player,training))))return {type:outdoors?'bolt':'gate',label:outdoors?'Hold E · Pull shut and bolt':hasKey?'E · Unlock garden gate':'Garden gate · Key required'};
 if(!hasKey&&distance(player,keyAt)<2.05&&clear(player,keyAt))return {type:'key',label:'E · Take garden key'};
 if(active&&distance(player,active)<1.85&&clear(player,active))return {type:'relay',label:'Hold E · Ground relay'};
 const d=allDoors.find(d=>!d.garden&&distance(d,player)<1.85&&(!d.want||d===training&&trainingLocked));if(d)return {type:d===training&&trainingLocked?'training':'door',d,label:d===training&&trainingLocked?'Hold E · Draw back bolt':'E · Open fire door'};
 return null}
function use(){const a=useTarget();if(!a)return;
 if(a.type==='door'){doorUse(a.d,'player')}
 if(a.type==='gate'){if(!hasKey){msg('Signed out to Filter Gallery');sound.emit('latch',gate,.5)}else{unlocked=true;doorUse(gate,'player');msg('Through the gate. Bolt it from outside.',3)}}
 if(a.type==='key'){hasKey=true;keyMesh.visible=false;sound.emit('latch',player,.58);heard(player,8);msg('Garden key taken',2.4)}
}
function progress(dt){
 const a=useTarget();if(!keys.has('KeyE')||!a||!['relay','bolt','training'].includes(a.type)||moveDelta>.0001){hold=0;return}
 hold+=dt;const duration=a.type==='relay'?3:1.05;
 if(hold>=duration){hold=0;
 if(a.type==='training'){trainingLocked=false;sound.emit('bolt',training,.82);doorUse(training,'player');msg('Passage open')}
 else if(a.type==='relay'){const p=active;sound.emit('bolt',p,1.3);resetClock();heard(p,27);msg('Surge cancelled · Relay discharged',2.8)}
 else{gate.want=0;gate.angle=0;gate.model.rotation.y=0;bolted=true;sound.emit('bolt',gate,1.4);win()}}}
function timer(dt){const old=cycle;cycle+=dt;if(old<85&&cycle>=85)breakerSelect();
 if(cycle>=85&&cycle<100&&Math.floor(old)!==Math.floor(cycle)){sound.emit('tick',player,.36);if(active)sound.emit('tick',active,.8)}
 if(old<100&&cycle>=100){
 if(!behindEntrance()&&player.z<gateZ){const origin=node(player),junctions=cells.filter(n=>near(n).length>=3),sector=junctions.filter(n=>zone(n)===zone(origin));
 const junction=(sector.length?sector:junctions).sort((a,b)=>route(origin,a).length-route(origin,b).length)[0];
 sound.emit('bolt',point(junction),1.6);if(ai!=='chase'){known=junction;redirect(junction,'surgeLead')}}
if(active)active.lamp.material=black;active=null;hold=0;sound.emit('siren',player,.85);msg('Surge · Ten seconds',2)}
 if(cycle>=110){resetClock();msg('Surge ended',2)}}
function menu(m,tag,title,desc,btn){mode=m;if(touch.active)touch.clear();keys.clear();if(document.pointerLockElement)document.exitPointerLock();$('menu').hidden=false;$('hud').hidden=$('dot').hidden=$('clock').hidden=true;$('hint').textContent='';$('tag').textContent=tag;$('title').textContent=title;$('desc').textContent=desc;$('start').textContent=btn}
const touch=touchInput({start:$('start'),view:$('view'),playing:()=>mode==='play'||mode==='garden',
 look:(x,y)=>{player.yaw-=x*.006;player.pitch=T.MathUtils.clamp(player.pitch-y*.006,-1.28,1.28)},
 use:()=>{if(mode==='play')use();else if(mode==='garden')gardenUse()},hold:on=>on?keys.add('KeyE'):keys.delete('KeyE'),
 torch:()=>{if(mode==='play'){lit=!lit;sound.emit('switch',player,.32)}},pause});
function begin(){mode='play';keys.clear();$('menu').hidden=true;$('hud').hidden=$('dot').hidden=$('clock').hidden=false;sound.start();if(touch.active)return;try{$('view').requestPointerLock()?.catch(()=>{})}catch{}}
function pause(){if(mode==='play'){menu('pause','Municipal baths / Service level','Hold still.','The clock and the attendant are paused.','Resume round →');sound.pause()}}
function reset(){
 if(touch.active){touch.clear();touch.crouch=false}
 Object.assign(player,{x:S,z:11.86*S,yaw:0,pitch:-.035,height:1.6});Object.assign(hunter,point(id(2,11)),{yaw:Math.PI/2});
 trackCell=null;trackDirection=0;trackTime=-100;searchExits=[];visits.clear();lastWall=lastEvidence=-20;whistleAt=-30;ambushDoor=null;ambushUsed=false;reaction=0;boatTime=-1;sound.rain(false);observed.clear();seenCell=null;listen=time=cycle=rounds=hold=sense=search=footCarry=hCarry=walkDist=hDist=hSteps=drip=closingBeat=0;breath=2.8;way=target=known=null;ai='patrol';patrol=0;hasKey=unlocked=bolted=false;lit=true;trainingLocked=true;firstDeparture=true;
 if(active)active.lamp.material=black;active=null;for(const d of allDoors){d.angle=d.want=d.stay=0;d.model.rotation.y=0;d.closing=false}
 keyMesh.visible=true;figure.visible=true;msg('Listen at the bolt.',3);begin()}
function capture(){mode='caughtBeat';closingBeat=.72;sound.emit('catch',player,1.15);keys.clear();$('hint').textContent='';$('hud').hidden=$('clock').hidden=$('dot').hidden=true}
function win(){animateBoats();sound.rain(true);mode='garden';keys.clear();$('hint').textContent='';$('hud').hidden=$('clock').hidden=$('dot').hidden=true;closingBeat=1;msg('The bolt holds. Walk into the garden.',5);sound.emit('closer',gate,.85)}
$('start').onclick=()=>mode==='pause'?begin():reset();
function toggleFull(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>{})}
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ControlLeft','ControlRight','Space'].includes(e.code))e.preventDefault();
 if(!e.repeat){if(e.code==='KeyP'||e.code==='Escape'){if(mode==='play')pause();else if(mode==='pause'&&e.code==='KeyP')begin()}
 if(e.code==='Enter'&&e.altKey)toggleFull();
 if(e.code==='KeyM'){const mute=sound.toggle();msg(mute?'Sound off':'Sound on',1)}
 if(mode==='play'&&e.code==='KeyF'){lit=!lit;sound.emit('switch',player,.32)}
 if(e.code==='KeyE'){if(mode==='play')use();else if(mode==='garden')gardenUse()}}
 if(mode==='play'||mode==='garden')keys.add(e.code)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',pause);document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='play')pause()});
$('view').onclick=()=>{if(!touch.active&&(mode==='play'||mode==='garden')&&!document.pointerLockElement){try{$('view').requestPointerLock()?.catch(()=>{})}catch{}}};
addEventListener('mousemove',e=>{if((mode==='play'||mode==='garden')&&document.pointerLockElement){player.yaw-=e.movementX*.002;player.pitch=T.MathUtils.clamp(player.pitch-e.movementY*.002,-1.28,1.28)}});
let moveDelta=0;
function movement(dt){if(touch.active)touch.step(dt);player.yaw+=((keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0))*1.76*dt;
 player.pitch=T.MathUtils.clamp(player.pitch+((keys.has('PageUp')?1:0)-(keys.has('PageDown')?1:0))*dt,-1.28,1.28);
 const crouch=touch.crouch||keys.has('KeyC')||keys.has('ControlLeft')||keys.has('ControlRight'),run=touch.run||keys.has('ShiftLeft')||keys.has('ShiftRight');moveKind=crouch?'crouch':run?'run':'walk';
 player.height=T.MathUtils.damp(player.height,crouch?.91:1.61,12,dt);
 const f=touch.forward+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),s=touch.side+Number(keys.has('KeyD'))-Number(keys.has('KeyA')),stride=(crouch?.99:run?4.2:2.04)*dt/(touch.active?Math.max(1,Math.hypot(f,s)):(Math.hypot(f,s)||1));
 const ox=player.x,oz=player.z;slide(player,(-Math.sin(player.yaw)*f+Math.cos(player.yaw)*s)*stride,(-Math.cos(player.yaw)*f-Math.sin(player.yaw)*s)*stride);
 moveDelta=Math.hypot(player.x-ox,player.z-oz);walkDist+=moveDelta;footCarry+=moveDelta;sway=T.MathUtils.damp(sway,moveDelta>.001?1:0,9,dt);
 if(footCarry>(crouch?.48:run?.96:.74)){footCarry=0;stepSide=!stepSide;sound.emit('shoe',player,crouch?.095:run?.93:.55,zone(node(player))==='Filter gallery'?'grate':'tile');if(mode==='play')heard(player,crouch?2.6:run?29:13,!crouch&&!run)}
}
function update(dt){if(mode==='caughtBeat'){closingBeat-=dt;if(closingBeat<=0)menu('caught','Service level / Taken','He found you.','Break sight at a corner. Switch off the torch and crouch before choosing your next turn.','Try another round →');return}
 if(mode==='garden'){time+=dt;noteLeft-=dt;movement(dt);closingBeat-=dt;if(closingBeat<0){sound.emit('bird',player,.45);closingBeat=2.8}animateBoats();return}
 if(mode!=='play')return;time+=dt;noteLeft-=dt;movement(dt);timer(dt);doorStep(dt);hunt(dt);if(mode!=='play')return;progress(dt);
 drip-=dt;if(drip<=0){const offsets=near(node(player));if(offsets.length)sound.emit('drip',point(offsets[Math.floor(rand()*offsets.length)]),.37);drip=3+rand()*6}
 breath-=dt;if(breath<=0){if(moveKind==='run'&&sway>.4)sound.emit('breath',player,.5);if(!ambushDoor&&distance(hunter,player)<8)sound.emit('breath',hunter,.65);breath=1.5+rand()*1.3}}
function lights(){for(const door of allDoors)door.seam.visible=door===ambushDoor;camera.getWorldDirection(aimVec);vRight.crossVectors(aimVec,up).normalize();beam.position.copy(camera.position).addScaledVector(vRight,.12);beam.position.y-=.13;
 beam.target.position.copy(camera.position).addScaledVector(aimVec,12);beam.angle=surge()?.205:.47;beam.distance=surge()?34:21;beam.intensity=lit?(surge()?88:48):0;hand.visible=lit&&!bolted;
 const swing=Math.sin(hDist*3.4)*.105,face=hunter.yaw+swing+(ai==='listen'?.22*Math.sin((1.65-listen)*2.5):0);hunterBeam.position.set(hunter.x+.21*Math.cos(hunter.yaw),.99,hunter.z-.21*Math.sin(hunter.yaw));hunterBeam.target.position.set(hunterBeam.position.x-Math.sin(face)*8,.64,hunterBeam.position.z-Math.cos(face)*8);
 hunterBeam.intensity=mode==='menu'||bolted?0:41;
 const sx=-Math.sin(face),sz=-Math.cos(face);let reach=.25;for(;reach<3.8;reach+=.25)if(!clear(hunter,{x:hunter.x+sx*reach,z:hunter.z+sz*reach}))break;
 shaft.visible=mode!=='menu'&&!bolted;shaft.position.copy(hunterBeam.position);shaft.rotation.order='YXZ';shaft.rotation.set(-.04,face,0,'YXZ');shaft.scale.setScalar(reach/3.8)}
function frame(){const outside=player.z>gateZ+.1;
 scene.background.setHex(outside?0x889b94:0x020405);scene.fog.color.setHex(outside?0x8a9e97:0x030605);scene.fog.density=outside?.065:.032;
 camera.rotation.order='YXZ';camera.position.set(player.x,player.height+Math.sin(walkDist*8)*.023*sway,player.z);camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
 if(mode==='menu'){camera.position.set(S-.49,1.4,11.43*S);camera.rotation.set(-.05,-.76,0,'YXZ')}
 figure.visible=!bolted;figure.position.set(hunter.x,Math.sin(hDist*7)*.025,hunter.z);figure.rotation.y=hunter.yaw;head.rotation.z=-.12;head.rotation.y=ai==='listen'?.62*Math.sin(Math.max(0,1.30-listen)*2.4):Math.sin(time*1.1)*.15;
 for(const {joint,s,arm} of limbs)joint.rotation.x=Math.sin(hDist*3.8)*s*(arm?-.19:.34);
 if(mode==='caughtBeat'||mode==='caught'){camera.position.set(hunter.x-Math.sin(hunter.yaw)*.54,1.75,hunter.z-Math.cos(hunter.yaw)*.54);camera.lookAt(hunter.x,1.88,hunter.z)}
 lights();if(mode==='caughtBeat'||mode==='caught'){hand.visible=false;beam.intensity=2.3;beam.angle=.67;beam.position.copy(camera.position).addScaledVector(vRight,-.08);beam.position.y-=.055;beam.target.position.set(hunter.x,1.88,hunter.z)}
 if(mode==='play'){const remain=Math.ceil((surge()?110:100)-cycle),n=node(player);$('phase').textContent=surge()?'Surge active':'Next surge';$('clock').className=cycle>=85?'warn':'';$('digits').textContent=Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0');
 updateClocks($('digits').textContent,cycle>=85);let hud=compass(player.yaw)+'  /  '+zone(n)+'  ·  '+(unlocked?'Bolt gate outside':hasKey?'Return to garden gate':'Find filter gallery key');if(active){const p=route(n,active.n);const delta=(p[1]??n)-n;hud+='  ·  Relay '+(({1:'E',[-1]:'W',15:'S',[-15]:'N'})[delta]||'here')}
 $('hud').textContent=hud;const a=useTarget();$('hint').textContent=a?.label?(a.label+(hold>0?'  '+Math.min(100,Math.floor(100*hold/(a.type==='relay'?3:1.05)))+'%':'')):noteLeft>0?note:''}
 if(mode==='garden')$('hint').textContent=!touch.active&&gardenAction()?'[ E ]':'';
 if(touch.active){const target=mode==='play'?useTarget():mode==='garden'?gardenAction():null;touch.draw(mode,target,hold/(target?.type==='relay'?3:1.05),lit);if(target)$('hint').textContent=''}
 renderer.render(scene,camera)}
let last=performance.now();function loop(now){let dt=Math.min(.09,(now-last)/1000);last=now;while(dt>.00001){const s=Math.min(1/40,dt);update(s);dt-=s}frame();requestAnimationFrame(loop)}requestAnimationFrame(loop);
window.advanceTime=ms=>{let t=ms/1000;while(t>.00001){const dt=Math.min(t,1/60);update(dt);t-=dt}frame();last=performance.now()};
window.render_game_to_text=()=>JSON.stringify({mode,coordinates:'x east, z south, metres',player:{...player,moveKind},hunter:{...hunter,state:ai,lastKnown:known,target},key:hasKey,unlocked,bolted,trainingLocked,objective:$('hud').textContent,prompt:useTarget()?.label,cycle,surge:surge(),rounds,relay:active&&{x:active.x,z:active.z},hold,flashlight:{on:lit,range:beam.distance,angle:beam.angle,shadow:beam.castShadow},sound:{state:sound.status,samples:sound.loaded,muted:sound.muted,level:sound.level,recent:sound.trace.slice(-5)},doors:allDoors.map(({x,z,angle})=>({x,z,angle:+angle.toFixed(2)}))});


