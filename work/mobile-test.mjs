import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';import path from 'node:path';import {pathToFileURL} from 'node:url';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{for(const device of ['Pixel 7','iPhone 13']){
const p=await browser.newPage({...devices[device],viewport:{width:844,height:390},deviceScaleFactor:1});
await p.goto(pathToFileURL(path.resolve('outputs/The Closing Round.html')).href);await p.locator('#start').tap();
const st=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));const step=ms=>p.evaluate(ms=>advanceTime(ms),ms);
assert.equal((await st()).mode,'play');assert.equal(await p.evaluate(()=>document.pointerLockElement),null);
const c=await p.context().newCDPSession(p);
const send=(type,points)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
// Running sideways in the locked vestibule used to divert the opening patrol.
await send('touchStart',[[150,260,1]]);await send('touchMove',[[215,260,1]]);await step(270);assert.equal((await st()).player.moveKind,'walk');await send('touchEnd',[]);assert.equal((await st()).hunter.lastKnown,null);
await send('touchStart',[[150,260,1]]);await send('touchMove',[[85,260,1]]);await step(270);await send('touchEnd',[]);await step(11960);assert.equal((await st()).hunter.lastKnown,null);
const btn=await p.locator('#use').boundingBox();await send('touchStart',[[btn.x+22,btn.y+20,1]]);await step(1200);await send('touchEnd',[]);assert(!(await st()).trainingLocked);
await p.locator('#torch').tap();assert(!(await st()).flashlight.on);
await send('touchStart',[[135,280,1],[550,160,2]]);await send('touchMove',[[135,199,1],[575,155,2]]);await step(280);let a=await st();assert.equal(a.player.moveKind,'run');assert(Math.abs(a.player.yaw)>.08);await send('touchMove',[[135,215,1],[575,155,2]]);assert.equal((await st()).player.moveKind,'run');await send('touchEnd',[]);
await p.locator('#stance').tap();await send('touchStart',[[130,270,1]]);await send('touchMove',[[130,205,1]]);await step(250);assert.equal((await st()).player.moveKind,'crouch');
await p.evaluate(()=>dispatchEvent(new Event('orientationchange')));assert.equal((await st()).mode,'pause');await send('touchEnd',[]);
await p.locator('#start').tap();const before=(await st()).player;await step(300);assert.equal((await st()).player.z,before.z);await p.close();console.log(device+' touch controls passed');}
}finally{await browser.close()}
