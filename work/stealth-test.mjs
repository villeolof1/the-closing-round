import {chromium} from 'playwright';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import path from 'node:path';
const b=await chromium.launch();try{
const p=await b.newPage();await p.goto(pathToFileURL(path.resolve('work/fixture.html')).href);await p.locator('#start').click();
const result=await p.evaluate(()=>{const f=fixture,st=()=>JSON.parse(render_game_to_text());f.place(f.id(7,11));const x=f.player.x,z=f.player.z;
const last=()=>st().sound.recent.at(-1)?.kind;f.emit('tick',f.player);f.emit('boot',{x:x+38,z});const distant=last();f.emit('boot',{x:x+20,z});const near=last();f.emit('tick',f.player);f.emit('drag',{x:x+20,z},1,'tile',true);const fast=last();
f.hAt(x+13,z);f.heard(f.player,2);const quiet=f.ai;f.heard(f.player,18);const loud=f.ai;
f.place(f.keyNode);const states=[];for(let i=0;i<80;i++){advanceTime(100);if(states.at(-1)!==f.ai)states.push(f.ai)}return {distant,near,fast,quiet,loud,states}});
console.log(result);assert.equal(result.distant,'tick');assert.equal(result.near,'boot');assert.equal(result.fast,'drag');assert.equal(result.quiet,'patrol');assert.equal(result.loud,'investigate');assert(result.states.includes('listen'));assert(result.states.indexOf('search')>result.states.indexOf('listen'))
}finally{await b.close()}
