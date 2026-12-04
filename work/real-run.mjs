import {chromium} from 'playwright';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
const page=await b.newPage({viewport:{width:720,height:450}});
await page.goto(pathToFileURL(path.resolve('outputs/The Closing Round.html')).href);
await page.locator('#start').click();
const result=await page.evaluate(()=>{
 const s=()=>JSON.parse(render_game_to_text()),key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code})),act=(keys,ms)=>{keys.forEach(k=>key(k,true));advanceTime(ms);keys.forEach(k=>key(k,false))};
 const history=[];act([],4500);act(['KeyE'],1300);
 // Walk the southern and eastern service passages using ordinary keyboard input.
 const S=3.45; let quiet=false;
 function go(x,z){for(let i=0;i<18;i++){const d=s(),p=d.player;if(d.mode!=='play'&&d.mode!=='garden')throw Error('Encounter '+JSON.stringify([history,p,d.hunter,d.mode]));
 const dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz);if(len<.15)return;
 const ang=Math.atan2(-dx,-dz),delta=Math.atan2(Math.sin(ang-p.yaw),Math.cos(ang-p.yaw));if(Math.abs(delta)>.006)act([delta>0?'ArrowLeft':'ArrowRight'],Math.abs(delta)/1.76*1000);
 if(d.prompt?.includes('Open fire door'))act(['KeyE'],350);
 act(['KeyW',quiet?'KeyC':'ShiftLeft'],Math.min(1,len)/(quiet?.99:4.2)*1000);
 }throw Error('Stuck '+JSON.stringify(s()))}
 for(const [x,z] of [[1, 11], [3, 11], [5, 11], [7, 11], [9, 11], [11, 11], [13, 11], [13, 9], [13, 7], [13, 5], [13, 3], [13, 1]]){go(x*S,z*S);history.push([x,z])}
 quiet=true;act(['KeyF'],10);act(['KeyE'],50);if(!s().key)throw Error('Key not collected');
 for(const [x,z] of [[13, 3], [13, 5], [13, 7], [13, 9], [13, 11], [11, 11], [9, 11], [7, 11], [5, 11], [3, 11], [1, 11], [1, 12]]){if(x<=7)quiet=false;go(x*S,z*S);history.push([x,z])}
 go(S,42.15);act(['KeyE'],700);go(S,43.98);act(['KeyE'],1200);for(let z=46;z<=60;z+=2)go(S,z);act(['KeyE'],40);return [s().mode,history.length]
});console.log(result);assert.equal(result[0],'won');await b.close();
