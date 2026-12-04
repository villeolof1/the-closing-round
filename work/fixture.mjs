import {build} from 'esbuild';
import fs from 'node:fs';
const extra=`
window.fixture={setSeed(v){seed=v},sharedWall,gardenAction,gardenUse,drifting,waiting, surge:()=>surge(),get reaction(){return reaction},get ambush(){return ambushDoor},get known(){return known},get target(){return target},place(n){Object.assign(player,point(n));player.yaw=0;player.pitch=-.04},hplace(n){Object.assign(hunter,point(n));way=target=null;ai='patrol';sense=0},late(t){cycle=t},look(y){player.yaw=y},at(x,z){player.x=x;player.z=z},hAt(x,z){hunter.x=x;hunter.z=z;hunter.yaw=0},soundAt(x,z){sound.emit('boot',{x,z})},acoustics,heard,spot,allDoors,player,hunter,emit:sound.emit,training,gate,keyAt,gateZ,gateX,point,near,id,valid,route,scene,beam,hunterBeam,renderer,open,zone,keyNode,startNode,reset,setTime(t){time=t},get ai(){return ai},get active(){return active},silence(){sound.toggle()}};
`;
const r=await build({stdin:{contents:fs.readFileSync('work/round.js','utf8')+extra,resolveDir:process.cwd()+'/work'},bundle:true,write:false});
fs.writeFileSync('work/fixture.html',fs.readFileSync('work/round.html','utf8').replace('/*BUNDLE*/',()=>r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
