import {chromium} from 'playwright';
import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:960,height:600}});
 await page.goto(pathToFileURL(path.resolve('work/fixture.html')).href);await page.locator('#start').click();
 const got=await page.evaluate(()=>{
 const f=fixture,st=()=>JSON.parse(render_game_to_text());const results={};
 f.place(f.id(3,5));f.hplace(f.id(3,7));f.player.z+=1.2;f.hunter.z-=1.2;
 results.wall=f.sharedWall(f.player,f.hunter);f.heard(f.player,2);results.quiet=f.ai;
 f.heard(f.player,8);results.first=f.ai;f.heard(f.player,8);results.second=f.ai;results.uncertain=f.known!==f.id(3,5);
 f.soundAt(f.hunter.x,f.hunter.z);results.muffled=st().sound.recent.at(-1);
 f.reset();f.place(f.id(13,1));f.hplace(f.id(1,5));f.late(99.95);advanceTime(100);
 results.surge=f.ai;const relay=f.target;f.heard(f.point(f.id(1,6)),18);results.newLead=f.ai==='investigate'&&f.target!==relay;
 f.reset();const door=f.allDoors[0],A=f.point(door.a),B=f.point(door.b);
 f.place(door.b);f.hplace(door.a);f.hAt(.59*door.x+.41*A.x,.59*door.z+.41*A.z);f.setSeed(1972);f.heard(f.player,18);advanceTime(80);
 results.wait=!!f.ambush;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));advanceTime(80);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE'}));results.grace=f.reaction;
 return results});console.log(got);
 assert(got.wall&&got.quiet==='patrol'&&got.first==='listen'&&got.second==='investigate'&&got.uncertain);
 assert(got.muffled.kind==='boot'&&got.muffled.loss>1);assert.equal(got.surge,'surgeLead');assert(got.newLead&&got.wait&&got.grace>.5);
}finally{await browser.close()}
