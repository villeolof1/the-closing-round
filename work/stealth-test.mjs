import {chromium} from 'playwright';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import path from 'node:path';
const b=await chromium.launch();try{
const p=await b.newPage();await p.goto(pathToFileURL(path.resolve('work/fixture.html')).href);await p.locator('#start').click();
const result=await p.evaluate(()=>{const f=fixture,st=()=>JSON.parse(render_game_to_text());f.place(f.id(7,11));const x=f.player.x,z=f.player.z;
const last=()=>st().sound.recent.at(-1)?.kind;f.emit('tick',f.player);f.emit('boot',{x:x+17,z});const distant=last();f.emit('boot',{x:x+12,z});const near=last();f.emit('tick',f.player);f.emit('drag',{x:x+17,z},1,'tile',true);const fast=last();
f.hAt(x+13,z);f.heard(f.player,2);const quiet=f.ai;f.heard(f.player,18);const loud=f.ai;
f.place(f.keyNode);advanceTime(6900);return {distant,near,fast,quiet,loud,after:f.ai}});
console.log(result);assert.equal(result.distant,'tick');assert.equal(result.near,'boot');assert.equal(result.fast,'drag');assert.equal(result.quiet,'patrol');assert.equal(result.loud,'investigate');assert.equal(result.after,'listen')
}finally{await b.close()}
